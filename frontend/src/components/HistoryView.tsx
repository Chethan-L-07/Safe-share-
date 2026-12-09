import React, { useEffect, useState } from 'react';
import { HistoryRecord, OnlineMatch } from '../types';
import { safeshareApi } from '../services/api';
import { Trash2, ChevronDown, ChevronUp, Loader2, ExternalLink, Mail } from 'lucide-react';

interface HistoryViewProps {
  onDraftTakedown: (match: OnlineMatch, documentType: string) => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({ onDraftTakedown }) => {
  const [records, setRecords] = useState<HistoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadHistory = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await safeshareApi.getHistory();
      setRecords(data);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.detail || 'Could not load scan history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleDelete = async (id: string) => {
    try {
      await safeshareApi.deleteHistory(id);
      setRecords((prev) => prev.filter((r) => r.id !== id));
    } catch {
      // ignore
    }
  };

  if (loading) {
    return (
      <div className="bg-beige-50 rounded-xl border border-beige-300 p-12 text-center shadow-sm">
        <Loader2 className="w-6 h-6 animate-spin text-navy-900 mx-auto" />
        <p className="text-sm text-beige-700 mt-3">Loading saved scans...</p>
      </div>
    );
  }

  if (errorMsg) {
    return (
      <div className="bg-beige-50 rounded-xl border border-red-200 p-6 text-sm text-red-700">
        {errorMsg}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-navy-900">Scan history</h1>
          <p className="text-sm text-beige-700 mt-0.5">
            Only document metadata, format badges, and mask choices are saved. Original images and raw sensitive values are never stored.
          </p>
        </div>
      </div>

      {records.length === 0 ? (
        <div className="bg-beige-50 rounded-xl border border-beige-300 p-10 text-center text-sm text-beige-700 shadow-sm">
          No scan records saved yet.
        </div>
      ) : (
        <div className="space-y-3">
          {records.map((rec) => {
            const isExpanded = expandedId === rec.id;
            return (
              <div
                key={rec.id}
                className="bg-beige-50 rounded-xl border border-beige-300 shadow-sm overflow-hidden"
              >
                <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2.5">
                      <span className="font-semibold text-sm text-navy-900">
                        {rec.document_type}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-medium border ${
                          rec.verify_status === 'PASS'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        Verify: {rec.verify_passed}/{rec.verify_total} passed
                      </span>
                      {rec.online_matches && (
                        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-beige-200 text-beige-800 border border-beige-300">
                          {rec.online_matches.length} online matches cached
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-beige-600">
                      {rec.filename} · {new Date(rec.created_at).toLocaleString()} · Hash {rec.image_hash.slice(0, 12)}
                    </p>
                  </div>

                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : rec.id)}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium border border-beige-300 bg-beige-100 text-beige-800 hover:bg-beige-200 flex items-center space-x-1"
                    >
                      <span>{isExpanded ? 'Hide details' : 'View details'}</span>
                      {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(rec.id)}
                      className="p-1.5 rounded-lg text-beige-500 hover:text-red-600 hover:bg-beige-200"
                      title="Delete record"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="px-6 pb-5 pt-2 border-t border-beige-200 space-y-4">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="text-beige-600 border-b border-beige-200">
                            <th className="py-2 pr-4 font-medium">Field</th>
                            <th className="py-2 pr-4 font-medium">Printed label</th>
                            <th className="py-2 pr-4 font-medium">Format check</th>
                            <th className="py-2 pr-4 font-medium">Mask choice</th>
                            <th className="py-2 font-medium">OCR attack</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-beige-200/70">
                          {rec.fields.map((f) => (
                            <tr key={f.id}>
                              <td className="py-2 pr-4 font-medium text-navy-900">{f.category}</td>
                              <td className="py-2 pr-4 text-beige-700">{f.printed_label}</td>
                              <td className="py-2 pr-4">
                                <span
                                  className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                                    f.format_status === 'Format verified'
                                      ? 'bg-emerald-50 text-emerald-800'
                                      : f.format_status === 'Needs review'
                                      ? 'bg-amber-50 text-amber-800'
                                      : 'bg-beige-200 text-beige-800'
                                  }`}
                                >
                                  {f.format_status}
                                </span>
                              </td>
                              <td className="py-2 pr-4 text-beige-800 capitalize">
                                {f.masked ? f.mask_method : 'Not masked'}
                              </td>
                              <td className="py-2 font-medium text-beige-800">{f.verify_status}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {rec.online_matches && rec.online_matches.length > 0 && (
                      <div className="space-y-2 pt-2">
                        <p className="text-xs font-semibold text-navy-900">
                          Cached Online Check Results
                        </p>
                        <div className="space-y-2">
                          {rec.online_matches.map((m) => (
                            <div
                              key={`${m.position}-${m.link}`}
                              className="flex items-center justify-between gap-3 p-2.5 rounded-lg border border-beige-300 bg-beige-100"
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-medium text-navy-900 truncate">{m.title}</p>
                                <a
                                  href={m.link}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[11px] text-navy-600 hover:underline inline-flex items-center space-x-1 truncate max-w-md"
                                >
                                  <span className="truncate">{m.link}</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              </div>
                              <button
                                type="button"
                                onClick={() => onDraftTakedown(m, rec.document_type)}
                                className="px-2.5 py-1 rounded text-xs font-medium border border-beige-300 bg-beige-50 text-navy-900 hover:bg-beige-200 flex items-center space-x-1 flex-shrink-0"
                              >
                                <Mail className="w-3 h-3" />
                                <span>Draft takedown</span>
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
