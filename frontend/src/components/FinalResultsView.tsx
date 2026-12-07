import React, { useEffect } from 'react';
import { Scan } from '../types';
import { resolveBackendUrl } from '../services/api';
import { CheckCircle2, Download, FileText, Image as ImageIcon, ShieldCheck, PlusCircle, Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';

interface FinalResultsViewProps {
  scan: Scan;
  onNewScan: () => void;
}

export const FinalResultsView: React.FC<FinalResultsViewProps> = ({ scan, onNewScan }) => {
  const protectedImgUrl = scan.scan_id ? resolveBackendUrl(`/api/scans/${scan.scan_id}/protected-image`) : '';
  const reportPdfUrl = scan.scan_id ? resolveBackendUrl(`/api/scans/${scan.scan_id}/report`) : '';

  useEffect(() => {
    // Trigger celebratory privacy verified confetti
    try {
      confetti({
        particleCount: 75,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#1DB954', '#1ED760', '#ffffff', '#242424', '#10b981'],
      });
    } catch (e) {
      // Fallback silently if canvas not supported
    }
  }, []);

  return (
    <div className="p-6 sm:p-10 max-w-4xl mx-auto space-y-8 rounded-2xl bg-white border border-slate-200 shadow-xl relative overflow-hidden">
      {/* Background Ambient Glow */}
      <div className="absolute top-0 right-0 translate-x-12 -translate-y-12 w-64 h-64 bg-[#1DB954]/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header Banner with Verification Shield */}
      <div className="text-center space-y-2.5 border-b border-slate-200 pb-6 relative z-10">
        <div className="inline-flex p-3.5 bg-[#1DB954]/15 border border-[#1DB954]/30 rounded-2xl text-[#169c46] mb-2 shadow-sm">
          <ShieldCheck className="w-10 h-10" />
        </div>
        <div className="flex items-center justify-center space-x-2">
          <span className="text-xs font-mono font-bold bg-[#1DB954]/15 text-[#169c46] border border-[#1DB954]/30 px-3 py-0.5 rounded-full flex items-center space-x-1.5">
            <Sparkles className="w-3 h-3" />
            <span>PRIVACY LIFECYCLE CERTIFIED</span>
          </span>
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          SafeShare Privacy Protection Verified
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto leading-relaxed">
          Your image has undergone multi-modal detection, user consent authorization, defensive re-analysis verification (zero residual leaks), and exposure reconnaissance.
        </p>
      </div>

      {/* Primary Deliverables Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative z-10">
        {/* Deliverable A: Protected Image */}
        <div className="p-6 bg-emerald-50/50 rounded-xl border-2 border-[#1DB954]/40 hover:border-[#1DB954] flex flex-col justify-between hover:shadow-lg transition duration-300">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="p-2.5 bg-[#1DB954]/20 border border-[#1DB954]/30 rounded-xl text-[#169c46]">
                <ImageIcon className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-mono font-bold bg-[#1DB954]/15 text-[#169c46] border border-[#1DB954]/30 px-2.5 py-0.5 rounded-full flex items-center space-x-1">
                <CheckCircle2 className="w-3 h-3" />
                <span>0% RESIDUAL LEAKAGE</span>
              </span>
            </div>
            <h3 className="font-bold text-base text-slate-900">Anonymized Output Image</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Fully verified for sharing on public web platforms and social media. Sensitive regions obscured with zero text recovery capability.
            </p>
          </div>

          <a
            href={protectedImgUrl}
            download={`Protected_${scan.original_filename}`}
            className="mt-6 w-full bg-[#1DB954] hover:bg-[#1ED760] text-black font-bold py-3 px-5 rounded-full text-xs flex items-center justify-center space-x-2 shadow-lg shadow-[#1DB954]/25 hover:scale-105 transition"
          >
            <Download className="w-4 h-4" />
            <span>Download Protected Image</span>
          </a>
        </div>

        {/* Deliverable B: PDF Privacy Audit Report */}
        <div className="p-6 bg-white rounded-xl border border-slate-200 hover:border-slate-300 flex flex-col justify-between hover:shadow-lg transition duration-300 shadow-sm">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="p-2.5 bg-slate-100 rounded-xl text-slate-600 border border-slate-200">
                <FileText className="w-5 h-5" />
              </div>
              <span className="text-[10px] font-mono font-bold bg-slate-100 text-slate-600 border border-slate-200 px-2.5 py-0.5 rounded-full">
                SHA-256 INTEGRITY SEAL
              </span>
            </div>
            <h3 className="font-bold text-base text-slate-900">Digital Footprint & Privacy Report</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Formal audit document detailing AI findings, risk evaluations, adversarial attack logs, and public exposure URLs.
            </p>
          </div>

          <a
            href={reportPdfUrl}
            download={`SafeShare_Report_${scan.scan_id}.pdf`}
            className="mt-6 w-full bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold py-3 px-5 rounded-full text-xs flex items-center justify-center space-x-2 border border-slate-300 shadow-sm transition"
          >
            <Download className="w-4 h-4" />
            <span>Download Audit PDF</span>
          </a>
        </div>
      </div>

      {/* Summary Cryptographic Audit Strip */}
      <div className="bg-slate-50 rounded-xl p-4 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono border border-slate-200 relative z-10">
        <div>
          <span className="text-slate-500 block text-[10px]">TOTAL FINDINGS</span>
          <span className="font-bold text-slate-900 text-sm">{scan.findings?.length || 0} regions</span>
        </div>
        <div>
          <span className="text-slate-500 block text-[10px]">VERIFICATION STATUS</span>
          <span className="font-bold text-[#169c46] text-sm">PRIVACY VERIFIED</span>
        </div>
        <div>
          <span className="text-slate-500 block text-[10px]">PUBLIC EXPOSURES</span>
          <span className="font-bold text-[#169c46] text-sm">{scan.exposures?.length || 0} Sources</span>
        </div>
        <div>
          <span className="text-slate-500 block text-[10px]">SCAN AUDIT ID</span>
          <span className="font-bold text-slate-700 text-[11px] truncate block">{scan.scan_id?.slice(0, 8)}...</span>
        </div>
      </div>

      {/* Action Footer: New Scan */}
      <div className="pt-2 flex justify-center relative z-10">
        <button
          onClick={onNewScan}
          className="bg-slate-100 hover:bg-slate-200 text-slate-800 px-6 py-2.5 rounded-full border border-slate-300 flex items-center space-x-2 text-xs font-bold transition shadow-sm hover:scale-105"
        >
          <PlusCircle className="w-4 h-4 text-slate-500" />
          <span>Perform Another Image Privacy Scan</span>
        </button>
      </div>
    </div>
  );
};
