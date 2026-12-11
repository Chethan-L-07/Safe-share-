import React, { useState, useEffect } from 'react';
import { History, Settings, FilePlus, LogOut, LogIn, User } from 'lucide-react';
import { SafeShareAnimatedLogo } from './SafeShareLogo';
import { useAuth } from '../context/AuthContext';

interface NavbarProps {
  activePage: 'protect' | 'history';
  onNavigate: (page: 'protect' | 'history') => void;
  onOpenSettings: () => void;
  onNewScan: () => void;
  showNewScan: boolean;
  onSignOut?: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const Navbar: React.FC<NavbarProps> = ({
  activePage,
  onNavigate,
  onOpenSettings,
  onNewScan,
  showNewScan,
  onSignOut,
}) => {
  const [logoReplayKey, setLogoReplayKey] = useState(0);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const { user, logout } = useAuth();

  useEffect(() => {
    setAvatarFailed(false);
  }, [user?.avatarUrl]);

  const handleSignOutClick = () => {
    if (onSignOut) {
      onSignOut();
    } else {
      logout();
    }
  };

  return (
    <header className="bg-beige-50 border-b border-beige-300 sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            setLogoReplayKey((k) => k + 1);
            onNavigate('protect');
            onNewScan();
          }}
          className="group flex items-center text-left focus:outline-none flex-shrink-0"
          title="SafeShare — Click to return home & replay logo animation"
        >
          <SafeShareAnimatedLogo playKey={logoReplayKey} />
        </button>

        <nav className="flex items-center space-x-1.5 sm:space-x-2 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('protect')}
            style={
              activePage === 'protect' ? { backgroundColor: 'var(--doc-primary)' } : undefined
            }
            className={`px-2.5 sm:px-3.5 py-2 rounded-lg text-sm font-medium transition-colors duration-300 ${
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
            className={`px-2.5 sm:px-3.5 py-2 rounded-lg text-sm font-medium flex items-center space-x-1.5 transition-colors duration-300 ${
              activePage === 'history'
                ? 'jitter-btn text-beige-50'
                : 'text-beige-700 hover:text-navy-900 hover:bg-beige-200/70'
            }`}
          >
            <History className="w-4 h-4" />
            <span className="hidden sm:inline">History</span>
          </button>

          <button
            type="button"
            data-micron="pop"
            data-micron-duration="0.35"
            onClick={onOpenSettings}
            className="px-2.5 sm:px-3 py-2 rounded-lg text-sm font-medium text-beige-800 hover:text-navy-900 bg-beige-100 hover:bg-beige-200 flex items-center space-x-1.5 transition border border-beige-300"
            title="Provider settings"
          >
            <Settings className="w-4 h-4" />
            <span className="hidden md:inline">Settings</span>
          </button>

          {showNewScan && activePage === 'protect' && (
            <button
              type="button"
              data-micron="bounce"
              data-micron-duration="0.4"
              onClick={onNewScan}
              className="px-2.5 sm:px-3 py-2 rounded-lg text-sm font-medium text-navy-900 bg-beige-200 hover:bg-beige-300/70 flex items-center space-x-1.5 transition border border-beige-300"
              title="New upload"
            >
              <FilePlus className="w-4 h-4" />
              <span className="hidden lg:inline">New upload</span>
            </button>
          )}

          {user && (
            <div className="flex items-center pl-1 sm:pl-2 ml-0.5 sm:ml-1 border-l border-beige-300">
              {user.mode === 'google' ? (
                <div
                  className="inline-flex items-center gap-2 pl-1.5 pr-1.5 py-1 rounded-full bg-beige-100 border border-beige-300 max-w-[175px] sm:max-w-[220px]"
                  title={user.email ? `${user.name} (${user.email})` : user.name}
                >
                  {user.avatarUrl && !avatarFailed ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.name}
                      onError={() => setAvatarFailed(true)}
                      referrerPolicy="no-referrer"
                      className="w-6 h-6 rounded-full object-cover border border-beige-300 flex-shrink-0"
                    />
                  ) : (
                    <span className="w-6 h-6 rounded-full bg-navy-900 text-beige-50 text-[10px] font-semibold flex items-center justify-center flex-shrink-0">
                      {getInitials(user.name)}
                    </span>
                  )}
                  <span className="hidden sm:inline text-xs font-medium text-navy-900 truncate">
                    {user.name}
                  </span>
                  <button
                    type="button"
                    onClick={handleSignOutClick}
                    aria-label="Sign out"
                    title="Sign out"
                    className="p-1 rounded-full text-beige-700 hover:text-navy-950 hover:bg-beige-200 transition flex-shrink-0"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full bg-beige-100 border border-beige-300">
                  <User className="w-3.5 h-3.5 text-beige-700 flex-shrink-0" />
                  <span className="text-xs font-medium text-beige-800">Guest</span>
                  <button
                    type="button"
                    onClick={handleSignOutClick}
                    title="Sign in or switch account"
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-navy-900 text-beige-50 hover:bg-navy-800 transition flex-shrink-0"
                  >
                    <LogIn className="w-3 h-3" />
                    <span className="hidden sm:inline">Sign In</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </nav>
      </div>
    </header>
  );
};
