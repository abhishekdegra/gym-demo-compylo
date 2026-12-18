import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  Users,
  Wallet,
  CalendarCheck,
  Utensils,
  CreditCard,
  Settings,
  LogOut,
  ExternalLink,
  MessageCircle,
  RotateCcw,
  Download,
  UserPlus,
  AlertCircle,
  Menu,
  X
} from 'lucide-react';
import { addMonthsISO, clearAdminSession, resetStore, saveStore, sha256Hex, todayISO } from '../data/store';
import CompyloLogo from './CompyloLogo';

export default function AdminDashboard({ data, setData, onLogout, onBackToSite }) {
  const [tab, setTab] = useState('overview');
  const [attView, setAttView] = useState('daily'); // 'daily' | 'monthly'
  const [attDate, setAttDate] = useState(todayISO(0));
  const [reportMonth, setReportMonth] = useState(todayISO(0).slice(0, 7));
  const [reportMemberId, setReportMemberId] = useState(data.members[0]?.id || '');
  const [search, setSearch] = useState('');
  const [toast, setToast] = useState('');
  const [editGoal, setEditGoal] = useState('fat_loss');
  const [editDietDayIdx, setEditDietDayIdx] = useState(0);
  const [ledgerStatusFilter, setLedgerStatusFilter] = useState('ALL'); // 'ALL' | 'DUE' | 'ADVANCE' | 'SETTLED'
  const [mobileAdminMenu, setMobileAdminMenu] = useState(false);

  // Payment Ledger filters & form
  const [ledgerMemberFilter, setLedgerMemberFilter] = useState('ALL');
  const [ledgerTypeFilter, setLedgerTypeFilter] = useState('ALL');
  const [ledgerForm, setLedgerForm] = useState({
    memberId: data.members[0]?.id || '',
    type: 'Balance Clearance',
    amount: 1500,
    date: todayISO(0),
    method: 'UPI',
    note: ''
  });

  // Overview quick payment form
  const [payForm, setPayForm] = useState({ memberName: '', planName: '', amount: 1499, method: 'UPI' });

  // Add Member form (supports partial / advance initial payment)
  const defaultPlan = data.pricingPlans[0] || { id: 'monthly', price: 1499 };
  const [memberForm, setMemberForm] = useState({
    name: '',
    phone: '',
    age: 25,
    weight: 70,
    planId: defaultPlan.id,
    paidNow: defaultPlan.price,
    method: 'UPI'
  });

  // Security password update state
  const [newPass, setNewPass] = useState('');
  const [newPin, setNewPin] = useState('');

  function notify(msg) {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  }

  function downloadCSV(filename, headers, rows) {
    const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    notify(`Exported ${filename}`);
  }

  function updateData(next) {
    saveStore(next);
    setData(next);
  }

  const nowMonth = todayISO(0).slice(0, 7);
  const monthRev = data.earnings.filter((e) => e.date.startsWith(nowMonth)).reduce((s, e) => s + Number(e.amount || 0), 0);
  const totalRev = data.earnings.reduce((s, e) => s + Number(e.amount || 0), 0);
  const activeMembers = data.members.filter((m) => m.status !== 'Expired').length;
  const todayMap = data.attendance[todayISO(0)] || {};
  const presentToday = Object.values(todayMap).filter((v) => v === 'present').length;
  const pendingBookings = data.bookings.filter((b) => b.status === 'Pending').length;

  // Financial Ledger calculations
  const memberBalances = data.members.map((m) => {
    const totalFee = Number(m.totalFee ?? m.feePaid ?? 0);
    const paid = Number(m.feePaid ?? 0);
    const balanceDue = Math.max(0, totalFee - paid);
    const advance = Math.max(0, paid - totalFee);
    return { ...m, totalFee, paid, balanceDue, advance };
  });
  const totalBalanceDue = memberBalances.reduce((s, m) => s + m.balanceDue, 0);
  const totalAdvanceHeld = memberBalances.reduce((s, m) => s + m.advance, 0);

  // 6-month chart
  const months = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const ym = d.toISOString().slice(0, 7);
    const lbl = d.toLocaleDateString('en-US', { month: 'short' });
    const actual = data.earnings.filter((e) => e.date.startsWith(ym)).reduce((s, e) => s + Number(e.amount || 0), 0);
    const val = actual > 0 ? actual : i > 1 ? 18500 + (5 - i) * 4100 : 0;
    months.push({ lbl, val });
  }
  const maxBar = Math.max(...months.map((m) => m.val), 1000);

  function handleRecordPayment(e) {
    e.preventDefault();
    const entry = {
      id: 'e-' + Date.now(),
      date: todayISO(0),
      ...payForm,
      type: 'Plan Fee',
      note: 'Manual entry',
      amount: Number(payForm.amount)
    };
    updateData({ ...data, earnings: [entry, ...data.earnings] });
    setPayForm({ memberName: '', planName: '', amount: 1499, method: 'UPI' });
    notify('Payment recorded & earnings updated!');
  }

  function handleLedgerPayment(e) {
    e.preventDefault();
    const member = data.members.find((m) => m.id === ledgerForm.memberId);
    if (!member) return;
    const amt = Number(ledgerForm.amount || 0);
    if (amt <= 0) return;

    const entry = {
      id: 'e-' + Date.now(),
      date: ledgerForm.date || todayISO(0),
      memberId: member.id,
      memberName: member.name,
      planName: member.planName,
      amount: amt,
      type: ledgerForm.type,
      method: ledgerForm.method,
      note: ledgerForm.note.trim() || `${ledgerForm.type} recorded`
    };

    const updatedMembers = data.members.map((m) =>
      m.id === member.id ? { ...m, feePaid: Number(m.feePaid || 0) + amt } : m
    );

    updateData({ ...data, members: updatedMembers, earnings: [entry, ...data.earnings] });
    setLedgerForm({ ...ledgerForm, amount: 1000, note: '' });
    notify(`Recorded ₹${amt.toLocaleString('en-IN')} (${ledgerForm.type}) for ${member.name}`);
  }

  function handleAddMember(e) {
    e.preventDefault();
    const plan = data.pricingPlans.find((p) => p.id === memberForm.planId) || data.pricingPlans[0];
    const joinDate = todayISO(0);
    const totalFee = Number(plan.price);
    const paidNow = Number(memberForm.paidNow ?? totalFee);

    const newMember = {
      id: 'm-' + Date.now(),
      name: memberForm.name.trim(),
      phone: memberForm.phone.trim(),
      age: Number(memberForm.age),
      weight: Number(memberForm.weight),
      planId: plan.id,
      planName: plan.name,
      totalFee,
      feePaid: paidNow,
      joinDate,
      expiryDate: addMonthsISO(joinDate, plan.months || 1),
      status: 'Active'
    };

    const newEarning = {
      id: 'e-' + Date.now(),
      date: joinDate,
      memberId: newMember.id,
      memberName: newMember.name,
      planName: plan.name,
      amount: paidNow,
      type: paidNow > totalFee ? 'Advance' : 'Plan Fee',
      method: memberForm.method,
      note:
        paidNow < totalFee
          ? `₹${(totalFee - paidNow).toLocaleString('en-IN')} balance due`
          : paidNow > totalFee
          ? `Includes ₹${(paidNow - totalFee).toLocaleString('en-IN')} advance`
          : 'Full payment at joining'
    };

    updateData({ ...data, members: [newMember, ...data.members], earnings: [newEarning, ...data.earnings] });
    setMemberForm({ name: '', phone: '', age: 25, weight: 70, planId: plan.id, paidNow: plan.price, method: 'UPI' });
    notify(`Enrolled ${newMember.name} & recorded ₹${paidNow.toLocaleString('en-IN')}!`);
  }

  function markAttendance(memberId, status, targetDate = attDate) {
    const nextAtt = {
      ...data.attendance,
      [targetDate]: { ...(data.attendance[targetDate] || {}), [memberId]: status }
    };
    updateData({ ...data, attendance: nextAtt });
    notify(`Marked ${status.toUpperCase()} for ${targetDate}`);
  }

  function overallPct(memberId) {
    let total = 0, present = 0;
    for (const dayMap of Object.values(data.attendance)) {
      if (dayMap[memberId]) {
        total++;
        if (dayMap[memberId] === 'present') present++;
      }
    }
    return total ? Math.round((present / total) * 100) : 0;
  }

  function getMonthlyStats(memberId, ym) {
    const [yr, mo] = ym.split('-').map(Number);
    const daysInMonth = new Date(yr, mo, 0).getDate();
    let present = 0, absent = 0;
    const days = [];
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${ym}-${String(d).padStart(2, '0')}`;
      const status = data.attendance[iso]?.[memberId] || 'unmarked';
      if (status === 'present') present++;
      if (status === 'absent') absent++;
      days.push({ day: d, iso, status });
    }
    const marked = present + absent;
    const pct = marked ? Math.round((present / marked) * 100) : 0;
    return { present, absent, unmarked: daysInMonth - marked, pct, days };
  }

  function handleRenew(memberId) {
    const target = data.members.find((m) => m.id === memberId);
    if (!target) return;
    const renewFee = Number(target.totalFee || target.feePaid || 1499);
    const updatedMembers = data.members.map((m) =>
      m.id === memberId
        ? { ...m, status: 'Active', totalFee: Number(m.totalFee || renewFee) + renewFee, feePaid: Number(m.feePaid || 0) + renewFee, expiryDate: addMonthsISO(todayISO(0), 1) }
        : m
    );
    const earning = {
      id: 'e-' + Date.now(),
      date: todayISO(0),
      memberId: target.id,
      memberName: target.name,
      planName: `${target.planName} (Renewal)`,
      amount: renewFee,
      type: 'Plan Fee',
      method: 'UPI',
      note: 'Membership renewal'
    };
    updateData({ ...data, members: updatedMembers, earnings: [earning, ...data.earnings] });
    notify('Membership renewed!');
  }

  function handleRemoveMember(memberId) {
    updateData({ ...data, members: data.members.filter((m) => m.id !== memberId) });
    notify('Member removed.');
  }

  function updateBookingStatus(bookingId, status) {
    updateData({
      ...data,
      bookings: data.bookings.map((b) => (b.id === bookingId ? { ...b, status } : b))
    });
    notify(`Booking marked as ${status}`);
  }

  async function handleSecurityUpdate(e) {
    e.preventDefault();
    const nextAuth = { ...data.auth };
    if (newPass.trim()) {
      nextAuth.passHash = await sha256Hex(newPass.trim());
    }
    if (newPin.trim()) {
      nextAuth.pinHash = await sha256Hex(newPin.trim());
    }
    updateData({ ...data, auth: nextAuth });
    setNewPass('');
    setNewPin('');
    notify('Admin password / PIN updated securely (SHA-256)!');
  }

  const navItems = [
    { id: 'overview', label: 'Earnings & Overview', icon: LayoutDashboard },
    { id: 'members', label: 'Members & Attendance', icon: Users },
    { id: 'payments', label: 'Payments & Ledger', icon: Wallet },
    { id: 'bookings', label: 'Visit Bookings', icon: CalendarCheck },
    { id: 'diet', label: 'Diet Plans Editor', icon: Utensils },
    { id: 'pricing', label: 'Pricing Plans', icon: CreditCard },
    { id: 'settings', label: 'Settings & Security', icon: Settings }
  ];

  const filteredMembers = memberBalances.filter(
    (m) => m.name.toLowerCase().includes(search.toLowerCase()) || m.phone.includes(search)
  );
  const attDayMap = data.attendance[attDate] || {};
  const currentDietPlan = data.dietPlans[editGoal];

  const selectedReportMember = data.members.find((m) => m.id === reportMemberId) || data.members[0];
  const selectedMemberMonthly = selectedReportMember ? getMonthlyStats(selectedReportMember.id, reportMonth) : null;

  const filteredLedgerMembers = memberBalances.filter((m) => {
    if (ledgerStatusFilter === 'DUE') return m.balanceDue > 0;
    if (ledgerStatusFilter === 'ADVANCE') return m.advance > 0;
    if (ledgerStatusFilter === 'SETTLED') return m.balanceDue === 0 && m.advance === 0;
    return true;
  });
  const selectedLedgerMember = memberBalances.find((m) => m.id === ledgerForm.memberId) || memberBalances[0];

  const filteredLedgerHistory = data.earnings.filter((e) => {
    const matchMember = ledgerMemberFilter === 'ALL' || e.memberId === ledgerMemberFilter || e.memberName === ledgerMemberFilter;
    const matchType = ledgerTypeFilter === 'ALL' || (e.type || 'Plan Fee') === ledgerTypeFilter;
    return matchMember && matchType;
  });

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div>
          <div style={{ paddingBottom: '1.1rem', borderBottom: '1px solid var(--border)', marginBottom: '1rem' }}>
            <CompyloLogo size={36} showText title="COMPYLO ADMIN" subtitle="● Encrypted Session" />
          </div>

          <nav style={{ display: 'grid', gap: '0.35rem' }}>
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`side-tab ${tab === item.id ? 'active' : ''}`}
                >
                  <Icon size={17} /> {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div style={{ display: 'grid', gap: '0.5rem', marginTop: '1.5rem' }}>
          <button type="button" onClick={onBackToSite} className="btn btn-white btn-sm">
            <ExternalLink size={14} /> View Live Website
          </button>
          <button
            type="button"
            onClick={() => {
              const fresh = resetStore();
              setData(fresh);
              notify('Demo data reset to defaults.');
            }}
            className="btn btn-outline btn-sm"
          >
            <RotateCcw size={14} /> Reset Demo Data
          </button>
          <button
            type="button"
            onClick={() => {
              clearAdminSession();
              onLogout();
            }}
            className="btn btn-red btn-sm"
          >
            <LogOut size={14} /> Lock &amp; Logout
          </button>
        </div>
      </aside>

      {/* Mobile Sticky Admin Topbar + Horizontal Pill Nav */}
      <div className="admin-mobile-header">
        <div className="admin-mobile-bar">
          <CompyloLogo size={30} showText title="COMPYLO ADMIN" />
          <button
            type="button"
            onClick={() => setMobileAdminMenu((v) => !v)}
            className="mobile-menu-toggle"
            style={{ display: 'inline-flex' }}
            aria-label={mobileAdminMenu ? 'Close admin menu' : 'Open admin menu'}
          >
            {mobileAdminMenu ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>

        {mobileAdminMenu && (
          <div className="admin-mobile-drawer">
            <button type="button" onClick={() => { setMobileAdminMenu(false); onBackToSite(); }} className="btn btn-white btn-sm">
              <ExternalLink size={14} /> View Live Website
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileAdminMenu(false);
                const fresh = resetStore();
                setData(fresh);
                notify('Demo data reset to defaults.');
              }}
              className="btn btn-outline btn-sm"
            >
              <RotateCcw size={14} /> Reset Demo Data
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileAdminMenu(false);
                clearAdminSession();
                onLogout();
              }}
              className="btn btn-red btn-sm"
            >
              <LogOut size={14} /> Lock &amp; Logout
            </button>
          </div>
        )}

        <div className="admin-mobile-tabs" role="tablist" aria-label="Admin sections">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`admin-mob-pill ${tab === item.id ? 'active' : ''}`}
              >
                <Icon size={14} /> {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <main className="admin-main">
        <div className="admin-page-head">
          <div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.7rem, 4vw, 2.2rem)', margin: 0, letterSpacing: '0.03em' }}>
              {navItems.find((n) => n.id === tab)?.label}
            </h1>
            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.85rem' }}>All edits sync live to the public website.</p>
          </div>
          <div className="admin-quick-actions">
            <button type="button" onClick={() => { setTab('members'); setAttView('daily'); }} className="btn btn-outline btn-sm">
              <UserPlus size={14} /> + Attendance
            </button>
            <button type="button" onClick={() => setTab('payments')} className="btn btn-red btn-sm">
              <Wallet size={14} /> + Collect Fee
            </button>
            {pendingBookings > 0 && (
              <button type="button" onClick={() => setTab('bookings')} className="btn btn-white btn-sm">
                <CalendarCheck size={14} /> {pendingBookings} Visit{pendingBookings > 1 ? 's' : ''}
              </button>
            )}
          </div>
        </div>

        {/* 1. OVERVIEW & EARNINGS */}
        {tab === 'overview' && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <div className="admin-kpi-grid">
              <div className="admin-panel" style={{ marginBottom: 0 }}>
                <small style={{ color: 'var(--text-muted)', fontWeight: 700 }}>THIS MONTH EARNINGS</small>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.3rem', color: 'var(--red-bright)' }}>₹{monthRev.toLocaleString('en-IN')}</div>
                <small style={{ color: 'var(--text-muted)' }}>Total collected: ₹{totalRev.toLocaleString('en-IN')}</small>
              </div>
              <div className="admin-panel" style={{ marginBottom: 0 }}>
                <small style={{ color: 'var(--text-muted)', fontWeight: 700 }}>BALANCE DUE</small>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.3rem', color: '#f59e0b' }}>₹{totalBalanceDue.toLocaleString('en-IN')}</div>
                <small style={{ color: 'var(--text-muted)' }}>Advance held: ₹{totalAdvanceHeld.toLocaleString('en-IN')}</small>
              </div>
              <div className="admin-panel" style={{ marginBottom: 0 }}>
                <small style={{ color: 'var(--text-muted)', fontWeight: 700 }}>ACTIVE MEMBERS</small>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.3rem' }}>{activeMembers} / {data.members.length}</div>
                <small style={{ color: 'var(--text-muted)' }}>Today present: {presentToday}</small>
              </div>
              <div className="admin-panel" style={{ marginBottom: 0 }}>
                <small style={{ color: 'var(--text-muted)', fontWeight: 700 }}>PENDING VISITS</small>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.3rem', color: '#25d366' }}>{pendingBookings}</div>
                <small style={{ color: 'var(--text-muted)' }}>{data.bookings.length} total inquiries</small>
              </div>
            </div>

            <div className="admin-radar-grid">
              <div className="admin-panel" style={{ marginBottom: 0 }}>
                <h2 style={{ margin: '0 0 0.85rem', fontSize: '1.08rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <AlertCircle size={17} color="#f59e0b" /> Pending Balance Radar
                </h2>
                {memberBalances.filter((m) => m.balanceDue > 0).length === 0 ? (
                  <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.88rem' }}>All members are settled! Zero pending dues.</p>
                ) : (
                  <div style={{ display: 'grid', gap: '0.6rem' }}>
                    {memberBalances.filter((m) => m.balanceDue > 0).map((m) => (
                      <div key={m.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 0.75rem', borderRadius: '8px', background: '#09090d', border: '1px solid var(--border)' }}>
                        <div>
                          <strong style={{ fontSize: '0.9rem' }}>{m.name}</strong>
                          <div style={{ fontSize: '0.78rem', color: '#fbbf24' }}>Balance Due: ₹{m.balanceDue.toLocaleString('en-IN')}</div>
                        </div>
                        <div style={{ display: 'flex', gap: '0.35rem' }}>
                          <button
                            type="button"
                            onClick={() => {
                              setLedgerForm({ ...ledgerForm, memberId: m.id, type: 'Balance Clearance', amount: m.balanceDue, note: 'Clearing pending balance' });
                              setTab('payments');
                            }}
                            className="btn btn-red btn-sm"
                          >
                            Collect
                          </button>
                          <a
                            className="btn btn-whatsapp btn-sm"
                            target="_blank"
                            rel="noopener noreferrer"
                            href={`https://wa.me/91${m.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Hi ${m.name}, friendly reminder from ${data.settings.gymName}: your pending balance is ₹${m.balanceDue}.`)}`}
                          >
                            <MessageCircle size={13} />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="admin-panel" style={{ marginBottom: 0 }}>
                <h2 style={{ margin: '0 0 0.85rem', fontSize: '1.08rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <CalendarCheck size={17} color="#e11d48" /> Expiring / Expired Plans
                </h2>
                {data.members.filter((m) => m.status !== 'Active').length === 0 ? (
                  <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.88rem' }}>All memberships are currently Active.</p>
                ) : (
                  <div style={{ display: 'grid', gap: '0.6rem' }}>
                    {data.members.filter((m) => m.status !== 'Active').map((m) => (
                      <div key={m.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 0.75rem', borderRadius: '8px', background: '#09090d', border: '1px solid var(--border)' }}>
                        <div>
                          <strong style={{ fontSize: '0.9rem' }}>{m.name}</strong>
                          <div style={{ fontSize: '0.78rem', color: m.status === 'Expired' ? '#fb7185' : '#fbbf24' }}>{m.status} • Exp: {m.expiryDate}</div>
                        </div>
                        <button type="button" onClick={() => handleRenew(m.id)} className="btn btn-outline btn-sm">Renew</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="admin-panel">
              <h2 style={{ margin: '0 0 1rem', fontSize: '1.15rem' }}>6-Month Revenue Trend</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '0.8rem', alignItems: 'end', height: '190px' }}>
                {months.map((m) => (
                  <div key={m.lbl} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.35rem', height: '100%', justifyContent: 'flex-end' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#fff' }}>₹{Math.round(m.val / 1000)}k</span>
                    <motion.div
                      initial={{ height: 0 }}
                      animate={{ height: `${Math.max(8, Math.round((m.val / maxBar) * 130))}px` }}
                      transition={{ duration: 0.5 }}
                      style={{ width: '100%', maxWidth: '48px', borderRadius: '6px 6px 2px 2px', background: 'linear-gradient(180deg, #ff2e55, #9f1239)' }}
                    />
                    <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{m.lbl}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="admin-panel">
              <h2 style={{ margin: '0 0 1rem', fontSize: '1.15rem' }}>Quick Manual Payment</h2>
              <form onSubmit={handleRecordPayment} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '0.85rem', alignItems: 'end' }}>
                <div className="field"><label>Member Name</label><input required value={payForm.memberName} onChange={(e) => setPayForm({ ...payForm, memberName: e.target.value })} placeholder="e.g. Aarav Sharma" /></div>
                <div className="field"><label>Plan / Note</label><input required value={payForm.planName} onChange={(e) => setPayForm({ ...payForm, planName: e.target.value })} placeholder="Pro Transformation" /></div>
                <div className="field"><label>Amount (₹)</label><input type="number" required value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} /></div>
                <div className="field"><label>Method</label><select value={payForm.method} onChange={(e) => setPayForm({ ...payForm, method: e.target.value })}><option>UPI</option><option>Card</option><option>Cash</option><option>Bank Transfer</option></select></div>
                <button type="submit" className="btn btn-red">+ Add Payment</button>
              </form>
            </div>

            <div className="admin-panel">
              <h2 style={{ margin: '0 0 1rem', fontSize: '1.15rem' }}>Recent Transactions</h2>
              <div className="table-wrapper">
                <table>
                  <thead><tr><th>Date</th><th>Member</th><th>Type</th><th>Method</th><th>Amount</th></tr></thead>
                  <tbody>
                    {data.earnings.slice(0, 8).map((e) => (
                      <tr key={e.id}>
                        <td>{e.date}</td>
                        <th>{e.memberName}</th>
                        <td>{e.type || 'Plan Fee'}</td>
                        <td>{e.method}</td>
                        <td style={{ color: 'var(--red-bright)', fontWeight: 700 }}>₹{Number(e.amount).toLocaleString('en-IN')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {/* 2. MEMBERS & ATTENDANCE (DAILY + MONTHLY REPORT) */}
        {tab === 'members' && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <div className="admin-panel">
              <h2 style={{ margin: '0 0 1rem', fontSize: '1.15rem' }}>Enroll New Member</h2>
              <form onSubmit={handleAddMember} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(155px, 1fr))', gap: '0.85rem', alignItems: 'end' }}>
                <div className="field"><label>Full Name</label><input required value={memberForm.name} onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })} placeholder="Rohan Kumar" /></div>
                <div className="field"><label>Phone</label><input required value={memberForm.phone} onChange={(e) => setMemberForm({ ...memberForm, phone: e.target.value })} placeholder="9876543210" /></div>
                <div className="field"><label>Age</label><input type="number" required value={memberForm.age} onChange={(e) => setMemberForm({ ...memberForm, age: e.target.value })} /></div>
                <div className="field"><label>Weight (kg)</label><input type="number" required value={memberForm.weight} onChange={(e) => setMemberForm({ ...memberForm, weight: e.target.value })} /></div>
                <div className="field">
                  <label>Plan</label>
                  <select
                    value={memberForm.planId}
                    onChange={(e) => {
                      const p = data.pricingPlans.find((item) => item.id === e.target.value);
                      setMemberForm({ ...memberForm, planId: e.target.value, paidNow: p ? p.price : memberForm.paidNow });
                    }}
                  >
                    {data.pricingPlans.map((p) => <option key={p.id} value={p.id}>{p.name} (₹{p.price})</option>)}
                  </select>
                </div>
                <div className="field"><label>Paid Now (₹)</label><input type="number" min="0" required value={memberForm.paidNow} onChange={(e) => setMemberForm({ ...memberForm, paidNow: e.target.value })} /></div>
                <div className="field"><label>Method</label><select value={memberForm.method} onChange={(e) => setMemberForm({ ...memberForm, method: e.target.value })}><option>UPI</option><option>Card</option><option>Cash</option></select></div>
                <button type="submit" className="btn btn-red">+ Enroll Member</button>
              </form>
            </div>

            <div className="admin-panel">
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1.1rem' }}>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button type="button" onClick={() => setAttView('daily')} className={`btn btn-sm ${attView === 'daily' ? 'btn-red' : 'btn-outline'}`}>Daily Attendance</button>
                  <button type="button" onClick={() => setAttView('monthly')} className={`btn btn-sm ${attView === 'monthly' ? 'btn-red' : 'btn-outline'}`}>Monthly Attendance Report</button>
                </div>

                {attView === 'daily' ? (
                  <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <div className="field"><label>Date</label><input type="date" value={attDate} onChange={(e) => setAttDate(e.target.value)} /></div>
                    <div className="field"><label>Search</label><input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name or phone..." /></div>
                  </div>
                ) : (
                  <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'end' }}>
                    <div className="field"><label>Select Month</label><input type="month" value={reportMonth} onChange={(e) => setReportMonth(e.target.value)} /></div>
                    <div className="field">
                      <label>Member Calendar</label>
                      <select value={reportMemberId} onChange={(e) => setReportMemberId(e.target.value)}>
                        {data.members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        downloadCSV(
                          `attendance-${reportMonth}.csv`,
                          ['Member', 'Join Date', 'Present', 'Absent', 'Unmarked', 'Attendance %'],
                          data.members.map((m) => {
                            const st = getMonthlyStats(m.id, reportMonth);
                            return [m.name, m.joinDate, st.present, st.absent, st.unmarked, `${st.pct}%`];
                          })
                        )
                      }
                      className="btn btn-outline btn-sm"
                    >
                      <Download size={14} /> Export CSV
                    </button>
                  </div>
                )}
              </div>

              {attView === 'daily' ? (
                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr><th>Member &amp; Join Date</th><th>Phone</th><th>Plan &amp; Fee Status</th><th>Status</th><th>Attendance ({attDate})</th><th>Overall %</th><th>Actions</th></tr>
                    </thead>
                    <tbody>
                      {filteredMembers.map((m) => {
                        const st = attDayMap[m.id] || '';
                        return (
                          <tr key={m.id}>
                            <th>{m.name}<br /><small style={{ color: 'var(--text-muted)', fontWeight: 400 }}>Joined: {m.joinDate}</small></th>
                            <td>{m.phone}</td>
                            <td>
                              {m.planName}<br />
                              <small style={{ color: m.balanceDue > 0 ? '#f59e0b' : m.advance > 0 ? '#25d366' : 'var(--text-muted)' }}>
                                {m.balanceDue > 0 ? `Due: ₹${m.balanceDue}` : m.advance > 0 ? `Advance: ₹${m.advance}` : `Paid: ₹${m.paid}`}
                              </small>
                            </td>
                            <td><span className="eyebrow">{m.status}</span></td>
                            <td>
                              <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                                <button type="button" onClick={() => markAttendance(m.id, 'present')} className={`btn btn-sm ${st === 'present' ? 'btn-whatsapp' : 'btn-outline'}`}>Present</button>
                                <button type="button" onClick={() => markAttendance(m.id, 'absent')} className={`btn btn-sm ${st === 'absent' ? 'btn-red' : 'btn-outline'}`}>Absent</button>
                              </div>
                            </td>
                            <td><strong>{overallPct(m.id)}%</strong></td>
                            <td>
                              <div style={{ display: 'flex', gap: '0.4rem' }}>
                                <button type="button" onClick={() => handleRenew(m.id)} className="btn btn-outline btn-sm">Renew</button>
                                <button type="button" onClick={() => handleRemoveMember(m.id)} className="btn btn-red btn-sm">Remove</button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div style={{ display: 'grid', gap: '1.25rem' }}>
                  {selectedReportMember && selectedMemberMonthly && (
                    <div style={{ padding: '1.1rem', borderRadius: '10px', background: '#09090d', border: '1px solid var(--border)' }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '0.9rem' }}>
                        <div>
                          <strong style={{ fontSize: '1.08rem' }}>{selectedReportMember.name} — {reportMonth} Attendance Calendar</strong>
                          <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                            Joined: {selectedReportMember.joinDate} • Present: <strong style={{ color: '#25d366' }}>{selectedMemberMonthly.present}</strong> • Absent: <strong style={{ color: '#ff2e55' }}>{selectedMemberMonthly.absent}</strong> • Rate: <strong>{selectedMemberMonthly.pct}%</strong> (Click any date to toggle)
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(46px, 1fr))', gap: '0.4rem' }}>
                        {selectedMemberMonthly.days.map((d) => {
                          const bg = d.status === 'present' ? 'rgba(37,211,102,0.22)' : d.status === 'absent' ? 'rgba(225,29,72,0.25)' : 'rgba(255,255,255,0.04)';
                          const border = d.status === 'present' ? '#25d366' : d.status === 'absent' ? '#e11d48' : 'var(--border)';
                          const tag = d.status === 'present' ? 'P' : d.status === 'absent' ? 'A' : '-';
                          return (
                            <button
                              key={d.iso}
                              type="button"
                              onClick={() => markAttendance(selectedReportMember.id, d.status === 'present' ? 'absent' : 'present', d.iso)}
                              title={`${d.iso}: ${d.status} (click to toggle)`}
                              style={{ padding: '0.45rem 0.25rem', borderRadius: '6px', background: bg, border: `1px solid ${border}`, color: '#fff', cursor: 'pointer', fontSize: '0.76rem', textAlign: 'center' }}
                            >
                              <div style={{ fontWeight: 700 }}>{d.day}</div>
                              <div style={{ fontSize: '0.7rem', opacity: 0.9 }}>{tag}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="table-wrapper">
                    <table>
                      <thead>
                        <tr><th>Member</th><th>Join Date</th><th>Present ({reportMonth})</th><th>Absent</th><th>Unmarked</th><th>Monthly %</th><th>Action</th></tr>
                      </thead>
                      <tbody>
                        {data.members.map((m) => {
                          const st = getMonthlyStats(m.id, reportMonth);
                          return (
                            <tr key={m.id}>
                              <th>{m.name}</th>
                              <td>{m.joinDate}</td>
                              <td style={{ color: '#25d366', fontWeight: 700 }}>{st.present}</td>
                              <td style={{ color: '#ff2e55', fontWeight: 700 }}>{st.absent}</td>
                              <td style={{ color: 'var(--text-muted)' }}>{st.unmarked}</td>
                              <td><strong>{st.pct}%</strong></td>
                              <td><button type="button" onClick={() => setReportMemberId(m.id)} className="btn btn-outline btn-sm">View Calendar</button></td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* 3. DEDICATED PAYMENTS & LEDGER SECTION */}
        {tab === 'payments' && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <div className="admin-kpi-grid">
              <div className="admin-panel" style={{ marginBottom: 0 }}>
                <small style={{ color: 'var(--text-muted)', fontWeight: 700 }}>TOTAL COLLECTED</small>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.2rem', color: '#25d366' }}>₹{totalRev.toLocaleString('en-IN')}</div>
              </div>
              <div className="admin-panel" style={{ marginBottom: 0 }}>
                <small style={{ color: 'var(--text-muted)', fontWeight: 700 }}>TOTAL BALANCE DUE</small>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.2rem', color: '#f59e0b' }}>₹{totalBalanceDue.toLocaleString('en-IN')}</div>
              </div>
              <div className="admin-panel" style={{ marginBottom: 0 }}>
                <small style={{ color: 'var(--text-muted)', fontWeight: 700 }}>TOTAL ADVANCE HELD</small>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.2rem', color: 'var(--red-bright)' }}>₹{totalAdvanceHeld.toLocaleString('en-IN')}</div>
              </div>
              <div className="admin-panel" style={{ marginBottom: 0 }}>
                <small style={{ color: 'var(--text-muted)', fontWeight: 700 }}>SETTLED MEMBERS</small>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.2rem' }}>{memberBalances.filter((m) => m.balanceDue === 0).length} / {memberBalances.length}</div>
              </div>
            </div>

            <div className="admin-panel">
              <h2 style={{ margin: '0 0 0.75rem', fontSize: '1.15rem' }}>Record Member Payment / Balance / Advance</h2>
              {selectedLedgerMember && (
                <div style={{ marginBottom: '1rem', padding: '0.75rem 1rem', borderRadius: '8px', background: '#09090d', border: '1px solid var(--border)', display: 'flex', flexWrap: 'wrap', gap: '1.2rem', fontSize: '0.86rem' }}>
                  <span>Selected: <strong>{selectedLedgerMember.name}</strong></span>
                  <span>Plan Fee: <strong>₹{selectedLedgerMember.totalFee.toLocaleString('en-IN')}</strong></span>
                  <span style={{ color: '#25d366' }}>Paid: <strong>₹{selectedLedgerMember.paid.toLocaleString('en-IN')}</strong></span>
                  <span style={{ color: selectedLedgerMember.balanceDue > 0 ? '#f59e0b' : 'var(--text-muted)' }}>Balance Due: <strong>₹{selectedLedgerMember.balanceDue.toLocaleString('en-IN')}</strong></span>
                  <span style={{ color: selectedLedgerMember.advance > 0 ? '#38bdf8' : 'var(--text-muted)' }}>Advance: <strong>₹{selectedLedgerMember.advance.toLocaleString('en-IN')}</strong></span>
                </div>
              )}
              <form onSubmit={handleLedgerPayment} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.9rem', alignItems: 'end' }}>
                <div className="field">
                  <label>Member</label>
                  <select value={ledgerForm.memberId} onChange={(e) => setLedgerForm({ ...ledgerForm, memberId: e.target.value })}>
                    {data.members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label>Payment Type</label>
                  <select value={ledgerForm.type} onChange={(e) => setLedgerForm({ ...ledgerForm, type: e.target.value })}>
                    <option>Balance Clearance</option>
                    <option>Advance</option>
                    <option>Plan Fee</option>
                  </select>
                </div>
                <div className="field"><label>Amount (₹)</label><input type="number" min="1" required value={ledgerForm.amount} onChange={(e) => setLedgerForm({ ...ledgerForm, amount: e.target.value })} /></div>
                <div className="field"><label>Payment Date</label><input type="date" required value={ledgerForm.date} onChange={(e) => setLedgerForm({ ...ledgerForm, date: e.target.value })} /></div>
                <div className="field"><label>Method</label><select value={ledgerForm.method} onChange={(e) => setLedgerForm({ ...ledgerForm, method: e.target.value })}><option>UPI</option><option>Card</option><option>Cash</option><option>Bank Transfer</option></select></div>
                <div className="field"><label>Note</label><input value={ledgerForm.note} onChange={(e) => setLedgerForm({ ...ledgerForm, note: e.target.value })} placeholder="e.g. Oct balance / advance" /></div>
                <div style={{ gridColumn: '1 / -1' }}>
                  <button type="submit" className="btn btn-red">+ Save Payment</button>
                </div>
              </form>
            </div>

            <div className="admin-panel">
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '0.85rem', marginBottom: '1rem' }}>
                <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Member-Wise Fee Ledger (Join Date, Paid, Due &amp; Advance)</h2>
                <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                  {[
                    { k: 'ALL', l: 'All' },
                    { k: 'DUE', l: 'Has Balance Due' },
                    { k: 'ADVANCE', l: 'Has Advance' },
                    { k: 'SETTLED', l: 'Settled' }
                  ].map((f) => (
                    <button key={f.k} type="button" onClick={() => setLedgerStatusFilter(f.k)} className={`btn btn-sm ${ledgerStatusFilter === f.k ? 'btn-red' : 'btn-outline'}`}>
                      {f.l}
                    </button>
                  ))}
                </div>
              </div>
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr><th>Member</th><th>Join Date</th><th>Plan &amp; Total Fee</th><th>Paid So Far</th><th>Balance Due</th><th>Advance</th><th>Status</th><th>Actions</th></tr>
                  </thead>
                  <tbody>
                    {filteredLedgerMembers.map((m) => (
                      <tr key={m.id}>
                        <th>{m.name}</th>
                        <td>{m.joinDate}</td>
                        <td>{m.planName} (₹{m.totalFee.toLocaleString('en-IN')})</td>
                        <td style={{ color: '#25d366', fontWeight: 700 }}>₹{m.paid.toLocaleString('en-IN')}</td>
                        <td style={{ color: m.balanceDue > 0 ? '#f59e0b' : 'var(--text-muted)', fontWeight: 700 }}>₹{m.balanceDue.toLocaleString('en-IN')}</td>
                        <td style={{ color: m.advance > 0 ? '#38bdf8' : 'var(--text-muted)', fontWeight: 700 }}>₹{m.advance.toLocaleString('en-IN')}</td>
                        <td>
                          {m.balanceDue > 0 ? (
                            <span style={{ padding: '0.24rem 0.65rem', borderRadius: '4px', fontSize: '0.74rem', fontWeight: 800, background: 'rgba(245,158,11,0.16)', color: '#fbbf24' }}>DUE ₹{m.balanceDue}</span>
                          ) : m.advance > 0 ? (
                            <span style={{ padding: '0.24rem 0.65rem', borderRadius: '4px', fontSize: '0.74rem', fontWeight: 800, background: 'rgba(56,189,248,0.16)', color: '#38bdf8' }}>ADVANCE ₹{m.advance}</span>
                          ) : (
                            <span style={{ padding: '0.24rem 0.65rem', borderRadius: '4px', fontSize: '0.74rem', fontWeight: 800, background: 'rgba(37,211,102,0.16)', color: '#4ade80' }}>SETTLED</span>
                          )}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.4rem' }}>
                            {m.balanceDue > 0 && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setLedgerForm({ ...ledgerForm, memberId: m.id, type: 'Balance Clearance', amount: m.balanceDue, note: 'Clearing pending balance' })}
                                  className="btn btn-outline btn-sm"
                                >
                                  Pay Balance
                                </button>
                                <a
                                  className="btn btn-whatsapp btn-sm"
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  href={`https://wa.me/91${m.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Hi ${m.name}, friendly reminder from ${data.settings.gymName}: your pending membership balance is ₹${m.balanceDue}.`)}`}
                                >
                                  <MessageCircle size={13} /> Remind
                                </a>
                              </>
                            )}
                            <button type="button" onClick={() => setLedgerMemberFilter(m.id)} className="btn btn-outline btn-sm">Logs</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="admin-panel">
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                <h2 style={{ margin: 0, fontSize: '1.15rem' }}>Detailed Payment History (Date &amp; Amount Log)</h2>
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'end' }}>
                  <div className="field">
                    <label>Member</label>
                    <select value={ledgerMemberFilter} onChange={(e) => setLedgerMemberFilter(e.target.value)}>
                      <option value="ALL">All Members</option>
                      {data.members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                    </select>
                  </div>
                  <div className="field">
                    <label>Type</label>
                    <select value={ledgerTypeFilter} onChange={(e) => setLedgerTypeFilter(e.target.value)}>
                      <option value="ALL">All Types</option>
                      <option value="Plan Fee">Plan Fee</option>
                      <option value="Balance Clearance">Balance Clearance</option>
                      <option value="Advance">Advance</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      downloadCSV(
                        `compylo-payments-${todayISO(0)}.csv`,
                        ['Date', 'Member', 'Type', 'Method', 'Amount (INR)', 'Note'],
                        filteredLedgerHistory.map((e) => [e.date, e.memberName, e.type || 'Plan Fee', e.method, e.amount, e.note || e.planName])
                      )
                    }
                    className="btn btn-outline btn-sm"
                  >
                    <Download size={14} /> Export CSV
                  </button>
                </div>
              </div>
              <div className="table-wrapper">
                <table>
                  <thead><tr><th>Payment Date</th><th>Member</th><th>Type</th><th>Method</th><th>Amount</th><th>Note</th></tr></thead>
                  <tbody>
                    {filteredLedgerHistory.map((e) => (
                      <tr key={e.id}>
                        <td>{e.date}</td>
                        <th>{e.memberName}</th>
                        <td><span className="eyebrow">{e.type || 'Plan Fee'}</span></td>
                        <td>{e.method}</td>
                        <td style={{ color: '#25d366', fontWeight: 700 }}>₹{Number(e.amount).toLocaleString('en-IN')}</td>
                        <td style={{ color: 'var(--text-muted)' }}>{e.note || e.planName}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        )}

        {/* 4. VISIT BOOKINGS */}
        {tab === 'bookings' && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="admin-panel">
            <h2 style={{ margin: '0 0 1rem', fontSize: '1.15rem' }}>Website Visit Bookings</h2>
            <div className="table-wrapper">
              <table>
                <thead><tr><th>Visitor</th><th>Phone</th><th>Date &amp; Slot</th><th>Goal</th><th>Status</th><th>WhatsApp</th></tr></thead>
                <tbody>
                  {data.bookings.map((b) => (
                    <tr key={b.id}>
                      <th>{b.name}</th>
                      <td>{b.phone}</td>
                      <td>{b.date}<br /><small style={{ color: 'var(--text-muted)' }}>{b.slot}</small></td>
                      <td>{b.goal}</td>
                      <td>
                        <select value={b.status} onChange={(e) => updateBookingStatus(b.id, e.target.value)} style={{ padding: '0.35rem 0.6rem', borderRadius: '6px', background: '#07070a', color: '#fff', border: '1px solid var(--border)' }}>
                          <option>Pending</option>
                          <option>Confirmed</option>
                          <option>Visited</option>
                        </select>
                      </td>
                      <td>
                        <a className="btn btn-whatsapp btn-sm" target="_blank" rel="noopener noreferrer" href={`https://wa.me/91${b.phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Hi ${b.name}, thanks for booking a free visit at ${data.settings.gymName} on ${b.date} (${b.slot})!`)}`}>
                          <MessageCircle size={14} /> Reply
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {/* 5. DIET PLANS EDITOR (CLEAN AGE/WEIGHT + DAY-BY-DAY FORM) */}
        {tab === 'diet' && currentDietPlan && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <div className="admin-panel">
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.2rem' }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: '1.2rem' }}>Diet Goal &amp; Age/Weight Formula Rules</h2>
                  <p style={{ margin: '0.2rem 0 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>Tune how calories &amp; protein scale automatically with visitor Age and Weight.</p>
                </div>
                <div className="field" style={{ minWidth: '250px' }}>
                  <label>Select Goal Plan</label>
                  <select value={editGoal} onChange={(e) => { setEditGoal(e.target.value); setEditDietDayIdx(0); }}>
                    <option value="fat_loss">Fat Loss &amp; Lean Cut</option>
                    <option value="muscle_gain">Clean Hypertrophy &amp; Muscle Gain</option>
                    <option value="maintenance">Athletic Maintenance</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))', gap: '0.9rem' }}>
                <div className="field">
                  <label>Plan Title</label>
                  <input value={currentDietPlan.title} onChange={(e) => updateData({ ...data, dietPlans: { ...data.dietPlans, [editGoal]: { ...currentDietPlan, title: e.target.value } } })} />
                </div>
                <div className="field">
                  <label>Protein (g per kg weight)</label>
                  <input type="number" step="0.1" value={currentDietPlan.proteinPerKg} onChange={(e) => updateData({ ...data, dietPlans: { ...data.dietPlans, [editGoal]: { ...currentDietPlan, proteinPerKg: Number(e.target.value) } } })} />
                </div>
                <div className="field">
                  <label>Base kcal per kg weight</label>
                  <input type="number" value={currentDietPlan.kcalPerKg ?? 28} onChange={(e) => updateData({ ...data, dietPlans: { ...data.dietPlans, [editGoal]: { ...currentDietPlan, kcalPerKg: Number(e.target.value) } } })} />
                </div>
                <div className="field">
                  <label>Goal Calorie Offset (+/- kcal)</label>
                  <input type="number" step="50" value={currentDietPlan.goalCalorieOffset ?? 0} onChange={(e) => updateData({ ...data, dietPlans: { ...data.dietPlans, [editGoal]: { ...currentDietPlan, goalCalorieOffset: Number(e.target.value) } } })} />
                </div>
                <div className="field">
                  <label>Age &lt; 25 Multiplier</label>
                  <input type="number" step="0.01" value={currentDietPlan.youngAgeFactor ?? 1.05} onChange={(e) => updateData({ ...data, dietPlans: { ...data.dietPlans, [editGoal]: { ...currentDietPlan, youngAgeFactor: Number(e.target.value) } } })} />
                </div>
                <div className="field">
                  <label>Age 40+ Multiplier</label>
                  <input type="number" step="0.01" value={currentDietPlan.seniorAgeFactor ?? 0.92} onChange={(e) => updateData({ ...data, dietPlans: { ...data.dietPlans, [editGoal]: { ...currentDietPlan, seniorAgeFactor: Number(e.target.value) } } })} />
                </div>
              </div>
            </div>

            <div className="admin-panel">
              <h2 style={{ margin: '0 0 0.85rem', fontSize: '1.15rem' }}>Edit Weekly Meals (1 Day at a Time)</h2>
              <div className="day-tabs" style={{ marginBottom: '1.25rem' }}>
                {currentDietPlan.days.map((d, idx) => (
                  <button
                    key={d.day}
                    type="button"
                    onClick={() => setEditDietDayIdx(idx)}
                    className={`day-tab ${editDietDayIdx === idx ? 'active' : ''}`}
                  >
                    {d.day}
                  </button>
                ))}
              </div>

              {currentDietPlan.days[editDietDayIdx] && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem', padding: '1.2rem', borderRadius: '12px', background: '#09090d', border: '1px solid var(--border)' }}>
                  {[
                    { key: 'breakfast', label: 'Breakfast' },
                    { key: 'midMorning', label: 'Mid-Morning Snack' },
                    { key: 'lunch', label: 'Lunch' },
                    { key: 'preWorkout', label: 'Pre-Workout' },
                    { key: 'dinner', label: 'Dinner' }
                  ].map((m) => (
                    <div key={m.key} className="field">
                      <label>{currentDietPlan.days[editDietDayIdx].day} — {m.label}</label>
                      <textarea
                        rows={2}
                        value={currentDietPlan.days[editDietDayIdx][m.key]}
                        onChange={(e) => {
                          const updatedDays = currentDietPlan.days.map((d, i) =>
                            i === editDietDayIdx ? { ...d, [m.key]: e.target.value } : d
                          );
                          updateData({ ...data, dietPlans: { ...data.dietPlans, [editGoal]: { ...currentDietPlan, days: updatedDays } } });
                        }}
                      />
                    </div>
                  ))}
                </div>
              )}

              <button type="button" onClick={() => notify('Diet rules & meals saved to live website!')} className="btn btn-red" style={{ marginTop: '1.2rem' }}>
                Save Diet Changes to Live Website
              </button>
            </div>
          </motion.div>
        )}

        {/* 6. PRICING PLANS EDITOR */}
        {tab === 'pricing' && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="admin-panel">
            <h2 style={{ margin: '0 0 1rem', fontSize: '1.15rem' }}>Live Membership Pricing Editor</h2>
            <div style={{ display: 'grid', gap: '1rem' }}>
              {data.pricingPlans.map((p, idx) => (
                <div key={p.id} style={{ padding: '1rem', border: '1px solid var(--border)', borderRadius: '10px', background: '#09090d', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.8rem' }}>
                  <div className="field"><label>Plan Name</label><input value={p.name} onChange={(e) => { const next = [...data.pricingPlans]; next[idx] = { ...p, name: e.target.value }; updateData({ ...data, pricingPlans: next }); }} /></div>
                  <div className="field"><label>Price (₹)</label><input type="number" value={p.price} onChange={(e) => { const next = [...data.pricingPlans]; next[idx] = { ...p, price: Number(e.target.value) }; updateData({ ...data, pricingPlans: next }); }} /></div>
                  <div className="field"><label>Duration</label><input value={p.durationLabel} onChange={(e) => { const next = [...data.pricingPlans]; next[idx] = { ...p, durationLabel: e.target.value }; updateData({ ...data, pricingPlans: next }); }} /></div>
                  <div className="field"><label>Badge</label><input value={p.badge} onChange={(e) => { const next = [...data.pricingPlans]; next[idx] = { ...p, badge: e.target.value }; updateData({ ...data, pricingPlans: next }); }} /></div>
                </div>
              ))}
            </div>
            <button type="button" onClick={() => notify('Pricing synced to live website!')} className="btn btn-red" style={{ marginTop: '1rem' }}>
              Publish Pricing Changes
            </button>
          </motion.div>
        )}

        {/* 7. SETTINGS & SECURITY */}
        {tab === 'settings' && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <div className="admin-panel">
              <h2 style={{ margin: '0 0 1rem', fontSize: '1.15rem' }}>Live Website, WhatsApp, Owner &amp; Socials</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.9rem' }}>
                <div className="field"><label>Gym Name</label><input value={data.settings.gymName} onChange={(e) => updateData({ ...data, settings: { ...data.settings, gymName: e.target.value } })} /></div>
                <div className="field"><label>Hero Tagline</label><input value={data.settings.tagline} onChange={(e) => updateData({ ...data, settings: { ...data.settings, tagline: e.target.value } })} /></div>
                <div className="field"><label>WhatsApp Number (digits)</label><input value={data.settings.whatsappNumber} onChange={(e) => updateData({ ...data, settings: { ...data.settings, whatsappNumber: e.target.value.replace(/\D/g, '') } })} /></div>
                <div className="field"><label>Display Phone</label><input value={data.settings.phoneDisplay} onChange={(e) => updateData({ ...data, settings: { ...data.settings, phoneDisplay: e.target.value } })} /></div>
                <div className="field"><label>Owner Name</label><input value={data.settings.owner.name} onChange={(e) => updateData({ ...data, settings: { ...data.settings, owner: { ...data.settings.owner, name: e.target.value } } })} /></div>
                <div className="field"><label>Instagram URL</label><input value={data.settings.socials.instagram} onChange={(e) => updateData({ ...data, settings: { ...data.settings, socials: { ...data.settings.socials, instagram: e.target.value } } })} /></div>
                <div className="field"><label>YouTube URL</label><input value={data.settings.socials.youtube} onChange={(e) => updateData({ ...data, settings: { ...data.settings, socials: { ...data.settings.socials, youtube: e.target.value } } })} /></div>
                <div className="field"><label>Facebook URL</label><input value={data.settings.socials.facebook} onChange={(e) => updateData({ ...data, settings: { ...data.settings, socials: { ...data.settings.socials, facebook: e.target.value } } })} /></div>
              </div>
              <button type="button" onClick={() => notify('Live website settings saved!')} className="btn btn-red" style={{ marginTop: '1rem' }}>
                Save Live Settings
              </button>
            </div>

            <form className="admin-panel" onSubmit={handleSecurityUpdate}>
              <h2 style={{ margin: '0 0 1rem', fontSize: '1.15rem' }}>Admin Security Credentials (SHA-256)</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.9rem' }}>
                <div className="field"><label>New Admin Password</label><input type="password" value={newPass} onChange={(e) => setNewPass(e.target.value)} placeholder="Leave blank to keep current" /></div>
                <div className="field"><label>New 4–6 Digit PIN</label><input type="password" inputMode="numeric" maxLength={6} value={newPin} onChange={(e) => setNewPin(e.target.value)} placeholder="Leave blank to keep current" /></div>
              </div>
              <button type="submit" className="btn btn-white" style={{ marginTop: '1rem' }}>Update Security Credentials</button>
            </form>
          </motion.div>
        )}
      </main>

      {toast && (
        <div style={{ position: 'fixed', right: '20px', bottom: '20px', zIndex: 90, padding: '0.85rem 1.2rem', borderRadius: '10px', background: '#111116', border: '1px solid #25d366', color: '#fff', fontWeight: 700, boxShadow: '0 12px 30px rgba(0,0,0,0.5)' }}>
          {toast}
        </div>
      )}
    </div>
  );
}
