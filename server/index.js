import 'dotenv/config';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import { z } from 'zod';
import { initDatabase, pool } from './db.js';
import {
  ADMIN_COOKIE_NAME,
  getClientIp,
  hashSecret,
  requireAdminAuth,
  sanitizeText,
  signAdminToken,
  verifySecret
} from './security.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT || 4000);
const isProd = process.env.NODE_ENV === 'production';

app.set('trust proxy', 1);

// 1. Security Headers (Helmet + CSP + Anti-Clickjacking + No-Sniff)
app.use(
  helmet({
    frameguard: { action: 'deny' },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:', 'https:'],
        frameSrc: ["'self'", 'https://maps.google.com', 'https://www.google.com'],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"]
      }
    }
  })
);

app.use(
  cors({
    origin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
    credentials: true
  })
);

// 2. Strict Payload Size Limit (Anti-DoS / Malware Payload Guard)
app.use(express.json({ limit: '50kb' }));
app.use(cookieParser());

// 3. Global API Rate Limiting (DDoS Protection)
const globalApiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests from this IP. Please slow down.' }
});
app.use('/api', globalApiLimiter);

const bookingLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Too many booking requests. Please try again later.' }
});

async function logSecurityEvent(ip, eventType, detail) {
  try {
    await pool.query(
      'INSERT INTO security_audit_logs (ip_address, event_type, detail) VALUES ($1, $2, $3)',
      [ip, eventType, detail]
    );
  } catch {
    // non-fatal
  }
}

let initPromise = null;
export function ensureDbInitialized() {
  if (!initPromise) {
    initPromise = initDatabase().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

app.use('/api', async (_req, _res, next) => {
  try {
    await ensureDbInitialized();
    return next();
  } catch (err) {
    return next(err);
  }
});
app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, database: 'postgresql' });
  } catch (err) {
    res.status(503).json({ ok: false, error: 'Database unavailable' });
  }
});

app.get('/api/public/site-data', async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT key, value FROM site_config');
    const out = {};
    for (const r of rows) out[r.key] = r.value;
    res.json(out);
  } catch {
    res.status(500).json({ error: 'Failed to load site configuration.' });
  }
});

const bookingSchema = z.object({
  name: z.string().min(2).max(100),
  phone: z.string().min(7).max(20),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  slot: z.string().min(3).max(64),
  goal: z.string().min(2).max(64)
});

app.post('/api/public/bookings', bookingLimiter, async (req, res) => {
  const parsed = bookingSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid booking data.' });
  }
  const id = 'b-' + Date.now();
  const { name, phone, date, slot, goal } = parsed.data;
  try {
    await pool.query(
      `INSERT INTO bookings (id, name, phone, visit_date, slot, goal, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'Pending')`,
      [id, sanitizeText(name, 100), sanitizeText(phone, 20), date, sanitizeText(slot, 64), sanitizeText(goal, 64)]
    );
    res.status(201).json({ id, name: sanitizeText(name, 100), date, slot, goal, status: 'Pending' });
  } catch {
    res.status(500).json({ error: 'Could not save booking.' });
  }
});

// =========================================================================
// ADMIN AUTHENTICATION (5 Failed Attempts = 24-Hour IP Lockout)
// =========================================================================
const loginSchema = z.object({
  username: z.string().min(3).max(64),
  password: z.string().min(4).max(128),
  pin: z.string().min(4).max(8)
});

app.post('/api/admin/login', async (req, res) => {
  const ip = getClientIp(req);
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid login payload.' });
  }

  try {
    // Check 24-hour IP Lockout
    const lockRes = await pool.query(
      'SELECT failed_count, locked_until FROM login_attempts WHERE ip_address = $1',
      [ip]
    );
    const attemptRow = lockRes.rows[0];
    if (attemptRow?.locked_until && new Date(attemptRow.locked_until) > new Date()) {
      const retryAfterSec = Math.ceil((new Date(attemptRow.locked_until) - Date.now()) / 1000);
      await logSecurityEvent(ip, 'BLOCKED_LOCKED_IP', 'Attempted login while under 24h IP lock');
      return res.status(429).json({
        error: 'This IP is locked for 24 hours due to 5 failed login attempts.',
        locked: true,
        retryAfterSeconds: retryAfterSec
      });
    }

    const { username, password, pin } = parsed.data;
    const userRes = await pool.query('SELECT * FROM admin_users WHERE username = $1', [username.trim()]);
    const admin = userRes.rows[0];

    const valid =
      admin &&
      verifySecret(password, admin.password_hash) &&
      verifySecret(pin, admin.pin_hash);

    if (!valid) {
      const nextCount = (attemptRow?.failed_count || 0) + 1;
      const shouldLock = nextCount >= 5;
      await pool.query(
        `INSERT INTO login_attempts (ip_address, failed_count, locked_until, last_attempt)
         VALUES ($1, $2, $3, NOW())
         ON CONFLICT (ip_address) DO UPDATE SET
           failed_count = $2,
           locked_until = $3,
           last_attempt = NOW()`,
        [ip, shouldLock ? 5 : nextCount, shouldLock ? new Date(Date.now() + 24 * 60 * 60 * 1000) : null]
      );

      await logSecurityEvent(ip, shouldLock ? 'IP_LOCKED_24H' : 'LOGIN_FAILED', `Username: ${sanitizeText(username, 40)} (Attempt ${nextCount}/5)`);

      if (shouldLock) {
        return res.status(429).json({
          error: 'Too many failed attempts. Your IP has been locked for 24 hours.',
          locked: true,
          retryAfterSeconds: 24 * 60 * 60
        });
      }

      return res.status(401).json({
        error: `Invalid credentials. ${5 - nextCount} attempts remaining before 24-hour IP lock.`,
        attemptsRemaining: 5 - nextCount
      });
    }

    // Success: clear failed attempts & set HttpOnly cookie
    await pool.query('DELETE FROM login_attempts WHERE ip_address = $1', [ip]);
    await logSecurityEvent(ip, 'LOGIN_SUCCESS', `Admin ${admin.username} signed in`);

    const token = signAdminToken({ sub: admin.id, username: admin.username });
    res.cookie(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'strict',
      secure: isProd,
      maxAge: 8 * 60 * 60 * 1000
    });

    return res.json({ ok: true, username: admin.username });
  } catch {
    return res.status(500).json({ error: 'Authentication service error.' });
  }
});

app.post('/api/admin/logout', (req, res) => {
  res.clearCookie(ADMIN_COOKIE_NAME, { httpOnly: true, sameSite: 'strict', secure: isProd });
  res.json({ ok: true });
});

app.get('/api/admin/session', requireAdminAuth, (req, res) => {
  res.json({ ok: true, username: req.admin.username });
});

// =========================================================================
// PROTECTED ADMIN ROUTES (JWT HttpOnly Cookie Required)
// =========================================================================
app.get('/api/admin/bootstrap', requireAdminAuth, async (_req, res) => {
  try {
    const [memR, attR, payR, bookR, cfgR, logR] = await Promise.all([
      pool.query('SELECT * FROM members ORDER BY created_at DESC'),
      pool.query('SELECT member_id, TO_CHAR(att_date, \'YYYY-MM-DD\') AS att_date, status FROM attendance'),
      pool.query('SELECT *, TO_CHAR(pay_date, \'YYYY-MM-DD\') AS date FROM payments ORDER BY pay_date DESC, created_at DESC'),
      pool.query('SELECT *, TO_CHAR(visit_date, \'YYYY-MM-DD\') AS date, TO_CHAR(created_at, \'YYYY-MM-DD\') AS created_at FROM bookings ORDER BY created_at DESC'),
      pool.query('SELECT key, value FROM site_config'),
      pool.query('SELECT id, ip_address, event_type, detail, created_at FROM security_audit_logs ORDER BY created_at DESC LIMIT 20')
    ]);

    const attendance = {};
    for (const row of attR.rows) {
      if (!attendance[row.att_date]) attendance[row.att_date] = {};
      attendance[row.att_date][row.member_id] = row.status;
    }

    const config = {};
    for (const r of cfgR.rows) config[r.key] = r.value;

    const members = memR.rows.map((m) => ({
      id: m.id,
      name: m.name,
      phone: m.phone,
      age: m.age,
      weight: Number(m.weight),
      planId: m.plan_id,
      planName: m.plan_name,
      totalFee: m.total_fee,
      feePaid: m.fee_paid,
      joinDate: m.join_date.toISOString().slice(0, 10),
      expiryDate: m.expiry_date.toISOString().slice(0, 10),
      status: m.status
    }));

    const earnings = payR.rows.map((p) => ({
      id: p.id,
      date: p.date,
      memberId: p.member_id,
      memberName: p.member_name,
      planName: p.plan_name,
      amount: p.amount,
      type: p.type,
      method: p.method,
      note: p.note
    }));

    const bookings = bookR.rows.map((b) => ({
      id: b.id,
      name: b.name,
      phone: b.phone,
      date: b.date,
      slot: b.slot,
      goal: b.goal,
      status: b.status,
      createdAt: b.created_at
    }));

    res.json({ ...config, members, attendance, earnings, bookings, securityLogs: logR.rows });
  } catch {
    res.status(500).json({ error: 'Failed to load admin data.' });
  }
});

app.post('/api/admin/members', requireAdminAuth, async (req, res) => {
  const schema = z.object({
    id: z.string().min(2).max(64),
    name: z.string().min(2).max(120),
    phone: z.string().min(7).max(24),
    age: z.number().int().min(14).max(90),
    weight: z.number().min(30).max(250),
    planId: z.string().min(1).max(48),
    planName: z.string().min(1).max(120),
    totalFee: z.number().int().min(0),
    feePaid: z.number().int().min(0),
    joinDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    expiryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    method: z.string().min(2).max(32).optional()
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid member payload.' });
  const m = parsed.data;

  await pool.query(
    `INSERT INTO members (id, name, phone, age, weight, plan_id, plan_name, total_fee, fee_paid, join_date, expiry_date, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'Active')`,
    [m.id, sanitizeText(m.name, 120), sanitizeText(m.phone, 24), m.age, m.weight, m.planId, sanitizeText(m.planName, 120), m.totalFee, m.feePaid, m.joinDate, m.expiryDate]
  );

  if (m.feePaid > 0) {
    await pool.query(
      `INSERT INTO payments (id, member_id, member_name, plan_name, amount, type, method, note, pay_date)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      ['e-' + Date.now(), m.id, sanitizeText(m.name, 120), sanitizeText(m.planName, 120), m.feePaid, m.feePaid > m.totalFee ? 'Advance' : 'Plan Fee', m.method || 'UPI', 'Initial enrollment payment', m.joinDate]
    );
  }

  res.status(201).json({ ok: true });
});

app.delete('/api/admin/members/:id', requireAdminAuth, async (req, res) => {
  await pool.query('DELETE FROM members WHERE id = $1', [req.params.id]);
  res.json({ ok: true });
});

app.post('/api/admin/attendance', requireAdminAuth, async (req, res) => {
  const schema = z.object({
    memberId: z.string().min(2).max(64),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    status: z.enum(['present', 'absent'])
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid attendance payload.' });
  const { memberId, date, status } = parsed.data;
  await pool.query(
    `INSERT INTO attendance (member_id, att_date, status) VALUES ($1,$2,$3)
     ON CONFLICT (member_id, att_date) DO UPDATE SET status = $3`,
    [memberId, date, status]
  );
  res.json({ ok: true });
});

app.post('/api/admin/payments', requireAdminAuth, async (req, res) => {
  const schema = z.object({
    memberId: z.string().optional(),
    memberName: z.string().min(2).max(120),
    planName: z.string().min(1).max(120),
    amount: z.number().int().positive(),
    type: z.string().min(2).max(32),
    method: z.string().min(2).max(32),
    note: z.string().max(250).optional(),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid payment payload.' });
  const p = parsed.data;

  await pool.query(
    `INSERT INTO payments (id, member_id, member_name, plan_name, amount, type, method, note, pay_date)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    ['e-' + Date.now(), p.memberId || null, sanitizeText(p.memberName, 120), sanitizeText(p.planName, 120), p.amount, p.type, p.method, sanitizeText(p.note || '', 250), p.date]
  );

  if (p.memberId) {
    await pool.query('UPDATE members SET fee_paid = fee_paid + $1 WHERE id = $2', [p.amount, p.memberId]);
  }
  res.status(201).json({ ok: true });
});

app.patch('/api/admin/bookings/:id', requireAdminAuth, async (req, res) => {
  const schema = z.object({ status: z.enum(['Pending', 'Confirmed', 'Visited']) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid status.' });
  await pool.query('UPDATE bookings SET status = $1 WHERE id = $2', [parsed.data.status, req.params.id]);
  res.json({ ok: true });
});

app.put('/api/admin/config/:key', requireAdminAuth, async (req, res) => {
  const allowed = ['settings', 'pricingPlans', 'dietPlans', 'machines', 'gallery', 'reviews', 'faqs'];
  if (!allowed.includes(req.params.key)) {
    return res.status(400).json({ error: 'Invalid config key.' });
  }
  await pool.query(
    `INSERT INTO site_config (key, value, updated_at) VALUES ($1, $2::jsonb, NOW())
     ON CONFLICT (key) DO UPDATE SET value = $2::jsonb, updated_at = NOW()`,
    [req.params.key, JSON.stringify(req.body)]
  );
  res.json({ ok: true });
});

app.post('/api/admin/security', requireAdminAuth, async (req, res) => {
  const { newPassword, newPin } = req.body || {};
  if (newPassword && String(newPassword).length >= 6) {
    await pool.query('UPDATE admin_users SET password_hash = $1 WHERE username = $2', [hashSecret(newPassword), req.admin.username]);
  }
  if (newPin && /^\d{4,6}$/.test(String(newPin))) {
    await pool.query('UPDATE admin_users SET pin_hash = $1 WHERE username = $2', [hashSecret(newPin), req.admin.username]);
  }
  await logSecurityEvent(getClientIp(req), 'CREDENTIALS_UPDATED', `Admin ${req.admin.username} updated credentials`);
  res.json({ ok: true });
});

// Serve built frontend in standalone production (Vercel handles static dist/ automatically)
if (isProd && !process.env.VERCEL) {
  const distPath = path.resolve(__dirname, '../dist');
  app.use(express.static(distPath));
  app.get('*', (_req, res) => res.sendFile(path.join(distPath, 'index.html')));
}

if (!process.env.VERCEL) {
  ensureDbInitialized()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`Compylo Gym Secure API running on http://localhost:${PORT}`);
      });
    })
    .catch((err) => {
      console.error('PostgreSQL initialization failed:', err.message);
      process.exit(1);
    });
}

export default app;
