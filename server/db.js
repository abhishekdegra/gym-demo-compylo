import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { hashSecret } from './security.js';
import { DEFAULT_DATA } from '../src/data/store.js';

const { Pool } = pg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const dbUrl = process.env.DATABASE_URL;
if (!dbUrl && process.env.NODE_ENV === 'production') {
  throw new Error('FATAL: DATABASE_URL environment variable must be set in production.');
}

export const pool = new Pool({
  connectionString: dbUrl || 'postgresql://localhost:5432/compylo_gym',
  ssl: dbUrl && dbUrl.includes('neon.tech') ? { rejectUnauthorized: false } : undefined,
  max: 15,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000
});

export async function initDatabase() {
  const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await pool.query(schemaSql);

  // Seed initial Admin from environment variables if admin_users table is empty
  const adminRes = await pool.query('SELECT COUNT(*)::int AS cnt FROM admin_users');
  if (adminRes.rows[0].cnt === 0) {
    const adminUser = process.env.ADMIN_USERNAME;
    const adminPass = process.env.ADMIN_PASSWORD;
    const adminPin = process.env.ADMIN_PIN;
    if (!adminUser || !adminPass || !adminPin) {
      throw new Error('FATAL: Set ADMIN_USERNAME, ADMIN_PASSWORD, and ADMIN_PIN in .env to seed initial admin.');
    }
    await pool.query(
      'INSERT INTO admin_users (username, password_hash, pin_hash) VALUES ($1, $2, $3)',
      [adminUser.trim(), hashSecret(adminPass), hashSecret(adminPin)]
    );
  }

  // Seed site_config keys if empty
  const cfgRes = await pool.query('SELECT COUNT(*)::int AS cnt FROM site_config');
  if (cfgRes.rows[0].cnt === 0) {
    const keys = ['settings', 'pricingPlans', 'dietPlans', 'machines', 'gallery', 'reviews', 'faqs'];
    for (const key of keys) {
      await pool.query(
        'INSERT INTO site_config (key, value) VALUES ($1, $2::jsonb) ON CONFLICT (key) DO NOTHING',
        [key, JSON.stringify(DEFAULT_DATA[key])]
      );
    }
  }

  // Seed initial members, attendance, payments, bookings if empty
  const memRes = await pool.query('SELECT COUNT(*)::int AS cnt FROM members');
  if (memRes.rows[0].cnt === 0) {
    for (const m of DEFAULT_DATA.members) {
      await pool.query(
        `INSERT INTO members (id, name, phone, age, weight, plan_id, plan_name, total_fee, fee_paid, join_date, expiry_date, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) ON CONFLICT (id) DO NOTHING`,
        [m.id, m.name, m.phone, m.age, m.weight, m.planId, m.planName, m.totalFee, m.feePaid, m.joinDate, m.expiryDate, m.status]
      );
    }
    for (const [attDate, dayMap] of Object.entries(DEFAULT_DATA.attendance)) {
      for (const [memberId, status] of Object.entries(dayMap)) {
        await pool.query(
          'INSERT INTO attendance (member_id, att_date, status) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING',
          [memberId, attDate, status]
        );
      }
    }
    for (const p of DEFAULT_DATA.earnings) {
      await pool.query(
        `INSERT INTO payments (id, member_id, member_name, plan_name, amount, type, method, note, pay_date)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (id) DO NOTHING`,
        [p.id, p.memberId || null, p.memberName, p.planName, p.amount, p.type || 'Plan Fee', p.method, p.note || '', p.date]
      );
    }
    for (const b of DEFAULT_DATA.bookings) {
      await pool.query(
        `INSERT INTO bookings (id, name, phone, visit_date, slot, goal, status, created_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT (id) DO NOTHING`,
        [b.id, b.name, b.phone, b.date, b.slot, b.goal, b.status, b.createdAt]
      );
    }
  }
}
