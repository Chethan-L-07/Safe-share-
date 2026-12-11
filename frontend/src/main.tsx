import React from 'react';
import ReactDOM from 'react-dom/client';
import 'webkul-micron/dist/css/micron.min.css';
import App from './App';
import './index.css';

// Delegated Micron.JS & Jitter button animation runner (React-safe without DOM mutation)
if (typeof window !== 'undefined') {
  window.addEventListener(
    'pointermove',
    (e) => {
      const btn = (e.target as HTMLElement | null)?.closest?.('.jitter-btn') as HTMLElement | null;
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      btn.style.setProperty('--jx', `${e.clientX - rect.left}px`);
      btn.style.setProperty('--jy', `${e.clientY - rect.top}px`);
    },
    { passive: true }
  );

  window.addEventListener(
    'click',
    (e) => {
      const targetEl = e.target as HTMLElement | null;

      // Trigger Jitter click squish + light burst
      const jitterEl = targetEl?.closest?.('.jitter-btn') as HTMLElement | null;
      if (jitterEl) {
        jitterEl.classList.remove('jitter-clicked');
        void jitterEl.offsetWidth;
        jitterEl.classList.add('jitter-clicked');
      }

      // Trigger Micron.JS micro-interaction
      const target = targetEl?.closest?.('[data-micron]') as HTMLElement | null;
      if (!target) return;

      const interaction = target.dataset.micron;
      if (!interaction) return;

      const bind = target.dataset.micronBind === 'true';
      const boundEl =
        bind && target.dataset.micronId
          ? document.getElementById(target.dataset.micronId)
          : target;
      if (!boundEl) return;

      const cls = `mjs-${interaction}`;
      const duration = Number(target.dataset.micronDuration);
      const timing = target.dataset.micronTiming || 'ease-in-out';

      boundEl.classList.remove(cls, 'mjs-linear', 'mjs-ease-in', 'mjs-ease-out', 'mjs-ease-in-out');
      void boundEl.offsetWidth;
      boundEl.style.animationDuration = `${Number.isFinite(duration) && duration > 0 ? duration : 0.45}s`;
      boundEl.classList.add(cls, `mjs-${timing}`);
    },
    true
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
