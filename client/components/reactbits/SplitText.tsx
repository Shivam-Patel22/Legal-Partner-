'use client';

import { motion, useReducedMotion } from 'motion/react';

interface SplitTextProps {
  text: string;
  highlightWord?: string;
  className?: string;
  delay?: number;
}

/**
 * React Bits Split Text adapted for Legal Partner editorial headings.
 * Animates word-by-word on mount while respecting prefers-reduced-motion.
 */
export function SplitText({
  text,
  highlightWord,
  className = '',
  delay = 0.04,
}: SplitTextProps) {
  const prefersReduced = useReducedMotion();
  const words = text.split(' ');

  if (prefersReduced) {
    return (
      <span className={className}>
        {words.map((word, idx) => {
          const isHighlight =
            highlightWord && word.toLowerCase().includes(highlightWord.toLowerCase());
          return (
            <span key={idx} className="inline-block mr-[0.26em]">
              {isHighlight ? (
                <span className="italic text-[var(--lp-primary-highlight)]">{word}</span>
              ) : (
                word
              )}
            </span>
          );
        })}
      </span>
    );
  }

  return (
    <span className={className} aria-label={text}>
      {words.map((word, idx) => {
        const isHighlight =
          highlightWord && word.toLowerCase().includes(highlightWord.toLowerCase());
        return (
          <span key={idx} className="inline-block overflow-hidden pb-[0.22em] -mb-[0.22em] mr-[0.26em] align-bottom">
            <motion.span
              className={`inline-block ${
                isHighlight ? 'italic pr-[0.06em] text-[var(--lp-primary-highlight)]' : ''
              }`}
              initial={{ y: '105%', opacity: 0 }}
              animate={{ y: '0%', opacity: 1 }}
              transition={{
                duration: 0.45,
                delay: idx * delay,
                ease: [0.22, 1, 0.36, 1],
              }}
            >
              {word}
            </motion.span>
          </span>
        );
      })}
    </span>
  );
}
