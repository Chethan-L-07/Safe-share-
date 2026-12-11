import React from 'react';

interface SafeShareLogoProps {
  className?: string;
  size?: number;
  variant?: 'default' | 'onDark';
}

/**
 * Animated geometric isometric shield with vigilant blinking & glancing owl eyes (SafeShare emblem).
 */
export const SafeShareLogoMark: React.FC<SafeShareLogoProps> = ({
  className = '',
  size = 40,
  variant = 'default',
}) => {
  const isDarkBadge = variant === 'onDark';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`overflow-visible transition-transform duration-300 ease-out group-hover:scale-105 group-active:scale-95 ${className}`}
      aria-hidden="true"
    >
      {/* Outer Shield Silhouette Glow/Stroke when seated on the dark Jitter circle badge */}
      {isDarkBadge && (
        <path
          d="M50 8L89 22V45C86 66 73 83 50 92C27 83 14 66 11 45V22L50 8Z"
          stroke="#F4EFE6"
          strokeWidth="4"
          strokeLinejoin="round"
        />
      )}

      {/* Shield Base Group */}
      <g>
        {/* Left Dark Navy Shield Facet */}
        <path
          d="M11 22L50 38V92C27 83 14 66 11 45V22Z"
          style={{ fill: isDarkBadge ? '#1D356B' : 'var(--doc-primary, #101D38)' }}
          className="transition-colors duration-500"
        />

        {/* Right Cobalt Navy Shield Facet */}
        <path
          d="M89 22L50 38V92C73 83 86 66 89 45V22Z"
          fill={isDarkBadge ? '#355AA8' : '#233E7B'}
        />

      {/* Top Isometric Cap (lifts subtly on hover/press) */}
      <path
        d="M50 8L89 22L50 38L11 22L50 8Z"
        fill="#FFFDF9"
        stroke="#14223D"
        strokeWidth="2.5"
        strokeLinejoin="round"
        className="transition-transform duration-300 ease-out group-hover:-translate-y-0.5"
      />

      {/* Vigilant Left Owl Eye Cutout + Animated Blink & Glance */}
      <g className="owl-eye-lid">
        <path
          d="M19 36C27 38 37 42 44 48C38 51 28 50 20 45C18.5 42 18.5 39 19 36Z"
          fill="#F4EFE6"
        />
        <circle cx="31.5" cy="43.8" r="2.6" fill="#101D38" className="owl-eye-pupil" />
      </g>

      {/* Vigilant Right Owl Eye Cutout + Animated Blink & Glance */}
      <g className="owl-eye-lid">
        <path
          d="M81 36C73 38 63 42 56 48C62 51 72 50 80 45C81.5 42 81.5 39 81 36Z"
          fill="#F4EFE6"
        />
        <circle cx="68.5" cy="43.8" r="2.6" fill="#101D38" className="owl-eye-pupil" />
      </g>

      {/* Lower Inner Owl Face Opening */}
      <path
        d="M50 51L70 61C68 74 60 83 50 88C40 83 32 74 30 61L50 51Z"
        fill="#F4EFE6"
      />

      {/* Central Two-Tone Geometric Owl Beak */}
      <g className="transition-transform duration-200 origin-center group-hover:translate-y-0.5">
        <path
          d="M42 59L50 55V81L42 59Z"
          style={{ fill: isDarkBadge ? '#1D356B' : 'var(--doc-primary, #101D38)' }}
          className="transition-colors duration-500"
        />
        <path d="M58 59L50 55V81L58 59Z" fill={isDarkBadge ? '#355AA8' : '#233E7B'} />
      </g>
    </g>
  </svg>
  );
};

interface SafeShareAnimatedLogoProps {
  playKey?: number;
}

/**
 * Full SafeShare logo lockup recreated from the Jitter 120-frame Lottie sequence:
 * 1. Dark circular badge scales in (0 -> 0.6s) while centered at 110% scale
 * 2. Owl-shield emblem scales up inside the circle (0.2s -> 0.8s)
 * 3. Badge settles to 100% and glides left (0.6s -> 1.4s)
 * 4. "Safe" and "Share" slide up sequentially inside clipped masks (1.0s -> 1.4s)
 */
export const SafeShareAnimatedLogo: React.FC<SafeShareAnimatedLogoProps> = ({
  playKey = 0,
}) => (
  <span key={playKey} className="inline-flex items-center space-x-2.5 select-none">
    <span className="relative inline-flex items-center justify-center w-10 h-10 jitter-logo-slide">
      <span
        style={{ backgroundColor: 'var(--doc-primary, #101D38)' }}
        className="absolute inset-0 rounded-full shadow-sm jitter-logo-circle transition-colors duration-500"
      />
      <span className="relative z-10 inline-flex items-center justify-center jitter-logo-icon">
        <SafeShareLogoMark size={26} variant="onDark" />
      </span>
    </span>

    <span className="inline-flex items-baseline overflow-hidden py-0.5">
      <span className="inline-block overflow-hidden">
        <span className="inline-block font-bold text-lg text-navy-900 tracking-tight leading-none jitter-logo-word-safe">
          Safe
        </span>
      </span>
      <span className="inline-block overflow-hidden">
        <span
          style={{ color: 'var(--doc-accent, #233E7B)' }}
          className="inline-block font-bold text-lg tracking-tight leading-none jitter-logo-word-share transition-colors duration-500"
        >
          Share
        </span>
      </span>
    </span>
  </span>
);
