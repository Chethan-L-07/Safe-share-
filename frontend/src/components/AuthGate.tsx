import React from 'react';
import { ShieldCheck, User, ArrowRight, Lock } from 'lucide-react';
import { SafeShareAnimatedLogo } from './SafeShareLogo';
import { useAuth } from '../context/AuthContext';

const GoogleMark: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3.01h3.88c2.27-2.09 3.54-5.17 3.54-8.88Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3.01c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.27v3.1A12 12 0 0 0 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28v-3.1H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.38l4.01-3.1Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.62l4.01 3.1c.95-2.84 3.6-4.95 6.72-4.95Z"
    />
  </svg>
);

export const AuthGate: React.FC = () => {
  const { loginAsGuest } = useAuth();

  return (
    <div className="relative z-10 min-h-screen flex flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md bg-beige-50 rounded-xl border border-beige-300 shadow-sm overflow-hidden animate-step-enter">
        {/* Branding Header */}
        <div className="px-7 pt-7 pb-6 border-b border-beige-300 bg-beige-50 space-y-4">
          <div className="flex items-center justify-between">
            <SafeShareAnimatedLogo />
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-beige-200 text-beige-800 border border-beige-300">
              <ShieldCheck className="w-3.5 h-3.5 text-navy-900" />
              <span>Zero-Retention</span>
            </span>
          </div>

          <div className="space-y-1.5">
            <h1 className="text-xl font-semibold text-navy-950 tracking-tight">
              Zero-Retention Indian ID Privacy &amp; Redaction
            </h1>
            <p className="text-sm text-beige-700 leading-relaxed">
              Detect sensitive fields, mask documents in your browser, and verify redaction with local OCR before sharing.
            </p>
          </div>
        </div>

        {/* Access Options */}
        <div className="p-7 space-y-4">
          <button
            type="button"
            disabled
            style={{ backgroundColor: 'var(--doc-primary)' }}
            className="jitter-btn w-full px-5 py-3 text-sm font-medium text-beige-50 flex items-center justify-center gap-2.5 disabled:opacity-60"
          >
            <span className="w-5 h-5 rounded-full bg-white flex items-center justify-center flex-shrink-0">
              <GoogleMark className="w-3.5 h-3.5" />
            </span>
            <span>Continue with Google</span>
            <ArrowRight className="w-4 h-4 opacity-85" />
          </button>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-beige-300" />
            <span className="px-3 text-[11px] font-medium uppercase tracking-wider text-beige-600">
              or
            </span>
            <div className="flex-grow border-t border-beige-300" />
          </div>

          <button
            type="button"
            data-micron="pop"
            data-micron-duration="0.35"
            onClick={loginAsGuest}
            className="w-full px-5 py-2.5 rounded-lg text-sm font-medium border border-beige-300 bg-beige-100 hover:bg-beige-200 text-navy-900 flex items-center justify-center gap-2 transition"
          >
            <User className="w-4 h-4 text-navy-800" />
            <span>Continue as Guest</span>
          </button>

          <div className="pt-2 border-t border-beige-200 flex items-start gap-2.5 text-xs text-beige-700 leading-relaxed">
            <Lock className="w-3.5 h-3.5 text-navy-800 flex-shrink-0 mt-0.5" />
            <p>
              Guest sessions run locally without account creation. Original document images stay strictly in browser memory and are never saved.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
