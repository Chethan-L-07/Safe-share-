import React from 'react';
import { FlaskConical, PlusCircle } from 'lucide-react';

interface NavbarProps {
  currentStep?: string;
  onReset?: () => void;
  onOpenPolicy?: (type: 'privacy' | 'terms' | 'cookies' | 'refund' | 'legal') => void;
  onOpenBenchmark?: () => void;
  isBenchmarkOpen?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  onReset,
  onOpenBenchmark,
  isBenchmarkOpen,
}) => {
  return (
    <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-xl border-b border-slate-200 text-slate-900 transition-all shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo & Tagline */}
        <div
          className="flex items-center space-x-3 cursor-pointer group focus:outline-none focus:ring-2 focus:ring-[#1DB954] rounded-xl p-1.5 transition"
          onClick={onReset}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onReset?.();
            }
          }}
          aria-label="SafeShare Home and Reset Scan"
        >
          <div className="relative">
            <div className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center shadow-sm group-hover:border-[#1DB954] transition duration-300">
              <img src="/favicon-32x32.png" alt="SafeShare MediMask Logo" className="w-6 h-6 object-contain" />
            </div>
            <span className="absolute -bottom-0.5 -right-0.5 flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#1ED760] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#1DB954]"></span>
            </span>
          </div>

          <div>
            <div className="flex items-center space-x-2">
              <span className="font-extrabold text-lg tracking-tight text-slate-900 group-hover:text-[#169c46] transition">
                SafeShare
              </span>
              <span className="text-[10px] bg-[#1DB954]/15 text-[#169c46] font-mono px-2 py-0.5 rounded-full border border-[#1DB954]/30 font-semibold tracking-wide">
                AI-VERIFIED
              </span>
            </div>
            <p className="text-[11px] text-slate-500 hidden sm:block">
              Selective Detection &bull; Closed-Loop Anonymization &bull; Zero Leakage
            </p>
          </div>
        </div>

        {/* Navigation & Controls */}
        <div className="flex items-center space-x-3 md:space-x-4">
          {/* Academic Research Lab Pill */}
          {onOpenBenchmark && (
            <button
              type="button"
              onClick={onOpenBenchmark}
              className={`text-xs px-3.5 py-1.5 rounded-full border font-medium flex items-center space-x-2 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#1DB954] hover:scale-105 ${
                isBenchmarkOpen
                  ? 'bg-[#1DB954] text-black font-bold border-[#1ED760] shadow-lg shadow-[#1DB954]/30'
                  : 'bg-slate-100 text-[#169c46] border-[#1DB954]/30 hover:bg-slate-200 hover:border-[#1DB954]'
              }`}
              aria-label="Open Academic Research and Benchmark Lab"
            >
              <FlaskConical className="w-3.5 h-3.5 text-current" aria-hidden="true" />
              <span>Research Lab</span>
              <span className={`text-[9px] font-mono px-1.5 py-0.2 rounded-full border ${
                isBenchmarkOpen
                  ? 'bg-black/20 text-black border-black/30'
                  : 'bg-[#1DB954]/15 text-[#169c46] border-[#1DB954]/30'
              }`}>
                2026
              </span>
            </button>
          )}

          {/* Reset / New Scan Button */}
          {onReset && (
            <button
              onClick={onReset}
              className="text-xs text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-3.5 py-1.5 rounded-full border border-slate-300 flex items-center space-x-1.5 transition shadow-sm hover:scale-105 focus:outline-none focus:ring-2 focus:ring-[#1DB954]"
              aria-label="Start a new image privacy scan"
            >
              <PlusCircle className="w-3.5 h-3.5 text-slate-500" />
              <span className="font-medium">New Scan</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
