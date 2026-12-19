'use client';

import { motion, useReducedMotion } from 'motion/react';

interface SplitTextProps {
  text: string;
  highlightWord?: string;
  highlightClassName?: string;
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
  highlightClassName = 'text-[var(--lp-primary-highlight)]',
  className = '',
  delay = 0.04,
}: SplitTextProps) {
  const prefersReduced = useReducedMotion();
  const words = text.split(' ');
  const highlightTokens = highlightWord ? highlightWord.toLowerCase().split(/\s+/).filter(Boolean) : [];
  const checkHighlight = (word: string) =>
    highlightTokens.some((tok) => word.toLowerCase().includes(tok));

  if (prefersReduced) {
    return (
      <span className={className}>
        {words.map((word, idx) => {
          const isHighlight = checkHighlight(word);
          return (
            <span key={idx} className="inline-block mr-[0.26em]">
              {isHighlight ? (
                <span className={`italic ${highlightClassName}`}>{word}</span>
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
        const isHighlight = checkHighlight(word);
        return (
          <span key={idx} className="inline-block overflow-hidden pb-[0.22em] -mb-[0.22em] pr-[0.18em] mr-[0.08em] align-bottom">
            <motion.span
              className={`inline-block ${
                isHighlight ? `italic pr-[0.08em] ${highlightClassName}` : ''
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
