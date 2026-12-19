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
      className={`rounded-xl border border-[#D5DCE4] bg-[#FAFBFD] dark:border-[#27364A] dark:bg-[var(--lp-card)] shadow-[var(--lp-shadow-md)] ${
        interactive
          ? 'transition-all duration-150 hover:-translate-y-0.5 hover:border-[#C2CCD8] dark:hover:border-[#334155] hover:shadow-[0_1px_24px_0_rgba(136,166,255,0.18)] motion-reduce:transition-none motion-reduce:transform-none'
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
      ? 'bg-[#CAE7FF] text-[#083269] border-transparent dark:bg-[#079DD5]/20 dark:text-[#38BDF8]'
      : tone === 'highlight'
      ? 'bg-[#008BDC] text-white border-transparent dark:bg-[#079DD5] dark:text-white'
      : tone === 'inverse'
      ? 'bg-[#333333] text-white border-transparent dark:bg-[#334155] dark:text-[#F8FAFC]'
      : 'bg-[#EEEEEE] text-[#484848] border-[#DDDDDD] dark:bg-[#172438] dark:text-[#CBD5E1] dark:border-[#334155]';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12px] font-medium tracking-[0.02em] ${toneClass} ${className}`.trim()}
    >
      {children}
    </span>
  );
}
