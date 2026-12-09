import React, { useState } from 'react';
import { OnlineMatch } from '../types';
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
  matches: OnlineMatch[] | null;
  cached: boolean;
  loading: boolean;
  errorMsg: string | null;
  onRunSearch: (publicUrl?: string) => void;
  onDraftTakedown: (match: OnlineMatch) => void;
  onBack: () => void;
}

export const OnlineCheckView: React.FC<OnlineCheckViewProps> = ({
  matches,
  cached,
  loading,
  errorMsg,
  onRunSearch,
  onDraftTakedown,
  onBack,
}) => {
  const [publicUrl, setPublicUrl] = useState('');

  return (
    <div className="space-y-6">
      <div className="bg-beige-50 rounded-xl border border-beige-300 shadow-sm p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-beige-300 pb-4">
          <div>
            <h2 className="text-lg font-semibold text-navy-900">
              Online check
            </h2>
            <p className="text-sm text-beige-700 mt-1">
              Searches via SerpApi Google Lens automatically to check if this document appears publicly online. Results are cached by file hash so re-opening does not consume another search.
            </p>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="px-3.5 py-2 rounded-lg text-sm font-medium border border-beige-300 bg-beige-100 text-beige-800 hover:bg-beige-200 flex items-center space-x-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Download</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-8">
            <label className="block text-xs font-medium text-beige-800 mb-1.5">
              Public image URL (optional — uploaded document is searched automatically)
            </label>
            <input
              type="url"
              value={publicUrl}
              onChange={(e) => setPublicUrl(e.target.value)}
              placeholder="https://example.com/suspected-exposed-image.jpg"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-beige-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-900/20 focus:border-navy-900"
            />
          </div>
          <div className="md:col-span-4">
            <button
              type="button"
              onClick={() => onRunSearch(publicUrl.trim() || undefined)}
              disabled={loading}
              className="w-full px-4 py-2.5 rounded-lg text-sm font-medium bg-navy-900 hover:bg-navy-800 text-beige-50 flex items-center justify-center space-x-2 transition disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Search className="w-4 h-4" />
              )}
              <span>{loading ? 'Searching Google Lens...' : 'Refresh search'}</span>
            </button>
          </div>
        </div>

        {/* Manual Backups */}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <span className="text-xs font-medium text-beige-600">Manual backups:</span>
          <a
            href="https://lens.google.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 rounded-lg text-xs font-medium border border-beige-300 bg-beige-100 text-navy-900 hover:bg-beige-200 flex items-center space-x-1.5"
          >
            <span>Check on Google Lens</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <a
            href="https://tineye.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 rounded-lg text-xs font-medium border border-beige-300 bg-beige-100 text-navy-900 hover:bg-beige-200 flex items-center space-x-1.5"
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
      </div>

      {/* Loading Card */}
      {loading && matches === null && (
        <div className="bg-beige-50 rounded-xl border border-beige-300 shadow-sm p-10 text-center space-y-3">
          <Loader2 className="w-6 h-6 animate-spin text-navy-900 mx-auto" />
          <p className="text-sm font-medium text-navy-900">
            Searching public web via SerpApi Google Lens...
          </p>
          <p className="text-xs text-beige-600">
            Checking exact and visual matches across indexed webpages.
          </p>
        </div>
      )}

      {/* Matches List */}
      {matches !== null && (
        <div className="bg-beige-50 rounded-xl border border-beige-300 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-beige-300 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-navy-900">
              Matching pages ({matches.length})
            </h3>
            {cached && (
              <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-beige-200 text-beige-800 border border-beige-300">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Loaded from cache</span>
              </span>
            )}
          </div>

          {matches.length === 0 ? (
            <div className="p-8 text-center text-sm text-beige-700">
              No matching public pages were returned for this document.
            </div>
          ) : (
            <div className="divide-y divide-beige-200">
              {matches.map((m) => (
                <div
                  key={`${m.position}-${m.link}`}
                  className="p-4 sm:px-6 flex flex-wrap sm:flex-nowrap items-center justify-between gap-4 hover:bg-beige-100/70"
                >
                  <div className="flex items-center space-x-4 min-w-0">
                    {m.thumbnail ? (
                      <img
                        src={m.thumbnail}
                        alt={m.title}
                        className="w-16 h-16 rounded-lg object-cover border border-beige-300 flex-shrink-0 bg-beige-200"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-lg border border-beige-300 bg-beige-200 flex-shrink-0" />
                    )}
                    <div className="min-w-0 space-y-1">
                      <p className="text-xs font-medium text-beige-600">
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
                    className="px-3.5 py-2 rounded-lg text-xs font-medium border border-beige-300 bg-beige-100 text-navy-900 hover:bg-beige-200 flex items-center space-x-1.5 flex-shrink-0"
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
