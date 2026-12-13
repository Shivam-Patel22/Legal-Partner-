'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';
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

interface ComplianceSectionsData {
  consentRegister: Array<{
    id: string;
    candidateRef: string;
    purpose: string;
    status: string;
    grantedAt: string;
    retentionExpiryDate: string;
  }>;
  ndaStatusTable: Array<{
    id: string;
    candidateRef: string;
    firmTier: string;
    type: string;
    status: 'SIGNED' | 'PENDING' | 'EXPIRED';
    expiresInDays?: number;
  }>;
  conflictCheckQueue: {
    disclaimer: string;
    checks: Array<{
      id: string;
      referenceCode: string;
      mandateId: string;
      candidateRef: string;
      practiceArea: string;
      adverseParties: string[];
      status: string;
      screeningScope: string;
      ethicalWallRequired: boolean;
      loggedByName: string;
      loggedAt: string;
    }>;
  };
  auditChainIntegrity: {
    valid: boolean;
    merkleRoot: string;
    chainState: string;
    totalChecked: number;
    verifiedAt: string;
    recentEvents: Array<{
      id: string;
      action: string;
      userEmail: string;
      timestamp: string;
      status: string;
      resource: string;
    }>;
  };
  clearanceTiming: {
    medianDaysToClear: number;
    sampleSize: number;
  } | null;
}

export function ComplianceHome({
  activeRole,
  user,
  onNavigateView,
  onExportAuditPack,
  exportingAuditPack,
}: RoleHomeProps) {
  const [data, setData] = useState<BaseDashboardData<ComplianceSectionsData> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const query = activeRole ? `?viewAs=${activeRole}` : '';
      const res = await apiClient.get<BaseDashboardData<ComplianceSectionsData>>(`/workspace/dashboard${query}`);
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
        onClick={() => onNavigateView('consent-nda')}
        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#14213D] text-xs font-semibold transition border border-[#E2E8F0] cursor-pointer"
      >
        <span>Consent Register</span>
        <span>&rarr;</span>
      </button>
      <button
        onClick={() => onNavigateView('conflicts')}
        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#14213D] text-xs font-semibold transition border border-[#E2E8F0] cursor-pointer"
      >
        <span>Conflict Screening</span>
        <span>&rarr;</span>
      </button>
      <button
        onClick={() => onNavigateView('audit-logs')}
        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#14213D] text-xs font-semibold transition border border-[#E2E8F0] cursor-pointer"
      >
        <span>Audit Logs</span>
        <span>&rarr;</span>
      </button>
      <motion.button
        whileHover={{ scale: 1.015 }}
        whileTap={{ scale: 0.985 }}
        onClick={onExportAuditPack}
        disabled={exportingAuditPack}
        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded bg-[#14213D] hover:bg-[#000A24] text-white text-xs font-semibold transition cursor-pointer disabled:opacity-75"
      >
        <span className="text-emerald-400 font-bold">&check;</span>
        <span>{exportingAuditPack ? 'Exporting SRA Audit Pack...' : 'Export SRA Audit Pack'}</span>
      </motion.button>
    </>
  );

  return (
    <div className="flex flex-col w-full">
      <DashboardHeader
        activeRole={activeRole}
        user={user}
        roleSubtitle={DASHBOARD_CONTENT.complianceOfficer.subtitle}
        actions={headerActions}
      />

      <div className="max-w-[1600px] w-full mx-auto px-3 sm:px-6 md:px-8 py-4 sm:py-6 flex flex-col gap-6 min-w-0">
        {error && <ErrorPanel message={error} onRetry={fetchDashboard} />}

        {loading && !data && <DashboardSkeleton kpiCount={5} />}

        {data && (
          <>
            <AttentionBanner
              emptyText={DASHBOARD_CONTENT.complianceOfficer.emptyAttention}
              items={[
                {
                  label: 'Conflict checks to review',
                  count: data.sections.conflictCheckQueue.checks.filter((c) => c.status !== 'CLEARED').length,
                  actionLabel: 'Review',
                  onAction: () => onNavigateView('conflicts'),
                },
                {
                  label: 'Pending or expiring agreements',
                  count: data.sections.ndaStatusTable.filter((n) => n.status !== 'SIGNED').length,
                  actionLabel: 'Open Register',
                  onAction: () => onNavigateView('consent-nda'),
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
                {/* Conflict-Check Queue */}
                <SectionPanel
                  title="Conflict Clearance Queue"
                  subtitle="Preliminary partner clearance requests, adverse party screenings, and ethical walls"
                  disclaimer={data.sections.conflictCheckQueue.disclaimer}
                  action={
                    <button
                      onClick={() => onNavigateView('conflicts')}
                      className="text-xs text-[#14213D] font-semibold hover:underline cursor-pointer"
                    >
                      Screening Register &rarr;
                    </button>
                  }
                >
                  {data.sections.conflictCheckQueue.checks.length === 0 ? (
                    <EmptyState
                      title="No Active Conflict Reviews"
                      description="All candidate preliminary conflict screenings are cleared or completed."
                      actionText="Open Conflict Screening"
                      onAction={() => onNavigateView('conflicts')}
                    />
                  ) : (
                    <div className="divide-y divide-[#E2E8F0]">
                      {data.sections.conflictCheckQueue.checks.map((cc) => (
                        <div key={cc.id} className="py-3 flex flex-col gap-1 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-bold text-[#14213D]">{cc.referenceCode}</span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold ${
                                cc.status === 'CLEARED'
                                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                  : cc.status === 'POTENTIAL_ADVERSE_CONFLICT'
                                  ? 'bg-red-50 text-red-800 border border-red-200'
                                  : 'bg-amber-50 text-amber-800 border border-amber-200'
                              }`}
                            >
                              {cc.status.replace(/_/g, ' ')}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#64748B]">
                            <span>Candidate: <span className="font-mono">{cc.candidateRef}</span></span>
                            <span>&bull;</span>
                            <span>{cc.practiceArea}</span>
                            <span>&bull;</span>
                            <span>{cc.screeningScope.replace(/_/g, ' ')}</span>
                          </div>
                          {cc.ethicalWallRequired && (
                            <div className="p-2 rounded bg-amber-50 border border-amber-200 text-[11px] text-amber-900 mt-1">
                              <span className="font-semibold">Ethical Wall Required:</span> Information barrier must be established before partner presentation.
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </SectionPanel>

                {/* NDA Status Table */}
                <SectionPanel
                  title="Bilateral NDA Status & Expiration"
                  subtitle="Active institutional non-disclosure agreements across lateral candidates and firms"
                  action={
                    <button
                      onClick={() => onNavigateView('consent-nda')}
                      className="text-xs text-[#14213D] font-semibold hover:underline cursor-pointer"
                    >
                      View All NDAs &rarr;
                    </button>
                  }
                >
                  {data.sections.ndaStatusTable.length === 0 ? (
                    <EmptyState
                      title="No Active NDAs"
                      description="Bilateral agreements will populate as candidate stage-2 disclosures are executed."
                    />
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                            <th className="pb-2 font-semibold">Candidate Ref</th>
                            <th className="pb-2 font-semibold">Firm Tier</th>
                            <th className="pb-2 font-semibold">Document Type</th>
                            <th className="pb-2 font-semibold text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1F5F9]">
                          {data.sections.ndaStatusTable.map((nda) => (
                            <tr key={nda.id} className="hover:bg-[#F8FAFC]">
                              <td className="py-2.5 font-mono font-bold text-[#14213D]">{nda.candidateRef}</td>
                              <td className="py-2.5 text-[#64748B]">{nda.firmTier}</td>
                              <td className="py-2.5 text-[#334155]">{nda.type}</td>
                              <td className="py-2.5 text-right">
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold ${
                                    nda.status === 'SIGNED'
                                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                      : 'bg-amber-50 text-amber-800 border border-amber-200'
                                  }`}
                                >
                                  {nda.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </SectionPanel>
              </div>

              {/* Right Column */}
              <div className="flex flex-col gap-6">
                {/* Consent Register Queue */}
                <SectionPanel
                  title="Statutory DPDP Consent Register"
                  subtitle="Active unbundled consent grants and automated retention expiration schedules"
                  action={
                    <button
                      onClick={() => onNavigateView('consent-nda')}
                      className="text-xs text-[#14213D] font-semibold hover:underline cursor-pointer"
                    >
                      Privacy Register &rarr;
                    </button>
                  }
                >
                  {data.sections.consentRegister.length === 0 ? (
                    <EmptyState
                      title="No Consent Records"
                      description="DPDP affirmative consent records will be maintained here upon candidate onboarding."
                    />
                  ) : (
                    <div className="divide-y divide-[#E2E8F0]">
                      {data.sections.consentRegister.map((cr) => (
                        <div key={cr.id} className="py-2.5 flex items-center justify-between text-xs">
                          <div>
                            <span className="font-semibold text-[#14213D] block">{cr.purpose}</span>
                            <span className="text-[11px] text-[#64748B] font-mono">
                              Candidate: {cr.candidateRef} &bull; Granted: {cr.grantedAt}
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                              {cr.status}
                            </span>
                            <span className="block text-[10px] text-[#64748B] mt-0.5">Expires: {cr.retentionExpiryDate}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </SectionPanel>

                {/* Activity Log Verification & Recent Events */}
                <SectionPanel
                  title={DASHBOARD_CONTENT.complianceOfficer.auditSectionTitle}
                  subtitle={DASHBOARD_CONTENT.complianceOfficer.auditSectionSubtitle}
                  action={
                    <button
                      onClick={() => onNavigateView('audit-logs')}
                      className="text-xs text-[#14213D] font-semibold hover:underline cursor-pointer"
                    >
                      Activity Log &rarr;
                    </button>
                  }
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 p-3 rounded bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs">
                      <span className="text-emerald-700 font-bold">&check;</span>
                      <div>
                        <span className="font-semibold">
                          {data.sections.auditChainIntegrity.valid
                            ? 'Activity log integrity verified'
                            : 'Activity log requires attention'}
                        </span>
                        <p className="text-[11px] text-emerald-800 mt-0.5">
                          {data.sections.auditChainIntegrity.totalChecked} recent entries checked
                        </p>
                      </div>
                    </div>

                    <div className="divide-y divide-[#E2E8F0]">
                      {data.sections.auditChainIntegrity.recentEvents.map((event) => (
                        <div key={event.id} className="py-2 flex items-center justify-between text-xs">
                          <div>
                            <span className="font-semibold text-[#14213D] block truncate">
                              {event.action.replace(/_/g, ' ')}
                            </span>
                            <span className="text-[10px] text-[#64748B] font-mono">
                              {event.userEmail} &bull; {event.resource}
                            </span>
                          </div>
                          <span className="text-[10px] text-[#64748B] shrink-0">
                            {new Date(event.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </SectionPanel>

                {/* Clearance Timing Metrics (Only if data exists) */}
                {data.sections.clearanceTiming && (
                  <SectionPanel
                    title="Clearance Velocity Benchmarks"
                    subtitle="Median turnaround duration for formal SRA and lateral conflicts clearance"
                  >
                    <div className="flex items-center gap-4 p-4 rounded bg-[#F8FAFC] border border-[#E2E8F0] text-xs">
                      <div className="text-center">
                        <span className="font-mono text-3xl font-bold text-[#14213D]">
                          {data.sections.clearanceTiming.medianDaysToClear}d
                        </span>
                        <span className="block text-[11px] text-[#64748B] font-semibold uppercase tracking-wider mt-1">
                          Median Days
                        </span>
                      </div>
                      <div className="h-10 w-px bg-[#CBD5E1]" />
                      <div className="text-[#334155] leading-relaxed">
                        Calculated across sample size of{' '}
                        <span className="font-mono font-bold text-[#14213D]">
                          {data.sections.clearanceTiming.sampleSize}
                        </span>{' '}
                        completed clearance timelines. Turnaround reflects time from Stage 2 submission to final institutional clearance.
                      </div>
                    </div>
                  </SectionPanel>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
