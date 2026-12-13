'use client';

import { ReactNode } from 'react';
import { Card } from '@/components/ui/Card';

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
    <Card className={`overflow-hidden flex flex-col ${className}`}>
      <div className="px-5 py-4 border-b border-[var(--lp-border)] flex flex-wrap items-center justify-between gap-3 bg-[var(--lp-surface)]">
        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-2.5">
            <h3 className="lp-font-serif text-2xl leading-none font-normal text-[var(--lp-inverse)] tracking-tight">
              {title}
            </h3>
            {badge}
          </div>
          {subtitle && <p className="text-xs text-[var(--lp-muted)] mt-1">{subtitle}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>

      <div className="p-5 flex-1 flex flex-col min-w-0 bg-[var(--lp-background)]">{children}</div>

      {disclaimer && (
        <div className="px-5 py-3 bg-[var(--lp-surface)] border-t border-[var(--lp-border)] text-[11px] text-[var(--lp-muted)] italic">
          {disclaimer}
        </div>
      )}
    </Card>
  );
}
