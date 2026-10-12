import React, { useState, useEffect } from 'react';
import { Cookie, Check } from 'lucide-react';
import { PolicyModalType } from './LegalModal';

interface CookieBannerProps {
  onOpenPolicy: (type: PolicyModalType) => void;
}

export const CookieBanner: React.FC<CookieBannerProps> = ({ onOpenPolicy }) => {
  const [hasConsented, setHasConsented] = useState<boolean | null>(null);

  useEffect(() => {
    const saved = localStorage.getItem('safeshare_cookie_consent');
    if (saved) {
      setHasConsented(true);
    } else {
      setHasConsented(false);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem('safeshare_cookie_consent', 'accepted');
    setHasConsented(true);
  };

  const handleOnlyEssential = () => {
    localStorage.setItem('safeshare_cookie_consent', 'essential_only');
    setHasConsented(true);
  };

  if (hasConsented === null || hasConsented === true) {
    return null;
  }

  return (
    <aside
      aria-label="Privacy and Cookie Notification"
      className="fixed bottom-0 inset-x-0 z-40 p-4 sm:p-6 bg-white/95 text-slate-800 border-t border-slate-200 shadow-2xl backdrop-blur-md"
    >
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start space-x-3 max-w-4xl">
          <div className="p-2 bg-emerald-50 text-[#169c46] rounded-lg shrink-0 mt-0.5 border border-emerald-200">
            <Cookie className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-900 flex items-center gap-2">
              <span>Zero-Tracker Architecture & Essential Local Storage Notice</span>
              <span className="text-[10px] font-mono bg-emerald-50 text-[#169c46] border border-emerald-200 px-1.5 py-0.5 rounded font-semibold">
                DPDP Act 2023 Compliant
              </span>
            </p>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              SafeShare respects your digital privacy: <strong>we do not use advertising or third-party profiling cookies</strong>.
              We only use essential browser storage for scan workflow sessions and your explicit consent preferences.
              Review our{' '}
              <button
                type="button"
                onClick={() => onOpenPolicy('cookies')}
                className="text-[#169c46] hover:text-emerald-700 underline font-semibold focus:outline-none focus:ring-1 focus:ring-[#1DB954] rounded px-0.5"
              >
                Cookie Policy
              </button>{' '}
              and{' '}
              <button
                type="button"
                onClick={() => onOpenPolicy('privacy')}
                className="text-[#169c46] hover:text-emerald-700 underline font-semibold focus:outline-none focus:ring-1 focus:ring-[#1DB954] rounded px-0.5"
              >
                Privacy Policy
              </button>.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 self-end md:self-center">
          <button
            type="button"
            onClick={handleOnlyEssential}
            className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 font-medium py-2 px-4 rounded-full transition focus:outline-none focus:ring-2 focus:ring-[#1DB954]"
          >
            Essential Only
          </button>
          <button
            type="button"
            onClick={handleAccept}
            className="text-xs bg-[#1DB954] hover:bg-[#1ED760] text-black font-bold py-2 px-4 rounded-full shadow-sm transition flex items-center space-x-1.5 focus:outline-none focus:ring-2 focus:ring-[#1ED760]"
          >
            <Check className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Acknowledge & Continue</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
