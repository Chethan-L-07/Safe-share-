import React, { useState } from 'react';
import { Finding } from '../types';
import { CheckCircle, Eye, EyeOff, Trash2, Filter } from 'lucide-react';


interface FindingsPanelProps {
  findings: Finding[];
  selectedFindingId?: string | null;
  onSelectFinding: (findingId: string) => void;
  onToggleSelection?: (findingId: string) => void;
  onDeleteFinding?: (findingId: string) => void;
  showCheckboxes?: boolean;
}

export const FindingsPanel: React.FC<FindingsPanelProps> = ({
  findings,
  selectedFindingId,
  onSelectFinding,
  onToggleSelection,
  onDeleteFinding,
  showCheckboxes = false,
}) => {
  const [filterRisk, setFilterRisk] = useState<'ALL' | 'HIGH_CRITICAL' | 'MEDIUM_LOW'>('ALL');
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  const toggleRevealText = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const filteredFindings = findings.filter((f) => {
    if (filterRisk === 'HIGH_CRITICAL') return f.risk_level === 'CRITICAL' || f.risk_level === 'HIGH';
    if (filterRisk === 'MEDIUM_LOW') return f.risk_level === 'MEDIUM' || f.risk_level === 'LOW';
    return true;
  });

  const getRiskBadge = (risk: string) => {
    switch (risk) {
      case 'CRITICAL':
        return (
          <span className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-red-500/15 text-red-400 border border-red-500/30">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
            <span>CRITICAL</span>
          </span>
        );
      case 'HIGH':
        return (
          <span className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-rose-500/15 text-rose-400 border border-rose-500/30">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
            <span>HIGH RISK</span>
          </span>
        );
      case 'MEDIUM':
        return (
          <span className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/30">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            <span>MEDIUM</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>LOW RISK</span>
          </span>
        );
    }
  };

  if (findings.length === 0) {
    return (
      <div className="p-6 text-center text-slate-500 rounded-xl bg-white border border-slate-200 shadow-sm">
        <div className="w-12 h-12 rounded-full bg-[#1DB954]/10 border border-[#1DB954]/20 text-[#169c46] mx-auto flex items-center justify-center mb-3">
          <CheckCircle className="w-6 h-6" />
        </div>
        <p className="font-bold text-sm text-slate-900">Zero Sensitive Entities Detected</p>
        <p className="text-xs text-slate-500 mt-1">Multi-modal AI risk scans completed without flagging sensitive PII identifiers.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Risk Filter Bar */}
      <div className="flex items-center justify-between pb-2 text-xs border-b border-slate-200">
        <div className="flex items-center space-x-1.5 text-slate-500 font-semibold font-mono text-[11px]">
          <Filter className="w-3.5 h-3.5 text-[#1DB954]" />
          <span>FILTER:</span>
        </div>
        <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-full border border-slate-200">
          <button
            type="button"
            onClick={() => setFilterRisk('ALL')}
            className={`px-3 py-1 rounded-full text-[10px] font-mono transition ${
              filterRisk === 'ALL'
                ? 'bg-[#1DB954] text-black font-bold shadow'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All ({findings.length})
          </button>
          <button
            type="button"
            onClick={() => setFilterRisk('HIGH_CRITICAL')}
            className={`px-3 py-1 rounded-full text-[10px] font-mono transition ${
              filterRisk === 'HIGH_CRITICAL'
                ? 'bg-red-600 text-white font-bold shadow'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Critical & High
          </button>
          <button
            type="button"
            onClick={() => setFilterRisk('MEDIUM_LOW')}
            className={`px-3 py-1 rounded-full text-[10px] font-mono transition ${
              filterRisk === 'MEDIUM_LOW'
                ? 'bg-slate-300 text-slate-900 font-bold shadow'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Medium & Low
          </button>
        </div>
      </div>

      {/* Findings Cards List */}
      <div className="space-y-2.5 max-h-[580px] overflow-y-auto pr-1">
        {filteredFindings.map((finding) => {
          const isSelected = selectedFindingId === finding.finding_id;
          const isRevealed = !!revealedIds[finding.finding_id];
          const confidencePct = Math.round((finding.confidence || 0.95) * 100);

          return (
            <div
              key={finding.finding_id}
              onClick={() => onSelectFinding(finding.finding_id)}
              className={`p-3.5 rounded-xl border transition-all duration-200 cursor-pointer relative ${
                isSelected
                  ? 'bg-emerald-50/60 border-[#1DB954] shadow-md shadow-[#1DB954]/10 ring-1 ring-[#1DB954]'
                  : 'bg-white hover:bg-slate-50 border-slate-200 hover:border-slate-300 shadow-sm'
              }`}
            >
              {/* Card Header */}
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center space-x-2">
                  {showCheckboxes && onToggleSelection && (
                    <input
                      type="checkbox"
                      checked={finding.selected_for_protection}
                      onChange={(e) => {
                        e.stopPropagation();
                        onToggleSelection(finding.finding_id);
                      }}
                      className="rounded border-slate-300 bg-white text-[#1DB954] accent-[#1DB954] focus:ring-[#1DB954] w-4 h-4 cursor-pointer"
                    />
                  )}
                  <span className="font-bold text-xs text-slate-900 capitalize tracking-wide">
                    {finding.sub_category || finding.category.replace(/_/g, ' ')}
                  </span>
                </div>

                <div className="flex items-center space-x-2">
                  {getRiskBadge(finding.risk_level)}
                  {onDeleteFinding && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteFinding(finding.finding_id);
                      }}
                      className="text-slate-400 hover:text-red-500 transition p-1 rounded hover:bg-slate-100"
                      title="Exclude False Positive"
                      aria-label="Exclude this detection"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Explanation Text */}
              <p className="text-[11px] text-slate-600 leading-relaxed mb-2.5">
                {finding.explanation}
              </p>

              {/* Masked / Revealed OCR Text Preview */}
              {finding.ocr_text_reference && (
                <div className="mb-2 p-2 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                  <div className="font-mono text-[11px] text-slate-700 truncate mr-2">
                    <span className="text-slate-400 mr-1.5 select-none text-[10px]">VALUE:</span>
                    {isRevealed
                      ? finding.ocr_text_reference
                      : finding.ocr_text_reference.replace(/[a-zA-Z0-9]/g, '•')}
                  </div>
                  <button
                    type="button"
                    onClick={(e) => toggleRevealText(finding.finding_id, e)}
                    className="text-slate-500 hover:text-[#169c46] transition flex items-center space-x-1 flex-shrink-0 text-[10px] font-mono px-1.5 py-0.5 rounded hover:bg-slate-200"
                    title={isRevealed ? 'Mask Text' : 'Reveal Raw Text'}
                  >
                    {isRevealed ? (
                      <>
                        <EyeOff className="w-3 h-3" />
                        <span>Hide</span>
                      </>
                    ) : (
                      <>
                        <Eye className="w-3 h-3" />
                        <span>Peek</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* Confidence Meter & Recommended Strategy */}
              <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[10px] font-mono">
                <div className="flex items-center space-x-1.5 text-slate-500">
                  <span>CONFIDENCE:</span>
                  <div className="w-12 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#1DB954] rounded-full"
                      style={{ width: `${confidencePct}%` }}
                    />
                  </div>
                  <span className="text-slate-800 font-semibold">{confidencePct}%</span>
                </div>

                <div className="text-[#169c46] font-semibold bg-[#1DB954]/10 px-2.5 py-0.5 rounded-full border border-[#1DB954]/25">
                  {finding.recommended_action.replace(/_/g, ' ')}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
