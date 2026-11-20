'use client';

import { useMemo, ReactNode } from 'react';
import { PlatformRole, UserSession } from './types';

interface DashboardHeaderProps {
  activeRole: PlatformRole;
  user: UserSession | null;
  roleSubtitle: string;
  preview?: boolean;
  actions?: ReactNode;
}

export function DashboardHeader({
  activeRole,
  user,
  roleSubtitle,
  preview,
  actions,
}: DashboardHeaderProps) {
  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  }, []);

  const formattedDate = useMemo(() => {
    return new Intl.DateTimeFormat('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date());
  }, []);

  return (
    <div className="w-full bg-white px-3 sm:px-6 md:px-8 py-3.5 sm:py-4 border-b border-[#E2E8F0] shadow-2xs">
      <div className="max-w-[1600px] mx-auto flex flex-col 2xl:flex-row 2xl:items-center justify-between gap-3 sm:gap-4">
        <div className="flex flex-col min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#64748B]">
            <span className="text-[10px] sm:text-[11px] uppercase tracking-wider font-semibold">
              {user?.firmName || 'Apex Legal Advisory'}
            </span>
            <span className="text-[#CBD5E1] font-mono">/</span>
            <span className="text-[10px] sm:text-[11px] uppercase tracking-wider font-mono text-[#14213D] font-bold">
              {activeRole.replace(/_/g, ' ')}
            </span>
            <span className="text-[#CBD5E1] font-mono">&bull;</span>
            <span className="text-[11px] text-[#64748B] font-medium">{formattedDate}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3 mt-1">
            <h1 className="font-serif text-xl sm:text-2xl font-bold text-[#14213D] tracking-tight leading-tight break-words">
              {greeting}, {user?.fullName || 'Placement Lead'}
            </h1>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#F1F5F9] text-[#14213D] text-xs font-semibold whitespace-nowrap border border-[#E2E8F0] shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
              <span>Live Session</span>
            </div>
            {preview && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 text-xs font-mono font-bold uppercase tracking-wider shrink-0">
                Preview Mode
              </span>
            )}
          </div>
          <p className="text-xs text-[#64748B] mt-0.5">{roleSubtitle}</p>
        </div>

        {actions && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:flex-wrap gap-2 sm:gap-2.5 w-full 2xl:w-auto 2xl:self-center shrink-0">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}
