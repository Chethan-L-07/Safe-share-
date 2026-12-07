import React, { useState } from 'react';
import { OnlineMatch } from '../types';
import { safeshareApi } from '../services/api';
import {
  Search,
  ExternalLink,
  Mail,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
} from 'lucide-react';

interface OnlineCheckViewProps {
  imageHash: string;
  documentType: string;
  originalFile: File | null;
  initialMatches: OnlineMatch[] | null;
  onMatchesUpdated: (matches: OnlineMatch[]) => void;
  onDraftTakedown: (match: OnlineMatch) => void;
  onBack: () => void;
}

export const OnlineCheckView: React.FC<OnlineCheckViewProps> = ({
  imageHash,
  documentType,
  originalFile,
  initialMatches,
  onMatchesUpdated,
  onDraftTakedown,
  onBack,
}) => {
  const [matches, setMatches] = useState<OnlineMatch[] | null>(initialMatches);
  const [cached, setCached] = useState<boolean>(Boolean(initialMatches));
  const [publicUrl, setPublicUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleRunSearch = async () => {
    setLoading(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      const res = await safeshareApi.checkOnline({
        imageHash,
        documentType,
        publicImageUrl: publicUrl.trim() || undefined,
        file: originalFile,
      });

      if (res.requires_public_url) {
        setInfoMsg(res.message || 'Public URL required for SerpApi Google Lens lookup.');
        setMatches(res.matches || []);
      } else {
        setMatches(res.matches || []);
        setCached(res.cached);
        onMatchesUpdated(res.matches || []);
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.detail || 'Online check failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-lg font-semibold text-navy-900">
              Online check
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Search via SerpApi Google Lens to see if this document already appears publicly online. Results are cached by file hash so re-opening does not consume another search.
            </p>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="px-3.5 py-2 rounded-lg text-sm font-medium border border-slate-300 text-slate-700 hover:bg-slate-50 flex items-center space-x-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Download</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-8">
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Public image URL (optional — uploaded document is checked directly if blank)
            </label>
            <input
              type="url"
              value={publicUrl}
              onChange={(e) => setPublicUrl(e.target.value)}
              placeholder="https://example.com/suspected-exposed-image.jpg"
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-900/20 focus:border-navy-900"
            />
          </div>
          <div className="md:col-span-4">
            <button
              type="button"
              onClick={handleRunSearch}
              disabled={loading}
              className="w-full px-4 py-2.5 rounded-lg text-sm font-medium bg-navy-900 hover:bg-navy-800 text-white flex items-center justify-center space-x-2 transition disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Search className="w-4 h-4" />
              )}
              <span>{matches !== null ? 'View / Refresh check' : 'Run SerpApi Google Lens'}</span>
            </button>
          </div>
        </div>

        {/* Manual Backups */}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <span className="text-xs font-medium text-slate-500">Manual backups:</span>
          <a
            href="https://lens.google.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-300 bg-white text-navy-900 hover:bg-slate-50 flex items-center space-x-1.5"
          >
            <span>Check on Google Lens</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <a
            href="https://tineye.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-300 bg-white text-navy-900 hover:bg-slate-50 flex items-center space-x-1.5"
          >
            <span>Check on TinEye</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {errorMsg && (
          <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800 flex items-start space-x-2">
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {infoMsg && (
          <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-900 flex items-start space-x-2">
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>{infoMsg}</span>
          </div>
        )}
      </div>

      {/* Matches List */}
      {matches !== null && !infoMsg && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-navy-900">
              Matching pages ({matches.length})
            </h3>
            {cached && (
              <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Loaded from cache</span>
              </span>
            )}
          </div>

          {matches.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-600">
              No matching public pages were returned for this document.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {matches.map((m) => (
                <div
                  key={`${m.position}-${m.link}`}
                  className="p-4 sm:px-6 flex flex-wrap sm:flex-nowrap items-center justify-between gap-4 hover:bg-slate-50"
                >
                  <div className="flex items-center space-x-4 min-w-0">
                    {m.thumbnail ? (
                      <img
                        src={m.thumbnail}
                        alt={m.title}
                        className="w-16 h-16 rounded-lg object-cover border border-slate-200 flex-shrink-0 bg-slate-100"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-lg border border-slate-200 bg-slate-100 flex-shrink-0" />
                    )}
                    <div className="min-w-0 space-y-1">
                      <p className="text-xs font-medium text-slate-500">
                        {m.source || 'Web page'}
                      </p>
                      <p className="text-sm font-medium text-navy-900 truncate">
                        {m.title}
                      </p>
                      <a
                        href={m.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-navy-600 hover:underline inline-flex items-center space-x-1 max-w-full truncate"
                      >
                        <span className="truncate">{m.link}</span>
                        <ExternalLink className="w-3 h-3 flex-shrink-0" />
                      </a>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDraftTakedown(m)}
                    className="px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-300 bg-white text-navy-900 hover:bg-slate-100 flex items-center space-x-1.5 flex-shrink-0"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Draft takedown</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
