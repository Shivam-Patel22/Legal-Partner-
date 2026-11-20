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
    <div className={`bg-white rounded-lg border border-[#E2E8F0] shadow-2xs overflow-hidden flex flex-col ${className}`}>
      <div className="px-4 py-3.5 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2.5 bg-white">
        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-serif text-base font-bold text-[#14213D] tracking-tight">{title}</h3>
            {badge}
          </div>
          {subtitle && <p className="text-xs text-[#64748B] mt-0.5">{subtitle}</p>}
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>

      <div className="p-4 flex-1 flex flex-col min-w-0">{children}</div>

      {disclaimer && (
        <div className="px-4 py-2.5 bg-[#F8FAFC] border-t border-[#E2E8F0] text-[11px] text-[#64748B] italic">
          {disclaimer}
        </div>
      )}
    </div>
  );
}
