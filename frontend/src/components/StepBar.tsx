import React from 'react';
import { Check, ArrowRight } from 'lucide-react';
import { StepKey } from '../types';

interface StepBarProps {
  currentStep: StepKey;
  maxReachedIndex: number;
  onStepClick?: (step: StepKey) => void;
}

const STEPS: { key: StepKey; label: string; optional?: boolean }[] = [
  { key: 'UPLOAD', label: 'Upload' },
  { key: 'DETECT', label: 'Detect' },
  { key: 'MASK', label: 'Mask' },
  { key: 'VERIFY', label: 'Verify' },
  { key: 'DOWNLOAD', label: 'Download' },
  { key: 'ONLINE_CHECK', label: 'Online Check (Optional)', optional: true },
];

export const StepBar: React.FC<StepBarProps> = ({
  currentStep,
  maxReachedIndex,
  onStepClick,
}) => {
  const currentIdx = STEPS.findIndex((s) => s.key === currentStep);

  return (
    <div className="bg-white border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 overflow-x-auto">
        <div className="flex items-center justify-between min-w-max space-x-3">
          {STEPS.map((step, idx) => {
            const isCurrent = idx === currentIdx;
            const isDone = idx < currentIdx;
            const canClick = onStepClick && idx <= maxReachedIndex && idx !== 1; // avoid re-triggering detect mid-edit

            return (
              <React.Fragment key={step.key}>
                <button
                  type="button"
                  disabled={!canClick}
                  onClick={() => canClick && onStepClick?.(step.key)}
                  className={`flex items-center space-x-2 px-2.5 py-1.5 rounded-lg text-sm transition ${
                    isCurrent
                      ? 'bg-navy-900 text-white font-semibold'
                      : isDone
                      ? 'text-navy-900 font-medium hover:bg-slate-100'
                      : 'text-slate-400 cursor-default'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-semibold border ${
                      isCurrent
                        ? 'border-white/40 bg-white/15 text-white'
                        : isDone
                        ? 'border-navy-900 bg-navy-900 text-white'
                        : 'border-slate-300 text-slate-400'
                    }`}
                  >
                    {isDone ? <Check className="w-3 h-3" /> : idx + 1}
                  </span>
                  <span className="whitespace-nowrap">{step.label}</span>
                </button>

                {idx < STEPS.length - 1 && (
                  <ArrowRight className="w-4 h-4 text-slate-300 flex-shrink-0" />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
};
