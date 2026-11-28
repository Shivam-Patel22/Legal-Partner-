'use client';

import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '@/lib/api';
import { DashboardHeader } from './DashboardHeader';
import { KpiCard } from './KpiCard';
import { SectionPanel } from './SectionPanel';
import { EmptyState } from './EmptyState';
import { ErrorPanel } from './ErrorPanel';
import { DashboardSkeleton } from './DashboardSkeleton';
import { RoleHomeProps, BaseDashboardData } from './types';

interface FirmUserSectionsData {
  firmProfile: {
    id?: string;
    name: string;
    tier: string;
    headquarters: string;
    practiceStrengths: string[];
    partnerCompensationModel: string;
  } | null;
  myOpenMandates: Array<{
    id: string;
    referenceCode: string;
    title: string;
    practiceArea: string;
    location: string;
    targetSeniority: string;
    stage: string;
    daysOpen: number;
    candidatesCount: number;
  }>;
  shortlistQueue: Array<{
    candidateRef: string;
    seniority: string;
    practiceAreas: string[];
    pqeYears: number;
    currentFirmTier: string;
    statedMobility: string;
    anonymisedSummary: string;
    mandateTitle: string;
    committeeStage: string;
    matchScore: string;
  }>;
  consentRequests: Array<{
    id: string;
    candidateRef: string;
    stage: string;
    purpose: string;
    requestedAt: string;
    status: string;
  }>;
  upcomingInterviews: Array<{
    id: string;
    candidateRef: string;
    mandateTitle: string;
    date: string;
    panel: string;
    status: string;
  }>;
  conflictChecks: {
    disclaimer: string;
    checks: Array<{
      id: string;
      referenceCode: string;
      mandateRef: string;
      candidateRef: string;
      status: string;
      ethicalWallRequired: boolean;
      updatedAt: string;
    }>;
  };
  committeeDecisions: Array<{
    id: string;
    mandateRef: string;
    title: string;
    dueBy: string;
    status: string;
  }>;
}

export function FirmUserHome({
  activeRole,
  user,
  onNavigateView,
}: RoleHomeProps) {
  const [data, setData] = useState<BaseDashboardData<FirmUserSectionsData> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const query = activeRole ? `?viewAs=${activeRole}` : '';
      const res = await apiClient.get<BaseDashboardData<FirmUserSectionsData>>(`/workspace/dashboard${query}`);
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
        onClick={() => onNavigateView('mandates')}
        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#14213D] text-xs font-semibold transition border border-[#E2E8F0] cursor-pointer"
      >
        <span>Firm Mandates</span>
        <span>&rarr;</span>
      </button>
      <button
        onClick={() => onNavigateView('matching')}
        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#14213D] text-xs font-semibold transition border border-[#E2E8F0] cursor-pointer"
      >
        <span>Review Matching</span>
        <span>&rarr;</span>
      </button>
      <button
        onClick={() => onNavigateView('interviews')}
        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#14213D] text-xs font-semibold transition border border-[#E2E8F0] cursor-pointer"
      >
        <span>Interviews</span>
        <span>&rarr;</span>
      </button>
      <button
        onClick={() => onNavigateView('conflicts')}
        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded bg-[#14213D] hover:bg-[#000A24] text-white text-xs font-semibold transition cursor-pointer"
      >
        <span>Conflict Checks</span>
      </button>
    </>
  );

  return (
    <div className="flex flex-col w-full">
      <DashboardHeader
        activeRole={activeRole}
        user={user}
        roleSubtitle="Authorised review of anonymised candidate shortlists, stage-2 consent requests, committee notes."
        preview={data?.preview}
        actions={headerActions}
      />

      <div className="max-w-[1600px] w-full mx-auto px-3 sm:px-6 md:px-8 py-4 sm:py-6 flex flex-col gap-6 min-w-0">
        {error && <ErrorPanel message={error} onRetry={fetchDashboard} />}

        {loading && !data && <DashboardSkeleton kpiCount={5} />}

        {data && (
          <>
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
                {/* Active Mandates for This Firm */}
                <SectionPanel
                  title="Our Active Lateral Searches"
                  subtitle="Open mandates currently assigned to search and evaluation"
                  action={
                    <button
                      onClick={() => onNavigateView('mandates')}
                      className="text-xs text-[#14213D] font-semibold hover:underline cursor-pointer"
                    >
                      View All Searches &rarr;
                    </button>
                  }
                >
                  {data.sections.myOpenMandates.length === 0 ? (
                    <EmptyState
                      title="No Open Mandates"
                      description="Your firm currently has no active lateral searches open on the platform."
                      actionText="Review Mandates"
                      onAction={() => onNavigateView('mandates')}
                    />
                  ) : (
                    <div className="divide-y divide-[#E2E8F0]">
                      {data.sections.myOpenMandates.map((m) => (
                        <div key={m.id} className="py-3 flex flex-col gap-1 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-[#14213D] text-sm">{m.title}</span>
                            <span className="font-mono text-[11px] bg-[#F1F5F9] px-2 py-0.5 rounded text-[#14213D] border border-[#E2E8F0]">
                              {m.referenceCode}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-[#64748B] text-[11px] mt-0.5">
                            <span>{m.practiceArea}</span>
                            <span>&bull;</span>
                            <span>{m.location}</span>
                            <span>&bull;</span>
                            <span className="font-medium text-[#14213D]">{m.targetSeniority.replace(/_/g, ' ')}</span>
                            <span>&bull;</span>
                            <span>Open {m.daysOpen} days</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </SectionPanel>

                {/* Anonymised Candidate Shortlist Queue */}
                <SectionPanel
                  title="Anonymised Candidate Shortlists"
                  subtitle="Pre-vetted lateral partner profiles (identities strictly withheld under Stage-1 rules)"
                  action={
                    <button
                      onClick={() => onNavigateView('matching')}
                      className="text-xs text-[#14213D] font-semibold hover:underline cursor-pointer"
                    >
                      Matching Center &rarr;
                    </button>
                  }
                >
                  {data.sections.shortlistQueue.length === 0 ? (
                    <EmptyState
                      title="No Candidates Under Review"
                      description="Anonymised candidate briefs will appear here as placement consultants submit shortlists."
                    />
                  ) : (
                    <div className="divide-y divide-[#E2E8F0]">
                      {data.sections.shortlistQueue.map((c) => (
                        <div key={c.candidateRef} className="py-3.5 flex flex-col gap-1.5 text-xs">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-[#14213D] text-sm">{c.candidateRef}</span>
                              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                {c.matchScore}
                              </span>
                            </div>
                            <span className="text-[#64748B] text-[11px] font-mono">{c.committeeStage}</span>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#64748B]">
                            <span className="font-medium text-[#14213D]">{c.seniority.replace(/_/g, ' ')}</span>
                            <span>&bull;</span>
                            <span>{c.pqeYears} Years PQE</span>
                            <span>&bull;</span>
                            <span>{c.currentFirmTier}</span>
                          </div>

                          <p className="text-xs text-[#334155] leading-relaxed bg-[#F8FAFC] p-2.5 rounded border border-[#E2E8F0] mt-1">
                            {c.anonymisedSummary}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </SectionPanel>
              </div>

              {/* Right Column */}
              <div className="flex flex-col gap-6">
                {/* Upcoming Committee Interviews */}
                <SectionPanel
                  title="Upcoming Committee Interviews"
                  subtitle="Scheduled panel discussions with candidates"
                  action={
                    <button
                      onClick={() => onNavigateView('interviews')}
                      className="text-xs text-[#14213D] font-semibold hover:underline cursor-pointer"
                    >
                      Interview Schedule &rarr;
                    </button>
                  }
                >
                  {data.sections.upcomingInterviews.length === 0 ? (
                    <EmptyState
                      title="No Upcoming Interviews"
                      description="Scheduled partner interviews will be listed with committee panel details."
                      actionText="Open Interviews"
                      onAction={() => onNavigateView('interviews')}
                    />
                  ) : (
                    <div className="divide-y divide-[#E2E8F0]">
                      {data.sections.upcomingInterviews.map((intv) => (
                        <div key={intv.id} className="py-3 flex items-start justify-between gap-3 text-xs">
                          <div>
                            <span className="font-semibold text-[#14213D] block">{intv.mandateTitle}</span>
                            <span className="text-[#64748B] text-[11px]">
                              Candidate: <span className="font-mono font-bold text-[#14213D]">{intv.candidateRef}</span>
                            </span>
                            <span className="block text-[11px] text-[#64748B] mt-0.5 font-medium">
                              Panel: {intv.panel}
                            </span>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                              {intv.status}
                            </span>
                            <span className="block text-[10px] text-[#64748B] mt-1">{intv.date}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </SectionPanel>

                {/* Conflict-Check Status */}
                <SectionPanel
                  title="Conflict Clearance Status"
                  subtitle="SRA indicative preliminary screening for active candidate evaluations"
                  disclaimer={data.sections.conflictChecks.disclaimer}
                  action={
                    <button
                      onClick={() => onNavigateView('conflicts')}
                      className="text-xs text-[#14213D] font-semibold hover:underline cursor-pointer"
                    >
                      Conflicts Register &rarr;
                    </button>
                  }
                >
                  {data.sections.conflictChecks.checks.length === 0 ? (
                    <EmptyState
                      title="No Conflict Checks Logged"
                      description="Preliminary conflict checks logged for candidate deliberations will appear here."
                      actionText="View Conflicts"
                      onAction={() => onNavigateView('conflicts')}
                    />
                  ) : (
                    <div className="divide-y divide-[#E2E8F0]">
                      {data.sections.conflictChecks.checks.map((check) => (
                        <div key={check.id} className="py-2.5 flex items-center justify-between text-xs">
                          <div>
                            <span className="font-mono font-bold text-[#14213D]">{check.referenceCode}</span>
                            <span className="text-[#64748B] text-[11px] ml-2 font-mono">
                              Candidate: {check.candidateRef}
                            </span>
                            {check.ethicalWallRequired && (
                              <span className="block text-[10px] text-amber-700 font-semibold mt-0.5">
                                Information Barrier / Ethical Wall Required
                              </span>
                            )}
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold ${
                              check.status === 'CLEARED'
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : 'bg-amber-50 text-amber-800 border border-amber-200'
                            }`}
                          >
                            {check.status.replace(/_/g, ' ')}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </SectionPanel>

                {/* Committee Decisions & Notes Due */}
                <SectionPanel
                  title="Committee Decisions & Notes Due"
                  subtitle="Outstanding voting actions on candidate progression and offer terms"
                >
                  {data.sections.committeeDecisions.length === 0 ? (
                    <EmptyState
                      title="Zero Pending Votes"
                      description="All candidate deliberations and committee sign-offs are up to date."
                    />
                  ) : (
                    <div className="divide-y divide-[#E2E8F0]">
                      {data.sections.committeeDecisions.map((dec) => (
                        <div key={dec.id} className="py-2.5 flex items-center justify-between text-xs">
                          <div>
                            <span className="font-semibold text-[#14213D] block">{dec.title}</span>
                            <span className="text-[#64748B] text-[11px] font-mono">{dec.mandateRef}</span>
                          </div>
                          <div className="text-right">
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-red-50 text-red-800 border border-red-200">
                              {dec.status}
                            </span>
                            <span className="block text-[10px] text-[#64748B] mt-0.5">{dec.dueBy}</span>
                          </div>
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
