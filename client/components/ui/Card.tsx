'use client';

import type { ReactNode } from 'react';

export function Card({
  children,
  className = '',
  interactive = false,
}: {
  children: ReactNode;
  className?: string;
  interactive?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border border-[var(--lp-border)] bg-[var(--lp-card)] shadow-[var(--lp-shadow-md)] ${
        interactive
          ? 'transition-all duration-150 hover:-translate-y-0.5 hover:border-[#C5C0B8] dark:hover:border-[#334155] hover:shadow-[var(--lp-shadow-lg)] motion-reduce:transition-none motion-reduce:transform-none'
          : ''
      } ${className}`.trim()}
    >
      {children}
    </div>
  );
}

export function StatusBadge({
  tone = 'neutral',
  children,
  className = '',
}: {
  tone?: 'neutral' | 'accent' | 'highlight' | 'inverse';
  children: ReactNode;
  className?: string;
}) {
  const toneClass =
    tone === 'accent'
      ? 'bg-[#E4F0E8] text-[#1D4E50] border-transparent dark:bg-[#438E91]/20 dark:text-[#7FD1D4]'
      : tone === 'highlight'
      ? 'bg-[var(--lp-accent)] text-white border-transparent'
      : tone === 'inverse'
      ? 'bg-[#080808] text-white border-transparent dark:bg-[#334155] dark:text-[#F8FAFC]'
      : 'bg-[#EFEBE5] text-[#414141] border-[#DCD8D1] dark:bg-[#172438] dark:text-[#CBD5E1] dark:border-[#334155]';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12px] font-medium tracking-[0.02em] ${toneClass} ${className}`.trim()}
    >
      {children}
    </span>
  );
}
