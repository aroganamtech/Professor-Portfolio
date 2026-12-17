import React from 'react';
import { Check } from 'lucide-react';

export interface StepDefinition {
  step: number;
  label: string;
  shortLabel: string;
}

export const FACULTY_STEPS: StepDefinition[] = [
  { step: 1, label: 'Personal', shortLabel: 'Personal' },
  { step: 2, label: 'Education', shortLabel: 'Education' },
  { step: 3, label: 'Work', shortLabel: 'Work' },
  { step: 4, label: 'Awards', shortLabel: 'Awards' },
  { step: 5, label: 'Papers', shortLabel: 'Papers' },
  { step: 6, label: 'Photos', shortLabel: 'Photos' }
];

export const CANDIDATE_STEPS: StepDefinition[] = [
  { step: 1, label: 'Account', shortLabel: 'Account' },
  { step: 2, label: 'Education', shortLabel: 'Education' },
  { step: 3, label: 'Skills', shortLabel: 'Skills' },
  { step: 4, label: 'Preferences', shortLabel: 'Prefs' },
  { step: 5, label: 'Review', shortLabel: 'Review' }
];

export const ORGANISATION_STEPS: StepDefinition[] = [
  { step: 1, label: 'Account', shortLabel: 'Account' },
  { step: 2, label: 'Details', shortLabel: 'Details' },
  { step: 3, label: 'Address', shortLabel: 'Address' },
  { step: 4, label: 'Contact', shortLabel: 'Contact' },
  { step: 5, label: 'Review', shortLabel: 'Review' }
];

interface RegistrationStepTrackerProps {
  currentStep: number;
  steps?: StepDefinition[];
  onStepClick?: (step: number) => void;
}

export const RegistrationStepTracker: React.FC<RegistrationStepTrackerProps> = ({
  currentStep,
  steps = FACULTY_STEPS,
  onStepClick
}) => {
  const totalSteps = steps.length;
  const progressPct = Math.round((currentStep / totalSteps) * 100);

  return (
    <div className="w-full" aria-label="Registration progress">
      {/* Mobile (< 768px): Step X of Y + thin progress bar */}
      <div className="md:hidden space-y-1.5">
        <div className="flex items-center justify-between text-xs font-bold text-[#403047]">
          <span>
            Step {currentStep} of {totalSteps}
          </span>
          <span className="text-[#54258A]">
            {steps.find((s) => s.step === currentStep)?.label}
          </span>
        </div>
        <div className="w-full h-1.5 rounded-full bg-purple-100 overflow-hidden">
          <div
            className="h-full bg-[#54258A] rounded-full transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Tablet & Desktop (>= 768px): Compact 28px circles, 12px labels */}
      <div className="hidden md:flex items-center">
        {steps.map((item, index) => {
          const isCompleted = item.step < currentStep;
          const isActive = item.step === currentStep;
          const canClick = isCompleted && typeof onStepClick === 'function';

          return (
            <React.Fragment key={item.step}>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={!canClick}
                  onClick={() => canClick && onStepClick?.(item.step)}
                  aria-current={isActive ? 'step' : undefined}
                  aria-label={`Step ${item.step}: ${item.label}${isCompleted ? ' (completed, click to go back)' : ''}`}
                  className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#54258A] ${
                    isCompleted
                      ? 'bg-[#54258A]/15 text-[#54258A] border border-[#54258A] cursor-pointer hover:bg-[#54258A]/25'
                      : isActive
                      ? 'bg-[#54258A] text-white ring-2 ring-[#54258A]/20'
                      : 'bg-slate-100 text-[#4B4352] border border-slate-200 cursor-default'
                  }`}
                >
                  {isCompleted ? (
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
                  ) : (
                    item.step
                  )}
                </button>
                <span
                  className={`text-xs font-bold whitespace-nowrap ${
                    isActive
                      ? 'text-[#54258A]'
                      : isCompleted
                      ? 'text-[#403047]'
                      : 'text-[#595160]'
                  }`}
                >
                  {item.shortLabel}
                </span>
              </div>

              {index < steps.length - 1 && (
                <div
                  aria-hidden="true"
                  className={`flex-1 min-w-[16px] max-w-[40px] h-0.5 mx-2 transition-colors ${
                    item.step < currentStep ? 'bg-[#54258A]' : 'bg-slate-200'
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
