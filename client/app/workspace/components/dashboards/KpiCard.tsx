'use client';

import { DashboardKpi } from './types';

interface KpiCardProps {
  kpi: DashboardKpi;
  onNavigate?: (link: string) => void;
}

export function KpiCard({ kpi, onNavigate }: KpiCardProps) {
  const getBadgeClasses = (tone?: DashboardKpi['tone']) => {
    switch (tone) {
      case 'success':
        return 'lp-badge-accent';
      case 'warning':
      case 'alert':
        return 'lp-badge-highlight';
      case 'accent':
      case 'neutral':
      default:
        return '';
    }
  };

  const isClickable = Boolean(kpi.link && onNavigate);

  return (
    <div
      onClick={() => {
        if (isClickable && kpi.link && onNavigate) {
          onNavigate(kpi.link);
        }
      }}
      className={`lp-card rounded-[3px] p-3.5 transition-colors flex flex-col justify-between min-h-[96px] ${
        isClickable ? 'cursor-pointer hover:bg-[var(--lp-background)]' : ''
      }`}
      role={isClickable ? 'button' : undefined}
      tabIndex={isClickable ? 0 : undefined}
      onKeyDown={(e) => {
        if (isClickable && (e.key === 'Enter' || e.key === ' ') && kpi.link && onNavigate) {
          e.preventDefault();
          onNavigate(kpi.link);
        }
      }}
      aria-label={kpi.label}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] uppercase tracking-[0.08em] font-semibold text-[var(--lp-muted)]">
          {kpi.label}
        </span>
        {isClickable && (
          <span className="text-[var(--lp-inverse)] text-xs font-mono">&rarr;</span>
        )}
      </div>

      <div className="flex items-baseline gap-1.5 mt-1">
        <span className="lp-font-serif text-3xl font-normal text-[var(--lp-inverse)]">{kpi.value}</span>
      </div>

      {kpi.helper && (
        <div className="mt-1">
          <span className={`lp-badge ${getBadgeClasses(kpi.tone)}`}>
            {kpi.helper}
          </span>
        </div>
      )}
    </div>
  );
}
