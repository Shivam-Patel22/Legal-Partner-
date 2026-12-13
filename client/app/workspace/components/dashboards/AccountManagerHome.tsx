'use client';

import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '@/lib/api';
import { DashboardHeader } from './DashboardHeader';
import { KpiCard } from './KpiCard';
import { SectionPanel } from './SectionPanel';
import { EmptyState } from './EmptyState';
import { ErrorPanel } from './ErrorPanel';
import { DashboardSkeleton } from './DashboardSkeleton';
import { AttentionBanner } from './AttentionBanner';
import { DASHBOARD_CONTENT } from '@/content/dashboard';
import { RoleHomeProps, BaseDashboardData } from './types';

interface AccountManagerSectionsData {
  accountHealth: Array<{
    firmId: string;
    firmName: string;
    tier: string;
    activeMandatesCount: number;
    avgDaysOpen: number;
    candidatesCount: number;
    statusBadge: 'EXCELLENT' | 'ACTIVE' | 'ATTENTION_NEEDED';
  }>;
  integrationMilestones: Array<{
    id: string;
    candidateRef: string;
    firmName: string;
    milestone: string;
    status: string;
    scheduledDate: string;
    actualOrigination?: string;
  }>;
  upcomingInterviews: Array<{
    id: string;
    candidateRef: string;
    firmName: string;
    mandateTitle: string;
    date: string;
    panel: string;
  }>;
  recentClientMessages: Array<{
    id: string;
    sender: string;
    role: string;
    time: string;
    text: string;
  }>;
}

export function AccountManagerHome({
  activeRole,
  user,
  onNavigateView,
}: RoleHomeProps) {
  const [data, setData] = useState<BaseDashboardData<AccountManagerSectionsData> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const query = activeRole ? `?viewAs=${activeRole}` : '';
      const res = await apiClient.get<BaseDashboardData<AccountManagerSectionsData>>(`/workspace/dashboard${query}`);
      if (res.success && res.data) {
        setData(res.data);
      } else {
        setError(res.error?.message || 'Received empty response from server.');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to connect to dashboard server.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [activeRole]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const handleNavigate = (link: string) => {
    if (link.startsWith('/workspace?view=')) {
      const view = link.split('=')[1] as Parameters<typeof onNavigateView>[0];
      if (view) onNavigateView(view);
    }
  };

  const headerActions = (
    <>
      <button
        onClick={() => onNavigateView('firms')}
        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#14213D] text-xs font-semibold transition border border-[#E2E8F0] cursor-pointer"
      >
        <span>Open Firm Accounts</span>
        <span>&rarr;</span>
      </button>
      <button
        onClick={() => onNavigateView('mandates')}
        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#14213D] text-xs font-semibold transition border border-[#E2E8F0] cursor-pointer"
      >
        <span>Open Mandates</span>
        <span>&rarr;</span>
      </button>
      <button
        onClick={() => onNavigateView('messages')}
        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded bg-[#14213D] hover:bg-[#000A24] text-white text-xs font-semibold transition cursor-pointer"
      >
        <span>Open Client Messages</span>
      </button>
    </>
  );

  return (
    <div className="flex flex-col w-full">
      <DashboardHeader
        activeRole={activeRole}
        user={user}
        roleSubtitle={DASHBOARD_CONTENT.accountManager.subtitle}
        actions={headerActions}
      />

      <div className="max-w-[1600px] w-full mx-auto px-3 sm:px-6 md:px-8 py-4 sm:py-6 flex flex-col gap-6 min-w-0">
        {error && <ErrorPanel message={error} onRetry={fetchDashboard} />}

        {loading && !data && <DashboardSkeleton kpiCount={5} />}

        {data && (
          <>
            <AttentionBanner
              emptyText={DASHBOARD_CONTENT.accountManager.emptyAttention}
              items={[
                {
                  label: 'Accounts needing attention',
                  count: data.sections.accountHealth.filter((a) => a.statusBadge === 'ATTENTION_NEEDED').length,
                  actionLabel: 'Review',
                  onAction: () => onNavigateView('firms'),
                },
                {
                  label: 'Upcoming partner interviews',
                  count: data.sections.upcomingInterviews.length,
                  actionLabel: 'Schedule',
                  onAction: () => onNavigateView('interviews'),
                },
                {
                  label: 'Post-placement check-ins',
                  count: data.sections.integrationMilestones.length,
                  actionLabel: 'Open',
                  onAction: () => onNavigateView('firms'),
                },
              ]}
            />

            {/* Top Row KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3.5">
              {data.kpis.map((kpi) => (
                <KpiCard key={kpi.key} kpi={kpi} onNavigate={handleNavigate} />
              ))}
            </div>

            {/* Two-Column Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              {/* Left Column */}
              <div className="flex flex-col gap-6">
                {/* Account Health Table */}
                <SectionPanel
                  title="Law Firm Account Health"
                  subtitle="Active lateral searches, velocity, and recruitment health per client"
                  action={
                    <button
                      onClick={() => onNavigateView('firms')}
                      className="text-xs text-[#14213D] font-semibold hover:underline cursor-pointer"
                    >
                      All Accounts &rarr;
                    </button>
                  }
                >
                  {data.sections.accountHealth.length === 0 ? (
                    <EmptyState
                      title="No Assigned Accounts"
                      description="Assigned law firm client accounts will display here with live status indicators."
                      actionText="Open Firms"
                      onAction={() => onNavigateView('firms')}
                    />
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                            <th className="pb-2 font-semibold">Firm Name</th>
                            <th className="pb-2 font-semibold text-center">Active Searches</th>
                            <th className="pb-2 font-semibold text-center">Avg Days Open</th>
                            <th className="pb-2 font-semibold text-right">Account Health</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1F5F9]">
                          {data.sections.accountHealth.map((row) => (
                            <tr key={row.firmId} className="hover:bg-[#F8FAFC]">
                              <td className="py-2.5 font-semibold text-[#14213D]">
                                {row.firmName}
                                <span className="block text-[10px] text-[#64748B] font-mono">{row.tier}</span>
                              </td>
                              <td className="py-2.5 text-center font-mono font-bold text-[#14213D]">
                                {row.activeMandatesCount}
                              </td>
                              <td className="py-2.5 text-center font-mono text-[#64748B]">
                                {row.avgDaysOpen}d
                              </td>
                              <td className="py-2.5 text-right">
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold ${
                                    row.statusBadge === 'EXCELLENT'
                                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                      : row.statusBadge === 'ATTENTION_NEEDED'
                                      ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                      : 'bg-[#F1F5F9] text-[#14213D] border border-[#E2E8F0]'
                                  }`}
                                >
                                  {row.statusBadge.replace(/_/g, ' ')}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </SectionPanel>

                {/* Post-Placement Integration Milestones */}
                <SectionPanel
                  title="Post-Placement Integration Milestones"
                  subtitle="30, 90, 180, and 365-day partner retention reviews"
                  action={
                    <button
                      onClick={() => onNavigateView('placements-calibration')}
                      className="text-xs text-[#14213D] font-semibold hover:underline cursor-pointer"
                    >
                      Calibration View &rarr;
                    </button>
                  }
                >
                  {data.sections.integrationMilestones.length === 0 ? (
                    <EmptyState
                      title="No Active Checkpoints Due"
                      description="Integration milestones will populate as placed partners reach 30, 90, 180, and 365 days."
                    />
                  ) : (
                    <div className="divide-y divide-[#E2E8F0]">
                      {data.sections.integrationMilestones.map((ms) => (
                        <div key={ms.id} className="py-2.5 flex items-center justify-between text-xs">
                          <div>
                            <span className="font-semibold text-[#14213D] block">{ms.candidateRef}</span>
                            <span className="text-[#64748B] text-[11px]">
                              {ms.firmName} &bull; {ms.milestone}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-[#F1F5F9] text-[#14213D] border border-[#E2E8F0]">
                              {ms.status.replace(/_/g, ' ')}
                            </span>
                            <span className="block text-[10px] text-[#64748B] mt-0.5">{ms.scheduledDate}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </SectionPanel>
              </div>

              {/* Right Column */}
              <div className="flex flex-col gap-6">
                {/* Upcoming Client Interviews */}
                <SectionPanel
                  title="Upcoming Client Interviews"
                  subtitle="Scheduled committee discussions across active accounts"
                  action={
                    <button
                      onClick={() => onNavigateView('interviews')}
                      className="text-xs text-[#14213D] font-semibold hover:underline cursor-pointer"
                    >
                      Interview Center &rarr;
                    </button>
                  }
                >
                  {data.sections.upcomingInterviews.length === 0 ? (
                    <EmptyState
                      title="No Interviews Scheduled This Week"
                      description="Upcoming candidate interviews with partner panels will display here."
                      actionText="Open Interviews"
                      onAction={() => onNavigateView('interviews')}
                    />
                  ) : (
                    <div className="divide-y divide-[#E2E8F0]">
                      {data.sections.upcomingInterviews.map((intv) => (
                        <div key={intv.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                          <div>
                            <span className="font-semibold text-[#14213D] block">{intv.mandateTitle}</span>
                            <span className="text-[#64748B] text-[11px]">
                              {intv.firmName} &bull; Candidate: <span className="font-mono">{intv.candidateRef}</span>
                            </span>
                            <span className="block text-[11px] text-[#64748B] mt-0.5 font-medium">
                              Panel: {intv.panel}
                            </span>
                          </div>
                          <span className="px-2 py-1 rounded text-[10px] font-mono font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 shrink-0">
                            {intv.date}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </SectionPanel>

                {/* Recent Client Messages */}
                <SectionPanel
                  title="Recent Client Inquiries"
                  subtitle="Direct communications with law firm hiring leads"
                  action={
                    <button
                      onClick={() => onNavigateView('messages')}
                      className="text-xs text-[#14213D] font-semibold hover:underline cursor-pointer"
                    >
                      Open Messages &rarr;
                    </button>
                  }
                >
                  {data.sections.recentClientMessages.length === 0 ? (
                    <EmptyState
                      title="No Unread Messages"
                      description="Direct messages with client managing partners will display in this channel."
                      actionText="Open Messages"
                      onAction={() => onNavigateView('messages')}
                    />
                  ) : (
                    <div className="space-y-3">
                      {data.sections.recentClientMessages.map((msg) => (
                        <div key={msg.id} className="p-3 rounded bg-[#F8FAFC] border border-[#E2E8F0] text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-[#14213D]">{msg.sender}</span>
                            <span className="text-[10px] text-[#64748B] font-mono">{msg.time}</span>
                          </div>
                          <span className="text-[11px] text-[#64748B] block mt-0.5">{msg.role}</span>
                          <p className="text-xs text-[#334155] mt-1.5 leading-relaxed">{msg.text}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </SectionPanel>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
