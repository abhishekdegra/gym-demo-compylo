import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useScroll, useSpring, useTransform } from 'framer-motion';
import {
  Dumbbell,
  Flame,
  ShieldCheck,
  MessageCircle,
  Lock,
  Calendar,
  ChevronDown,
  Printer,
  Instagram,
  Youtube,
  Facebook,
  Twitter,
  MapPin,
  Clock,
  Phone,
  Mail,
  CheckCircle2,
  X,
  ArrowRight,
  Sparkles,
  Star,
  Award,
  Zap,
  HeartPulse,
  Trophy,
  Menu,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  Activity
} from 'lucide-react';
import { calculateDietPlan, getWhatsAppUrl, saveStore, todayISO } from '../data/store';
import HeroMotionBackdrop from './HeroMotionBackdrop';
import CompyloLogo from './CompyloLogo';

const fadeUp = {
  hidden: { opacity: 0, y: 26 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] } }
};

function WhyScrollCard({ item, index }) {
  const cardRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: cardRef,
    offset: ['start 95%', 'end 5%']
  });

  const dir = index % 2 === 0 ? -1 : 1;
  const opacity = useTransform(scrollYProgress, [0, 0.25, 0.75, 1], [0.25, 1, 1, 0.3]);
  const scale = useTransform(scrollYProgress, [0, 0.28, 0.72, 1], [0.88, 1, 1, 0.9]);
  const rotateX = useTransform(scrollYProgress, [0, 0.28, 0.72, 1], [18, 0, 0, -14]);
  const rotateY = useTransform(scrollYProgress, [0, 0.28, 0.72, 1], [dir * 10, 0, 0, -dir * 8]);
  const x = useTransform(scrollYProgress, [0, 0.28, 0.72, 1], [dir * 28, 0, 0, -dir * 20]);
  const y = useTransform(scrollYProgress, [0, 0.28, 0.72, 1], [32, 0, 0, -24]);

  const Icon = item.icon;
  return (
    <motion.div
      ref={cardRef}
      className="why-card"
      style={{
        opacity,
        scale,
        rotateX,
        rotateY,
        x,
        y,
        transformPerspective: 1000,
        transformStyle: 'preserve-3d'
      }}
    >
      <div className="pillar-icon" style={{ marginBottom: '0.8rem' }}><Icon size={20} /></div>
      <h3 style={{ margin: '0 0 0.4rem', fontSize: '1.15rem' }}>{item.title}</h3>
      <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem' }}>{item.desc}</p>
    </motion.div>
  );
}

export default function PublicWebsite({ data, setData, onOpenAdmin }) {
  const { settings, machines, pricingPlans, faqs } = data;
  const [machineCat, setMachineCat] = useState('All');
  const [selectedMachine, setSelectedMachine] = useState(null);
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [heroTilt, setHeroTilt] = useState({ rx: 0, ry: 0 });
  const [reviewsAuto, setReviewsAuto] = useState(true);
  const galleryDialogRef = useRef(null);
  const reviewsTrackRef = useRef(null);

  // Auto-advance horizontal reviews carousel every 3.5s
  useEffect(() => {
    if (!reviewsAuto) return;
    const id = setInterval(() => {
      const el = reviewsTrackRef.current;
      if (!el) return;
      const step = 336;
      if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 10) {
        el.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        el.scrollBy({ left: step, behavior: 'smooth' });
      }
    }, 3500);
    return () => clearInterval(id);
  }, [reviewsAuto]);

  function scrollReviews(dir) {
    const el = reviewsTrackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 336, behavior: 'smooth' });
  }

  function handleHeroCardMove(e) {
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    setHeroTilt({ rx: Number((-y * 10).toFixed(2)), ry: Number((x * 10).toFixed(2)) });
  }

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 160, damping: 28, restDelta: 0.001 });

  // Diet & BMI state
  const [age, setAge] = useState(25);
  const [weight, setWeight] = useState(72);
  const [heightCm, setHeightCm] = useState(173);
  const [goal, setGoal] = useState('fat_loss');
  const [activeDayIdx, setActiveDayIdx] = useState(0);

  // Day / Night theme state
  const [theme, setTheme] = useState(() => localStorage.getItem('compylo_theme') || 'dark');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('compylo_theme', theme);
  }, [theme]);

  // Booking state
  const [bookingForm, setBookingForm] = useState({
    name: '',
    phone: '',
    date: todayISO(1),
    slot: 'Morning (6:00 AM – 9:00 AM)',
    goal: 'Fat Loss'
  });
  const [bookingSuccess, setBookingSuccess] = useState(null);

  const machineDialogRef = useRef(null);
  const privacyDialogRef = useRef(null);

  useEffect(() => {
    const d = machineDialogRef.current;
    if (!d) return;
    if (selectedMachine && !d.open) d.showModal();
    if (!selectedMachine && d.open) d.close();
  }, [selectedMachine]);

  useEffect(() => {
    const d = privacyDialogRef.current;
    if (!d) return;
    if (privacyOpen && !d.open) d.showModal();
    if (!privacyOpen && d.open) d.close();
  }, [privacyOpen]);

  useEffect(() => {
    const d = galleryDialogRef.current;
    if (!d) return;
    if (selectedPhoto && !d.open) d.showModal();
    if (!selectedPhoto && d.open) d.close();
  }, [selectedPhoto]);

  const dietResult = calculateDietPlan(data, age, weight, goal);
  const days = dietResult.template.days || [];
  const activeDay = days[activeDayIdx] || days[0];

  // Live BMI calculation
  const hMeters = Math.max(1.2, Math.min(2.2, (Number(heightCm) || 173) / 100));
  const bmiRaw = (Number(weight) || 70) / (hMeters * hMeters);
  const bmi = Number(bmiRaw.toFixed(1));
  const bmiStatus =
    bmi < 18.5
      ? { label: 'Underweight', color: '#38bdf8', advice: 'Muscle Gain plan recommended' }
      : bmi < 25
      ? { label: 'Healthy Fit', color: '#25d366', advice: 'Maintenance or Lean Gain fits great' }
      : bmi < 30
      ? { label: 'Overweight', color: '#f59e0b', advice: 'Fat Loss & Lean Cut recommended' }
      : { label: 'High BMI', color: '#e11d48', advice: 'Fat Loss + Coach supervision recommended' };
  const bmiPercent = Math.max(4, Math.min(96, ((bmi - 15) / 20) * 100));
  const idealMin = Math.round(18.5 * hMeters * hMeters);
  const idealMax = Math.round(24.9 * hMeters * hMeters);

  const peakHours = [
    { label: '6 AM', pct: 68, level: 'Moderate' },
    { label: '8 AM', pct: 85, level: 'Busy' },
    { label: '12 PM', pct: 28, level: 'Quiet' },
    { label: '4 PM', pct: 42, level: 'Quiet' },
    { label: '6 PM', pct: 95, level: 'Peak' },
    { label: '8 PM', pct: 78, level: 'Busy' },
    { label: '9:30 PM', pct: 32, level: 'Quiet' }
  ];

  const filteredMachines =
    machineCat === 'All' ? machines : machines.filter((m) => m.category === machineCat);

  const socialItems = [
    { key: 'instagram', label: 'Instagram', icon: Instagram, url: settings.socials.instagram },
    { key: 'youtube', label: 'YouTube', icon: Youtube, url: settings.socials.youtube },
    { key: 'facebook', label: 'Facebook', icon: Facebook, url: settings.socials.facebook },
    { key: 'twitter', label: 'X / Twitter', icon: Twitter, url: settings.socials.twitter }
  ].filter((s) => s.url);

  function handleBookingSubmit(e) {
    e.preventDefault();
    const newBooking = {
      id: 'b-' + Date.now(),
      ...bookingForm,
      status: 'Pending',
      createdAt: todayISO(0)
    };
    const updated = { ...data, bookings: [newBooking, ...data.bookings] };
    saveStore(updated);
    setData(updated);
    setBookingSuccess(newBooking);
    setBookingForm({
      name: '',
      phone: '',
      date: todayISO(1),
      slot: 'Morning (6:00 AM – 9:00 AM)',
      goal: 'Fat Loss'
    });
  }

  return (
    <div>
      {/* Scroll Progress Bar */}
      <motion.div className="scroll-progress-bar" style={{ scaleX }} aria-hidden="true" />

      {/* Navbar */}
      <header className="site-nav">
        <div className="container nav-wrap">
          <a href="#top" className="brand-logo" aria-label={settings.gymName}>
            <CompyloLogo size={38} showText title={settings.gymName} />
          </a>

          <nav className="nav-links" aria-label="Main navigation">
            <a href="#why-us">Why Us</a>
            <a href="#machines">Machines</a>
            <a href="#gallery">Gallery</a>
            <a href="#diet">Free Diet</a>
            <a href="#reviews">Reviews</a>
            <a href="#pricing">Pricing</a>
            <a href="#booking">Location</a>
          </nav>

          <div className="nav-actions">
            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              className="btn btn-outline btn-sm"
              aria-label={theme === 'dark' ? 'Switch to Day Mode' : 'Switch to Night Mode'}
              title={theme === 'dark' ? 'Day Mode' : 'Night Mode'}
            >
              {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
            </button>
            <a
              href={getWhatsAppUrl(data, `Hi ${settings.gymName}! I want to know more about memberships.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-whatsapp btn-sm hide-xs"
            >
              <MessageCircle size={15} /> WhatsApp
            </a>
            <button type="button" onClick={onOpenAdmin} className="btn btn-outline btn-sm hide-xs">
              <Lock size={15} /> Owner Admin
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="mobile-menu-toggle"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              className="mobile-drawer"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22 }}
            >
              <div className="container mobile-drawer-inner">
                {[
                  { href: '#why-us', label: 'Why Compylo Gym' },
                  { href: '#machines', label: 'Machines Guide' },
                  { href: '#gallery', label: 'Gallery & Moments' },
                  { href: '#diet', label: 'Free Weekly Diet' },
                  { href: '#reviews', label: 'Member Reviews' },
                  { href: '#pricing', label: 'Membership Pricing' },
                  { href: '#booking', label: 'Location & Book Visit' }
                ].map((item) => (
                  <a key={item.href} href={item.href} onClick={() => setMobileMenuOpen(false)}>
                    {item.label}
                  </a>
                ))}
                <div style={{ display: 'flex', gap: '0.6rem', paddingTop: '0.5rem' }}>
                  <a
                    href={getWhatsAppUrl(data, `Hi ${settings.gymName}! I want to know more about memberships.`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-whatsapp btn-sm"
                    style={{ flex: 1 }}
                  >
                    <MessageCircle size={15} /> WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      onOpenAdmin();
                    }}
                    className="btn btn-red btn-sm"
                    style={{ flex: 1 }}
                  >
                    <Lock size={15} /> Owner Admin
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main id="top">
        {/* Hero with Cinematic Workout Motion Reel */}
        <section className="hero-section">
          <HeroMotionBackdrop />

          <div className="container hero-grid">
            <motion.div initial="hidden" animate="visible" variants={fadeUp}>
              <span className="eyebrow"><Flame size={14} /> Elite Performance Club</span>
              <h1 className="hero-h1">
                {settings.gymName} <br />
                <span className="red">{settings.tagline}</span>
              </h1>
              <p className="hero-sub">
                Commercial-grade strength biomechanics, real equipment tutorials, a 100% free age &amp; weight weekly diet engine, and instant WhatsApp visit booking.
              </p>

              <div className="hero-cta">
                <a href="#diet" className="btn btn-red">
                  <Sparkles size={17} /> Get Free Weekly Diet
                </a>
                <a href="#booking" className="btn btn-white">
                  <Calendar size={17} /> Book Free Visit
                </a>
                <a
                  href={getWhatsAppUrl(data, `Hi ${settings.gymName}! I want to book a free trial visit.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-whatsapp"
                >
                  <MessageCircle size={17} /> WhatsApp Us
                </a>
              </div>

              <div className="hero-metrics">
                <div className="metric-box">
                  <strong>35+</strong>
                  <span>Pro Stations</span>
                </div>
                <div className="metric-box">
                  <strong>FREE</strong>
                  <span>7-Day Diet Engine</span>
                </div>
                <div className="metric-box">
                  <strong>12+ YRS</strong>
                  <span>Head Coach Exp.</span>
                </div>
              </div>
            </motion.div>

            <motion.div
              className="hero-feature-card"
              onPointerMove={handleHeroCardMove}
              onPointerLeave={() => setHeroTilt({ rx: 0, ry: 0 })}
              initial={{ opacity: 0, scale: 0.94, y: 18 }}
              animate={{
                opacity: 1,
                scale: 1,
                y: 0,
                rotateX: heroTilt.rx,
                rotateY: heroTilt.ry
              }}
              transition={{ duration: 0.25 }}
              style={{ transformPerspective: 1100, transformStyle: 'preserve-3d' }}
            >
              <span className="eyebrow">Live Club Ecosystem</span>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '2.1rem', margin: '0.8rem 0 0.4rem', letterSpacing: '0.03em' }}>
                TRAIN SMARTER FROM DAY ONE
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', marginBottom: '1.2rem' }}>
                Everything is connected—from machine form guides to coach-managed weekly nutrition and owner support.
              </p>
              <div style={{ display: 'grid', gap: '0.7rem', marginBottom: '1.4rem' }}>
                {[
                  'Step-by-step Machine Photos & Form Guides',
                  'Custom 7-Day Diet Plan by Age & Weight',
                  'Transparent Monthly to Annual Memberships',
                  'Direct WhatsApp & Visit Slot Confirmation'
                ].map((item) => (
                  <div key={item} style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', padding: '0.6rem 0.85rem', background: 'rgba(255,255,255,0.03)', borderRadius: '8px', border: '1px solid var(--border)' }}>
                    <CheckCircle2 size={17} color="#e11d48" />
                    <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>{item}</span>
                  </div>
                ))}
              </div>
              <a href="#machines" className="btn btn-red" style={{ width: '100%' }}>
                Explore Machines &amp; Floor <ArrowRight size={16} />
              </a>
            </motion.div>
          </div>
        </section>

        {/* Why Compylo Gym */}
        <section id="why-us" className="section-pad" style={{ background: '#08080c' }}>
          <div className="container">
            <motion.div className="section-header" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
              <span className="eyebrow">The Compylo Standard</span>
              <h2>WHY COMPYLO GYM?</h2>
              <p>Engineered to outperform ordinary neighborhood gyms on equipment, coaching, and nutrition.</p>
            </motion.div>

            <div className="why-grid" style={{ perspective: '1200px' }}>
              {[
                { icon: Award, title: 'Competition-Grade Iron', desc: 'Calibrated Olympic barbells, biomechanics-tuned machines, and zero-wait squat racks.' },
                { icon: Zap, title: 'Smart Progress Tracking', desc: 'Digital attendance, bi-weekly body composition scans, and personalized weekly diet macros.' },
                { icon: HeartPulse, title: 'Zero-Ego Coaching Culture', desc: 'Certified floor coaches guide your posture from day one so beginners feel confident.' },
                { icon: Trophy, title: 'Proven Transformations', desc: 'Over 600+ documented fat-loss and strength transformations right here in Sector 18.' }
              ].map((w, idx) => (
                <WhyScrollCard key={w.title} item={w} index={idx} />
              ))}
            </div>
          </div>
        </section>

        {/* Owner & About Section */}
        <section id="owner" className="section-pad">
          <div className="container">
            <motion.div className="section-header" initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }} variants={fadeUp}>
              <span className="eyebrow">Founder &amp; Head Coach</span>
              <h2>BUILT BY REAL COACHES</h2>
              <p>Direct mentorship, zero-ego atmosphere, and instant WhatsApp &amp; social connectivity.</p>
            </motion.div>

            <div className="owner-layout">
              <motion.div className="owner-profile-card" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
                <div className="owner-photo-wrap">
                  <img src={settings.owner.image || '/images/owner-coach.jpg'} alt={settings.owner.name} loading="lazy" />
                </div>
                <div className="owner-body">
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', margin: 0, letterSpacing: '0.03em' }}>{settings.owner.name}</h3>
                  <p style={{ color: 'var(--red-bright)', fontWeight: 700, margin: '0.15rem 0' }}>{settings.owner.title}</p>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.84rem', margin: 0 }}>{settings.owner.experience}</p>
                  <p style={{ marginTop: '0.85rem', fontSize: '0.93rem', color: '#e4e4e7' }}>{settings.owner.bio}</p>
                  <blockquote className="owner-quote">“{settings.owner.quote}”</blockquote>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem', marginBottom: '1rem' }}>
                    {socialItems.map((s) => {
                      const Icon = s.icon;
                      return (
                        <a key={s.key} href={s.url} target="_blank" rel="noopener noreferrer" className="btn btn-outline btn-sm">
                          <Icon size={14} /> {s.label}
                        </a>
                      );
                    })}
                  </div>
                  <a
                    href={getWhatsAppUrl(data, `Hi ${settings.owner.name}! I saw your profile on ${settings.gymName} and want to connect.`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-whatsapp"
                    style={{ width: '100%' }}
                  >
                    <MessageCircle size={17} /> Message Owner on WhatsApp
                  </a>
                </div>
              </motion.div>

              <div className="pillars-grid">
                {[
                  { icon: Dumbbell, title: 'Biomechanics-First Floor', desc: 'Calibrated Olympic racks, plate-loaded machines, and turf zones built for safe progressive overload.' },
                  { icon: Flame, title: 'Free Weekly Nutrition', desc: 'Enter your age and weight to unlock a 7-day meal schedule—updated live by our coaching team.' },
                  { icon: MessageCircle, title: 'WhatsApp Concierge', desc: 'Book trial visits, ask form questions, or renew your plan directly on WhatsApp in seconds.' },
                  { icon: ShieldCheck, title: 'Hygiene & Recovery', desc: 'Sanitized equipment, climate control, lockers, hot showers, and dedicated stretching zones.' }
                ].map((p, idx) => {
                  const Icon = p.icon;
                  return (
                    <motion.div
                      key={p.title}
                      className="pillar-card"
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: idx * 0.08 }}
                    >
                      <div className="pillar-icon"><Icon size={20} /></div>
                      <h3 style={{ margin: 0, fontSize: '1.1rem' }}>{p.title}</h3>
                      <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem' }}>{p.desc}</p>
                    </motion.div>
                  );
                })}
              </div>
            </div>

            {/* Coaching Squad Showcase */}
            <div style={{ marginTop: '2.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <span className="eyebrow">Certified Coaching Squad</span>
                <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>Specialists for Strength, Fat Loss, Mobility &amp; Conditioning</span>
              </div>
              <div className="trainers-grid">
                {(data.trainers || []).map((t) => (
                  <article key={t.id} className="trainer-card">
                    <div className="trainer-avatar">{t.initials}</div>
                    <h3 style={{ margin: 0, fontSize: '1.08rem' }}>{t.name}</h3>
                    <div style={{ color: 'var(--red-bright)', fontWeight: 700, fontSize: '0.82rem' }}>{t.role}</div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>{t.exp}</div>
                    <p style={{ margin: '0.3rem 0 0', fontSize: '0.84rem', color: 'var(--text-muted)' }}>{t.specialty}</p>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Machines & Equipment Guide */}
        <section id="machines" className="section-pad" style={{ background: '#08080c' }}>
          <div className="container">
            <motion.div className="section-header" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
              <span className="eyebrow">Equipment Mastery</span>
              <h2>MACHINES &amp; HOW-TO-USE GUIDE</h2>
              <p>Inspect real floor equipment, target muscles, and step-by-step form cues before you lift.</p>
            </motion.div>

            <div className="filter-pills">
              {['All', 'Chest', 'Back', 'Legs', 'Cardio'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setMachineCat(cat)}
                  className={`filter-pill ${machineCat === cat ? 'active' : ''}`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="muscle-map-layout">
              <div className="muscle-map-card">
                <strong style={{ display: 'block', fontSize: '0.82rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--red-bright)', marginBottom: '0.6rem' }}>
                  Tap Muscle Zone
                </strong>
                <svg viewBox="0 0 180 260" width="165" height="235" style={{ marginInline: 'auto' }} aria-label="Interactive muscle group selector">
                  {/* Head */}
                  <circle cx="90" cy="24" r="15" fill="rgba(255,255,255,0.16)" stroke="rgba(225,29,72,0.5)" strokeWidth="1.5" />
                  {/* Chest Zone */}
                  <path
                    d="M58 50 H122 L116 86 H64 Z"
                    className="muscle-zone"
                    fill={machineCat === 'Chest' ? '#e11d48' : 'rgba(225,29,72,0.22)'}
                    stroke="#e11d48"
                    strokeWidth="1.5"
                    onClick={() => setMachineCat('Chest')}
                  />
                  {/* Back / Core Zone */}
                  <path
                    d="M64 90 H116 L112 132 H68 Z"
                    className="muscle-zone"
                    fill={machineCat === 'Back' ? '#e11d48' : 'rgba(255,255,255,0.12)'}
                    stroke="rgba(255,255,255,0.35)"
                    strokeWidth="1.5"
                    onClick={() => setMachineCat('Back')}
                  />
                  {/* Cardio / Heart Pulse Badge */}
                  <circle
                    cx="90"
                    cy="68"
                    r="11"
                    className="muscle-zone"
                    fill={machineCat === 'Cardio' ? '#ff2e55' : '#0b0b10'}
                    stroke="#fff"
                    strokeWidth="1.5"
                    onClick={() => setMachineCat('Cardio')}
                  />
                  {/* Arms */}
                  <rect x="38" y="50" width="15" height="68" rx="7" fill="rgba(255,255,255,0.1)" />
                  <rect x="127" y="50" width="15" height="68" rx="7" fill="rgba(255,255,255,0.1)" />
                  {/* Legs Zone */}
                  <rect
                    x="65"
                    y="138"
                    width="21"
                    height="98"
                    rx="9"
                    className="muscle-zone"
                    fill={machineCat === 'Legs' ? '#e11d48' : 'rgba(225,29,72,0.22)'}
                    stroke="#e11d48"
                    strokeWidth="1.5"
                    onClick={() => setMachineCat('Legs')}
                  />
                  <rect
                    x="94"
                    y="138"
                    width="21"
                    height="98"
                    rx="9"
                    className="muscle-zone"
                    fill={machineCat === 'Legs' ? '#e11d48' : 'rgba(225,29,72,0.22)'}
                    stroke="#e11d48"
                    strokeWidth="1.5"
                    onClick={() => setMachineCat('Legs')}
                  />
                </svg>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.45rem' }}>
                  Active: <strong style={{ color: 'var(--text)' }}>{machineCat}</strong>
                </div>
              </div>

              <motion.div layout className="machines-grid">
              <AnimatePresence mode="popLayout">
                {filteredMachines.map((m) => (
                  <motion.article
                    layout
                    key={m.id}
                    className="machine-card"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.92 }}
                    whileHover={{ y: -6 }}
                    transition={{ duration: 0.25 }}
                  >
                    <div className="machine-img-box">
                      <img src={m.image} alt={m.name} loading="lazy" />
                      <span className="machine-cat-badge">{m.category}</span>
                    </div>
                    <div className="machine-content">
                      <h3 style={{ margin: 0, fontSize: '1.15rem' }}>{m.name}</h3>
                      <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                        <strong style={{ color: '#fff' }}>Targets:</strong> {m.muscles}
                      </p>
                      <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--red-bright)', fontWeight: 700 }}>{m.setsReps}</p>
                      <button
                        type="button"
                        onClick={() => setSelectedMachine(m)}
                        className="btn btn-outline btn-sm"
                        style={{ marginTop: 'auto' }}
                      >
                        View How-To-Use Guide <ArrowRight size={14} />
                      </button>
                    </div>
                  </motion.article>
                ))}
              </AnimatePresence>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Gallery & Best Moments (Auto-Gliding Horizontal Marquee) */}
        <section id="gallery" className="section-pad">
          <div className="container">
            <motion.div className="section-header" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
              <span className="eyebrow">Inside The Club</span>
              <h2>GYM GALLERY &amp; BEST MOMENTS</h2>
              <p>Tap any photo to inspect our training floor, PR nights, turf zone, and coaching moments.</p>
            </motion.div>
          </div>

          <div className="gallery-marquee-wrap">
            <div className="gallery-track is-running">
              {[...(data.gallery || []), ...(data.gallery || [])].map((g, idx) => (
                <div
                  key={`${g.id}-${idx}`}
                  className="gallery-card"
                  onClick={() => setSelectedPhoto(g)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setSelectedPhoto(g); }}
                >
                  <img src={g.image} alt={g.title} loading="lazy" />
                  <div className="gallery-caption">
                    <span className="eyebrow" style={{ marginBottom: '0.3rem' }}>{g.tag}</span>
                    <h3 style={{ margin: 0, fontSize: '1.02rem' }}>{g.title}</h3>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Free Weekly Diet Generator */}
        <section id="diet" className="section-pad">
          <div className="container">
            <motion.div className="section-header" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
              <span className="eyebrow">100% Free • Coach Managed</span>
              <h2>FREE WEEKLY DIET PLAN ENGINE</h2>
              <p>Enter your age, weight, and goal to get a tailored 7-day nutrition plan—synced live from our Admin Desk.</p>
            </motion.div>

            <div className="diet-box">
              <div className="diet-inputs" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))' }}>
                <div className="field">
                  <label htmlFor="diet-age">Age (Years)</label>
                  <input id="diet-age" type="number" min="14" max="80" value={age} onChange={(e) => setAge(e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="diet-weight">Weight (kg)</label>
                  <input id="diet-weight" type="number" min="35" max="200" value={weight} onChange={(e) => setWeight(e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="diet-height">Height (cm)</label>
                  <input id="diet-height" type="number" min="120" max="220" value={heightCm} onChange={(e) => setHeightCm(e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="diet-goal">Fitness Goal</label>
                  <select id="diet-goal" value={goal} onChange={(e) => setGoal(e.target.value)}>
                    <option value="fat_loss">Fat Loss &amp; Lean Cut</option>
                    <option value="muscle_gain">Muscle Gain &amp; Strength</option>
                    <option value="maintenance">Athletic Maintenance</option>
                  </select>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <a
                    href={getWhatsAppUrl(data, `Hi! My Free ${dietResult.template.title} (Age: ${dietResult.age}, Weight: ${dietResult.weight}kg, BMI: ${bmi}, Target: ${dietResult.calories} kcal, Protein: ${dietResult.proteinGrams}g/day) looks great. Can we review it?`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-whatsapp"
                    style={{ width: '100%' }}
                  >
                    <MessageCircle size={16} /> Share on WhatsApp
                  </a>
                </div>
              </div>

              {/* Live BMI & Ideal Weight Strip */}
              <div className="bmi-strip">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>Your BMI:</span>
                    <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.8rem', lineHeight: 1 }}>{bmi}</strong>
                    <span style={{ padding: '0.2rem 0.6rem', borderRadius: '4px', fontSize: '0.74rem', fontWeight: 800, background: `${bmiStatus.color}22`, color: bmiStatus.color }}>
                      {bmiStatus.label}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                    Ideal Weight: <strong>{idealMin}–{idealMax} kg</strong> • {bmiStatus.advice}
                  </div>
                </div>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    <span>Underweight</span><span>Fit (18.5–24.9)</span><span>Overweight</span><span>High</span>
                  </div>
                  <div className="bmi-bar-track">
                    <div className="bmi-marker" style={{ left: `${bmiPercent}%` }} />
                  </div>
                </div>
              </div>

              <div className="macro-grid">
                <div className="macro-tile"><strong>{dietResult.calories}</strong><span>Daily Calories</span></div>
                <div className="macro-tile"><strong>{dietResult.proteinGrams}g</strong><span>Protein / Day</span></div>
                <div className="macro-tile"><strong>{dietResult.carbsGrams}g</strong><span>Carbs / Day</span></div>
                <div className="macro-tile"><strong>{dietResult.fatsGrams}g</strong><span>Healthy Fats</span></div>
                <div className="macro-tile"><strong>{dietResult.waterLiters}L</strong><span>Water Target</span></div>
              </div>

              <div style={{ padding: '0.9rem 1.1rem', background: 'rgba(225,29,72,0.08)', border: '1px solid rgba(225,29,72,0.3)', borderRadius: '8px', marginBottom: '1.3rem', fontSize: '0.9rem' }}>
                <strong>{dietResult.template.title}</strong> ({dietResult.age} yrs, {dietResult.weight} kg) — {dietResult.ageAdvice}
              </div>

              <div className="day-tabs" role="tablist">
                {days.map((d, idx) => (
                  <button
                    key={d.day}
                    type="button"
                    role="tab"
                    aria-selected={idx === activeDayIdx}
                    onClick={() => setActiveDayIdx(idx)}
                    className={`day-tab ${idx === activeDayIdx ? 'active' : ''}`}
                  >
                    {d.day}
                  </button>
                ))}
              </div>

              {activeDay && (
                <motion.div
                  key={activeDay.day + goal}
                  className="meals-grid"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                >
                  <div className="meal-tile"><small>Breakfast</small><p style={{ margin: 0, fontSize: '0.9rem' }}>{activeDay.breakfast}</p></div>
                  <div className="meal-tile"><small>Mid-Morning</small><p style={{ margin: 0, fontSize: '0.9rem' }}>{activeDay.midMorning}</p></div>
                  <div className="meal-tile"><small>Lunch</small><p style={{ margin: 0, fontSize: '0.9rem' }}>{activeDay.lunch}</p></div>
                  <div className="meal-tile"><small>Pre-Workout</small><p style={{ margin: 0, fontSize: '0.9rem' }}>{activeDay.preWorkout}</p></div>
                  <div className="meal-tile"><small>Dinner</small><p style={{ margin: 0, fontSize: '0.9rem' }}>{activeDay.dinner}</p></div>
                </motion.div>
              )}

              <div style={{ marginTop: '1.25rem', padding: '1rem 1.2rem', borderRadius: '10px', background: 'rgba(245, 158, 11, 0.1)', border: '1px solid rgba(245, 158, 11, 0.38)', display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                <ShieldCheck size={20} color="#f59e0b" style={{ flexShrink: 0, marginTop: '2px' }} />
                <div style={{ fontSize: '0.88rem', color: '#fef3c7' }}>
                  <strong>Health &amp; Trainer Verification Notice:</strong> This weekly diet plan is a general fitness estimate based on your age, weight, and goal. Before following it—especially if you have any medical condition, allergies, diabetes, BP, or thyroid—<strong>please consult your doctor and get it checked once by your Compylo Gym trainer.</strong>
                </div>
              </div>

              <div style={{ marginTop: '1.1rem' }}>
                <button type="button" onClick={() => window.print()} className="btn btn-outline btn-sm">
                  <Printer size={15} /> Print / Save PDF
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Member Reviews & Transformations (Auto-Scrolling Horizontal Carousel) */}
        <section id="reviews" className="section-pad" style={{ background: '#08080c' }}>
          <div className="container">
            <motion.div className="section-header" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
              <span className="eyebrow">4.9 / 5.0 Rated Club</span>
              <h2>MEMBER REVIEWS &amp; RESULTS</h2>
              <p>Real stories from members training, transforming, and hitting PRs at Compylo Gym.</p>
            </motion.div>

            <div
              ref={reviewsTrackRef}
              className="reviews-track"
              onMouseEnter={() => setReviewsAuto(false)}
              onMouseLeave={() => setReviewsAuto(true)}
            >
              {(data.reviews || []).map((r) => (
                <article key={r.id} className="review-card">
                  <div>
                    <div style={{ display: 'flex', gap: '0.25rem', marginBottom: '0.75rem' }}>
                      {Array.from({ length: r.rating }).map((_, i) => (
                        <Star key={i} size={16} fill="#e11d48" color="#e11d48" />
                      ))}
                    </div>
                    <p style={{ margin: 0, color: '#e4e4e7', fontSize: '0.94rem' }}>“{r.text}”</p>
                  </div>
                  <div style={{ borderTop: '1px solid var(--border)', paddingTop: '0.85rem' }}>
                    <strong style={{ display: 'block' }}>{r.name}</strong>
                    <span style={{ fontSize: '0.8rem', color: 'var(--red-bright)', fontWeight: 700 }}>{r.badge}</span>
                  </div>
                </article>
              ))}
            </div>

            <div className="carousel-controls">
              <button type="button" onClick={() => scrollReviews(-1)} className="btn btn-outline btn-sm" aria-label="Previous review">
                <ChevronLeft size={16} />
              </button>
              <button type="button" onClick={() => scrollReviews(1)} className="btn btn-outline btn-sm" aria-label="Next review">
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="section-pad" style={{ background: '#08080c' }}>
          <div className="container">
            <motion.div className="section-header" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
              <span className="eyebrow">Transparent Memberships</span>
              <h2>CHOOSE YOUR TRAINING TIER</h2>
              <p>No hidden fees. Plans are managed live from the Owner Dashboard.</p>
            </motion.div>

            <div className="pricing-grid">
              {pricingPlans.map((plan) => (
                <motion.article
                  key={plan.id}
                  className={`price-card ${plan.popular ? 'popular' : ''}`}
                  whileHover={{ y: -6 }}
                  transition={{ duration: 0.2 }}
                >
                  <div>
                    <span className="eyebrow">{plan.badge || 'Membership'}</span>
                    <h3 style={{ fontSize: '1.25rem', margin: '0.8rem 0 0' }}>{plan.name}</h3>
                    <div className="price-figure">₹{Number(plan.price).toLocaleString('en-IN')}</div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.86rem' }}>{plan.durationLabel}</div>
                    <ul style={{ listStyle: 'none', padding: 0, margin: '1.3rem 0 1.6rem', display: 'grid', gap: '0.55rem' }}>
                      {plan.features.map((f) => (
                        <li key={f} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', fontSize: '0.9rem', color: '#e4e4e7' }}>
                          <CheckCircle2 size={15} color="#e11d48" /> {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div style={{ display: 'grid', gap: '0.5rem' }}>
                    <a
                      href={getWhatsAppUrl(data, `Hi! I want to join the ${plan.name} plan (₹${plan.price}).`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`btn ${plan.popular ? 'btn-red' : 'btn-white'}`}
                    >
                      Join via WhatsApp
                    </a>
                    <a href="#booking" className="btn btn-outline btn-sm">Book Free Trial First</a>
                  </div>
                </motion.article>
              ))}
            </div>
          </div>
        </section>

        {/* Visit Booking */}
        <section id="booking" className="section-pad">
          <div className="container">
            <motion.div className="section-header" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
              <span className="eyebrow">Free Trial &amp; Club Tour</span>
              <h2>BOOK YOUR GYM VISIT</h2>
              <p>Bookings appear instantly in the Owner Admin Dashboard and can be confirmed on WhatsApp.</p>
            </motion.div>

            <div className="owner-layout">
              <div className="admin-panel" style={{ display: 'grid', gap: '1rem', alignContent: 'start' }}>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.9rem', margin: 0, letterSpacing: '0.03em' }}>CLUB DETAILS</h3>
                <div style={{ display: 'flex', gap: '0.65rem', color: 'var(--text-muted)', fontSize: '0.92rem' }}><MapPin size={18} color="#e11d48" /> <span>{settings.address}</span></div>
                <div style={{ display: 'flex', gap: '0.65rem', color: 'var(--text-muted)', fontSize: '0.92rem' }}><Clock size={18} color="#e11d48" /> <span>{settings.timings}</span></div>
                <div style={{ display: 'flex', gap: '0.65rem', color: '#fff', fontSize: '0.92rem' }}><Phone size={18} color="#e11d48" /> <span>{settings.phoneDisplay}</span></div>
                <div style={{ display: 'flex', gap: '0.65rem', color: 'var(--text-muted)', fontSize: '0.92rem' }}><Mail size={18} color="#e11d48" /> <span>{settings.email}</span></div>
                <a
                  href={getWhatsAppUrl(data, `Hi! I want to book a free visit at ${settings.gymName}.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-whatsapp"
                >
                  <MessageCircle size={17} /> Instant WhatsApp Booking
                </a>

                {/* Peak Hours / Best Time to Train */}
                <div style={{ padding: '1rem', borderRadius: '10px', background: 'var(--surface-2)', border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                    <strong style={{ fontSize: '0.88rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                      <Activity size={15} color="#e11d48" /> Best Time to Train (Floor Crowd)
                    </strong>
                    <span style={{ fontSize: '0.72rem', color: '#25d366', fontWeight: 700 }}>Quiet: 12 PM – 4 PM</span>
                  </div>
                  <div className="crowd-bars">
                    {peakHours.map((h) => {
                      const barColor = h.pct >= 80 ? '#e11d48' : h.pct >= 60 ? '#f59e0b' : '#25d366';
                      return (
                        <div key={h.label} className="crowd-col" title={`${h.label}: ${h.level} (${h.pct}%)`}>
                          <div className="crowd-fill" style={{ height: `${Math.max(14, Math.round(h.pct * 0.78))}px`, background: barColor }} />
                          <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>{h.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <iframe
                  title="Compylo Gym Location Map"
                  className="map-frame"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  src={`https://maps.google.com/maps?q=${encodeURIComponent(settings.address)}&t=&z=14&ie=UTF8&iwloc=&output=embed`}
                />
              </div>

              <form className="admin-panel" onSubmit={handleBookingSubmit}>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.9rem', margin: '0 0 1rem', letterSpacing: '0.03em' }}>SCHEDULE FREE VISIT</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.9rem' }}>
                  <div className="field">
                    <label htmlFor="v-name">Full Name</label>
                    <input id="v-name" required value={bookingForm.name} onChange={(e) => setBookingForm({ ...bookingForm, name: e.target.value })} placeholder="e.g. Rahul Verma" />
                  </div>
                  <div className="field">
                    <label htmlFor="v-phone">WhatsApp / Phone</label>
                    <input id="v-phone" required value={bookingForm.phone} onChange={(e) => setBookingForm({ ...bookingForm, phone: e.target.value })} placeholder="9876543210" />
                  </div>
                  <div className="field">
                    <label htmlFor="v-date">Preferred Date</label>
                    <input id="v-date" type="date" required value={bookingForm.date} onChange={(e) => setBookingForm({ ...bookingForm, date: e.target.value })} />
                  </div>
                  <div className="field">
                    <label htmlFor="v-slot">Time Slot</label>
                    <select id="v-slot" value={bookingForm.slot} onChange={(e) => setBookingForm({ ...bookingForm, slot: e.target.value })}>
                      <option>Morning (6:00 AM – 9:00 AM)</option>
                      <option>Afternoon (12:00 PM – 4:00 PM)</option>
                      <option>Evening (5:00 PM – 8:00 PM)</option>
                      <option>Late Evening (8:00 PM – 10:00 PM)</option>
                    </select>
                  </div>
                </div>
                <div className="field" style={{ marginTop: '0.9rem' }}>
                  <label htmlFor="v-goal">Fitness Goal</label>
                  <select id="v-goal" value={bookingForm.goal} onChange={(e) => setBookingForm({ ...bookingForm, goal: e.target.value })}>
                    <option>Fat Loss</option>
                    <option>Muscle Gain</option>
                    <option>General Fitness</option>
                    <option>Personal Training Inquiry</option>
                  </select>
                </div>
                <button type="submit" className="btn btn-red" style={{ marginTop: '1.1rem' }}>
                  Confirm Visit Booking
                </button>

                {bookingSuccess && (
                  <div style={{ marginTop: '1rem', padding: '0.95rem', borderRadius: '8px', background: 'rgba(37,211,102,0.12)', border: '1px solid rgba(37,211,102,0.4)' }}>
                    <strong>Booking Confirmed!</strong> Saved for <strong>{bookingSuccess.date}</strong> ({bookingSuccess.slot}).
                    <div style={{ marginTop: '0.5rem' }}>
                      <a
                        href={getWhatsAppUrl(data, `Hi! I booked a free visit at ${settings.gymName}.\nName: ${bookingSuccess.name}\nDate: ${bookingSuccess.date}\nSlot: ${bookingSuccess.slot}`)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-whatsapp btn-sm"
                      >
                        Confirm on WhatsApp →
                      </a>
                    </div>
                  </div>
                )}
              </form>
            </div>
          </div>
        </section>

        {/* FAQs */}
        <section id="faqs" className="section-pad" style={{ background: '#08080c' }}>
          <div className="container">
            <motion.div className="section-header" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={fadeUp}>
              <span className="eyebrow">FAQs</span>
              <h2>FREQUENTLY ASKED QUESTIONS</h2>
            </motion.div>
            <div style={{ maxWidth: '820px', margin: '0 auto', display: 'grid', gap: '0.75rem' }}>
              {faqs.map((f, i) => (
                <details key={f.q} className="faq-item" open={i === 0}>
                  <summary>
                    <span>{f.q}</span>
                    <ChevronDown size={18} color="#e11d48" />
                  </summary>
                  <p style={{ color: 'var(--text-muted)', margin: '0 0 1rem', fontSize: '0.92rem' }}>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer style={{ borderTop: '1px solid var(--border)', paddingBlock: '2.5rem 2rem', background: '#030305' }}>
        <div className="container" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <CompyloLogo size={40} showText title={settings.gymName} subtitle="Performance Club" />
            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.82rem' }}>© {new Date().getFullYear()} All rights reserved.</p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
            <button type="button" onClick={() => setPrivacyOpen(true)} className="btn btn-outline btn-sm">Privacy Policy</button>
            <button type="button" onClick={onOpenAdmin} className="btn btn-red btn-sm"><Lock size={14} /> Owner Admin</button>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp */}
      <a
        href={getWhatsAppUrl(data, `Hi ${settings.gymName}! I have a quick question.`)}
        target="_blank"
        rel="noopener noreferrer"
        className="wa-float"
      >
        <MessageCircle size={19} /> WhatsApp Us
      </a>

      {/* Gallery Lightbox Modal */}
      <dialog ref={galleryDialogRef} onClose={() => setSelectedPhoto(null)} aria-labelledby="g-dialog-title">
        {selectedPhoto && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
              <div>
                <span className="eyebrow">{selectedPhoto.tag}</span>
                <h1 id="g-dialog-title" style={{ fontFamily: 'var(--font-display)', fontSize: '1.85rem', margin: '0.35rem 0 0' }}>{selectedPhoto.title}</h1>
              </div>
              <button type="button" onClick={() => setSelectedPhoto(null)} className="btn btn-outline btn-sm" aria-label="Close"><X size={16} /></button>
            </div>
            <img src={selectedPhoto.image} alt={selectedPhoto.title} style={{ width: '100%', maxHeight: '62vh', objectFit: 'cover', borderRadius: '10px' }} />
          </div>
        )}
      </dialog>

      {/* Machine Modal */}
      <dialog ref={machineDialogRef} onClose={() => setSelectedMachine(null)} aria-labelledby="m-dialog-title">
        {selectedMachine && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', marginBottom: '1rem' }}>
              <div>
                <span className="eyebrow">{selectedMachine.category} • {selectedMachine.difficulty}</span>
                <h1 id="m-dialog-title" style={{ fontFamily: 'var(--font-display)', fontSize: '2.1rem', margin: '0.45rem 0 0.1rem' }}>{selectedMachine.name}</h1>
                <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.88rem' }}>{selectedMachine.muscles} • {selectedMachine.setsReps}</p>
              </div>
              <button type="button" onClick={() => setSelectedMachine(null)} className="btn btn-outline btn-sm" aria-label="Close"><X size={16} /></button>
            </div>
            <img src={selectedMachine.image} alt={selectedMachine.name} style={{ width: '100%', height: '210px', objectFit: 'cover', borderRadius: '10px', marginBottom: '1rem' }} />
            <h2 style={{ fontSize: '1.05rem', margin: '0 0 0.5rem' }}>Step-by-Step Setup &amp; Form</h2>
            <ol style={{ paddingLeft: '1.2rem', color: '#e4e4e7', display: 'grid', gap: '0.45rem', margin: '0 0 1rem' }}>
              {selectedMachine.howToUse.map((s) => <li key={s}>{s}</li>)}
            </ol>
            <div style={{ padding: '0.9rem', borderRadius: '8px', background: 'rgba(225,29,72,0.1)', border: '1px solid rgba(225,29,72,0.35)' }}>
              <strong style={{ color: 'var(--red-bright)' }}>Coach Pro Tip:</strong>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.9rem' }}>{selectedMachine.proTip}</p>
            </div>
          </div>
        )}
      </dialog>

      {/* Privacy Policy Modal */}
      <dialog ref={privacyDialogRef} onClose={() => setPrivacyOpen(false)} aria-labelledby="p-dialog-title">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h1 id="p-dialog-title" style={{ fontFamily: 'var(--font-display)', fontSize: '1.9rem', margin: 0 }}>PRIVACY POLICY</h1>
          <button type="button" onClick={() => setPrivacyOpen(false)} className="btn btn-outline btn-sm" aria-label="Close"><X size={16} /></button>
        </div>
        <div style={{ color: 'var(--text-muted)', fontSize: '0.92rem', display: 'grid', gap: '0.8rem' }}>
          <p><strong>1. Data We Collect:</strong> Visit booking details (name, phone, slot, goal) and diet calculator inputs (age, weight) are used solely to personalize your gym experience.</p>
          <p><strong>2. Security &amp; Privacy:</strong> We never sell or share member contact details or attendance records with third-party advertisers.</p>
          <p><strong>3. Contact:</strong> Reach {settings.gymName} at {settings.email} or {settings.phoneDisplay} for any data inquiries.</p>
        </div>
      </dialog>
    </div>
  );
}
