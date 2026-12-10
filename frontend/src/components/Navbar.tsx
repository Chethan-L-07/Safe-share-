import React from 'react';
import { History, Settings, FilePlus } from 'lucide-react';
import { SafeShareLogoMark } from './SafeShareLogo';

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
  return (
    <header className="bg-beige-50 border-b border-beige-300 sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            onNavigate('protect');
            onNewScan();
          }}
          className="flex items-center space-x-3 text-left focus:outline-none"
        >
          <SafeShareLogoMark size={38} />
          <div>
            <span className="font-bold text-lg text-navy-900 tracking-tight block leading-none">
              SafeShare
            </span>
            <span className="text-[10px] font-semibold tracking-widest uppercase text-beige-600 block mt-1 leading-none">
              Indian Document Privacy
            </span>
          </div>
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
                ? 'text-beige-50'
                : 'text-beige-700 hover:text-navy-900 hover:bg-beige-200/70'
            }`}
          >
            Protect
          </button>

          <button
            type="button"
            onClick={() => onNavigate('history')}
            style={
              activePage === 'history' ? { backgroundColor: 'var(--doc-primary)' } : undefined
            }
            className={`px-3.5 py-2 rounded-lg text-sm font-medium flex items-center space-x-1.5 transition-colors duration-300 ${
              activePage === 'history'
                ? 'text-beige-50'
                : 'text-beige-700 hover:text-navy-900 hover:bg-beige-200/70'
            }`}
          >
            <History className="w-4 h-4" />
            <span>History</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="px-3 py-2 rounded-lg text-sm font-medium text-beige-800 hover:text-navy-900 bg-beige-100 hover:bg-beige-200 flex items-center space-x-1.5 transition border border-beige-300"
          >
            <Settings className="w-4 h-4" />
            <span className="hidden sm:inline">Settings</span>
          </button>

          {showNewScan && activePage === 'protect' && (
            <button
              type="button"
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
