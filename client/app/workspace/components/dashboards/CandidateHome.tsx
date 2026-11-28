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

interface CandidateSectionsData {
  profileSummary: {
    referenceId: string;
    seniority: string;
    pqeYears: number;
    practiceAreas: string[];
    sectors: string[];
    primaryLocation: string;
    currentFirmTier: string;
    statedMobility: string;
    anonymisedSummary: string;
  } | null;
  nextSteps: Array<{
    id: string;
    step: string;
    description: string;
    status: 'COMPLETED' | 'IN_PROGRESS' | 'UPCOMING';
    date?: string;
  }>;
  visibilityControls: {
    isAnonymous: boolean;
    allowedTiers: string[];
    restrictedFirms: string[];
    autoConsentRequired: boolean;
  };
  disclosureRequests: Array<{
    id: string;
    firmTier: string;
    practiceArea: string;
    purpose: string;
    requestedAt: string;
    status: string;
  }>;
  consentAndNdaStatus: Array<{
    id: string;
    documentType: 'DPDP_CONSENT' | 'BILATERAL_NDA' | 'CONFLICT_RELEASE';
    title: string;
    status: 'ACTIVE' | 'PENDING_SIGNATURE' | 'EXPIRED';
    expiresAt?: string;
  }>;
  messages: Array<{
    id: string;
    sender: string;
    role: string;
    time: string;
    text: string;
  }>;
}

export function CandidateHome({
  activeRole,
  user,
  onNavigateView,
}: RoleHomeProps) {
  const [data, setData] = useState<BaseDashboardData<CandidateSectionsData> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const query = activeRole ? `?viewAs=${activeRole}` : '';
      const res = await apiClient.get<BaseDashboardData<CandidateSectionsData>>(`/workspace/dashboard${query}`);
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
        onClick={() => onNavigateView('candidate-profile')}
        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#14213D] text-xs font-semibold transition border border-[#E2E8F0] cursor-pointer"
      >
        <span>Open My Profile</span>
        <span>&rarr;</span>
      </button>
      <button
        onClick={() => onNavigateView('consent-nda')}
        className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#14213D] text-xs font-semibold transition border border-[#E2E8F0] cursor-pointer"
      >
        <span>Consent &amp; NDA</span>
        <span>&rarr;</span>
      </button>
      <button
        onClick={() => onNavigateView('messages')}
        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded bg-[#14213D] hover:bg-[#000A24] text-white text-xs font-semibold transition cursor-pointer"
      >
        <span>Consultant Messages</span>
      </button>
    </>
  );

  return (
    <div className="flex flex-col w-full">
      <DashboardHeader
        activeRole={activeRole}
        user={user}
        roleSubtitle="Candidate self-service: anonymised profile review, firm visibility controls, disclosure authorizations."
        preview={data?.preview}
        actions={headerActions}
      />

      <div className="max-w-[1600px] w-full mx-auto px-3 sm:px-6 md:px-8 py-4 sm:py-6 flex flex-col gap-6 min-w-0">
        {error && <ErrorPanel message={error} onRetry={fetchDashboard} />}

        {loading && !data && <DashboardSkeleton kpiCount={4} />}

        {data && (
          <>
            {/* Top Row KPIs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
              {data.kpis.map((kpi) => (
                <KpiCard key={kpi.key} kpi={kpi} onNavigate={handleNavigate} />
              ))}
            </div>

            {/* Two-Column Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              {/* Left Column */}
              <div className="flex flex-col gap-6">
                {/* Next Steps for You Timeline */}
                <SectionPanel
                  title="Next Steps for You"
                  subtitle="Your active progression through confidential lateral stages"
                >
                  {data.sections.nextSteps.length === 0 ? (
                    <EmptyState
                      title="No Steps Pending"
                      description="Your profile is established. Further steps will activate upon bilateral stage progression."
                    />
                  ) : (
                    <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-[#E2E8F0]">
                      {data.sections.nextSteps.map((step) => (
                        <div key={step.id} className="relative text-xs">
                          <span
                            className={`absolute -left-6 top-0.5 w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold border ${
                              step.status === 'COMPLETED'
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : step.status === 'IN_PROGRESS'
                                ? 'bg-amber-400 text-[#14213D] border-amber-400 animate-pulse'
                                : 'bg-white text-[#94A3B8] border-[#CBD5E1]'
                            }`}
                          >
                            {step.status === 'COMPLETED' ? '✓' : ''}
                          </span>
                          <div>
                            <span className="font-semibold text-[#14213D] block">{step.step}</span>
                            <p className="text-[11px] text-[#64748B] mt-0.5">{step.description}</p>
                            {step.date && (
                              <span className="inline-block mt-1 text-[10px] font-mono text-[#14213D] font-semibold bg-[#F1F5F9] px-1.5 py-0.5 rounded border border-[#E2E8F0]">
                                {step.date}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </SectionPanel>

                {/* My Visibility Controls Summary */}
                <SectionPanel
                  title="Visibility Controls & Exclusion Rules"
                  subtitle="Institutions and tiers permitted to inspect your anonymised credentials"
                  action={
                    <button
                      onClick={() => onNavigateView('candidate-profile')}
                      className="text-xs text-[#14213D] font-semibold hover:underline cursor-pointer"
                    >
                      Manage Visibility &rarr;
                    </button>
                  }
                >
                  <div className="space-y-3 text-xs">
                    <div className="p-3 rounded bg-[#F8FAFC] border border-[#E2E8F0]">
                      <span className="font-semibold text-[#14213D] block">Identity Masking Status</span>
                      <p className="text-[11px] text-[#64748B] mt-0.5">
                        {data.sections.visibilityControls.isAnonymous
                          ? 'Strict Anonymity Active: All firm presentations use cryptographic reference code only.'
                          : 'Full profile presentation enabled.'}
                      </p>
                    </div>

                    <div className="p-3 rounded bg-[#F8FAFC] border border-[#E2E8F0]">
                      <span className="font-semibold text-[#14213D] block">Permitted Institutional Tiers</span>
                      <div className="flex flex-wrap gap-1.5 mt-1.5">
                        {data.sections.visibilityControls.allowedTiers.length === 0 ? (
                          <span className="text-[11px] text-[#64748B]">All accredited tiers</span>
                        ) : (
                          data.sections.visibilityControls.allowedTiers.map((tier, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-[#F1F5F9] text-[#14213D] border border-[#E2E8F0]"
                            >
                              {tier}
                            </span>
                          ))
                        )}
                      </div>
                    </div>

                    <div className="p-3 rounded bg-red-50 border border-red-200 text-red-900">
                      <span className="font-semibold block">Auto-Excluded Current Employer</span>
                      <p className="text-[11px] text-red-800 mt-0.5">
                        {data.sections.visibilityControls.restrictedFirms.join(', ') ||
                          'Ring-fenced current employer is strictly blocked from viewing.'}
                      </p>
                    </div>
                  </div>
                </SectionPanel>
              </div>

              {/* Right Column */}
              <div className="flex flex-col gap-6">
                {/* Disclosure Authorisation Requests */}
                <SectionPanel
                  title="Disclosure Authorisation Requests"
                  subtitle="Firms requesting Stage-2 bilateral data access (requires your explicit approval)"
                  action={
                    <button
                      onClick={() => onNavigateView('consent-nda')}
                      className="text-xs text-[#14213D] font-semibold hover:underline cursor-pointer"
                    >
                      Consent Center &rarr;
                    </button>
                  }
                >
                  {data.sections.disclosureRequests.length === 0 ? (
                    <EmptyState
                      title="No Pending Authorisation Requests"
                      description="You will be notified here whenever a hiring committee requests disclosure of detailed metrics."
                    />
                  ) : (
                    <div className="divide-y divide-[#E2E8F0]">
                      {data.sections.disclosureRequests.map((req) => (
                        <div key={req.id} className="py-3 flex flex-col gap-1.5 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-[#14213D]">{req.firmTier}</span>
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                              {req.status.replace(/_/g, ' ')}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#64748B] leading-relaxed">{req.purpose}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <button
                              onClick={() => onNavigateView('consent-nda')}
                              className="px-2.5 py-1 bg-[#14213D] hover:bg-[#000A24] text-white rounded text-[11px] font-semibold transition cursor-pointer"
                            >
                              Review &amp; Authorise
                            </button>
                            <span className="text-[10px] text-[#64748B]">{req.requestedAt}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </SectionPanel>

                {/* Consent and NDA Status List */}
                <SectionPanel
                  title="Consent & NDA Register"
                  subtitle="Statutory DPDP affirmative consent registers and bilateral non-disclosure agreements"
                  action={
                    <button
                      onClick={() => onNavigateView('consent-nda')}
                      className="text-xs text-[#14213D] font-semibold hover:underline cursor-pointer"
                    >
                      View All &rarr;
                    </button>
                  }
                >
                  {data.sections.consentAndNdaStatus.length === 0 ? (
                    <EmptyState
                      title="No Legal Documents"
                      description="Legal consent documents will appear here once initial consent is logged."
                    />
                  ) : (
                    <div className="divide-y divide-[#E2E8F0]">
                      {data.sections.consentAndNdaStatus.map((doc) => (
                        <div key={doc.id} className="py-2.5 flex items-center justify-between text-xs">
                          <div>
                            <span className="font-semibold text-[#14213D] block">{doc.title}</span>
                            {doc.expiresAt && (
                              <span className="text-[10px] text-[#64748B]">Valid: {doc.expiresAt}</span>
                            )}
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono font-semibold ${
                              doc.status === 'ACTIVE'
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : 'bg-amber-50 text-amber-800 border border-amber-200'
                            }`}
                          >
                            {doc.status.replace(/_/g, ' ')}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </SectionPanel>

                {/* Messages from Designated Consultant */}
                <SectionPanel
                  title="Messages from Your Consultant"
                  subtitle="Encrypted communication channel with your dedicated placement lead"
                  action={
                    <button
                      onClick={() => onNavigateView('messages')}
                      className="text-xs text-[#14213D] font-semibold hover:underline cursor-pointer"
                    >
                      Open Chat &rarr;
                    </button>
                  }
                >
                  {data.sections.messages.length === 0 ? (
                    <EmptyState
                      title="No Direct Messages"
                      description="Communications from your consultant will appear here."
                      actionText="Start Conversation"
                      onAction={() => onNavigateView('messages')}
                    />
                  ) : (
                    <div className="space-y-3">
                      {data.sections.messages.map((msg) => (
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
