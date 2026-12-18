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
      className={`rounded-2xl bg-white shadow-[0_2px_4px_0_rgba(37,98,173,0.08)] ${
        interactive
          ? 'transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[0_1px_24px_0_rgba(136,166,255,0.18)] motion-reduce:transition-none motion-reduce:transform-none'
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
      ? 'bg-[#CAE7FF] text-[#083269] border-transparent'
      : tone === 'highlight'
      ? 'bg-[#008BDC] text-white border-transparent'
      : tone === 'inverse'
      ? 'bg-[#333333] text-white border-transparent'
      : 'bg-[#EEEEEE] text-[#484848] border-[#DDDDDD]';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12px] font-medium tracking-[0.02em] ${toneClass} ${className}`.trim()}
    >
      {children}
    </span>
  );
}
