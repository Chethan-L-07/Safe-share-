import React from 'react';
import { Check, ArrowRight } from 'lucide-react';
import { StepKey } from '../types';

interface StepBarProps {
  currentStep: StepKey;
  maxReachedIndex: number;
  onStepClick?: (step: StepKey) => void;
}

const STEPS: { key: StepKey; label: string }[] = [
  { key: 'UPLOAD', label: 'Upload' },
  { key: 'DETECT', label: 'Detect' },
  { key: 'MASK', label: 'Mask' },
  { key: 'VERIFY', label: 'Verify' },
  { key: 'DOWNLOAD', label: 'Download' },
  { key: 'ONLINE_CHECK', label: 'Online Check' },
];

export const StepBar: React.FC<StepBarProps> = ({
  currentStep,
  maxReachedIndex,
  onStepClick,
}) => {
  const currentIdx = STEPS.findIndex((s) => s.key === currentStep);

  return (
    <div className="bg-beige-50 border-b border-beige-300">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5">
        <div className="flex flex-wrap items-center gap-y-2 gap-x-2 sm:gap-x-3">
          {STEPS.map((step, idx) => {
            const isCurrent = idx === currentIdx;
            const isDone = idx < currentIdx;
            const canClick = onStepClick && idx <= maxReachedIndex && idx !== 1;

            return (
              <React.Fragment key={step.key}>
                <button
                  type="button"
                  disabled={!canClick}
                  onClick={() => canClick && onStepClick?.(step.key)}
                  className={`flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg text-xs sm:text-sm transition ${
                    isCurrent
                      ? 'bg-navy-900 text-beige-50 font-semibold'
                      : isDone
                      ? 'text-navy-900 font-medium hover:bg-beige-200/80'
                      : 'text-beige-500 cursor-default'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-semibold border ${
                      isCurrent
                        ? 'border-beige-50/40 bg-beige-50/15 text-beige-50'
                        : isDone
                        ? 'border-navy-900 bg-navy-900 text-beige-50'
                        : 'border-beige-300 text-beige-500'
                    }`}
                  >
                    {isDone ? <Check className="w-3 h-3" /> : idx + 1}
                  </span>
                  <span className="whitespace-nowrap">{step.label}</span>
                </button>

                {idx < STEPS.length - 1 && (
                  <ArrowRight className="w-3.5 h-3.5 text-beige-400 flex-shrink-0 hidden sm:block" />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
};
