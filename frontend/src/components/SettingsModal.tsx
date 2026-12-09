import React, { useEffect, useState } from 'react';
import { AISettingsState } from '../types';
import { safeshareApi } from '../services/api';
import { X, Loader2 } from 'lucide-react';

interface SettingsModalProps {
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ onClose }) => {
  const [settings, setSettings] = useState<AISettingsState | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    safeshareApi
      .getSettings()
      .then(setSettings)
      .catch(() => setErrorMsg('Could not load server settings.'));
  }, []);

  const handleToggleGemini = async () => {
    if (!settings) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      const updated = await safeshareApi.updateSettings(!settings.gemini_fallback_enabled);
      setSettings(updated);
    } catch {
      setErrorMsg('Failed to update setting.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-navy-950/50 flex items-center justify-center p-4">
      <div className="bg-beige-50 rounded-xl border border-beige-300 shadow-lg max-w-md w-full overflow-hidden">
        <div className="px-6 py-4 border-b border-beige-300 flex items-center justify-between">
          <h3 className="text-base font-semibold text-navy-900">Provider settings</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-beige-600 hover:text-navy-900 hover:bg-beige-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {!settings ? (
            <div className="flex items-center space-x-2 text-sm text-beige-700">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Loading server configuration...</span>
            </div>
          ) : (
            <>
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between py-2 border-b border-beige-200">
                  <span className="text-beige-700">Primary vision provider (OpenAI)</span>
                  <span
                    className={`px-2 py-0.5 rounded text-xs font-medium ${
                      settings.primary_configured
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-beige-200 text-beige-700'
                    }`}
                  >
                    {settings.primary_configured ? 'Configured' : 'Not set'}
                  </span>
                </div>

                <div className="flex items-center justify-between py-2 border-b border-beige-200">
                  <span className="text-beige-700">Gemini API secret</span>
                  <span
                    className={`px-2 py-0.5 rounded text-xs font-medium ${
                      settings.gemini_configured
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-beige-200 text-beige-700'
                    }`}
                  >
                    {settings.gemini_configured ? 'Configured' : 'Not set'}
                  </span>
                </div>

                <div className="flex items-center justify-between py-2 border-b border-beige-200">
                  <span className="text-beige-700">SerpApi (Online Check)</span>
                  <span
                    className={`px-2 py-0.5 rounded text-xs font-medium ${
                      settings.serpapi_configured
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : 'bg-beige-200 text-beige-700'
                    }`}
                  >
                    {settings.serpapi_configured ? 'Configured' : 'Not set'}
                  </span>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-beige-300 bg-beige-100 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-navy-900">Gemini fallback provider</p>
                  <p className="text-xs text-beige-700 mt-0.5">
                    Switched off by default. Turn on to allow server-side Gemini vision when the primary provider is unavailable.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleToggleGemini}
                  aria-pressed={settings.gemini_fallback_enabled}
                  className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                    settings.gemini_fallback_enabled ? 'bg-navy-900' : 'bg-beige-400'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-beige-50 shadow transition ${
                      settings.gemini_fallback_enabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </>
          )}

          {errorMsg && <p className="text-xs text-red-600">{errorMsg}</p>}
        </div>

        <div className="px-6 py-3.5 bg-beige-100 border-t border-beige-300 text-right">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-navy-900 text-beige-50 hover:bg-navy-800"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
