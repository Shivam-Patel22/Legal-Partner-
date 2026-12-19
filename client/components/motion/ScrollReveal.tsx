'use client';

import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'motion/react';

export type RevealVariant =
  | 'fade-up'
  | 'fade-down'
  | 'fade-left'
  | 'fade-right'
  | 'scale'
  | 'mask';

interface ScrollRevealProps {
  children: ReactNode;
  variant?: RevealVariant;
  delay?: number;
  duration?: number;
  once?: boolean;
  className?: string;
}

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

const INITIAL_BY_VARIANT: Record<RevealVariant, { opacity: number; x?: number; y?: number; scale?: number; clipPath?: string }> = {
  'fade-up': { opacity: 0, y: 18 },
  'fade-down': { opacity: 0, y: -18 },
  'fade-left': { opacity: 0, x: 20 },
  'fade-right': { opacity: 0, x: -20 },
  scale: { opacity: 0, scale: 0.96 },
  mask: { opacity: 0, y: 14, clipPath: 'inset(0% 0% 100% 0% round 24px)' },
};

const VISIBLE_BY_VARIANT: Record<RevealVariant, { opacity: number; x: number; y: number; scale: number; clipPath?: string }> = {
  'fade-up': { opacity: 1, x: 0, y: 0, scale: 1 },
  'fade-down': { opacity: 1, x: 0, y: 0, scale: 1 },
  'fade-left': { opacity: 1, x: 0, y: 0, scale: 1 },
  'fade-right': { opacity: 1, x: 0, y: 0, scale: 1 },
  scale: { opacity: 1, x: 0, y: 0, scale: 1 },
  mask: { opacity: 1, x: 0, y: 0, scale: 1, clipPath: 'inset(0% 0% 0% 0% round 24px)' },
};

// ponytail: uses installed `motion` + CSS only; no GSAP/Lenis/Lottie/AutoAnimate bloat.
export function ScrollReveal({
  children,
  variant = 'fade-up',
  delay = 0,
  duration = 0.5,
  once = true,
  className = '',
}: ScrollRevealProps) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={INITIAL_BY_VARIANT[variant]}
      whileInView={VISIBLE_BY_VARIANT[variant]}
      viewport={{ once, amount: 'some' }}
      transition={{ duration, delay, ease: EASE_OUT }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
