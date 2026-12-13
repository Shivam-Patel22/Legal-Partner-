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
    <div className="w-full bg-[var(--lp-surface)] px-3 sm:px-6 md:px-8 py-3.5 sm:py-4 border-b border-[var(--lp-border)]">
      <div className="max-w-[1600px] mx-auto flex flex-col 2xl:flex-row 2xl:items-center justify-between gap-3 sm:gap-4">
        <div className="flex flex-col min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-[var(--lp-muted)]">
            <span className="text-[11px] uppercase tracking-[0.08em] font-semibold">
              {user?.firmName || 'Apex Legal Advisory'}
            </span>
            <span className="font-mono">/</span>
            <span className="text-[11px] uppercase tracking-[0.08em] font-mono text-[var(--lp-inverse)] font-bold">
              {activeRole.replace(/_/g, ' ')}
            </span>
            <span className="font-mono">&bull;</span>
            <span className="text-[11px] text-[var(--lp-muted)] font-medium">{formattedDate}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3 mt-1">
            <h1 className="lp-font-serif text-2xl sm:text-3xl font-normal text-[var(--lp-inverse)] tracking-tight leading-tight break-words">
              {greeting}, {user?.fullName || 'Placement Lead'}
            </h1>
            <div className="lp-badge lp-badge-accent shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--lp-accent)]" aria-hidden="true" />
              <span>Live Session</span>
            </div>
            {preview && (
              <span className="lp-badge lp-badge-highlight shrink-0">
                Preview Mode
              </span>
            )}
          </div>
          <p className="text-xs text-[var(--lp-text)] mt-0.5">{roleSubtitle}</p>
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
