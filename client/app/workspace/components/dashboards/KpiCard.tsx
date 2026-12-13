'use client';

import { DashboardKpi } from './types';
import { Card, StatusBadge } from '@/components/ui/Card';

interface KpiCardProps {
  kpi: DashboardKpi;
  onNavigate?: (link: string) => void;
}

export function KpiCard({ kpi, onNavigate }: KpiCardProps) {
  const tone =
    kpi.tone === 'success'
      ? 'accent'
      : kpi.tone === 'warning' || kpi.tone === 'alert'
      ? 'highlight'
      : kpi.tone === 'accent'
      ? 'inverse'
      : 'neutral';

  const isClickable = Boolean(kpi.link && onNavigate);

  return (
    <div
      onClick={() => {
        if (isClickable && kpi.link && onNavigate) {
          onNavigate(kpi.link);
        }
      }}
      role={isClickable ? 'button' : undefined}
      tabIndex={isClickable ? 0 : undefined}
      onKeyDown={(e) => {
        if (isClickable && (e.key === 'Enter' || e.key === ' ') && kpi.link && onNavigate) {
          e.preventDefault();
          onNavigate(kpi.link);
        }
      }}
      aria-label={kpi.label}
      className={isClickable ? 'cursor-pointer group' : ''}
    >
      <Card interactive={isClickable} className="p-4 flex flex-col justify-between min-h-[112px] h-full">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] uppercase tracking-[0.08em] font-semibold text-[var(--lp-muted)] font-mono">
            {kpi.label}
          </span>
          {isClickable && (
            <span className="w-6 h-6 rounded-full border border-[var(--lp-border)] bg-[var(--lp-background)] text-[var(--lp-inverse)] inline-flex items-center justify-center text-xs transition-transform duration-150 group-hover:translate-x-0.5">
              &rarr;
            </span>
          )}
        </div>

        <div className="flex items-baseline gap-2 my-1.5">
          <span className="lp-font-serif text-4xl leading-none font-normal text-[var(--lp-inverse)]">
            {kpi.value}
          </span>
        </div>

        {kpi.helper && (
          <div>
            <StatusBadge tone={tone}>{kpi.helper}</StatusBadge>
          </div>
        )}
      </Card>
    </div>
  );
}
