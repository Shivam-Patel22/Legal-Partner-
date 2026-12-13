'use client';

import { ReactNode } from 'react';

interface SectionPanelProps {
  title: string;
  subtitle?: string;
  badge?: ReactNode;
  action?: ReactNode;
  disclaimer?: string;
  children: ReactNode;
  className?: string;
}

export function SectionPanel({
  title,
  subtitle,
  badge,
  action,
  disclaimer,
  children,
  className = '',
}: SectionPanelProps) {
  return (
    <div className={`lp-card rounded-[3px] overflow-hidden flex flex-col ${className}`}>
      <div className="px-4 py-3.5 border-b border-[var(--lp-border)] flex flex-wrap items-center justify-between gap-2.5 bg-[var(--lp-surface)]">
        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="lp-font-serif text-xl font-normal text-[var(--lp-inverse)] tracking-tight">{title}</h3>
            {badge}
          </div>
          {subtitle && <p className="text-xs text-[var(--lp-muted)] mt-0.5">{subtitle}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>

      <div className="p-4 flex-1 flex flex-col min-w-0 bg-[var(--lp-background)]">{children}</div>

      {disclaimer && (
        <div className="px-4 py-2.5 bg-[var(--lp-surface)] border-t border-[var(--lp-border)] text-[11px] text-[var(--lp-muted)] italic">
          {disclaimer}
        </div>
      )}
    </div>
  );
}
