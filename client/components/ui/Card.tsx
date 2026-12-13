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
      className={`rounded-2xl bg-[var(--lp-surface)] border border-[var(--lp-border)] shadow-[4px_4px_0_var(--lp-inverse)] ${
        interactive
          ? 'transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_var(--lp-inverse)] motion-reduce:transition-none motion-reduce:transform-none'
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
      ? 'border-[var(--lp-accent)] text-[var(--lp-accent)] bg-[var(--lp-background)]'
      : tone === 'highlight'
      ? 'border-[var(--lp-primary-highlight)] text-[var(--lp-primary-highlight)] bg-[var(--lp-background)]'
      : tone === 'inverse'
      ? 'border-[var(--lp-inverse)] bg-[var(--lp-inverse)] text-[var(--lp-on-inverse)]'
      : 'border-[var(--lp-border)] text-[var(--lp-inverse)] bg-[var(--lp-background)]';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] ${toneClass} ${className}`.trim()}
    >
      {children}
    </span>
  );
}
