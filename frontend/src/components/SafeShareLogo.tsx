import React from 'react';

interface SafeShareLogoProps {
  className?: string;
  size?: number;
}

/**
 * Geometric isometric shield with vigilant owl eyes & beak (SafeShare emblem).
 */
export const SafeShareLogoMark: React.FC<SafeShareLogoProps> = ({
  className = '',
  size = 40,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 100 100"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Top Isometric Face */}
    <path
      d="M50 8L89 22L50 38L11 22L50 8Z"
      fill="#FFFDF9"
      stroke="#14223D"
      strokeWidth="2.5"
      strokeLinejoin="round"
    />

    {/* Left Dark Navy Shield Facet */}
    <path
      d="M11 22L50 38V92C27 83 14 66 11 45V22Z"
      fill="#101D38"
    />

    {/* Right Cobalt Navy Shield Facet */}
    <path
      d="M89 22L50 38V92C73 83 86 66 89 45V22Z"
      fill="#233E7B"
    />

    {/* Vigilant Left Owl Eye Cutout */}
    <path
      d="M19 36C27 38 37 42 44 48C38 51 28 50 20 45C18.5 42 18.5 39 19 36Z"
      fill="#F4EFE6"
    />

    {/* Vigilant Right Owl Eye Cutout */}
    <path
      d="M81 36C73 38 63 42 56 48C62 51 72 50 80 45C81.5 42 81.5 39 81 36Z"
      fill="#F4EFE6"
    />

    {/* Lower Inner Owl Face Opening */}
    <path
      d="M50 51L70 61C68 74 60 83 50 88C40 83 32 74 30 61L50 51Z"
      fill="#F4EFE6"
    />

    {/* Central Two-Tone Geometric Owl Beak */}
    <path d="M42 59L50 55V81L42 59Z" fill="#101D38" />
    <path d="M58 59L50 55V81L58 59Z" fill="#233E7B" />
  </svg>
);
