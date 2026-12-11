import React from 'react';

/**
 * Concentric counter-rotating geometric squares backdrop recreated directly from the
 * Jitter Lottie animation (4 nested squares at 1600/960/540/240 proportions,
 * staggered scale-in, and 180° / 360° / 720° / 1080° 15s continuous rotations).
 */
export const JitterGeometryBackdrop: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden flex items-center justify-center"
    >
      {/* Layer 1: 1600px proportional square (#748CAB, -45deg -> 135deg) */}
      <div
        className="absolute flex items-center justify-center jitter-geo-intro"
        style={{ animationDelay: '0ms' }}
      >
        <div
          className="jitter-spin-180 w-[84vmax] h-[84vmax]"
          style={{
            backgroundColor: 'rgba(116, 140, 171, 0.16)',
            border: '1px solid rgba(116, 140, 171, 0.24)',
          }}
        />
      </div>

      {/* Layer 2: 960px proportional square (#3E5C76, -45deg -> 315deg) */}
      <div
        className="absolute flex items-center justify-center jitter-geo-intro"
        style={{ animationDelay: '100ms' }}
      >
        <div
          className="jitter-spin-360 w-[52vmax] h-[52vmax]"
          style={{
            backgroundColor: 'rgba(62, 92, 118, 0.14)',
            border: '1px solid rgba(62, 92, 118, 0.22)',
          }}
        />
      </div>

      {/* Layer 3: 540px proportional square (#748CAB, 45deg -> 765deg) */}
      <div
        className="absolute flex items-center justify-center jitter-geo-intro"
        style={{ animationDelay: '200ms' }}
      >
        <div
          className="jitter-spin-720 w-[30vmax] h-[30vmax]"
          style={{
            backgroundColor: 'rgba(116, 140, 171, 0.18)',
            border: '1px solid rgba(116, 140, 171, 0.28)',
          }}
        />
      </div>

      {/* Layer 4: 240px inner diamond (#3E5C76, 45deg -> 1125deg) */}
      <div
        className="absolute flex items-center justify-center jitter-geo-intro"
        style={{ animationDelay: '300ms' }}
      >
        <div
          className="jitter-spin-1080 w-[14vmax] h-[14vmax]"
          style={{
            backgroundColor: 'rgba(62, 92, 118, 0.20)',
            border: '1px solid rgba(62, 92, 118, 0.30)',
          }}
        />
      </div>
    </div>
  );
};
