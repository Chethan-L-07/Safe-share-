import React, { useEffect, useRef } from 'react';

interface ThunderWavesBackdropProps {
  primaryColor?: string;
  accentColor?: string;
}

interface BoltSegment {
  x: number;
  y: number;
}

interface Bolt {
  segments: BoltSegment[];
  alpha: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
}

/**
 * First-page (Upload) animated canvas matching the user's Lightning + glowing particles script,
 * tuned cleanly for contrast on SafeShare's warm beige backdrop.
 */
export const ThunderWavesBackdrop: React.FC<ThunderWavesBackdropProps> = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const CONFIG = {
      particleCount: 65,
      boltChance: 0.018,
      glowColor: '#0ea5e9',
      haloColor: '#38bdf8',
      coreColor: '#e0f2fe',
    };

    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId = 0;
    const particles: Particle[] = [];
    const bolts: Bolt[] = [];
    let flashOpacity = 0;

    const resetParticle = (p: Partial<Particle>, spawnBottom = false): Particle => ({
      x: Math.random() * width,
      y: spawnBottom ? height + 10 : Math.random() * height,
      vx: (Math.random() - 0.5) * 0.6,
      vy: -Math.random() * 0.8 - 0.2,
      radius: Math.random() * 2.1 + 0.7,
      alpha: Math.random() * 0.45 + 0.2,
      ...p,
    });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    for (let i = 0; i < CONFIG.particleCount; i++) {
      particles.push(resetParticle({}, false));
    }

    const createBolt = (startX = Math.random() * width, startY = 0) => {
      const segments: BoltSegment[] = [];
      let x = startX;
      let y = startY;
      const targetY = height * (0.5 + Math.random() * 0.5);

      segments.push({ x, y });
      while (y < targetY) {
        x += (Math.random() - 0.5) * 60;
        y += Math.random() * 28 + 12;
        segments.push({ x, y });
      }

      bolts.push({ segments, alpha: 1 });
      flashOpacity = 0.09;
    };

    // Initial bolt on entry
    createBolt(width * 0.18, 0);

    const onPointerDown = (e: PointerEvent) => {
      createBolt(e.clientX, 0);
    };

    window.addEventListener('pointerdown', onPointerDown, { passive: true });

    const animate = () => {
      ctx.clearRect(0, 0, width, height);

      if (flashOpacity > 0) {
        ctx.fillStyle = `rgba(56, 189, 248, ${flashOpacity})`;
        ctx.fillRect(0, 0, width, height);
        flashOpacity -= 0.008;
      }

      ctx.save();
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10 || p.x < -10 || p.x > width + 10) {
          particles[i] = resetParticle({}, true);
          continue;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(14, 165, 233, ${p.alpha})`;
        ctx.shadowBlur = 10;
        ctx.shadowColor = CONFIG.haloColor;
        ctx.fill();
      }
      ctx.restore();

      if (Math.random() < CONFIG.boltChance) {
        createBolt();
      }

      for (let i = bolts.length - 1; i >= 0; i--) {
        const bolt = bolts[i];
        ctx.save();
        ctx.globalAlpha = bolt.alpha;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        ctx.beginPath();
        ctx.moveTo(bolt.segments[0].x, bolt.segments[0].y);
        for (let j = 1; j < bolt.segments.length; j++) {
          ctx.lineTo(bolt.segments[j].x, bolt.segments[j].y);
        }
        ctx.strokeStyle = CONFIG.glowColor;
        ctx.lineWidth = 4;
        ctx.shadowBlur = 22;
        ctx.shadowColor = CONFIG.haloColor;
        ctx.stroke();

        ctx.strokeStyle = CONFIG.coreColor;
        ctx.lineWidth = 1.5;
        ctx.shadowBlur = 0;
        ctx.stroke();
        ctx.restore();

        bolt.alpha -= 0.045;
        if (bolt.alpha <= 0) {
          bolts.splice(i, 1);
        }
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0"
    />
  );
};
