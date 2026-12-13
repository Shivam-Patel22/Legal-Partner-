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

interface ResearchSectionsData {
  marketMap: Array<{
    practice: string;
    tier: string;
    firmCount: number;
  }>;
  dataQualityQueue: Array<{
    candidateRef: string;
    missingFields: string[];
    seniority: string;
    practiceAreas: string[];
  }>;
  recentlyUpdatedFirms: Array<{
    id: string;
    name: string;
    tier: string;
    headquarters: string;
    updatedAt: string;
    practicesCount: number;
  }>;
  anonymisedCandidatePool: Array<{
    practice: string;
    seniority: string;
    count: number;
  }>;
}

export function ResearchAnalystHome({
  activeRole,
  user,
  onNavigateView,
}: RoleHomeProps) {
  const [data, setData] = useState<BaseDashboardData<ResearchSectionsData> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const query = activeRole ? `?viewAs=${activeRole}` : '';
      const res = await apiClient.get<BaseDashboardData<ResearchSectionsData>>(`/workspace/dashboard${query}`);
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
        <span>Open Firms Directory</span>
        <span>&rarr;</span>
      </button>
      <button
        onClick={() => onNavigateView('candidates')}
        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#14213D] text-xs font-semibold transition border border-[#E2E8F0] cursor-pointer"
      >
        <span>Open Candidate Pool</span>
        <span>&rarr;</span>
      </button>
      <button
        onClick={() => onNavigateView('analytics')}
        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded bg-[#14213D] hover:bg-[#000A24] text-white text-xs font-semibold transition cursor-pointer"
      >
        <span>Open Market Analytics</span>
      </button>
    </>
  );

  return (
    <div className="flex flex-col w-full">
      <DashboardHeader
        activeRole={activeRole}
        user={user}
        roleSubtitle={DASHBOARD_CONTENT.researchAnalyst.subtitle}
        actions={headerActions}
      />

      <div className="max-w-[1600px] w-full mx-auto px-3 sm:px-6 md:px-8 py-4 sm:py-6 flex flex-col gap-6 min-w-0">
        {error && <ErrorPanel message={error} onRetry={fetchDashboard} />}

        {loading && !data && <DashboardSkeleton kpiCount={5} />}

        {data && (
          <>
            <AttentionBanner
              emptyText={DASHBOARD_CONTENT.researchAnalyst.emptyAttention}
              items={[
                {
                  label: 'Profiles missing details',
                  count: data.sections.dataQualityQueue.length,
                  actionLabel: 'Review Pool',
                  onAction: () => onNavigateView('candidates'),
                },
                {
                  label: 'Recently updated firms',
                  count: data.sections.recentlyUpdatedFirms.length,
                  actionLabel: 'Directory',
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
                {/* Market Map by Practice & Tier */}
                <SectionPanel
                  title="Market Map: Practice Area & Institutional Tier"
                  subtitle="Law firm density across accredited legal tiers"
                  action={
                    <button
                      onClick={() => onNavigateView('analytics')}
                      className="text-xs text-[#14213D] font-semibold hover:underline cursor-pointer"
                    >
                      View Deep Dive &rarr;
                    </button>
                  }
                >
                  {data.sections.marketMap.length === 0 ? (
                    <EmptyState
                      title="No Market Mapping Data"
                      description="Market map aggregates automatically as law firms and practice strengths are registered."
                      actionText="Register Law Firm"
                      onAction={() => onNavigateView('firms')}
                    />
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                            <th className="pb-2 font-semibold">Practice Area</th>
                            <th className="pb-2 font-semibold">Institutional Tier</th>
                            <th className="pb-2 font-semibold text-right">Firm Count</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1F5F9]">
                          {data.sections.marketMap.map((row, idx) => (
                            <tr key={idx} className="hover:bg-[#F8FAFC]">
                              <td className="py-2.5 font-semibold text-[#14213D]">{row.practice}</td>
                              <td className="py-2.5">
                                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-[#F1F5F9] text-[#14213D] border border-[#E2E8F0]">
                                  {row.tier}
                                </span>
                              </td>
                              <td className="py-2.5 text-right font-mono font-bold text-[#14213D]">
                                {row.firmCount}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </SectionPanel>

                {/* Recently Updated Firm Profiles */}
                <SectionPanel
                  title="Recently Profiled Law Firms"
                  subtitle="Latest institutional updates, compensation models, and location expansions"
                  action={
                    <button
                      onClick={() => onNavigateView('firms')}
                      className="text-xs text-[#14213D] font-semibold hover:underline cursor-pointer"
                    >
                      Open Directory &rarr;
                    </button>
                  }
                >
                  {data.sections.recentlyUpdatedFirms.length === 0 ? (
                    <EmptyState
                      title="No Law Firms Enrolled"
                      description="Profile legal institutions to populate compensation and culture benchmarks."
                      actionText="Open Firms"
                      onAction={() => onNavigateView('firms')}
                    />
                  ) : (
                    <div className="divide-y divide-[#E2E8F0]">
                      {data.sections.recentlyUpdatedFirms.map((firm) => (
                        <div key={firm.id} className="py-2.5 flex items-center justify-between text-xs">
                          <div>
                            <span className="font-semibold text-[#14213D] block">{firm.name}</span>
                            <span className="text-[#64748B] text-[11px]">
                              {firm.headquarters} &bull; {firm.practicesCount} practices indexed
                            </span>
                          </div>
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-[#F1F5F9] text-[#14213D] border border-[#E2E8F0]">
                            {firm.tier}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </SectionPanel>
              </div>

              {/* Right Column */}
              <div className="flex flex-col gap-6">
                {/* Data-Quality Queue */}
                <SectionPanel
                  title="Data-Quality Verification Queue"
                  subtitle="Candidate records requiring evidence labels, taxonomy standardization, or field completion"
                  action={
                    <button
                      onClick={() => onNavigateView('candidates')}
                      className="text-xs text-[#14213D] font-semibold hover:underline cursor-pointer"
                    >
                      Review Candidates &rarr;
                    </button>
                  }
                >
                  {data.sections.dataQualityQueue.length === 0 ? (
                    <EmptyState
                      title="100% Data Quality Verified"
                      description="All candidate profiles meet full schema compliance with verified evidence labels."
                    />
                  ) : (
                    <div className="divide-y divide-[#E2E8F0]">
                      {data.sections.dataQualityQueue.map((item) => (
                        <div key={item.candidateRef} className="py-2.5 flex flex-col gap-1 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-bold text-[#14213D]">{item.candidateRef}</span>
                            <span className="text-[#64748B] text-[11px]">{item.seniority}</span>
                          </div>
                          <div className="flex flex-wrap gap-1 mt-0.5">
                            {item.missingFields.map((field, idx) => (
                              <span
                                key={idx}
                                className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-amber-50 text-amber-800 border border-amber-200"
                              >
                                {field}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </SectionPanel>

                {/* Anonymised Candidate Pool Distribution */}
                <SectionPanel
                  title="Anonymised Candidate Pool by Practice & Seniority"
                  subtitle="Macro distribution counts across verified lateral talent (identities omitted)"
                >
                  {data.sections.anonymisedCandidatePool.length === 0 ? (
                    <EmptyState
                      title="No Candidates in Pool"
                      description="Anonymised talent pools will aggregate once lateral candidates are onboarded."
                    />
                  ) : (
                    <div className="space-y-2.5">
                      {data.sections.anonymisedCandidatePool.map((pool, idx) => (
                        <div key={idx} className="flex items-center justify-between text-xs py-1 border-b border-[#F1F5F9] last:border-none">
                          <div className="flex flex-col">
                            <span className="font-semibold text-[#14213D]">{pool.practice}</span>
                            <span className="text-[11px] text-[#64748B]">{pool.seniority.replace(/_/g, ' ')}</span>
                          </div>
                          <span className="font-mono text-xs font-bold text-[#14213D] bg-[#F1F5F9] px-2 py-0.5 rounded border border-[#E2E8F0]">
                            {pool.count} candidates
                          </span>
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
