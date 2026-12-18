import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, Eye, EyeOff, ArrowLeft, AlertTriangle } from 'lucide-react';
import { createAdminSession } from '../data/store';
import CompyloLogo from './CompyloLogo';

const LOCK_KEY = 'compylo_client_lock_v1';

export default function AdminLogin({ data, onSuccess, onBack }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [attempts, setAttempts] = useState(0);
  const [lockSeconds, setLockSeconds] = useState(() => {
    try {
      const until = Number(localStorage.getItem(LOCK_KEY) || 0);
      return until > Date.now() ? Math.ceil((until - Date.now()) / 1000) : 0;
    } catch {
      return 0;
    }
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (lockSeconds <= 0) return;
    const t = setInterval(() => setLockSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [lockSeconds]);

  function formatLockTime(sec) {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${h}h ${m}m ${s}s`;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (lockSeconds > 0) return;
    setError('');
    setLoading(true);

    // 1. Try hardened PostgreSQL + Express backend first
    try {
      const resp = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ username: username.trim(), password, pin })
      });
      const json = await resp.json().catch(() => ({}));

      if (resp.ok) {
        localStorage.removeItem(LOCK_KEY);
        createAdminSession(username.trim());
        setLoading(false);
        onSuccess();
        return;
      }

      if (resp.status === 429) {
        const sec = json.retryAfterSeconds || 24 * 60 * 60;
        localStorage.setItem(LOCK_KEY, String(Date.now() + sec * 1000));
        setLockSeconds(sec);
        setError(json.error || 'IP locked for 24 hours due to 5 failed attempts.');
        setLoading(false);
        return;
      }

      if (resp.status === 401 || resp.status === 400) {
        setError(json.error || 'Invalid credentials.');
        setLoading(false);
        return;
      }
    } catch {
      setLoading(false);
      setError('Authentication server is unreachable. Start the backend server (npm run server) to log in.');
      return;
    }

    setLoading(false);
    setError('Unable to verify credentials.');
  }

  return (
    <div style={{ minHeight: '100svh', display: 'grid', placeItems: 'center', padding: '1.5rem', background: 'radial-gradient(circle at top right, rgba(225,29,72,0.18), transparent 45%), #050507' }}>
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4 }}
        style={{ width: 'min(460px, 100%)', background: '#0e0e13', border: '1px solid rgba(225,29,72,0.45)', borderRadius: '18px', padding: '2rem', boxShadow: '0 30px 80px rgba(0,0,0,0.75)' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.2rem' }}>
          <button type="button" onClick={onBack} className="btn btn-outline btn-sm">
            <ArrowLeft size={14} /> Back to Site
          </button>
          <span className="eyebrow"><ShieldCheck size={13} /> 24h IP Lock Protected</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', marginBottom: '0.5rem' }}>
          <CompyloLogo size={44} />
          <div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '2.1rem', margin: 0, lineHeight: 1 }}>OWNER ADMIN PORTAL</h1>
            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.82rem' }}>Scrypt + HttpOnly JWT + 5-Attempt 24h Lockout</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.95rem', marginTop: '1.3rem' }}>
          <div className="field">
            <label htmlFor="admin-user">Admin Username</label>
            <input id="admin-user" type="text" autoComplete="username" required value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Enter admin username" />
          </div>

          <div className="field">
            <label htmlFor="admin-pass">Password</label>
            <div style={{ position: 'relative' }}>
              <input
                id="admin-pass"
                type={showPass ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                style={{ paddingRight: '2.6rem' }}
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? 'Hide password' : 'Show password'}
                style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                {showPass ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <div className="field">
            <label htmlFor="admin-pin">4-Digit Security PIN</label>
            <input
              id="admin-pin"
              type="password"
              inputMode="numeric"
              maxLength={6}
              required
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="••••"
            />
          </div>

          {error && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.7rem 0.9rem', borderRadius: '8px', background: 'rgba(225,29,72,0.14)', border: '1px solid rgba(225,29,72,0.45)', color: '#fda4af', fontSize: '0.85rem' }}>
              <AlertTriangle size={16} style={{ flexShrink: 0 }} /> <span>{error}</span>
            </div>
          )}

          <button type="submit" disabled={lockSeconds > 0 || loading} className="btn btn-red" style={{ width: '100%' }}>
            {lockSeconds > 0 ? `IP Locked (${formatLockTime(lockSeconds)})` : loading ? 'Verifying...' : 'Unlock Admin Dashboard'}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
