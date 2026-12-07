import React from 'react';
import { Shield, History, Settings, FilePlus } from 'lucide-react';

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
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            onNavigate('protect');
            onNewScan();
          }}
          className="flex items-center space-x-2.5 text-left focus:outline-none"
        >
          <div className="w-9 h-9 rounded-lg bg-navy-900 text-white flex items-center justify-center">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <span className="font-semibold text-base text-navy-900 tracking-tight block leading-tight">
              SafeShare
            </span>
            <span className="text-xs text-slate-500 block leading-tight">
              Indian Document Privacy
            </span>
          </div>
        </button>

        <nav className="flex items-center space-x-2">
          <button
            type="button"
            onClick={() => onNavigate('protect')}
            className={`px-3.5 py-2 rounded-lg text-sm font-medium transition ${
              activePage === 'protect'
                ? 'bg-navy-900 text-white'
                : 'text-slate-600 hover:text-navy-900 hover:bg-slate-100'
            }`}
          >
            Protect
          </button>

          <button
            type="button"
            onClick={() => onNavigate('history')}
            className={`px-3.5 py-2 rounded-lg text-sm font-medium flex items-center space-x-1.5 transition ${
              activePage === 'history'
                ? 'bg-navy-900 text-white'
                : 'text-slate-600 hover:text-navy-900 hover:bg-slate-100'
            }`}
          >
            <History className="w-4 h-4" />
            <span>History</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:text-navy-900 hover:bg-slate-100 flex items-center space-x-1.5 transition border border-slate-200"
          >
            <Settings className="w-4 h-4" />
            <span className="hidden sm:inline">Settings</span>
          </button>

          {showNewScan && activePage === 'protect' && (
            <button
              type="button"
              onClick={onNewScan}
              className="px-3 py-2 rounded-lg text-sm font-medium text-navy-900 bg-slate-100 hover:bg-slate-200 flex items-center space-x-1.5 transition"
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
