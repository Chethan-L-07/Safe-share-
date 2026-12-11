import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';

export const AUTH_STORAGE_KEY = 'safeshare_user_session';

export type AuthMode = 'guest' | 'google';

export interface UserSession {
  mode: AuthMode;
  name: string;
  email?: string;
  avatarUrl?: string;
  signedInAt: string;
}

export interface GoogleUserProfile {
  name: string;
  email?: string;
  avatarUrl?: string;
}

interface AuthContextValue {
  user: UserSession | null;
  loginAsGuest: () => void;
  loginWithGoogle: (profile: GoogleUserProfile) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function isValidSession(value: unknown): value is UserSession {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  if (candidate.mode !== 'guest' && candidate.mode !== 'google') return false;
  if (typeof candidate.name !== 'string' || !candidate.name.trim()) return false;
  if (typeof candidate.signedInAt !== 'string' || !candidate.signedInAt.trim()) return false;
  if (candidate.email !== undefined && typeof candidate.email !== 'string') return false;
  if (candidate.avatarUrl !== undefined && typeof candidate.avatarUrl !== 'string') return false;
  return true;
}

function readStoredSession(): UserSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return isValidSession(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function persistSession(session: UserSession | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (session) {
      window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
    } else {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota or restricted-mode errors
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserSession | null>(() => readStoredSession());

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === AUTH_STORAGE_KEY) {
        setUser(readStoredSession());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const loginAsGuest = useCallback(() => {
    const session: UserSession = {
      mode: 'guest',
      name: 'Guest User',
      signedInAt: new Date().toISOString(),
    };
    persistSession(session);
    setUser(session);
  }, []);

  const loginWithGoogle = useCallback((profile: GoogleUserProfile) => {
    const cleanName = profile.name.trim() || profile.email?.split('@')[0] || 'Google User';
    const session: UserSession = {
      mode: 'google',
      name: cleanName,
      email: profile.email?.trim() || undefined,
      avatarUrl: profile.avatarUrl?.trim() || undefined,
      signedInAt: new Date().toISOString(),
    };
    persistSession(session);
    setUser(session);
  }, []);

  const logout = useCallback(() => {
    persistSession(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loginAsGuest, loginWithGoogle, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
