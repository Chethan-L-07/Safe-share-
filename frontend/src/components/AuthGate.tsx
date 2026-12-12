import React, { useState } from 'react';
import {
  ShieldCheck,
  User,
  ArrowRight,
  Lock,
  Loader2,
  AlertCircle,
  X,
  CheckCircle2,
} from 'lucide-react';
import { SafeShareAnimatedLogo } from './SafeShareLogo';
import { useAuth, GoogleUserProfile } from '../context/AuthContext';

interface GoogleAccountsNamespace {
  id?: {
    initialize: (config: {
      client_id: string;
      callback: (response: { credential?: string }) => void;
    }) => void;
    prompt: (
      momentListener?: (notification: {
        isNotDisplayed?: () => boolean;
        isSkippedMoment?: () => boolean;
        getNotDisplayedReason?: () => string;
      }) => void
    ) => void;
  };
  oauth2?: {
    initTokenClient: (config: {
      client_id: string;
      scope: string;
      callback: (response: {
        access_token?: string;
        error?: string;
        error_description?: string;
      }) => void;
      error_callback?: (err: { type?: string; message?: string }) => void;
    }) => {
      requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
    };
  };
}

declare global {
  interface Window {
    google?: {
      accounts?: GoogleAccountsNamespace;
    };
  }
}

interface DemoGoogleAccount {
  name: string;
  email: string;
  initials: string;
}

const DEMO_GOOGLE_ACCOUNTS: DemoGoogleAccount[] = [
  {
    name: 'Aarav Mehta',
    email: 'aarav.mehta@gmail.com',
    initials: 'AM',
  },
  {
    name: 'Priya Sharma',
    email: 'priya.sharma@gmail.com',
    initials: 'PS',
  },
];

let gsiLoadPromise: Promise<void> | null = null;

function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Browser environment unavailable.'));
  }
  if (window.google?.accounts) {
    return Promise.resolve();
  }
  if (gsiLoadPromise) {
    return gsiLoadPromise;
  }

  gsiLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => {
          gsiLoadPromise = null;
          reject(new Error('Failed to load Google Sign-In script.'));
        },
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gsiLoadPromise = null;
      reject(new Error('Failed to load Google Sign-In script.'));
    };
    document.head.appendChild(script);
  });

  return gsiLoadPromise;
}

function decodeGoogleIdToken(jwt: string): GoogleUserProfile {
  const parts = jwt.split('.');
  if (parts.length < 2) {
    throw new Error('Invalid Google ID token.');
  }
  const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  const payload = JSON.parse(new TextDecoder().decode(bytes)) as {
    name?: string;
    email?: string;
    picture?: string;
  };
  return {
    name: payload.name || payload.email?.split('@')[0] || 'Google User',
    email: payload.email,
    avatarUrl: payload.picture,
  };
}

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
  const { loginAsGuest, loginWithGoogle } = useAuth();
  const [googleBusy, setGoogleBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showDemoPicker, setShowDemoPicker] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customEmail, setCustomEmail] = useState('');

  const googleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();

  const handleGoogleContinue = async () => {
    setErrorMsg(null);

    if (!googleClientId) {
      setShowDemoPicker(true);
      return;
    }

    setGoogleBusy(true);
    try {
      await loadGoogleIdentityScript();
      const accounts = window.google?.accounts;

      if (accounts?.oauth2) {
        const tokenClient = accounts.oauth2.initTokenClient({
          client_id: googleClientId,
          scope: 'openid email profile',
          callback: async (tokenResponse) => {
            if (tokenResponse.error || !tokenResponse.access_token) {
              setErrorMsg(
                tokenResponse.error_description ||
                  'Google sign-in was cancelled or could not be completed.'
              );
              setGoogleBusy(false);
              return;
            }
            try {
              const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
                headers: {
                  Authorization: `Bearer ${tokenResponse.access_token}`,
                },
              });
              if (!res.ok) {
                throw new Error('Could not fetch Google profile.');
              }
              const profile = (await res.json()) as {
                name?: string;
                email?: string;
                picture?: string;
              };
              loginWithGoogle({
                name: profile.name || profile.email?.split('@')[0] || 'Google User',
                email: profile.email,
                avatarUrl: profile.picture,
              });
            } catch (err: unknown) {
              const message =
                err instanceof Error ? err.message : 'Unable to retrieve Google account details.';
              setErrorMsg(message);
            } finally {
              setGoogleBusy(false);
            }
          },
          error_callback: () => {
            setErrorMsg('Google sign-in popup was closed or blocked by the browser.');
            setGoogleBusy(false);
          },
        });
        tokenClient.requestAccessToken({ prompt: 'select_account' });
        return;
      }

      if (accounts?.id) {
        accounts.id.initialize({
          client_id: googleClientId,
          callback: (resp) => {
            try {
              if (!resp.credential) {
                throw new Error('No Google credential returned.');
              }
              loginWithGoogle(decodeGoogleIdToken(resp.credential));
            } catch (err: unknown) {
              setErrorMsg(
                err instanceof Error ? err.message : 'Could not verify Google sign-in.'
              );
            } finally {
              setGoogleBusy(false);
            }
          },
        });
        accounts.id.prompt((notification) => {
          if (notification.isNotDisplayed?.() || notification.isSkippedMoment?.()) {
            setErrorMsg('Google One-Tap prompt was dismissed or unavailable.');
            setGoogleBusy(false);
          }
        });
        return;
      }

      throw new Error('Google Identity Services is unavailable.');
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to initialize Google Sign-In. You can continue as Guest below.'
      );
      setGoogleBusy(false);
    }
  };

  const handleSelectDemoAccount = (account: DemoGoogleAccount) => {
    setShowDemoPicker(false);
    loginWithGoogle({
      name: account.name,
      email: account.email,
    });
  };

  const handleCustomDemoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = customName.trim();
    const trimmedEmail = customEmail.trim();
    if (!trimmedName && !trimmedEmail) return;
    setShowDemoPicker(false);
    loginWithGoogle({
      name: trimmedName || trimmedEmail.split('@')[0],
      email: trimmedEmail || undefined,
    });
  };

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
          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="button"
            disabled={googleBusy}
            onClick={handleGoogleContinue}
            style={{ backgroundColor: 'var(--doc-primary)' }}
            className="jitter-btn w-full px-5 py-3 text-sm font-medium text-beige-50 flex items-center justify-center gap-2.5 disabled:opacity-60"
          >
            {googleBusy ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <span className="w-5 h-5 rounded-full bg-white flex items-center justify-center flex-shrink-0">
                <GoogleMark className="w-3.5 h-3.5" />
              </span>
            )}
            <span>{googleBusy ? 'Connecting to Google...' : 'Continue with Google'}</span>
            {!googleBusy && <ArrowRight className="w-4 h-4 opacity-85" />}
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

      {/* Lightweight Google Account Picker fallback when VITE_GOOGLE_CLIENT_ID is unset */}
      {showDemoPicker && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="google-demo-picker-title"
          className="fixed inset-0 z-50 bg-navy-950/50 flex items-center justify-center p-4"
        >
          <div className="bg-beige-50 rounded-xl border border-beige-300 shadow-lg max-w-sm w-full overflow-hidden">
            <div className="px-5 py-4 border-b border-beige-300 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <GoogleMark className="w-4 h-4" />
                <h2
                  id="google-demo-picker-title"
                  className="text-sm font-semibold text-navy-900"
                >
                  Choose a Google account
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowDemoPicker(false)}
                aria-label="Close account picker"
                className="p-1 rounded-lg text-beige-600 hover:text-navy-900 hover:bg-beige-200 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-xs text-beige-700">
                Preview mode: <code className="font-mono text-navy-900">VITE_GOOGLE_CLIENT_ID</code> is not configured, so select a test profile to preview the signed-in Google experience.
              </p>

              <div className="space-y-2">
                {DEMO_GOOGLE_ACCOUNTS.map((account) => (
                  <button
                    key={account.email}
                    type="button"
                    onClick={() => handleSelectDemoAccount(account)}
                    className="w-full p-3 rounded-lg border border-beige-300 bg-beige-100 hover:bg-beige-200/80 flex items-center justify-between gap-3 text-left transition"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-8 h-8 rounded-full bg-navy-900 text-beige-50 text-xs font-semibold flex items-center justify-center flex-shrink-0">
                        {account.initials}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-navy-900 truncate">
                          {account.name}
                        </p>
                        <p className="text-xs text-beige-700 truncate">{account.email}</p>
                      </div>
                    </div>
                    <CheckCircle2 className="w-4 h-4 text-beige-500 flex-shrink-0" />
                  </button>
                ))}
              </div>

              <form onSubmit={handleCustomDemoSubmit} className="pt-3 border-t border-beige-200 space-y-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-beige-600">
                  Or enter custom profile
                </p>
                <input
                  type="text"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Full name"
                  className="w-full px-3 py-2 rounded-lg border border-beige-300 bg-white text-xs text-navy-900 placeholder:text-beige-500 focus:outline-none focus:border-navy-900"
                />
                <input
                  type="email"
                  value={customEmail}
                  onChange={(e) => setCustomEmail(e.target.value)}
                  placeholder="Email address (optional)"
                  className="w-full px-3 py-2 rounded-lg border border-beige-300 bg-white text-xs text-navy-900 placeholder:text-beige-500 focus:outline-none focus:border-navy-900"
                />
                <button
                  type="submit"
                  disabled={!customName.trim() && !customEmail.trim()}
                  className="w-full px-4 py-2 rounded-lg text-xs font-medium bg-navy-900 text-beige-50 hover:bg-navy-800 disabled:opacity-50 transition"
                >
                  Sign in with profile
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
