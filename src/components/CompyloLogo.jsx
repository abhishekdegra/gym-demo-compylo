import React from 'react';

export default function CompyloLogo({ size = 38, showText = false, title = 'COMPYLO GYM', subtitle = '' }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.7rem' }}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        style={{ flexShrink: 0, filter: 'drop-shadow(0 4px 14px rgba(225, 29, 72, 0.45))' }}
      >
        <defs>
          <linearGradient id="compyloRedGrad" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF2E55" />
            <stop offset="100%" stopColor="#9F1239" />
          </linearGradient>
        </defs>
        {/* Hexagonal Iron Shield */}
        <path
          d="M32 3L57 17.5V46.5L32 61L7 46.5V17.5L32 3Z"
          fill="#0B0B10"
          stroke="url(#compyloRedGrad)"
          strokeWidth="3.2"
        />
        {/* Inner Red Power Arc ("C") */}
        <path
          d="M42.5 21.5C39.6 18.8 35.9 17.3 31.8 17.3C23.5 17.3 17 23.8 17 32C17 40.2 23.5 46.7 31.8 46.7C35.9 46.7 39.6 45.2 42.5 42.5"
          stroke="url(#compyloRedGrad)"
          strokeWidth="5.2"
          strokeLinecap="round"
        />
        {/* Crisp White Barbell / Kinetic Bolt Accent */}
        <rect x="27" y="29.5" width="21" height="5" rx="2.5" fill="#FFFFFF" />
        <rect x="44" y="25" width="4.5" height="14" rx="2" fill="#FFFFFF" />
        <rect x="25" y="26.5" width="3.5" height="11" rx="1.75" fill="#FF2E55" />
      </svg>

      {showText && (
        <span style={{ display: 'inline-flex', flexDirection: 'column', lineHeight: 1.02 }}>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: '1.55rem', letterSpacing: '0.06em', color: '#FFFFFF' }}>
            {title}
          </span>
          {subtitle && (
            <span style={{ fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#e11d48' }}>
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
}
