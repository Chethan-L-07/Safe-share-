import React, { useState } from 'react';
import { Exposure } from '../types';
import { ExternalLink, ShieldAlert, CheckCircle2, Globe, ArrowRight } from 'lucide-react';


interface ExposureResultsViewProps {
  exposures: Exposure[];
  onOpenRemovalModal: (exposure: Exposure) => void;
  onProceedToReport: () => void;
}

export const ExposureResultsView: React.FC<ExposureResultsViewProps> = ({
  exposures,
  onOpenRemovalModal,
  onProceedToReport,
}) => {
  const [selectedEvidenceExp, setSelectedEvidenceExp] = useState<Exposure | null>(null);

  const getClassificationBadge = (classification: string) => {
    switch (classification) {
      case 'HIGH_CONFIDENCE':
        return (
          <span className="bg-red-500/20 text-red-400 text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full border border-red-500/30">
            HIGH CONFIDENCE
          </span>
        );
      case 'PROBABLE':
        return (
          <span className="bg-amber-500/20 text-amber-400 text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full border border-amber-500/30">
            PROBABLE MATCH
          </span>
        );
      default:
        return (
          <span className="bg-slate-800 text-slate-300 text-[10px] font-mono font-medium px-2.5 py-0.5 rounded-full border border-slate-700">
            POSSIBLE MATCH
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-6 rounded-2xl bg-white border border-slate-200 text-slate-900 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="p-2.5 bg-[#1DB954]/10 border border-[#1DB954]/30 rounded-xl text-[#169c46]">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                Public Digital Exposure Reconnaissance
              </h2>
              <span className="text-[10px] font-mono text-slate-500">
                MULTI-SIGNAL PERCEPTUAL HASH & EMBEDDING CORRELATION
              </span>
            </div>
          </div>
          <p className="text-xs text-slate-600 mt-2 max-w-2xl leading-relaxed">
            Cross-referenced image fingerprints, perceptual hashes, and OCR token sequences across public sources to identify unauthorized copies of this photograph online.
          </p>
        </div>

        <button
          onClick={onProceedToReport}
          className="bg-[#1DB954] hover:bg-[#1ED760] text-black text-xs font-bold py-2.5 px-5 rounded-full shadow-lg shadow-[#1DB954]/25 hover:scale-105 flex items-center space-x-2 transition"
        >
          <span>Generate Final PDF Report</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Discovered Exposures Feed */}
      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm">
        <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
          <h3 className="font-bold text-xs text-slate-600 uppercase tracking-wider font-mono">
            Discovered Web Occurrences ({exposures.length})
          </h3>
          <span className="text-[11px] text-[#169c46] font-mono bg-[#1DB954]/10 px-2.5 py-0.5 rounded-full border border-[#1DB954]/20">
            CRYPTOGRAPHIC AUDIT LOGGED
          </span>
        </div>

        {exposures.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            <div className="w-12 h-12 rounded-full bg-[#1DB954]/10 border border-[#1DB954]/20 text-[#169c46] mx-auto flex items-center justify-center mb-3">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <p className="font-bold text-sm text-slate-900">No Public Exposures Detected</p>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              Perceptual hash lookup and visual search found zero matching duplicate occurrences across indexed sources.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {exposures.map((exp) => (
              <div key={exp.exposure_id} className="p-5 hover:bg-slate-50 transition space-y-3.5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center space-x-2.5">
                      <span className="font-bold text-sm text-slate-900">{exp.domain}</span>
                      {getClassificationBadge(exp.match_classification)}
                      <span className="text-xs font-mono font-bold text-[#169c46] bg-[#1DB954]/10 px-2.5 py-0.5 rounded-full border border-[#1DB954]/20">
                        {exp.similarity_score}% Match
                      </span>
                      {exp.status === 'REMOVAL_REQUESTED' && (
                        <span className="bg-[#1DB954]/15 text-[#169c46] text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full border border-[#1DB954]/30 flex items-center space-x-1">
                          <CheckCircle2 className="w-3 h-3 text-[#169c46]" />
                          <span>TAKEDOWN SUBMITTED</span>
                        </span>
                      )}
                    </div>

                    <a
                      href={exp.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-[#169c46] hover:text-[#1DB954] underline font-mono flex items-center space-x-1 truncate max-w-xl"
                    >
                      <span className="truncate">{exp.source_url}</span>
                      <ExternalLink className="w-3 h-3 flex-shrink-0" />
                    </a>
                  </div>

                  {/* Remediation Action Buttons */}
                  <div className="flex items-center space-x-2">
                    {exp.evidence && (
                      <button
                        onClick={() =>
                          setSelectedEvidenceExp(
                            selectedEvidenceExp?.exposure_id === exp.exposure_id ? null : exp
                          )
                        }
                        className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 px-3.5 py-1.5 rounded-full font-mono transition"
                      >
                        {selectedEvidenceExp?.exposure_id === exp.exposure_id
                          ? 'Hide Hash Proof'
                          : 'View Hash Proof'}
                      </button>
                    )}

                    <button
                      onClick={() => onOpenRemovalModal(exp)}
                      className="text-xs bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 px-4 py-1.5 rounded-full font-bold transition shadow-sm flex items-center space-x-1.5"
                    >
                      <ShieldAlert className="w-3.5 h-3.5 text-red-500" />
                      <span>Generate Takedown Notice</span>
                    </button>
                  </div>
                </div>

                {/* Evidence & Hash Detail Drawer */}
                {selectedEvidenceExp?.exposure_id === exp.exposure_id && exp.evidence && (
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs font-mono">
                    <div className="flex items-center justify-between text-slate-500 text-[11px] pb-1 border-b border-slate-200">
                      <span>CRYPTOGRAPHIC EVIDENCE AUDIT</span>
                      <span>EVIDENCE ID: {exp.evidence.evidence_id}</span>
                    </div>
                    <p className="text-slate-700 break-all text-[11px]">
                      <strong className="text-slate-400">SHA-256 HASH:</strong>{' '}
                      <span className="text-[#169c46] font-bold">{exp.evidence.evidence_hash}</span>
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Logged at {exp.evidence.created_at}. Pre-configured for submission under Section 12 of the DPDP Act 2023.
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
