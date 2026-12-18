import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const REEL_SCENES = [
  { src: '/images/hero-workout-people.jpg', alt: 'Athletes working out with dumbbells and battle ropes in Compylo Gym' },
  { src: '/images/gallery-deadlift.jpg', alt: 'Heavy deadlift workout in Compylo Gym' },
  { src: '/images/gallery-turf.jpg', alt: 'Battle ropes and conditioning turf workout' },
  { src: '/images/hero-gym.jpg', alt: 'Compylo Gym strength and power rack arena' }
];

export default function HeroMotionBackdrop() {
  const [sceneIdx, setSceneIdx] = useState(0);
  const canvasRef = useRef(null);

  // Smooth continuous workout scene crossfade
  useEffect(() => {
    const id = setInterval(() => {
      setSceneIdx((prev) => (prev + 1) % REEL_SCENES.length);
    }, 5200);
    return () => clearInterval(id);
  }, []);

  // 60fps 3D kinetic rings + crimson/white energy embers
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let rafId = 0;
    let w = 0;
    let h = 0;
    let t = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const embers = Array.from({ length: 48 }, (_, i) => ({
      x: Math.random() * 1400,
      y: Math.random() * 900,
      vy: 0.45 + (i % 5) * 0.22,
      vx: ((i % 3) - 1) * 0.25,
      r: 1.3 + (i % 3) * 0.85,
      alpha: 0.3 + (i % 4) * 0.14,
      isRed: i % 3 !== 0
    }));

    const tick = () => {
      if (!document.hidden) {
        t += 0.015;
        ctx.clearRect(0, 0, w, h);

      // Subtle 3D rotating crimson energy rings in background
      const cx = w > 768 ? w * 0.72 : w * 0.5;
      const cy = h * 0.48;
      const baseR = Math.min(w, h) * 0.34;
      for (let ring = 0; ring < 2; ring++) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(t * (ring === 0 ? 0.35 : -0.25));
        ctx.scale(1, 0.42 + Math.sin(t * 0.6 + ring) * 0.12);
        ctx.beginPath();
        ctx.arc(0, 0, baseR + ring * 38, 0, Math.PI * 2);
        ctx.strokeStyle = ring === 0 ? 'rgba(225, 29, 72, 0.28)' : 'rgba(255, 255, 255, 0.14)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.restore();
      }

      // Rising kinetic embers
      for (const p of embers) {
        p.y -= p.vy;
        p.x += p.vx + Math.sin(t + p.y * 0.01) * 0.2;
        if (p.y < -10) {
          p.y = h + 10;
          p.x = Math.random() * w;
        }
        if (p.x < 0) p.x = w;
        if (p.x > w) p.x = 0;

        ctx.beginPath();
        ctx.arc(p.x % Math.max(w, 1), p.y % Math.max(h, 1), p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.isRed
          ? `rgba(255, 46, 85, ${p.alpha})`
          : `rgba(255, 255, 255, ${p.alpha * 0.75})`;
        ctx.fill();
      }
      }
      rafId = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const current = REEL_SCENES[sceneIdx];

  return (
    <>
      <div className="hero-reel-wrap" aria-hidden="true">
        <AnimatePresence mode="sync">
          <motion.img
            key={current.src}
            src={current.src}
            alt={current.alt}
            className="hero-bg-img"
            initial={{ opacity: 0, scale: 1.03 }}
            animate={{ opacity: 0.82, scale: 1.11, x: '-1.5%', y: '-1%' }}
            exit={{ opacity: 0 }}
            transition={{
              opacity: { duration: 1.1, ease: 'easeInOut' },
              scale: { duration: 5.5, ease: 'linear' },
              x: { duration: 5.5, ease: 'linear' },
              y: { duration: 5.5, ease: 'linear' }
            }}
          />
        </AnimatePresence>
      </div>

      <canvas ref={canvasRef} className="hero-ember-canvas" aria-hidden="true" />
      <div className="hero-overlay" />
    </>
  );
}
