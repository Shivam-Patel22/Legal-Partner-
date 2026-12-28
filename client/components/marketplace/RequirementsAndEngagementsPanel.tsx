'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  FileText,
  Plus,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  CreditCard,
  Send,
  GitPullRequest,
  Scale,
  XCircle,
} from 'lucide-react';
import { apiClient } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Card, StatusBadge } from '@/components/ui/Card';

interface RequirementItem {
  _id: string;
  requirementCode: string;
  title: string;
  serviceType: string;
  description: string;
  jurisdiction: string;
  city?: string;
  urgency: string;
  budgetMin?: number;
  budgetMax?: number;
  currency: string;
  status: string;
  proposalCount?: number;
  createdAt: string;
}

interface ProposalItem {
  _id: string;
  proposalType: string;
  proposedFee: number;
  currency: string;
  estimatedTimelineDays: number;
  scopeSummary: string;
  deliverables: string[];
  status: string;
  companyId?: { _id: string; name: string; city?: string; professionalClassification?: string };
  consultantId?: { _id: string; fullName: string; expertise?: string };
}

interface EngagementItem {
  _id: string;
  engagementCode: string;
  title: string;
  scopeSummary: string;
  totalFee: number;
  currency: string;
  conflictCheckStatus: 'PENDING' | 'CLEARED' | 'FLAGGED';
  conflictCheckNotes?: string;
  status: string;
  activeLetterVersion: number;
  customerAcceptedAt?: string;
  providerAcceptedAt?: string;
  customerId?: { fullName: string; email: string };
  companyId?: { name: string; city?: string };
}

interface MilestoneItem {
  _id: string;
  sequence: number;
  title: string;
  description?: string;
  amount: number;
  currency: string;
  status: string;
  deliverableNotes?: string;
}

interface LetterItem {
  _id: string;
  version: number;
  title: string;
  scopeOfWork: string;
  deliverables: string[];
  feeStructure: string;
  paymentTerms: string;
  cancellationTerms: string;
  confidentialityTerms: string;
  status: string;
  customerAcceptedAt?: string;
  providerAcceptedAt?: string;
}

interface ChangeRequestItem {
  _id: string;
  title: string;
  description: string;
  feeDelta: number;
  timelineDeltaDays: number;
  status: string;
  requestedByRole: string;
}

interface DisputeItem {
  _id: string;
  disputeCode: string;
  reasonCategory: string;
  description: string;
  status: string;
  resolutionSummary?: string;
}

async function ensureRazorpayScript(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (window.Razorpay) return true;
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function RequirementsAndEngagementsPanel({
  role,
}: {
  role: 'CUSTOMER' | 'PROVIDER';
}) {
  const [subTab, setSubTab] = useState<'requirements' | 'engagements'>('engagements');
  const [requirements, setRequirements] = useState<RequirementItem[]>([]);
  const [engagements, setEngagements] = useState<EngagementItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  // Requirement detail & proposals
  const [selectedReqId, setSelectedReqId] = useState<string | null>(null);
  const [selectedReqDetail, setSelectedReqDetail] = useState<{
    requirement: RequirementItem;
    proposals: ProposalItem[];
  } | null>(null);

  // Customer Post Requirement form
  const [showNewReq, setShowNewReq] = useState(false);
  const [reqTitle, setReqTitle] = useState('');
  const [reqServiceType, setReqServiceType] = useState('Corporate Compliance');
  const [reqDescription, setReqDescription] = useState('');
  const [reqCity, setReqCity] = useState('');
  const [reqBudgetMin, setReqBudgetMin] = useState('');
  const [reqBudgetMax, setReqBudgetMax] = useState('');
  const [reqUrgency, setReqUrgency] = useState<'STANDARD' | 'PRIORITY' | 'URGENT'>('STANDARD');

  // Provider Submit Proposal form
  const [propFee, setPropFee] = useState('');
  const [propDays, setPropDays] = useState('14');
  const [propScope, setPropScope] = useState('');
  const [propDeliverables, setPropDeliverables] = useState('');

  // Engagement Workspace detail
  const [selectedEngId, setSelectedEngId] = useState<string | null>(null);
  const [engDetail, setEngDetail] = useState<{
    engagement: EngagementItem;
    letters: LetterItem[];
    milestones: MilestoneItem[];
    changeRequests: ChangeRequestItem[];
    disputes: DisputeItem[];
  } | null>(null);
  const [conflictNotes, setConflictNotes] = useState('');
  const [deliverableNotes, setDeliverableNotes] = useState('');
  const [crTitle, setCrTitle] = useState('');
  const [crDesc, setCrDesc] = useState('');
  const [crFeeDelta, setCrFeeDelta] = useState('0');
  const [disputeReason, setDisputeReason] = useState('SCOPE');
  const [disputeDesc, setDisputeDesc] = useState('');
  const [busyAction, setBusyAction] = useState(false);

  const loadLists = useCallback(async () => {
    setLoading(true);
    const [reqRes, engRes] = await Promise.all([
      apiClient<RequirementItem[]>('/requirements'),
      apiClient<EngagementItem[]>('/engagements'),
    ]);
    if (reqRes.success && Array.isArray(reqRes.data)) setRequirements(reqRes.data);
    if (engRes.success && Array.isArray(engRes.data)) setEngagements(engRes.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadLists();
  }, [loadLists]);

  const loadReqDetail = async (id: string) => {
    setSelectedReqId(id);
    setError('');
    const res = await apiClient<{ requirement: RequirementItem; proposals: ProposalItem[] }>(
      `/requirements/${id}`
    );
    if (res.success && res.data) setSelectedReqDetail(res.data);
  };

  const loadEngDetail = async (id: string) => {
    setSelectedEngId(id);
    setError('');
    const res = await apiClient<{
      engagement: EngagementItem;
      letters: LetterItem[];
      milestones: MilestoneItem[];
      changeRequests: ChangeRequestItem[];
      disputes: DisputeItem[];
    }>(`/engagements/${id}`);
    if (res.success && res.data) setEngDetail(res.data);
  };

  const handleCreateRequirement = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    setBusyAction(true);
    const res = await apiClient<RequirementItem>('/requirements', {
      method: 'POST',
      body: JSON.stringify({
        title: reqTitle.trim(),
        serviceType: reqServiceType.trim(),
        description: reqDescription.trim(),
        city: reqCity.trim() || undefined,
        urgency: reqUrgency,
        budgetMin: reqBudgetMin ? Number(reqBudgetMin) : undefined,
        budgetMax: reqBudgetMax ? Number(reqBudgetMax) : undefined,
      }),
    });
    setBusyAction(false);
    if (res.success) {
      setShowNewReq(false);
      setReqTitle('');
      setReqDescription('');
      setFeedback('Requirement posted. Eligible verified professionals can now review and respond.');
      await loadLists();
    } else {
      setError(res.error?.message || 'Unable to post requirement.');
    }
  };

  const handleSubmitProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReqId) return;
    setError('');
    setFeedback('');
    setBusyAction(true);
    const res = await apiClient(`/requirements/${selectedReqId}/proposals`, {
      method: 'POST',
      body: JSON.stringify({
        proposedFee: Number(propFee),
        estimatedTimelineDays: Number(propDays) || 14,
        scopeSummary: propScope.trim(),
        deliverables: propDeliverables
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      }),
    });
    setBusyAction(false);
    if (res.success) {
      setPropFee('');
      setPropScope('');
      setPropDeliverables('');
      setFeedback('Proposal submitted successfully.');
      await loadReqDetail(selectedReqId);
      await loadLists();
    } else {
      setError(res.error?.message || 'Unable to submit proposal.');
    }
  };

  const handleSelectProposal = async (proposalId: string) => {
    if (!selectedReqId) return;
    setError('');
    setBusyAction(true);
    const res = await apiClient<{ engagement: EngagementItem }>(
      `/requirements/${selectedReqId}/proposals/${proposalId}/select`,
      { method: 'POST' }
    );
    setBusyAction(false);
    if (res.success && res.data) {
      setFeedback(`Engagement ${res.data.engagement.engagementCode} created! Review & accept the Engagement Letter.`);
      setSubTab('engagements');
      await loadLists();
      await loadEngDetail(res.data.engagement._id);
    } else {
      setError(res.error?.message || 'Unable to select proposal.');
    }
  };

  const handleConflictCheck = async (status: 'CLEARED' | 'FLAGGED') => {
    if (!selectedEngId) return;
    setError('');
    setBusyAction(true);
    const res = await apiClient(`/engagements/${selectedEngId}/conflict-check`, {
      method: 'POST',
      body: JSON.stringify({ status, notes: conflictNotes.trim() || undefined }),
    });
    setBusyAction(false);
    if (res.success) {
      setFeedback(`Conflict check marked ${status}.`);
      await loadEngDetail(selectedEngId);
      await loadLists();
    } else {
      setError(res.error?.message || 'Conflict check failed.');
    }
  };

  const handleAcceptLetter = async () => {
    if (!selectedEngId) return;
    setError('');
    setBusyAction(true);
    const res = await apiClient(`/engagements/${selectedEngId}/accept`, { method: 'POST' });
    setBusyAction(false);
    if (res.success) {
      setFeedback('Engagement letter acceptance recorded.');
      await loadEngDetail(selectedEngId);
      await loadLists();
    } else {
      setError(res.error?.message || 'Unable to accept engagement letter.');
    }
  };

  const handlePayMilestone = async (milestone: MilestoneItem) => {
    if (!selectedEngId) return;
    setError('');
    setBusyAction(true);
    const loaded = await ensureRazorpayScript();
    if (!loaded || !window.Razorpay) {
      setBusyAction(false);
      setError('Unable to load Razorpay Checkout.');
      return;
    }

    const orderRes = await apiClient<{
      orderId: string;
      amount: number;
      currency: string;
      keyId: string;
    }>(`/engagements/${selectedEngId}/milestones/${milestone._id}/create-order`, {
      method: 'POST',
    });
    setBusyAction(false);
    if (!orderRes.success || !orderRes.data) {
      setError(orderRes.error?.message || 'Unable to create payment order.');
      return;
    }

    const order = orderRes.data;
    const RazorpayCtor = window.Razorpay as unknown as new (opts: Record<string, unknown>) => {
      open: () => void;
    };
    const rzp = new RazorpayCtor({
      key: order.keyId,
      amount: order.amount,
      currency: order.currency,
      name: 'My Legal Team',
      description: `Milestone ${milestone.sequence}: ${milestone.title}`,
      order_id: order.orderId,
      handler: async (response: {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
      }) => {
        const verifyRes = await apiClient(
          `/engagements/${selectedEngId}/milestones/${milestone._id}/verify-payment`,
          {
            method: 'POST',
            body: JSON.stringify({
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            }),
          }
        );
        if (verifyRes.success) {
          setFeedback('Milestone payment verified and invoice generated.');
          await loadEngDetail(selectedEngId);
        } else {
          setError(verifyRes.error?.message || 'Payment verification failed.');
        }
      },
    });
    rzp.open();
  };

  const handleSubmitDeliverable = async (milestoneId: string) => {
    if (!selectedEngId || !deliverableNotes.trim()) {
      setError('Enter deliverable notes before submitting.');
      return;
    }
    setBusyAction(true);
    const res = await apiClient(`/engagements/${selectedEngId}/milestones/${milestoneId}/submit`, {
      method: 'POST',
      body: JSON.stringify({ deliverableNotes: deliverableNotes.trim() }),
    });
    setBusyAction(false);
    if (res.success) {
      setDeliverableNotes('');
      setFeedback('Deliverable submitted for customer review.');
      await loadEngDetail(selectedEngId);
    } else {
      setError(res.error?.message || 'Unable to submit deliverable.');
    }
  };

  const handleApproveDeliverable = async (milestoneId: string) => {
    if (!selectedEngId) return;
    setBusyAction(true);
    const res = await apiClient(`/engagements/${selectedEngId}/milestones/${milestoneId}/approve`, {
      method: 'POST',
    });
    setBusyAction(false);
    if (res.success) {
      setFeedback('Deliverable approved.');
      await loadEngDetail(selectedEngId);
      await loadLists();
    } else {
      setError(res.error?.message || 'Unable to approve deliverable.');
    }
  };

  const handleCreateChangeRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEngId) return;
    setBusyAction(true);
    const res = await apiClient(`/engagements/${selectedEngId}/change-requests`, {
      method: 'POST',
      body: JSON.stringify({
        title: crTitle.trim(),
        description: crDesc.trim(),
        feeDelta: Number(crFeeDelta) || 0,
      }),
    });
    setBusyAction(false);
    if (res.success) {
      setCrTitle('');
      setCrDesc('');
      setCrFeeDelta('0');
      setFeedback('Change request submitted.');
      await loadEngDetail(selectedEngId);
    } else {
      setError(res.error?.message || 'Unable to create change request.');
    }
  };

  const handleRespondChangeRequest = async (crId: string, decision: 'APPROVED' | 'REJECTED') => {
    if (!selectedEngId) return;
    setBusyAction(true);
    const res = await apiClient(`/engagements/${selectedEngId}/change-requests/${crId}/respond`, {
      method: 'POST',
      body: JSON.stringify({ decision }),
    });
    setBusyAction(false);
    if (res.success) {
      setFeedback(`Change request ${decision.toLowerCase()}.`);
      await loadEngDetail(selectedEngId);
    } else {
      setError(res.error?.message || 'Unable to respond to change request.');
    }
  };

  const handleRaiseDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEngId) return;
    setBusyAction(true);
    const res = await apiClient(`/engagements/${selectedEngId}/disputes`, {
      method: 'POST',
      body: JSON.stringify({ reasonCategory: disputeReason, description: disputeDesc.trim() }),
    });
    setBusyAction(false);
    if (res.success) {
      setDisputeDesc('');
      setFeedback('Dispute raised. Platform Admin will review.');
      await loadEngDetail(selectedEngId);
      await loadLists();
    } else {
      setError(res.error?.message || 'Unable to raise dispute.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setSubTab('engagements')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold border transition ${
              subTab === 'engagements'
                ? 'bg-[#151515] text-white border-[#151515]'
                : 'bg-[var(--lp-surface)] text-[var(--lp-ink)] border-[var(--lp-border)]'
            }`}
          >
            My Engagements ({engagements.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('requirements')}
            className={`px-4 py-2 rounded-lg text-sm font-semibold border transition ${
              subTab === 'requirements'
                ? 'bg-[#151515] text-white border-[#151515]'
                : 'bg-[var(--lp-surface)] text-[var(--lp-ink)] border-[var(--lp-border)]'
            }`}
          >
            {role === 'CUSTOMER' ? 'My Requirements' : 'Client Requirements'} ({requirements.length})
          </button>
        </div>
        {role === 'CUSTOMER' && subTab === 'requirements' && (
          <Button onClick={() => setShowNewReq((p) => !p)}>
            <Plus className="w-4 h-4 mr-1" /> Post a Requirement
          </Button>
        )}
      </div>

      {feedback && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
          {feedback}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800">
          {error}
        </div>
      )}

      {subTab === 'requirements' && (
        <div className="space-y-4">
          {role === 'CUSTOMER' && showNewReq && (
            <Card className="p-5">
              <h3 className="text-base font-bold mb-3">Post a Legal Requirement</h3>
              <form onSubmit={handleCreateRequirement} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <input
                  required
                  value={reqTitle}
                  onChange={(e) => setReqTitle(e.target.value)}
                  placeholder="Requirement title (e.g., Annual ROC & Secretarial Filing)"
                  className="md:col-span-2 px-3 py-2 rounded-lg border border-[var(--lp-border)] bg-transparent text-sm"
                />
                <input
                  required
                  value={reqServiceType}
                  onChange={(e) => setReqServiceType(e.target.value)}
                  placeholder="Service category / area"
                  className="px-3 py-2 rounded-lg border border-[var(--lp-border)] bg-transparent text-sm"
                />
                <input
                  value={reqCity}
                  onChange={(e) => setReqCity(e.target.value)}
                  placeholder="City (optional)"
                  className="px-3 py-2 rounded-lg border border-[var(--lp-border)] bg-transparent text-sm"
                />
                <input
                  type="number"
                  min={0}
                  value={reqBudgetMin}
                  onChange={(e) => setReqBudgetMin(e.target.value)}
                  placeholder="Min budget INR (optional)"
                  className="px-3 py-2 rounded-lg border border-[var(--lp-border)] bg-transparent text-sm"
                />
                <input
                  type="number"
                  min={0}
                  value={reqBudgetMax}
                  onChange={(e) => setReqBudgetMax(e.target.value)}
                  placeholder="Max budget INR (optional)"
                  className="px-3 py-2 rounded-lg border border-[var(--lp-border)] bg-transparent text-sm"
                />
                <select
                  value={reqUrgency}
                  onChange={(e) => setReqUrgency(e.target.value as 'STANDARD' | 'PRIORITY' | 'URGENT')}
                  className="px-3 py-2 rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface)] text-sm"
                >
                  <option value="STANDARD">Standard Timeline</option>
                  <option value="PRIORITY">Priority</option>
                  <option value="URGENT">Urgent</option>
                </select>
                <textarea
                  required
                  rows={3}
                  value={reqDescription}
                  onChange={(e) => setReqDescription(e.target.value)}
                  placeholder="Describe your legal/compliance scope, key deliverables, and timeline..."
                  className="md:col-span-2 px-3 py-2 rounded-lg border border-[var(--lp-border)] bg-transparent text-sm"
                />
                <div className="md:col-span-2 flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setShowNewReq(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={busyAction}>
                    Submit Requirement
                  </Button>
                </div>
              </form>
            </Card>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="p-4 space-y-3">
              <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--lp-muted)]">
                Requirements List
              </h3>
              {loading ? (
                <p className="text-sm text-[var(--lp-muted)]">Loading requirements...</p>
              ) : requirements.length === 0 ? (
                <p className="text-sm text-[var(--lp-muted)]">No requirements found.</p>
              ) : (
                requirements.map((r) => (
                  <button
                    key={r._id}
                    type="button"
                    onClick={() => loadReqDetail(r._id)}
                    className={`w-full text-left p-3.5 rounded-xl border transition ${
                      selectedReqId === r._id
                        ? 'border-[#4F9692] bg-[#4F9692]/5'
                        : 'border-[var(--lp-border)] hover:border-[var(--lp-muted)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono text-[var(--lp-muted)]">{r.requirementCode}</span>
                      <StatusBadge>{r.status}</StatusBadge>
                    </div>
                    <p className="font-semibold text-sm mt-1">{r.title}</p>
                    <p className="text-xs text-[var(--lp-muted)] mt-1">
                      {r.serviceType} · {r.city || r.jurisdiction} · {r.proposalCount ?? 0} proposal(s)
                    </p>
                  </button>
                ))
              )}
            </Card>

            <Card className="p-4 space-y-4">
              {!selectedReqDetail ? (
                <p className="text-sm text-[var(--lp-muted)]">
                  Select a requirement to view details and proposals.
                </p>
              ) : (
                <>
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-mono text-[var(--lp-muted)]">
                        {selectedReqDetail.requirement.requirementCode}
                      </span>
                      <StatusBadge>{selectedReqDetail.requirement.status}</StatusBadge>
                    </div>
                    <h3 className="font-bold text-base mt-1">{selectedReqDetail.requirement.title}</h3>
                    <p className="text-sm text-[var(--lp-muted)] mt-2 whitespace-pre-line">
                      {selectedReqDetail.requirement.description}
                    </p>
                  </div>

                  {role === 'PROVIDER' &&
                    ['OPEN', 'INVITED', 'IN_REVIEW'].includes(selectedReqDetail.requirement.status) && (
                      <form onSubmit={handleSubmitProposal} className="space-y-3 border-t border-[var(--lp-border)] pt-3">
                        <h4 className="text-sm font-bold">Submit Proposal / Quotation</h4>
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="number"
                            required
                            min={0}
                            value={propFee}
                            onChange={(e) => setPropFee(e.target.value)}
                            placeholder="Fee (INR)"
                            className="px-3 py-2 rounded-lg border border-[var(--lp-border)] bg-transparent text-sm"
                          />
                          <input
                            type="number"
                            required
                            min={1}
                            value={propDays}
                            onChange={(e) => setPropDays(e.target.value)}
                            placeholder="Timeline (days)"
                            className="px-3 py-2 rounded-lg border border-[var(--lp-border)] bg-transparent text-sm"
                          />
                        </div>
                        <textarea
                          required
                          rows={2}
                          value={propScope}
                          onChange={(e) => setPropScope(e.target.value)}
                          placeholder="Scope summary..."
                          className="w-full px-3 py-2 rounded-lg border border-[var(--lp-border)] bg-transparent text-sm"
                        />
                        <input
                          value={propDeliverables}
                          onChange={(e) => setPropDeliverables(e.target.value)}
                          placeholder="Deliverables (comma separated)"
                          className="w-full px-3 py-2 rounded-lg border border-[var(--lp-border)] bg-transparent text-sm"
                        />
                        <Button type="submit" disabled={busyAction}>
                          <Send className="w-3.5 h-3.5 mr-1" /> Submit Proposal
                        </Button>
                      </form>
                    )}

                  <div className="space-y-2 border-t border-[var(--lp-border)] pt-3">
                    <h4 className="text-sm font-bold">
                      Proposals ({selectedReqDetail.proposals.length})
                    </h4>
                    {selectedReqDetail.proposals.map((p) => (
                      <div key={p._id} className="p-3 rounded-lg border border-[var(--lp-border)] space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-sm">
                            {p.companyId?.name || p.consultantId?.fullName || 'Verified Provider'}
                          </span>
                          <StatusBadge>{p.status}</StatusBadge>
                        </div>
                        <p className="text-sm font-bold text-[#4F9692]">
                          {p.currency} {p.proposedFee.toLocaleString('en-IN')} · {p.estimatedTimelineDays} days
                        </p>
                        <p className="text-xs text-[var(--lp-muted)]">{p.scopeSummary}</p>
                        {role === 'CUSTOMER' &&
                          ['SUBMITTED', 'SHORTLISTED'].includes(p.status) &&
                          selectedReqDetail.requirement.status !== 'ENGAGED' && (
                            <Button onClick={() => handleSelectProposal(p._id)} disabled={busyAction}>
                              Select & Create Engagement
                            </Button>
                          )}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </Card>
          </div>
        </div>
      )}

      {subTab === 'engagements' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="p-4 space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--lp-muted)]">
              Engagements
            </h3>
            {loading ? (
              <p className="text-sm text-[var(--lp-muted)]">Loading engagements...</p>
            ) : engagements.length === 0 ? (
              <p className="text-sm text-[var(--lp-muted)]">
                No engagements yet. Book a service or select a requirement proposal to begin.
              </p>
            ) : (
              engagements.map((eng) => (
                <button
                  key={eng._id}
                  type="button"
                  onClick={() => loadEngDetail(eng._id)}
                  className={`w-full text-left p-3.5 rounded-xl border transition ${
                    selectedEngId === eng._id
                      ? 'border-[#4F9692] bg-[#4F9692]/5'
                      : 'border-[var(--lp-border)] hover:border-[var(--lp-muted)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono text-[var(--lp-muted)]">{eng.engagementCode}</span>
                    <StatusBadge>{eng.status}</StatusBadge>
                  </div>
                  <p className="font-semibold text-sm mt-1">{eng.title}</p>
                  <p className="text-xs text-[var(--lp-muted)] mt-1">
                    {eng.currency} {eng.totalFee.toLocaleString('en-IN')} · Conflict: {eng.conflictCheckStatus}
                  </p>
                </button>
              ))
            )}
          </Card>

          <div className="lg:col-span-2 space-y-4">
            {!engDetail ? (
              <Card className="p-6 text-sm text-[var(--lp-muted)]">
                Select an engagement to manage conflict checks, engagement letters, milestones, payments, change requests, and disputes.
              </Card>
            ) : (
              <>
                <Card className="p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-mono text-[var(--lp-muted)]">
                        {engDetail.engagement.engagementCode}
                      </span>
                      <h3 className="text-lg font-bold">{engDetail.engagement.title}</h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge>{`Conflict: ${engDetail.engagement.conflictCheckStatus}`}</StatusBadge>
                      <StatusBadge>{engDetail.engagement.status}</StatusBadge>
                    </div>
                  </div>
                  <p className="text-sm text-[var(--lp-muted)]">{engDetail.engagement.scopeSummary}</p>

                  {role === 'PROVIDER' && engDetail.engagement.conflictCheckStatus === 'PENDING' && (
                    <div className="p-3 rounded-lg border border-amber-200 bg-amber-50/70 space-y-2">
                      <p className="text-xs font-semibold text-amber-900 flex items-center gap-1.5">
                        <ShieldCheck className="w-4 h-4" /> Conflict-of-Interest Check Required Before Acceptance
                      </p>
                      <input
                        value={conflictNotes}
                        onChange={(e) => setConflictNotes(e.target.value)}
                        placeholder="Conflict check notes (optional)"
                        className="w-full px-3 py-1.5 rounded-lg border border-amber-300 bg-white text-sm"
                      />
                      <div className="flex gap-2">
                        <Button onClick={() => handleConflictCheck('CLEARED')} disabled={busyAction}>
                          <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Clear Conflict Check
                        </Button>
                        <Button
                         
                          variant="outline"
                          onClick={() => handleConflictCheck('FLAGGED')}
                          disabled={busyAction}
                        >
                          <AlertTriangle className="w-3.5 h-3.5 mr-1" /> Flag Conflict
                        </Button>
                      </div>
                    </div>
                  )}

                  {engDetail.letters[0] && (
                    <div className="border-t border-[var(--lp-border)] pt-3 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-sm font-bold flex items-center gap-1.5">
                          <FileText className="w-4 h-4 text-[#4F9692]" />
                          {engDetail.letters[0].title} (v{engDetail.letters[0].version})
                        </h4>
                        <StatusBadge>{engDetail.letters[0].status}</StatusBadge>
                      </div>
                      <p className="text-xs text-[var(--lp-muted)]">
                        {engDetail.letters[0].feeStructure} · {engDetail.letters[0].paymentTerms}
                      </p>
                      <div className="flex flex-wrap gap-3 text-xs">
                        <span>
                          Customer Accepted:{' '}
                          <strong>{engDetail.letters[0].customerAcceptedAt ? 'Yes' : 'Pending'}</strong>
                        </span>
                        <span>
                          Provider Accepted:{' '}
                          <strong>{engDetail.letters[0].providerAcceptedAt ? 'Yes' : 'Pending'}</strong>
                        </span>
                      </div>
                      {engDetail.engagement.status === 'AWAITING_ACCEPTANCE' && (
                        <Button onClick={handleAcceptLetter} disabled={busyAction}>
                          Accept Engagement Letter
                        </Button>
                      )}
                    </div>
                  )}
                </Card>

                <Card className="p-5 space-y-3">
                  <h4 className="text-sm font-bold">Milestones & Payments</h4>
                  {engDetail.milestones.map((m) => (
                    <div key={m._id} className="p-3 rounded-lg border border-[var(--lp-border)] space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-sm">
                          #{m.sequence} {m.title}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-[#4F9692]">
                            {m.currency} {m.amount.toLocaleString('en-IN')}
                          </span>
                          <StatusBadge>{m.status}</StatusBadge>
                        </div>
                      </div>
                      {m.deliverableNotes && (
                        <p className="text-xs text-[var(--lp-muted)]">Deliverable: {m.deliverableNotes}</p>
                      )}
                      <div className="flex flex-wrap gap-2">
                        {role === 'CUSTOMER' &&
                          engDetail.engagement.status === 'ACTIVE' &&
                          ['DUE', 'PENDING', 'PAYMENT_INITIATED'].includes(m.status) && (
                            <Button onClick={() => handlePayMilestone(m)} disabled={busyAction}>
                              <CreditCard className="w-3.5 h-3.5 mr-1" /> Pay via Razorpay
                            </Button>
                          )}
                        {role === 'PROVIDER' && ['PAID', 'IN_PROGRESS', 'DUE'].includes(m.status) && (
                          <div className="flex flex-wrap gap-2 w-full">
                            <input
                              value={deliverableNotes}
                              onChange={(e) => setDeliverableNotes(e.target.value)}
                              placeholder="Deliverable summary notes..."
                              className="flex-1 min-w-[180px] px-3 py-1.5 rounded-lg border border-[var(--lp-border)] text-xs"
                            />
                            <Button onClick={() => handleSubmitDeliverable(m._id)} disabled={busyAction}>
                              Submit Deliverable
                            </Button>
                          </div>
                        )}
                        {role === 'CUSTOMER' && m.status === 'SUBMITTED' && (
                          <Button onClick={() => handleApproveDeliverable(m._id)} disabled={busyAction}>
                            Approve Deliverable
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </Card>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card className="p-4 space-y-3">
                    <h4 className="text-sm font-bold flex items-center gap-1.5">
                      <GitPullRequest className="w-4 h-4 text-[#4F9692]" /> Scope / Fee Change Requests
                    </h4>
                    <form onSubmit={handleCreateChangeRequest} className="space-y-2">
                      <input
                        required
                        value={crTitle}
                        onChange={(e) => setCrTitle(e.target.value)}
                        placeholder="Change title"
                        className="w-full px-3 py-1.5 rounded-lg border border-[var(--lp-border)] text-xs"
                      />
                      <input
                        required
                        value={crDesc}
                        onChange={(e) => setCrDesc(e.target.value)}
                        placeholder="Reason & scope change"
                        className="w-full px-3 py-1.5 rounded-lg border border-[var(--lp-border)] text-xs"
                      />
                      <input
                        type="number"
                        value={crFeeDelta}
                        onChange={(e) => setCrFeeDelta(e.target.value)}
                        placeholder="Fee adjustment (INR)"
                        className="w-full px-3 py-1.5 rounded-lg border border-[var(--lp-border)] text-xs"
                      />
                      <Button type="submit" variant="outline" disabled={busyAction}>
                        Request Change
                      </Button>
                    </form>
                    {engDetail.changeRequests.map((cr) => (
                      <div key={cr._id} className="p-2.5 rounded-lg border border-[var(--lp-border)] text-xs space-y-1">
                        <div className="flex justify-between">
                          <span className="font-semibold">{cr.title}</span>
                          <StatusBadge>{cr.status}</StatusBadge>
                        </div>
                        <p className="text-[var(--lp-muted)]">Fee delta: INR {cr.feeDelta}</p>
                        {cr.status === 'PENDING' && (
                          <div className="flex gap-2 pt-1">
                            <Button
                             
                              onClick={() => handleRespondChangeRequest(cr._id, 'APPROVED')}
                              disabled={busyAction}
                            >
                              Approve
                            </Button>
                            <Button
                             
                              variant="outline"
                              onClick={() => handleRespondChangeRequest(cr._id, 'REJECTED')}
                              disabled={busyAction}
                            >
                              Reject
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                  </Card>

                  <Card className="p-4 space-y-3">
                    <h4 className="text-sm font-bold flex items-center gap-1.5">
                      <Scale className="w-4 h-4 text-[#4F9692]" /> Disputes & Support
                    </h4>
                    <form onSubmit={handleRaiseDispute} className="space-y-2">
                      <select
                        value={disputeReason}
                        onChange={(e) => setDisputeReason(e.target.value)}
                        className="w-full px-3 py-1.5 rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface)] text-xs"
                      >
                        <option value="SCOPE">Scope Disagreement</option>
                        <option value="QUALITY">Deliverable Quality</option>
                        <option value="DELAY">Timeline Delay</option>
                        <option value="BILLING">Billing / Refund</option>
                        <option value="OTHER">Other</option>
                      </select>
                      <textarea
                        required
                        rows={2}
                        value={disputeDesc}
                        onChange={(e) => setDisputeDesc(e.target.value)}
                        placeholder="Describe the issue for Admin review..."
                        className="w-full px-3 py-1.5 rounded-lg border border-[var(--lp-border)] text-xs"
                      />
                      <Button type="submit" variant="outline" disabled={busyAction}>
                        <XCircle className="w-3.5 h-3.5 mr-1" /> Raise Dispute
                      </Button>
                    </form>
                    {engDetail.disputes.map((d) => (
                      <div key={d._id} className="p-2.5 rounded-lg border border-[var(--lp-border)] text-xs space-y-1">
                        <div className="flex justify-between">
                          <span className="font-mono">{d.disputeCode}</span>
                          <StatusBadge>{d.status}</StatusBadge>
                        </div>
                        <p>{d.description}</p>
                        {d.resolutionSummary && (
                          <p className="text-emerald-700 font-medium">Resolution: {d.resolutionSummary}</p>
                        )}
                      </div>
                    ))}
                  </Card>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
