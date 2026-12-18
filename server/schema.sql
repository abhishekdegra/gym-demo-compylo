-- Compylo Gym — Hardened PostgreSQL Schema

CREATE TABLE IF NOT EXISTS admin_users (
  id SERIAL PRIMARY KEY,
  username VARCHAR(64) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  pin_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS login_attempts (
  ip_address VARCHAR(64) PRIMARY KEY,
  failed_count INTEGER NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ,
  last_attempt TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS security_audit_logs (
  id SERIAL PRIMARY KEY,
  ip_address VARCHAR(64) NOT NULL,
  event_type VARCHAR(64) NOT NULL,
  detail TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS members (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(24) NOT NULL,
  age INTEGER NOT NULL,
  weight NUMERIC(5, 1) NOT NULL,
  plan_id VARCHAR(48) NOT NULL,
  plan_name VARCHAR(120) NOT NULL,
  total_fee INTEGER NOT NULL DEFAULT 0,
  fee_paid INTEGER NOT NULL DEFAULT 0,
  join_date DATE NOT NULL,
  expiry_date DATE NOT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'Active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS attendance (
  member_id VARCHAR(64) NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  att_date DATE NOT NULL,
  status VARCHAR(16) NOT NULL CHECK (status IN ('present', 'absent')),
  PRIMARY KEY (member_id, att_date)
);

CREATE TABLE IF NOT EXISTS payments (
  id VARCHAR(64) PRIMARY KEY,
  member_id VARCHAR(64),
  member_name VARCHAR(120) NOT NULL,
  plan_name VARCHAR(120) NOT NULL,
  amount INTEGER NOT NULL CHECK (amount > 0),
  type VARCHAR(32) NOT NULL DEFAULT 'Plan Fee',
  method VARCHAR(32) NOT NULL DEFAULT 'UPI',
  note TEXT,
  pay_date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bookings (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(24) NOT NULL,
  visit_date DATE NOT NULL,
  slot VARCHAR(64) NOT NULL,
  goal VARCHAR(64) NOT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'Pending',
  created_at DATE NOT NULL DEFAULT CURRENT_DATE
);

CREATE TABLE IF NOT EXISTS site_config (
  key VARCHAR(64) PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
