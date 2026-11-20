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
        return 'text-emerald-800 bg-emerald-100 border border-emerald-200';
      case 'warning':
        return 'text-amber-800 bg-amber-100 border border-amber-200';
      case 'alert':
        return 'text-red-800 bg-red-100 border border-red-200';
      case 'accent':
        return 'text-[#14213D] bg-[#F1F5F9] border border-[#CBD5E1]';
      case 'neutral':
      default:
        return 'text-[#475569] bg-[#F8FAFC] border border-[#E2E8F0]';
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
      className={`bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs hover:border-[#CBD5E1] transition-colors flex flex-col justify-between min-h-[96px] ${
        isClickable ? 'cursor-pointer hover:shadow-xs' : ''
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
        <span className="text-[11px] uppercase tracking-wider font-semibold text-[#64748B]">
          {kpi.label}
        </span>
        {isClickable && (
          <span className="text-[#94A3B8] text-xs font-mono">&rarr;</span>
        )}
      </div>

      <div className="flex items-baseline gap-1.5 mt-1">
        <span className="font-mono text-2xl font-bold text-[#14213D]">{kpi.value}</span>
      </div>

      {kpi.helper && (
        <div className="mt-1">
          <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-medium leading-snug inline-block ${getBadgeClasses(kpi.tone)}`}>
            {kpi.helper}
          </span>
        </div>
      )}
    </div>
  );
}
