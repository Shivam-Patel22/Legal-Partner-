'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { Check } from 'lucide-react';
import { Button } from '@/components/ui/Button';

export interface StepperStep {
  title: string;
  content: ReactNode;
}

interface StepperProps {
  steps: StepperStep[];
  currentStep: number;
  onStepChange: (nextStep: number) => void;
  onValidateStep?: (stepIndex: number) => string | null;
  onComplete: () => void;
  submitting?: boolean;
  completeLabel?: string;
  error?: string;
}

/**
 * React Bits Stepper adapted for Legal Partner's real multi-step booking flow.
 */
export function Stepper({
  steps,
  currentStep,
  onStepChange,
  onValidateStep,
  onComplete,
  submitting = false,
  completeLabel = 'Confirm & Submit',
  error,
}: StepperProps) {
  const prefersReduced = useReducedMotion();
  const isLast = currentStep === steps.length - 1;
  const completeLockRef = useRef(false);

  useEffect(() => {
    if (!submitting) {
      completeLockRef.current = false;
    }
  }, [submitting, error]);

  const handleNext = () => {
    if (submitting || completeLockRef.current) return;
    if (onValidateStep) {
      const validationError = onValidateStep(currentStep);
      if (validationError) return;
    }
    if (isLast) {
      completeLockRef.current = true;
      return onComplete();
    } else {
      return onStepChange(Math.min(steps.length - 1, currentStep + 1));
    }
  };

  return (
    <div className="space-y-5">
      {/* Progress Header */}
      <div className="flex items-center justify-between gap-1.5 sm:gap-2 w-full">
        {steps.map((step, idx) => {
          const completed = idx < currentStep;
          const active = idx === currentStep;
          const isLastStep = idx === steps.length - 1;
          return (
            <div
              key={step.title}
              className={`${isLastStep ? 'shrink-0' : 'flex-1 min-w-0'} flex items-center gap-1.5`}
            >
              <button
                type="button"
                onClick={() => {
                  if (!submitting && idx < currentStep) onStepChange(idx);
                }}
                disabled={idx > currentStep || submitting}
                aria-current={active ? 'step' : undefined}
                className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center shrink-0 border transition-colors ${
                  completed
                    ? 'bg-[var(--lp-accent)] text-white border-[var(--lp-accent)]'
                    : active
                    ? 'bg-[var(--lp-inverse)] text-[var(--lp-background)] border-[var(--lp-inverse)]'
                    : 'bg-[var(--lp-surface)] text-[var(--lp-muted)] border-[var(--lp-border)]'
                }`}
              >
                {completed ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : idx + 1}
              </button>
              <span
                className={`hidden sm:inline text-[11px] font-bold truncate ${
                  active ? 'text-[var(--lp-inverse)]' : 'text-[var(--lp-muted)]'
                }`}
              >
                {step.title}
              </span>
              {!isLastStep && (
                <div className="flex-1 min-w-[8px] h-[2px] bg-[var(--lp-border)]/25 hidden sm:block" />
              )}
            </div>
          );
        })}
      </div>

      {/* Step Content */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentStep}
          initial={prefersReduced ? false : { opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          exit={prefersReduced ? undefined : { opacity: 0, x: -10 }}
          transition={{ duration: 0.2 }}
          className="min-h-[160px]"
        >
          {steps[currentStep]?.content}
        </motion.div>
      </AnimatePresence>

      {error && (
        <p role="alert" className="text-xs font-semibold text-[var(--lp-primary-highlight)]">
          {error}
        </p>
      )}

      {/* Navigation */}
      <div className="flex items-center justify-between gap-3 pt-3 border-t border-[var(--lp-border)]/30">
        <Button
          type="button"
          variant="outline"
          disabled={currentStep === 0 || submitting}
          onClick={() => onStepChange(Math.max(0, currentStep - 1))}
        >
          Previous
        </Button>

        <Button type="button" variant="primary" loading={submitting} onClick={handleNext}>
          {isLast ? completeLabel : 'Next Step'}
        </Button>
      </div>
    </div>
  );
}
