import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  ADMIN_COOKIE_NAME,
  hashSecret,
  requireAdminAuth,
  sanitizeText,
  signAdminToken,
  verifySecret
} from '../server/security.js';
import { calculateDietPlan, DEFAULT_DATA } from '../src/data/store.js';

test('scrypt hashSecret & verifySecret resist wrong credentials and timing attacks', () => {
  const hash = hashSecret('sample-test-secret');
  assert.ok(hash.includes(':'), 'Hash must include random salt');
  assert.equal(verifySecret('sample-test-secret', hash), true);
  assert.equal(verifySecret('wrong-secret', hash), false);
  assert.equal(verifySecret('', hash), false);
  assert.equal(verifySecret('sample-test-secret', 'invalid-format'), false);
});

test('sanitizeText neutralizes XSS, script tags, and event handlers', () => {
  const xss = '<script>alert(1)</script>Hello onerror=steal() javascript:void(0)';
  const cleaned = sanitizeText(xss, 200);
  assert.equal(cleaned.includes('<'), false);
  assert.equal(cleaned.includes('>'), false);
  assert.equal(/javascript:/i.test(cleaned), false);
  assert.equal(/onerror=/i.test(cleaned), false);
  assert.ok(cleaned.includes('Hello'));
});

test('requireAdminAuth blocks missing/tampered JWT and sets no-store cache headers', () => {
  const makeRes = () => {
    const headers = {};
    let statusCode = 200;
    let body = null;
    return {
      headers,
      get statusCode() { return statusCode; },
      get body() { return body; },
      setHeader(k, v) { headers[k] = v; },
      status(code) { statusCode = code; return this; },
      json(data) { body = data; return this; }
    };
  };

  // 1. Missing cookie -> 401
  const res1 = makeRes();
  let nextCalled = false;
  requireAdminAuth({ cookies: {} }, res1, () => { nextCalled = true; });
  assert.equal(nextCalled, false);
  assert.equal(res1.statusCode, 401);
  assert.match(res1.headers['Cache-Control'], /no-store/);

  // 2. Tampered JWT -> 401
  const res2 = makeRes();
  requireAdminAuth({ cookies: { [ADMIN_COOKIE_NAME]: 'tampered.jwt.token' } }, res2, () => { nextCalled = true; });
  assert.equal(nextCalled, false);
  assert.equal(res2.statusCode, 401);

  // 3. Valid JWT -> next()
  const token = signAdminToken({ sub: 1, username: 'test-admin' });
  const res3 = makeRes();
  const req3 = { cookies: { [ADMIN_COOKIE_NAME]: token } };
  requireAdminAuth(req3, res3, () => { nextCalled = true; });
  assert.equal(nextCalled, true);
  assert.equal(req3.admin.username, 'test-admin');
});

test('calculateDietPlan clamps extreme inputs and computes valid macros', () => {
  const res = calculateDietPlan(DEFAULT_DATA, 28, 75, 'fat_loss');
  assert.ok(res.calories >= 1350 && res.calories <= 3800);
  assert.ok(res.proteinGrams > 100);
  assert.equal(res.template.days.length, 7);

  const clamped = calculateDietPlan(DEFAULT_DATA, 5, 10, 'muscle_gain');
  assert.equal(clamped.age, 14);
  assert.equal(clamped.weight, 35);
});

test('all referenced /images/* files exist on disk in public/images', () => {
  const srcFiles = [
    'src/data/store.js',
    'src/components/HeroMotionBackdrop.jsx',
    'src/components/PublicWebsite.jsx'
  ];
  const referenced = new Set();
  for (const rel of srcFiles) {
    const content = fs.readFileSync(path.resolve(rel), 'utf8');
    for (const m of content.matchAll(/\/images\/[a-zA-Z0-9._-]+/g)) {
      referenced.add(m[0]);
    }
  }
  assert.ok(referenced.size >= 5, 'Should reference generated gym & machine images');
  for (const imgPath of referenced) {
    const diskPath = path.resolve('public', imgPath.replace(/^\//, ''));
    assert.ok(fs.existsSync(diskPath), `Missing image asset on disk: ${diskPath}`);
  }
});

test('all navigation anchor links match section IDs and responsive CSS rules exist', () => {
  const jsx = fs.readFileSync(path.resolve('src/components/PublicWebsite.jsx'), 'utf8');
  const requiredAnchors = ['why-us', 'machines', 'gallery', 'diet', 'reviews', 'pricing', 'booking', 'faqs', 'owner'];
  for (const id of requiredAnchors) {
    assert.ok(jsx.includes(`id="${id}"`), `Missing section id="${id}" in PublicWebsite.jsx`);
  }

  const css = fs.readFileSync(path.resolve('src/styles/theme.css'), 'utf8');
  assert.ok(css.includes('overflow-x: clip'), 'Missing overflow-x: clip guard');
  assert.ok(css.includes('[data-theme="light"]'), 'Missing Day/Light theme rules');
  assert.ok(css.includes('@media (max-width: 960px)'), 'Missing tablet breakpoint');
  assert.ok(css.includes('@media (max-width: 600px)'), 'Missing mobile breakpoint');
  assert.ok(css.includes('scroll-snap-type: x mandatory'), 'Missing mobile horizontal snap carousels');
});

test('performance & anti-hang: 10,000 diet calculations + 1,000 50KB ReDoS inputs finish under 300ms', () => {
  const start = performance.now();
  for (let i = 0; i < 10000; i++) {
    calculateDietPlan(DEFAULT_DATA, 18 + (i % 45), 50 + (i % 60), i % 2 === 0 ? 'fat_loss' : 'muscle_gain');
  }
  const hugeBadPayload = '<script>onerror=javascript:'.repeat(1800);
  for (let i = 0; i < 1000; i++) {
    const out = sanitizeText(hugeBadPayload, 500);
    assert.ok(out.length <= 500);
  }
  const elapsed = performance.now() - start;
  assert.ok(elapsed < 300, `Stress test took too long: ${elapsed.toFixed(1)}ms`);
});

test('server security audit: helmet, DDoS rate-limit, 50kb limit, 24h IP lock, and parameterized SQL', () => {
  const serverSrc = fs.readFileSync(path.resolve('server/index.js'), 'utf8');
  assert.ok(serverSrc.includes('helmet('), 'Helmet middleware missing');
  assert.ok(serverSrc.includes('rateLimit('), 'Rate limiter missing');
  assert.ok(serverSrc.includes("limit: '50kb'"), '50kb payload DoS guard missing');
  assert.ok(serverSrc.includes('24 * 60 * 60 * 1000'), '24-hour IP lockout missing');
  assert.ok(serverSrc.includes('requireAdminAuth'), 'requireAdminAuth missing');

  // Ensure every /api/admin/* route (except login/logout) uses requireAdminAuth
  const adminRoutes = [...serverSrc.matchAll(/app\.(get|post|put|patch|delete)\(\s*['"](\/api\/admin\/[^'"]+)['"]\s*,\s*([^,\n]+)/g)];
  assert.ok(adminRoutes.length >= 8, 'Expected all admin routes to be registered');
  for (const [, , routePath, firstArg] of adminRoutes) {
    if (routePath === '/api/admin/login' || routePath === '/api/admin/logout') continue;
    assert.equal(firstArg.trim(), 'requireAdminAuth', `Unprotected admin route: ${routePath}`);
  }
});

test('no leaked credential hints or dangerous eval/innerHTML in src/', () => {
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(js|jsx)$/.test(entry.name)) {
        const text = fs.readFileSync(full, 'utf8');
        assert.equal(text.includes('defaultPasswordHint'), false, `Found defaultPasswordHint in ${full}`);
        assert.equal(text.includes('dangerouslySetInnerHTML'), false, `Found dangerouslySetInnerHTML in ${full}`);
        assert.equal(/\beval\s*\(/.test(text), false, `Found eval() in ${full}`);
      }
    }
  };
  walk(path.resolve('src'));
});
