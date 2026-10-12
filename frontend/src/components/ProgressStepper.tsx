import React from 'react';
import { Check, ShieldAlert, Lock, Search, FileCheck, CheckCircle2 } from 'lucide-react';

export type StepKey = 'UPLOAD' | 'ANALYZE' | 'CONSENT' | 'PROTECT' | 'EXPOSURE' | 'COMPLETE';

interface ProgressStepperProps {
  currentStep: StepKey;
}

const STEPS: { key: StepKey; label: string; icon: React.FC<{ className?: string }> }[] = [
  { key: 'UPLOAD', label: 'Ingest & Audit', icon: Lock },
  { key: 'ANALYZE', label: 'AI Privacy Scan', icon: ShieldAlert },
  { key: 'CONSENT', label: 'Consent Governance', icon: FileCheck },
  { key: 'PROTECT', label: 'Defense & Verify', icon: Lock },
  { key: 'EXPOSURE', label: 'Exposure Recon', icon: Search },
  { key: 'COMPLETE', label: 'Verified Report', icon: CheckCircle2 },
];

export const ProgressStepper: React.FC<ProgressStepperProps> = ({ currentStep }) => {
  const currentIndex = STEPS.findIndex((s) => s.key === currentStep);

  return (
    <nav aria-label="Progress Stepper" className="w-full bg-white/95 backdrop-blur-md border-b border-slate-200 py-3.5 px-4 sm:px-8">
      <div className="max-w-6xl mx-auto flex items-center justify-between">
        {STEPS.map((step, idx) => {
          const isDone = idx < currentIndex;
          const isCurrent = idx === currentIndex;
          const Icon = step.icon;

          return (
            <div key={step.key} className="flex items-center space-x-2.5">
              <div
                className={`relative w-8 h-8 rounded-full flex items-center justify-center text-xs font-mono font-bold transition-all duration-300 ${
                  isDone
                    ? 'bg-[#1DB954]/15 text-[#169c46] border border-[#1DB954]/30 shadow-sm'
                    : isCurrent
                    ? 'bg-[#1DB954] text-black shadow-lg shadow-[#1DB954]/25 border border-[#1ED760]'
                    : 'bg-slate-100 text-slate-400 border border-slate-200'
                }`}
              >
                {isCurrent && (
                  <span className="absolute -inset-0.5 rounded-full bg-[#1DB954]/30 blur-sm animate-pulse -z-10" />
                )}
                {isDone ? (
                  <Check className="w-4 h-4 stroke-[3] text-[#169c46]" />
                ) : isCurrent ? (
                  <Icon className="w-4 h-4 text-black" />
                ) : (
                  <span>{idx + 1}</span>
                )}
              </div>

              <div className="hidden lg:block">
                <span
                  className={`text-xs block font-medium transition ${
                    isCurrent
                      ? 'text-slate-900 font-bold tracking-tight'
                      : isDone
                      ? 'text-slate-600'
                      : 'text-slate-400'
                  }`}
                >
                  {step.label}
                </span>
                <span className="text-[10px] font-mono text-slate-400 block">
                  {isDone ? 'COMPLETED' : isCurrent ? 'IN PROGRESS' : 'PENDING'}
                </span>
              </div>

              {idx < STEPS.length - 1 && (
                <div
                  className={`h-0.5 hidden sm:block mx-2 rounded-full transition-all duration-500 ${
                    idx < currentIndex
                      ? 'bg-[#1DB954] w-8 md:w-14'
                      : idx === currentIndex
                      ? 'bg-gradient-to-r from-[#1DB954] to-slate-200 w-8 md:w-14'
                      : 'bg-slate-200 w-6 md:w-10'
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>
    </nav>
  );
};
