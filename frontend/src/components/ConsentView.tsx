import React, { useState } from 'react';
import { Finding } from '../types';
import { ShieldCheck, ShieldAlert, AlertCircle, ArrowRight, Sparkles } from 'lucide-react';

interface ConsentViewProps {
  findings: Finding[];
  onConsentChoice: (decision: 'PROTECT_ALL' | 'PROTECT_SELECTED' | 'SHARE_ORIGINAL', selectedIds: string[]) => void;
}

export const ConsentView: React.FC<ConsentViewProps> = ({ findings, onConsentChoice }) => {
  const [selectedIds, setSelectedIds] = useState<string[]>(
    findings.map((f) => f.finding_id)
  );

  const toggleFinding = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((item) => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  const highRiskCount = findings.filter((f) => f.risk_level === 'CRITICAL' || f.risk_level === 'HIGH').length;

  return (
    <div className="p-6 sm:p-8 max-w-4xl mx-auto space-y-6 rounded-2xl bg-white border border-slate-200 shadow-xl">
      <div className="border-b border-slate-200 pb-5">
        <div className="flex items-center space-x-3.5">
          <div className="p-2.5 bg-[#1DB954]/10 border border-[#1DB954]/30 rounded-xl text-[#169c46]">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">Explicit Consent & Governance</h2>
              <span className="text-[10px] font-mono bg-[#1DB954]/15 text-[#169c46] border border-[#1DB954]/30 px-2.5 py-0.5 rounded-full font-bold">
                DPDP ACT 2023 SEC 6
              </span>
            </div>
            <p className="text-xs text-slate-600 mt-1">
              SafeShare isolated <strong>{findings.length} sensitive regions</strong> ({highRiskCount} high or critical risk). Select your authorization directive below.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Choice 1: Protect All (Recommended) */}
        <div className="border-2 border-[#1DB954] bg-emerald-50/50 rounded-xl p-5 flex flex-col justify-between hover:shadow-lg hover:shadow-[#1DB954]/10 transition duration-300 relative overflow-hidden group">
          <div className="absolute top-0 right-0 translate-x-4 -translate-y-4 w-28 h-28 bg-[#1DB954]/10 rounded-full blur-2xl pointer-events-none" />
          
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold font-mono text-black bg-[#1DB954] px-2.5 py-0.5 rounded-full flex items-center space-x-1">
                <Sparkles className="w-2.5 h-2.5" />
                <span>RECOMMENDED</span>
              </span>
              <ShieldCheck className="w-5 h-5 text-[#169c46]" />
            </div>
            <h3 className="font-bold text-base text-slate-900 mt-3">Protect All Detected</h3>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              Applies category-specific solid charcoal masking and facial Gaussian blur across all {findings.length} detected regions with zero residual leakage.
            </p>
          </div>
          <button
            onClick={() => onConsentChoice('PROTECT_ALL', findings.map((f) => f.finding_id))}
            className="mt-5 w-full bg-[#1DB954] hover:bg-[#1ED760] text-black font-bold py-2.5 px-4 rounded-full text-xs flex items-center justify-center space-x-2 transition shadow-lg shadow-[#1DB954]/25 hover:scale-105"
          >
            <span>Authorize Protection</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Choice 2: Protect Selected */}
        <div className="border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 rounded-xl p-5 flex flex-col justify-between transition duration-200 shadow-sm">
          <div>
            <span className="text-[10px] font-bold font-mono text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-200">
              CUSTOM SELECTION
            </span>
            <h3 className="font-bold text-base text-slate-900 mt-3">Protect Selected Only</h3>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              Choose selectively which regions to anonymize and which to leave unmasked ({selectedIds.length} of {findings.length} selected).
            </p>

            <div className="mt-3 space-y-1.5 max-h-28 overflow-y-auto pr-1">
              {findings.map((f) => (
                <label key={f.finding_id} className="flex items-center space-x-2 text-[11px] text-slate-700 cursor-pointer hover:text-slate-900">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(f.finding_id)}
                    onChange={() => toggleFinding(f.finding_id)}
                    className="rounded border-slate-300 bg-white text-[#1DB954] accent-[#1DB954] focus:ring-[#1DB954] w-3.5 h-3.5"
                  />
                  <span className="truncate">{f.category.replace(/_/g, ' ')}</span>
                </label>
              ))}
            </div>
          </div>
          <button
            onClick={() => onConsentChoice('PROTECT_SELECTED', selectedIds)}
            disabled={selectedIds.length === 0}
            className="mt-5 w-full bg-slate-100 hover:bg-slate-200 disabled:bg-slate-50 disabled:text-slate-400 text-slate-800 font-bold py-2.5 px-4 rounded-full text-xs flex items-center justify-center space-x-2 transition border border-slate-300"
          >
            <span>Protect {selectedIds.length} Regions</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* Choice 3: Share Original (Risk Acceptance) */}
        <div className="border border-red-200 bg-red-50/50 hover:bg-red-50 hover:border-red-300 rounded-xl p-5 flex flex-col justify-between transition duration-200 shadow-sm">
          <div>
            <div className="flex items-center space-x-1.5 text-red-600">
              <AlertCircle className="w-4 h-4" />
              <span className="text-[10px] font-bold font-mono bg-red-100 text-red-700 px-2.5 py-0.5 rounded-full border border-red-200">
                UNMASKED RISK
              </span>
            </div>
            <h3 className="font-bold text-base text-red-950 mt-3">Share Raw Original</h3>
            <p className="text-xs text-red-800/80 mt-1.5 leading-relaxed">
              Bypass anonymization defenses and proceed with the unedited document containing visible PII identifiers.
            </p>
          </div>
          <button
            onClick={() => onConsentChoice('SHARE_ORIGINAL', [])}
            className="mt-5 w-full bg-white hover:bg-red-100 text-red-700 border border-red-300 font-bold py-2.5 px-4 rounded-full text-xs transition"
          >
            Acknowledge & Continue
          </button>
        </div>
      </div>
    </div>
  );
};
