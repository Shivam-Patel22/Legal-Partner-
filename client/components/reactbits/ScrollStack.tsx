'use client';

import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';

export interface ScrollStackStep {
  number: string;
  title: string;
  description: string;
  icon?: ReactNode;
}

/**
 * React Bits Scroll Stack adapted for "How Legal Partner Works".
 * Uses sticky card stacking on desktop and clean vertical cards on mobile / reduced-motion.
 */
export function ScrollStack({ steps }: { steps: ScrollStackStep[] }) {
  const prefersReduced = useReducedMotion();

  return (
    <div className="space-y-5">
      {steps.map((step, idx) => {
        const topOffset = 84 + idx * 18;
        return (
          <motion.div
            key={step.number}
            style={{ top: `${topOffset}px` }}
            initial={prefersReduced ? false : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.4, delay: idx * 0.05 }}
            className="lg:sticky rounded-2xl border border-white/20 bg-[#142033] p-6 sm:p-7 shadow-[0_12px_30px_rgba(0,0,0,0.28)] flex flex-col sm:flex-row sm:items-center justify-between gap-5"
          >
            <div className="flex items-start gap-4">
              <span className="shrink-0 inline-flex items-center justify-center px-3 py-1.5 rounded-full bg-[var(--lp-primary-highlight)] text-white text-xs font-bold tracking-wider">
                Step {step.number}
              </span>
              <div className="space-y-1.5">
                <h3 className="text-lg sm:text-xl font-bold text-[var(--lp-on-inverse)]">
                  {step.title}
                </h3>
                <p className="text-sm text-[var(--lp-on-inverse)]/80 leading-relaxed max-w-2xl">
                  {step.description}
                </p>
              </div>
            </div>
            {step.icon && (
              <div className="hidden sm:flex w-12 h-12 rounded-xl border border-white/15 bg-white/5 items-center justify-center text-[var(--lp-on-inverse)] shrink-0">
                {step.icon}
              </div>
            )}
          </motion.div>
        );
      })}
    </div>
  );
}
