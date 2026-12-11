import React, { useState } from 'react';
import { History, Settings, FilePlus } from 'lucide-react';
import { SafeShareAnimatedLogo } from './SafeShareLogo';

interface NavbarProps {
  activePage: 'protect' | 'history';
  onNavigate: (page: 'protect' | 'history') => void;
  onOpenSettings: () => void;
  onNewScan: () => void;
  showNewScan: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  activePage,
  onNavigate,
  onOpenSettings,
  onNewScan,
  showNewScan,
}) => {
  const [logoReplayKey, setLogoReplayKey] = useState(0);

  return (
    <header className="bg-beige-50 border-b border-beige-300 sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            setLogoReplayKey((k) => k + 1);
            onNavigate('protect');
            onNewScan();
          }}
          className="group flex items-center text-left focus:outline-none"
          title="SafeShare — Click to return home & replay logo animation"
        >
          <SafeShareAnimatedLogo playKey={logoReplayKey} />
        </button>

        <nav className="flex items-center space-x-2">
          <button
            type="button"
            onClick={() => onNavigate('protect')}
            style={
              activePage === 'protect' ? { backgroundColor: 'var(--doc-primary)' } : undefined
            }
            className={`px-3.5 py-2 rounded-lg text-sm font-medium transition-colors duration-300 ${
              activePage === 'protect'
                ? 'jitter-btn text-beige-50'
                : 'text-beige-700 hover:text-navy-900 hover:bg-beige-200/70'
            }`}
          >
            <span>Protect</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('history')}
            style={
              activePage === 'history' ? { backgroundColor: 'var(--doc-primary)' } : undefined
            }
            className={`px-3.5 py-2 rounded-lg text-sm font-medium flex items-center space-x-1.5 transition-colors duration-300 ${
              activePage === 'history'
                ? 'jitter-btn text-beige-50'
                : 'text-beige-700 hover:text-navy-900 hover:bg-beige-200/70'
            }`}
          >
            <History className="w-4 h-4" />
            <span>History</span>
          </button>

          <button
            type="button"
            data-micron="pop"
            data-micron-duration="0.35"
            onClick={onOpenSettings}
            className="px-3 py-2 rounded-lg text-sm font-medium text-beige-800 hover:text-navy-900 bg-beige-100 hover:bg-beige-200 flex items-center space-x-1.5 transition border border-beige-300"
          >
            <Settings className="w-4 h-4" />
            <span className="hidden sm:inline">Settings</span>
          </button>

          {showNewScan && activePage === 'protect' && (
            <button
              type="button"
              data-micron="bounce"
              data-micron-duration="0.4"
              onClick={onNewScan}
              className="px-3 py-2 rounded-lg text-sm font-medium text-navy-900 bg-beige-200 hover:bg-beige-300/70 flex items-center space-x-1.5 transition border border-beige-300"
            >
              <FilePlus className="w-4 h-4" />
              <span className="hidden sm:inline">New upload</span>
            </button>
          )}
        </nav>
      </div>
    </header>
  );
};
