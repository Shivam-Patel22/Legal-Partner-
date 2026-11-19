'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';
import { apiClient } from '@/lib/api';
import {
  ShieldCheck,
  CheckCircle2,
  Clock,
  Layers,
  Building2,
  AlertTriangle,
  RefreshCw,
  PlusCircle,
  FileCheck,
  Info,
} from 'lucide-react';

interface ReadinessFactor {
  factorKey: string;
  factorName: string;
  rating: 'STRONG' | 'ADEQUATE' | 'GAP';
  evidenceLabel: string;
  notes: string;
}

interface FirmReadiness {
  _id: string;
  firmId: string;
  factors: ReadinessFactor[];
  overallRating: 'STRONG' | 'ADEQUATE' | 'GAP';
  updatedAt: string;
}

interface IntegrationMilestone {
  day: number;
  title: string;
  description: string;
  completed: boolean;
  completedAt?: string;
  targetMetric?: string;
  actualMetric?: string;
}

interface ConnectivityIndicator {
  key: string;
  name: string;
  status: 'CONNECTED' | 'IN_PROGRESS' | 'BLOCKED';
  notes?: string;
}

interface IntegrationPlan {
  _id: string;
  placementId: string;
  candidateRef: string;
  mandateRef: string;
  firmId: string;
  sponsorName: string;
  sponsorRole?: string;
  milestones: IntegrationMilestone[];
  connectivityIndicators: ConnectivityIndicator[];
  status: string;
}

export function FirmReadinessIntegrationView() {
  const [activeTab, setActiveTab] = useState<'readiness' | 'integration'>('readiness');
  const [readiness, setReadiness] = useState<FirmReadiness | null>(null);
  const [integrationPlan, setIntegrationPlan] = useState<IntegrationPlan | null>(null);
  const [placementIdInput, setPlacementIdInput] = useState('');
  const [firmIdInput, setFirmIdInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Modal: Assess Readiness
  const [showAssessModal, setShowAssessModal] = useState(false);
  const [sponsorRating, setSponsorRating] = useState<'STRONG' | 'ADEQUATE' | 'GAP'>('STRONG');
  const [kmRating, setKmRating] = useState<'STRONG' | 'ADEQUATE' | 'GAP'>('ADEQUATE');
  const [billingRating, setBillingRating] = useState<'STRONG' | 'ADEQUATE' | 'GAP'>('GAP');
  const [readinessNotes, setReadinessNotes] = useState('');

  // Modal: Create Plan
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [planCandidateRef, setPlanCandidateRef] = useState('LP-MUM-MA-001');
  const [planMandateRef, setPlanMandateRef] = useState('LP-MAND-MUM-01');
  const [planSponsorName, setPlanSponsorName] = useState('Managing Partner Suresh Singhania');

  const fetchReadiness = useCallback(async (fId?: string) => {
    setLoading(true);
    setError(null);
    try {
      // First try to get placements or firms to find a firmId if not provided
      let targetFirmId = fId || firmIdInput;
      if (!targetFirmId) {
        const placementsRes = await apiClient<Array<{ firmId: string; _id: string }>>('/placements');
        if (placementsRes.success && placementsRes.data && placementsRes.data.length > 0) {
          targetFirmId = placementsRes.data[0].firmId;
          setFirmIdInput(targetFirmId);
          if (!placementIdInput) {
            setPlacementIdInput(placementsRes.data[0]._id);
          }
        }
      }

      if (targetFirmId) {
        const res = await apiClient<FirmReadiness>(`/readiness/${targetFirmId}`);
        if (res.success && res.data) {
          setReadiness(res.data);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error fetching readiness data');
    } finally {
      setLoading(false);
    }
  }, [firmIdInput, placementIdInput]);

  const fetchIntegrationPlan = useCallback(async (pId?: string) => {
    const targetPId = pId || placementIdInput;
    if (!targetPId) return;
    try {
      const res = await apiClient<IntegrationPlan>(`/integration-plans/${targetPId}`);
      if (res.success && res.data) {
        setIntegrationPlan(res.data);
      } else {
        setIntegrationPlan(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error fetching integration plan');
    }
  }, [placementIdInput]);

  useEffect(() => {
    fetchReadiness();
  }, [fetchReadiness]);

  useEffect(() => {
    if (activeTab === 'integration' && placementIdInput) {
      fetchIntegrationPlan();
    }
  }, [activeTab, placementIdInput, fetchIntegrationPlan]);

  const handleToggleMilestone = async (planId: string, idx: number, currentCompleted: boolean) => {
    try {
      const res = await apiClient<IntegrationPlan>(`/integration-plans/${planId}/milestones/${idx}`, {
        method: 'PATCH',
        body: JSON.stringify({
          completed: !currentCompleted,
          actualMetric: !currentCompleted ? 'Milestone objective achieved and confirmed' : '',
        }),
      });
      if (res.success && res.data) {
        setIntegrationPlan(res.data);
        setSuccessMsg('Milestone updated successfully.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update milestone');
    }
  };

  const handleSaveReadiness = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firmIdInput) {
      setError('A valid firm ID is required to evaluate readiness.');
      return;
    }
    setError(null);
    try {
      const factors: ReadinessFactor[] = [
        {
          factorKey: 'LEADERSHIP_SPONSOR',
          factorName: 'Designated Practice Leadership Sponsor',
          rating: sponsorRating,
          evidenceLabel: 'AUDITED',
          notes: 'Active weekly integration agenda established.',
        },
        {
          factorKey: 'KM_TEMPLATES',
          factorName: 'Knowledge Management & Standard Precedents',
          rating: kmRating,
          evidenceLabel: 'ATTESTED',
          notes: 'Full access to institutional deal forms provided.',
        },
        {
          factorKey: 'BILLING_MECHANISMS',
          factorName: 'Split-Origination Cross-Office Billing Model',
          rating: billingRating,
          evidenceLabel: 'SELF_REPORTED',
          notes: readinessNotes || 'Transparent formula for multi-partner attribution.',
        },
      ];

      const res = await apiClient<FirmReadiness>('/readiness', {
        method: 'POST',
        body: JSON.stringify({
          firmId: firmIdInput,
          factors,
        }),
      });

      if (res.success && res.data) {
        setReadiness(res.data);
        setShowAssessModal(false);
        setSuccessMsg('Firm readiness framework updated.');
      } else {
        setError(res.error?.message || 'Failed to save readiness assessment');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error saving readiness');
    }
  };

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!placementIdInput || !firmIdInput) {
      setError('Placement ID and Firm ID are required to initiate an Integration Plan.');
      return;
    }
    setError(null);
    try {
      const res = await apiClient<IntegrationPlan>('/integration-plans', {
        method: 'POST',
        body: JSON.stringify({
          placementId: placementIdInput,
          candidateRef: planCandidateRef,
          mandateRef: planMandateRef,
          firmId: firmIdInput,
          sponsorName: planSponsorName,
          sponsorRole: 'National Managing Partner',
        }),
      });

      if (res.success && res.data) {
        setIntegrationPlan(res.data);
        setShowPlanModal(false);
        setSuccessMsg('30/90/180/365 Integration Plan initialized.');
      } else {
        setError(res.error?.message || 'Failed to create integration plan');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error creating plan');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-serif text-2xl font-semibold text-[#14213D] tracking-tight">
              Platform Readiness & Integration Plans
            </h1>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold uppercase tracking-wider">
              Lateral Governance
            </span>
          </div>
          <p className="text-xs text-[#64748B] mt-1">
            Evaluating institutional readiness and executing structured 30/90/180/365 lateral partner integration frameworks.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Tabs */}
          <div className="inline-flex rounded-lg border border-[#E2E8F0] bg-white p-1">
            <button
              onClick={() => setActiveTab('readiness')}
              className={`px-3 py-1.5 rounded text-xs font-semibold uppercase tracking-wider transition ${
                activeTab === 'readiness' ? 'bg-[#14213D] text-white' : 'text-[#64748B] hover:text-[#14213D]'
              }`}
            >
              Firm Readiness
            </button>
            <button
              onClick={() => setActiveTab('integration')}
              className={`px-3 py-1.5 rounded text-xs font-semibold uppercase tracking-wider transition ${
                activeTab === 'integration' ? 'bg-[#14213D] text-white' : 'text-[#64748B] hover:text-[#14213D]'
              }`}
            >
              Integration Tracker
            </button>
          </div>

          <button
            onClick={() => {
              if (activeTab === 'readiness') fetchReadiness();
              else fetchIntegrationPlan();
            }}
            className="p-2 rounded border border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#14213D] transition"
            title="Refresh"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Notifications */}
      {error && (
        <div className="p-3.5 rounded border border-red-200 bg-red-50 text-red-700 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {successMsg && (
        <div className="p-3.5 rounded border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="text-emerald-900 font-bold text-xs">
            &times;
          </button>
        </div>
      )}

      {/* TAB 1: FIRM READINESS */}
      {activeTab === 'readiness' && (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 p-4 rounded-lg border border-[#E2E8F0] bg-white">
            <div className="flex items-center gap-3">
              <Building2 className="w-5 h-5 text-[#14213D]" />
              <div>
                <span className="text-[11px] font-mono text-[#64748B] uppercase">Assessing Target Firm</span>
                <div className="text-sm font-bold text-[#14213D] font-mono">
                  {firmIdInput ? `Firm ID: ${firmIdInput}` : 'Apex Legal Chambers (Synthetic Mock)'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="text-right">
                <span className="text-[10px] font-mono text-[#64748B] uppercase block">Overall Institutional Rating</span>
                <span
                  className={`inline-block px-2.5 py-0.5 rounded text-xs font-mono font-bold uppercase ${
                    readiness?.overallRating === 'STRONG'
                      ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      : readiness?.overallRating === 'GAP'
                      ? 'bg-amber-100 text-amber-900 border border-amber-300'
                      : 'bg-slate-100 text-slate-800 border border-slate-300'
                  }`}
                >
                  {readiness?.overallRating || 'ADEQUATE'}
                </span>
              </div>
              <button
                onClick={() => setShowAssessModal(true)}
                className="px-3.5 py-2 rounded bg-[#14213D] hover:bg-[#000A24] text-white text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 transition"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Evaluate Factors</span>
              </button>
            </div>
          </div>

          {/* Factors Table */}
          <div className="rounded-lg border border-[#E2E8F0] bg-white shadow-card overflow-hidden">
            <div className="p-4 border-b border-[#E2E8F0] bg-[#F8FAFC]">
              <h3 className="font-serif text-sm font-bold text-[#14213D]">
                Pre-Hire Platform Readiness Factors ({readiness?.factors.length || 0})
              </h3>
            </div>

            <div className="divide-y divide-[#E2E8F0]">
              {(readiness?.factors || [
                {
                  factorKey: 'LEADERSHIP_SPONSOR',
                  factorName: 'Designated Practice Leadership Sponsor',
                  rating: 'STRONG' as const,
                  evidenceLabel: 'AUDITED',
                  notes: 'Managing partner assigned with bi-weekly integration reviews.',
                },
                {
                  factorKey: 'KM_TEMPLATES',
                  factorName: 'Knowledge Management & Standard Precedents',
                  rating: 'ADEQUATE' as const,
                  evidenceLabel: 'ATTESTED',
                  notes: 'Deal precedent libraries updated for Tier-1 corporate matters.',
                },
                {
                  factorKey: 'BILLING_MECHANISMS',
                  factorName: 'Split-Origination Cross-Office Billing Model',
                  rating: 'GAP' as const,
                  evidenceLabel: 'SELF_REPORTED',
                  notes: 'Cross-office matter attribution requires manual partnership signoff.',
                },
              ]).map((factor) => (
                <div key={factor.factorKey} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-xs text-[#14213D]">{factor.factorName}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-slate-100 text-[#64748B]">
                        {factor.evidenceLabel}
                      </span>
                    </div>
                    <div className="text-xs text-[#64748B]">{factor.notes}</div>
                  </div>

                  <span
                    className={`shrink-0 px-2.5 py-1 rounded text-[11px] font-mono font-bold uppercase self-start md:self-auto ${
                      factor.rating === 'STRONG'
                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                        : factor.rating === 'GAP'
                        ? 'bg-red-50 text-red-800 border border-red-200'
                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                    }`}
                  >
                    {factor.rating}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: INTEGRATION TRACKER */}
      {activeTab === 'integration' && (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 p-4 rounded-lg border border-[#E2E8F0] bg-white">
            <div className="flex items-center gap-3">
              <FileCheck className="w-5 h-5 text-[#14213D]" />
              <div>
                <span className="text-[11px] font-mono text-[#64748B] uppercase">30/90/180/365 Onboarding Plan</span>
                <div className="text-sm font-bold text-[#14213D]">
                  {integrationPlan ? (
                    <>
                      {integrationPlan.candidateRef} &bull; Sponsor: {integrationPlan.sponsorName}
                    </>
                  ) : (
                    'No active plan selected'
                  )}
                </div>
              </div>
            </div>

            <button
              onClick={() => setShowPlanModal(true)}
              className="px-3.5 py-2 rounded bg-[#14213D] hover:bg-[#000A24] text-white text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 transition"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Initialize Plan</span>
            </button>
          </div>

          {/* Connectivity Indicators */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {(integrationPlan?.connectivityIndicators || [
              { key: 'SPONSOR', name: 'Executive Sponsor Direct Line', status: 'CONNECTED' as const },
              { key: 'KM_PORTAL', name: 'Knowledge Precedent Access', status: 'IN_PROGRESS' as const },
              { key: 'CROSS_SELL', name: 'Cross-Practice Referrals', status: 'IN_PROGRESS' as const },
              { key: 'BILLING', name: 'Time-Recording & MIS Setup', status: 'CONNECTED' as const },
            ]).map((ind) => (
              <div key={ind.key} className="p-3.5 rounded-lg border border-[#E2E8F0] bg-white">
                <span className="text-[10px] font-mono text-[#64748B] uppercase block mb-1">{ind.key}</span>
                <div className="text-xs font-semibold text-[#14213D] truncate">{ind.name}</div>
                <div className="mt-2">
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase ${
                      ind.status === 'CONNECTED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : ind.status === 'BLOCKED'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {ind.status}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Milestones Timeline */}
          <div className="rounded-lg border border-[#E2E8F0] bg-white shadow-card overflow-hidden">
            <div className="p-4 border-b border-[#E2E8F0] bg-[#F8FAFC]">
              <h3 className="font-serif text-sm font-bold text-[#14213D]">Integration Roadmap Milestones</h3>
            </div>

            <div className="divide-y divide-[#E2E8F0]">
              {(integrationPlan?.milestones || [
                { day: 30, title: 'Day 30: Practice Onboarding & Conflict Verification', description: 'Systems setup, partner introduction, lateral client notification protocol initiated.', completed: true, targetMetric: '100% systems access & clearance pack validated' },
                { day: 90, title: 'Day 90: First Mandate Origination & Client Transition', description: 'Initial pitch activities with key portable clients; matter transfers established.', completed: true, targetMetric: 'At least 3 core clients actively transferred' },
                { day: 180, title: 'Day 180: Cross-Practice Engagement & Mid-Year Review', description: 'Cross-selling mandates across corporate, tax, and disputes practices.', completed: false, targetMetric: '50% of expected book origination achieved' },
                { day: 365, title: 'Day 365: Annual Realization & Lockstep/Compensation Review', description: 'Full year book realization, team integration, and long-term partnership review.', completed: false, targetMetric: 'Attain or exceed conservative portable book target' },
              ]).map((m, idx) => (
                <div key={m.day} className="p-4 flex items-start gap-4">
                  <button
                    onClick={() => {
                      if (integrationPlan) {
                        handleToggleMilestone(integrationPlan._id, idx, m.completed);
                      }
                    }}
                    className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center transition ${
                      m.completed
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'border-[#CBD5E1] bg-white hover:border-[#14213D]'
                    }`}
                  >
                    {m.completed && <CheckCircle2 className="w-3.5 h-3.5" />}
                  </button>

                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-[#14213D] px-1.5 py-0.5 rounded bg-slate-100">
                        DAY {m.day}
                      </span>
                      <span className="text-xs font-semibold text-[#14213D]">{m.title}</span>
                    </div>
                    <p className="text-xs text-[#64748B]">{m.description}</p>
                    {m.targetMetric && (
                      <div className="text-[11px] font-mono text-slate-600 mt-1">
                        <strong>Target:</strong> {m.targetMetric}
                      </div>
                    )}
                  </div>

                  <div className="text-right shrink-0">
                    <span
                      className={`text-[10px] font-mono px-2 py-0.5 rounded uppercase font-bold ${
                        m.completed ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {m.completed ? 'COMPLETED' : 'PENDING'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Mandatory Legal Notice */}
      <div className="p-3.5 rounded-lg bg-amber-50/70 border border-amber-200 text-amber-900 text-xs flex items-center gap-2.5">
        <Info className="w-4 h-4 shrink-0 text-amber-700" />
        <span>
          <strong>Legal Disclaimer:</strong> Indicative only. Final conflict clearance and legal review rest with the hiring firm&apos;s authorised legal team.
        </span>
      </div>

      {/* MODAL: Evaluate Readiness */}
      {showAssessModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-xl border border-[#E2E8F0] p-6 max-w-md w-full shadow-lg space-y-4"
          >
            <h3 className="font-serif text-lg font-bold text-[#14213D]">Evaluate Firm Readiness</h3>
            <form onSubmit={handleSaveReadiness} className="space-y-3">
              <div>
                <label className="block text-xs font-mono uppercase text-[#64748B] mb-1">
                  Practice Leadership Sponsor
                </label>
                <select
                  value={sponsorRating}
                  onChange={(e) => setSponsorRating(e.target.value as 'STRONG' | 'ADEQUATE' | 'GAP')}
                  className="w-full px-3 py-1.5 border rounded text-xs"
                >
                  <option value="STRONG">STRONG (Dedicated sponsor with weekly reviews)</option>
                  <option value="ADEQUATE">ADEQUATE (Informal partner mentoring)</option>
                  <option value="GAP">GAP (No designated sponsor assigned)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-[#64748B] mb-1">Knowledge Management</label>
                <select
                  value={kmRating}
                  onChange={(e) => setKmRating(e.target.value as 'STRONG' | 'ADEQUATE' | 'GAP')}
                  className="w-full px-3 py-1.5 border rounded text-xs"
                >
                  <option value="STRONG">STRONG (Comprehensive precedent library)</option>
                  <option value="ADEQUATE">ADEQUATE (Standard matter forms available)</option>
                  <option value="GAP">GAP (Fragmented document templates)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-[#64748B] mb-1">Billing & MIS Alignment</label>
                <select
                  value={billingRating}
                  onChange={(e) => setBillingRating(e.target.value as 'STRONG' | 'ADEQUATE' | 'GAP')}
                  className="w-full px-3 py-1.5 border rounded text-xs"
                >
                  <option value="STRONG">STRONG (Transparent automated origination splits)</option>
                  <option value="ADEQUATE">ADEQUATE (Standard accounting attribution)</option>
                  <option value="GAP">GAP (Requires manual signoff)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-[#64748B] mb-1">Notes</label>
                <input
                  type="text"
                  placeholder="Additional context on firm infrastructure..."
                  value={readinessNotes}
                  onChange={(e) => setReadinessNotes(e.target.value)}
                  className="w-full px-3 py-1.5 border rounded text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAssessModal(false)}
                  className="px-3 py-1.5 text-xs text-[#64748B]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#14213D] text-white rounded text-xs font-semibold uppercase"
                >
                  Save Assessment
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* MODAL: Initialize Plan */}
      {showPlanModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-xl border border-[#E2E8F0] p-6 max-w-md w-full shadow-lg space-y-4"
          >
            <h3 className="font-serif text-lg font-bold text-[#14213D]">Initialize Integration Plan</h3>
            <form onSubmit={handleCreatePlan} className="space-y-3">
              <div>
                <label className="block text-xs font-mono uppercase text-[#64748B] mb-1">Candidate Reference</label>
                <input
                  type="text"
                  required
                  value={planCandidateRef}
                  onChange={(e) => setPlanCandidateRef(e.target.value)}
                  className="w-full px-3 py-1.5 border rounded text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-[#64748B] mb-1">Mandate Reference</label>
                <input
                  type="text"
                  required
                  value={planMandateRef}
                  onChange={(e) => setPlanMandateRef(e.target.value)}
                  className="w-full px-3 py-1.5 border rounded text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-[#64748B] mb-1">Executive Sponsor</label>
                <input
                  type="text"
                  required
                  value={planSponsorName}
                  onChange={(e) => setPlanSponsorName(e.target.value)}
                  className="w-full px-3 py-1.5 border rounded text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPlanModal(false)}
                  className="px-3 py-1.5 text-xs text-[#64748B]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#14213D] text-white rounded text-xs font-semibold uppercase"
                >
                  Initialize Plan
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
