'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';
import { apiClient } from '@/lib/api';
import {
  TrendingUp,
  Lock,
  PlusCircle,
  AlertCircle,
  CheckCircle2,
  Calendar,
  Layers,
  BarChart3,
  RefreshCw,
  Info,
} from 'lucide-react';

interface Placement {
  _id: string;
  candidateRef: string;
  mandateRef: string;
  firmId: string;
  practiceArea: string;
  startDate: string;
  status: string;
  latestEstimateId?: {
    _id: string;
    revision: number;
    lockedAt?: string;
    confidenceLevel: string;
    scenarios: {
      conservative: number;
      expected: number;
      optimistic: number;
    };
    evidenceMix: {
      auditedHistoryPct: number;
      clientAttestationPct: number;
      selfReportedPct: number;
    };
  };
}

interface CalibrationAnalytics {
  sampleSizeThreshold: number;
  totalPlacements: number;
  placementsWithCheckpoints: number;
  insufficientData: boolean;
  message?: string;
  aggregates: {
    meanErrorPct: number;
    meanAbsoluteErrorPct: number;
    shareWithinTwentyPct: number;
  };
  breakdownByPracticeArea: Record<string, { count: number; meanErrorPct: number }>;
}

export function PlacementsCalibrationView() {
  const [placements, setPlacements] = useState<Placement[]>([]);
  const [analytics, setAnalytics] = useState<CalibrationAnalytics | null>(null);
  const [selectedPlacementId, setSelectedPlacementId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Forms
  const [showNewPlacementModal, setShowNewPlacementModal] = useState(false);
  const [newCandidateRef, setNewCandidateRef] = useState('');
  const [newMandateRef, setNewMandateRef] = useState('');
  const [newFirmId, setNewFirmId] = useState('');
  const [newPracticeArea, setNewPracticeArea] = useState('Corporate M&A');

  const [showEstimateModal, setShowEstimateModal] = useState(false);
  const [conservativeVal, setConservativeVal] = useState('35000000');
  const [expectedVal, setExpectedVal] = useState('50000000');
  const [optimisticVal, setOptimisticVal] = useState('65000000');
  const [confidenceLevel, setConfidenceLevel] = useState<'HIGH' | 'MEDIUM' | 'LOW'>('HIGH');
  const [auditedPct, setAuditedPct] = useState(70);
  const [attestedPct, setAttestedPct] = useState(20);
  const [selfReportedPct, setSelfReportedPct] = useState(10);
  const [assumptions, setAssumptions] = useState('Core PE client relationships transition within 90 days');

  const [showCheckpointModal, setShowCheckpointModal] = useState(false);
  const [checkpointDay, setCheckpointDay] = useState<'DAY_30' | 'DAY_90' | 'DAY_180' | 'DAY_365'>('DAY_90');
  const [actualOriginationVal, setActualOriginationVal] = useState('48000000');
  const [clientsRetained, setClientsRetained] = useState(3);
  const [teamMembersRetained, setTeamMembersRetained] = useState(2);
  const [checkpointEvidence, setCheckpointEvidence] = useState<'AUDITED' | 'ATTESTED' | 'SELF_REPORTED'>('AUDITED');
  const [checkpointNotes, setCheckpointNotes] = useState('Matter transition on schedule');

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [placementsRes, analyticsRes] = await Promise.all([
        apiClient<Placement[]>('/placements'),
        apiClient<CalibrationAnalytics>('/analytics/calibration'),
      ]);

      if (placementsRes.success && placementsRes.data) {
        setPlacements(placementsRes.data);
        if (placementsRes.data.length > 0 && !selectedPlacementId) {
          setSelectedPlacementId(placementsRes.data[0]._id);
        }
      } else if (placementsRes.error) {
        setError(placementsRes.error.message);
      }

      if (analyticsRes.success && analyticsRes.data) {
        setAnalytics(analyticsRes.data);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load calibration data');
    } finally {
      setLoading(false);
    }
  }, [selectedPlacementId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleCreatePlacement = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await apiClient<Placement>('/placements', {
        method: 'POST',
        body: JSON.stringify({
          candidateRef: newCandidateRef,
          mandateRef: newMandateRef,
          firmId: newFirmId || '000000000000000000000001',
          practiceArea: newPracticeArea,
        }),
      });
      if (res.success && res.data) {
        setShowNewPlacementModal(false);
        setNewCandidateRef('');
        setNewMandateRef('');
        setActionSuccess('Placement recorded successfully.');
        fetchData();
      } else {
        setError(res.error?.message || 'Failed to create placement');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error creating placement');
    }
  };

  const handleCreateEstimate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlacementId) return;
    setError(null);
    try {
      const res = await apiClient(`/placements/${selectedPlacementId}/estimate`, {
        method: 'POST',
        body: JSON.stringify({
          scenarios: {
            conservative: parseFloat(conservativeVal) || 0,
            expected: parseFloat(expectedVal) || 0,
            optimistic: parseFloat(optimisticVal) || 0,
          },
          confidenceLevel,
          evidenceMix: {
            auditedHistoryPct: Number(auditedPct),
            clientAttestationPct: Number(attestedPct),
            selfReportedPct: Number(selfReportedPct),
          },
          assumptions: assumptions.split('\n').filter(Boolean),
          riskFlags: [],
        }),
      });
      if (res.success) {
        setShowEstimateModal(false);
        setActionSuccess('Portability estimate revision linked.');
        fetchData();
      } else {
        setError(res.error?.message || 'Failed to record estimate');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error recording estimate');
    }
  };

  const handleLockEstimate = async (id: string) => {
    try {
      const res = await apiClient(`/placements/${id}/estimate/lock`, { method: 'POST' });
      if (res.success) {
        setActionSuccess('Estimate locked for immutable historical audit.');
        fetchData();
      } else {
        setError(res.error?.message || 'Failed to lock estimate');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error locking estimate');
    }
  };

  const handleCreateCheckpoint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlacementId) return;
    setError(null);
    try {
      const res = await apiClient(`/placements/${selectedPlacementId}/checkpoints`, {
        method: 'POST',
        body: JSON.stringify({
          day: checkpointDay,
          actualOrigination: parseFloat(actualOriginationVal) || 0,
          clientsRetained: Number(clientsRetained),
          teamMembersRetained: Number(teamMembersRetained),
          notes: checkpointNotes,
          evidenceLabel: checkpointEvidence,
        }),
      });
      if (res.success) {
        setShowCheckpointModal(false);
        setActionSuccess('Outcome checkpoint recorded.');
        fetchData();
      } else {
        setError(res.error?.message || 'Failed to record checkpoint');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error recording checkpoint');
    }
  };

  const selectedPlacement = placements.find((p) => p._id === selectedPlacementId);

  return (
    <div className="space-y-6">
      {/* View Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-serif text-2xl font-semibold text-[#14213D] tracking-tight">
              Portability Calibration & Placements
            </h1>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold uppercase tracking-wider">
              Empirical Tracking
            </span>
          </div>
          <p className="text-xs text-[#64748B] mt-1">
            Tracking predicted portable book realization vs. actual post-lateral origination checkpoints (Days 30, 90, 180, 365).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowNewPlacementModal(true)}
            className="px-3.5 py-2 rounded bg-[#14213D] hover:bg-[#000A24] text-white text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 transition"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Record Placement</span>
          </button>
          <button
            onClick={fetchData}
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
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {actionSuccess && (
        <div className="p-3.5 rounded border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{actionSuccess}</span>
          </div>
          <button onClick={() => setActionSuccess(null)} className="text-emerald-900 font-bold text-xs">
            &times;
          </button>
        </div>
      )}

      {/* Calibration Analytics Scorecard */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-lg border border-[#E2E8F0] bg-white shadow-card">
          <div className="flex items-center justify-between text-xs text-[#64748B] mb-2 font-mono uppercase">
            <span>Total Placements</span>
            <Layers className="w-3.5 h-3.5" />
          </div>
          <div className="text-2xl font-serif font-bold text-[#14213D]">
            {analytics?.totalPlacements ?? placements.length}
          </div>
          <div className="text-[11px] text-[#64748B] mt-1 font-mono">
            {analytics?.placementsWithCheckpoints ?? 0} with actual checkpoints
          </div>
        </div>

        <div className="p-4 rounded-lg border border-[#E2E8F0] bg-white shadow-card">
          <div className="flex items-center justify-between text-xs text-[#64748B] mb-2 font-mono uppercase">
            <span>Mean Calibration Error</span>
            <TrendingUp className="w-3.5 h-3.5" />
          </div>
          <div className="text-2xl font-serif font-bold text-[#14213D]">
            {analytics?.insufficientData ? (
              <span className="text-sm font-sans text-amber-700">Pending Sample</span>
            ) : (
              `${analytics?.aggregates.meanErrorPct ?? 0}%`
            )}
          </div>
          <div className="text-[11px] text-[#64748B] mt-1 font-mono">
            {analytics?.insufficientData ? 'Requires ≥ 5 placements' : 'Average realized deviation'}
          </div>
        </div>

        <div className="p-4 rounded-lg border border-[#E2E8F0] bg-white shadow-card">
          <div className="flex items-center justify-between text-xs text-[#64748B] mb-2 font-mono uppercase">
            <span>Within ±20% Accuracy</span>
            <BarChart3 className="w-3.5 h-3.5" />
          </div>
          <div className="text-2xl font-serif font-bold text-[#14213D]">
            {analytics?.insufficientData ? (
              <span className="text-sm font-sans text-amber-700">Pending Sample</span>
            ) : (
              `${analytics?.aggregates.shareWithinTwentyPct ?? 0}%`
            )}
          </div>
          <div className="text-[11px] text-[#64748B] mt-1 font-mono">
            {analytics?.insufficientData ? 'Gated threshold' : 'High-calibration share'}
          </div>
        </div>

        <div className="p-4 rounded-lg border border-[#E2E8F0] bg-white shadow-card">
          <div className="flex items-center justify-between text-xs text-[#64748B] mb-2 font-mono uppercase">
            <span>Statistical Confidence</span>
            <Info className="w-3.5 h-3.5" />
          </div>
          <div className="text-sm font-semibold text-[#14213D] mt-1">
            {analytics?.insufficientData ? (
              <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-xs">
                Insufficient Data (n &lt; 5)
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs">
                Statistically Significant
              </span>
            )}
          </div>
          <div className="text-[11px] text-[#64748B] mt-2 font-mono leading-tight">
            Recruiter primacy & human calibration
          </div>
        </div>
      </div>

      {/* Main Grid: Placements List & Detail Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Placements List */}
        <div className="lg:col-span-1 rounded-lg border border-[#E2E8F0] bg-white shadow-card overflow-hidden">
          <div className="p-4 border-b border-[#E2E8F0] bg-[#F8FAFC] flex justify-between items-center">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#14213D] font-mono">
              Active Placements ({placements.length})
            </span>
          </div>

          <div className="divide-y divide-[#E2E8F0] max-h-[600px] overflow-y-auto">
            {placements.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#64748B]">
                No placements recorded yet. Click &ldquo;Record Placement&rdquo; to begin tracking calibration.
              </div>
            ) : (
              placements.map((p) => {
                const isSelected = p._id === selectedPlacementId;
                const isLocked = Boolean(p.latestEstimateId?.lockedAt);
                return (
                  <button
                    key={p._id}
                    onClick={() => setSelectedPlacementId(p._id)}
                    className={`w-full text-left p-4 transition flex flex-col gap-1.5 ${
                      isSelected ? 'bg-[#F1F5F9] border-l-4 border-l-[#14213D]' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-[#14213D]">{p.candidateRef}</span>
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-mono font-medium">
                        {p.practiceArea}
                      </span>
                    </div>

                    <div className="text-xs text-[#64748B] flex items-center justify-between">
                      <span>Mandate: {p.mandateRef}</span>
                      {isLocked ? (
                        <span className="text-[10px] text-amber-700 font-mono flex items-center gap-1 font-semibold">
                          <Lock className="w-3 h-3" /> Locked
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-500 font-mono">Draft Estimate</span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Selected Placement Details & Actions */}
        <div className="lg:col-span-2 space-y-4">
          {selectedPlacement ? (
            <div className="rounded-lg border border-[#E2E8F0] bg-white p-6 shadow-card space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-bold uppercase">
                      {selectedPlacement.practiceArea}
                    </span>
                    <h2 className="font-serif text-xl font-bold text-[#14213D] tracking-tight">
                      {selectedPlacement.candidateRef}
                    </h2>
                  </div>
                  <p className="text-xs text-[#64748B] mt-1">
                    Placement ID: <span className="font-mono">{selectedPlacement._id}</span> &bull; Mandate:{' '}
                    <span className="font-mono">{selectedPlacement.mandateRef}</span>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowEstimateModal(true)}
                    className="px-3 py-1.5 rounded border border-[#14213D] text-[#14213D] hover:bg-[#14213D] hover:text-white text-xs font-semibold uppercase tracking-wider transition"
                  >
                    + New Estimate Revision
                  </button>
                  <button
                    onClick={() => setShowCheckpointModal(true)}
                    className="px-3 py-1.5 rounded bg-[#FF6B5B] hover:bg-[#E55A4A] text-white text-xs font-semibold uppercase tracking-wider transition"
                  >
                    + Log Checkpoint
                  </button>
                </div>
              </div>

              {/* Estimate Status Section */}
              <div className="p-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-mono font-semibold uppercase text-[#14213D] flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5 text-[#FF6B5B]" />
                    Latest Portability Estimate (Revision #{selectedPlacement.latestEstimateId?.revision ?? 1})
                  </span>

                  {selectedPlacement.latestEstimateId?.lockedAt ? (
                    <span className="text-xs font-mono px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 font-bold flex items-center gap-1">
                      <Lock className="w-3 h-3" /> Locked Immutably ({new Date(selectedPlacement.latestEstimateId.lockedAt).toLocaleDateString()})
                    </span>
                  ) : (
                    <button
                      onClick={() => handleLockEstimate(selectedPlacement._id)}
                      className="text-xs font-mono px-2.5 py-1 rounded bg-[#14213D] text-white hover:bg-[#000A24] font-semibold transition flex items-center gap-1"
                    >
                      <Lock className="w-3 h-3" /> Lock for Audit
                    </button>
                  )}
                </div>

                {selectedPlacement.latestEstimateId ? (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-white p-3 rounded border border-[#E2E8F0]">
                      <div className="text-[10px] text-[#64748B] font-mono uppercase">Conservative Case</div>
                      <div className="text-base font-bold text-[#14213D] font-mono mt-0.5">
                        INR {(selectedPlacement.latestEstimateId.scenarios.conservative / 10000000).toFixed(2)} Cr
                      </div>
                    </div>
                    <div className="bg-white p-3 rounded border border-[#14213D]/40 bg-[#F1F5F9]/50">
                      <div className="text-[10px] text-[#14213D] font-mono uppercase font-bold">Expected Realization</div>
                      <div className="text-base font-bold text-[#14213D] font-mono mt-0.5">
                        INR {(selectedPlacement.latestEstimateId.scenarios.expected / 10000000).toFixed(2)} Cr
                      </div>
                    </div>
                    <div className="bg-white p-3 rounded border border-[#E2E8F0]">
                      <div className="text-[10px] text-[#64748B] font-mono uppercase">Optimistic Case</div>
                      <div className="text-base font-bold text-[#14213D] font-mono mt-0.5">
                        INR {(selectedPlacement.latestEstimateId.scenarios.optimistic / 10000000).toFixed(2)} Cr
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-[#64748B] py-2">
                    No estimate recorded yet. Click &ldquo;New Estimate Revision&rdquo; to enter recruiter scenario bounds.
                  </div>
                )}
              </div>

              {/* Legal Disclaimer */}
              <div className="p-3 rounded bg-amber-50/60 border border-amber-200 text-amber-900 text-[11px] flex items-center gap-2">
                <Info className="w-4 h-4 shrink-0 text-amber-700" />
                <span>
                  <strong>Legal Notice:</strong> Indicative only. Final conflict clearance and legal review rest with the hiring firm&apos;s authorised legal team.
                </span>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-[#E2E8F0] p-12 text-center text-xs text-[#64748B] bg-white">
              Select a placement from the list to view scenario calibration and log outcome checkpoints.
            </div>
          )}
        </div>
      </div>

      {/* MODAL: Record Placement */}
      {showNewPlacementModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-xl border border-[#E2E8F0] p-6 max-w-md w-full shadow-lg space-y-4"
          >
            <h3 className="font-serif text-lg font-bold text-[#14213D]">Record New Placement</h3>
            <form onSubmit={handleCreatePlacement} className="space-y-3">
              <div>
                <label className="block text-xs font-mono uppercase text-[#64748B] mb-1">Candidate Reference</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. LP-MUM-MA-001"
                  value={newCandidateRef}
                  onChange={(e) => setNewCandidateRef(e.target.value)}
                  className="w-full px-3 py-2 border rounded text-xs text-[#14213D] outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-mono uppercase text-[#64748B] mb-1">Mandate Reference</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. LP-MAND-MUM-01"
                  value={newMandateRef}
                  onChange={(e) => setNewMandateRef(e.target.value)}
                  className="w-full px-3 py-2 border rounded text-xs text-[#14213D] outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-mono uppercase text-[#64748B] mb-1">Practice Area</label>
                <select
                  value={newPracticeArea}
                  onChange={(e) => setNewPracticeArea(e.target.value)}
                  className="w-full px-3 py-2 border rounded text-xs text-[#14213D] outline-none"
                >
                  <option value="Corporate M&A">Corporate M&A</option>
                  <option value="Banking & Finance">Banking & Finance</option>
                  <option value="Dispute Resolution">Dispute Resolution</option>
                  <option value="Capital Markets">Capital Markets</option>
                  <option value="Taxation">Taxation</option>
                  <option value="Intellectual Property">Intellectual Property</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewPlacementModal(false)}
                  className="px-3 py-1.5 text-xs text-[#64748B]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#14213D] text-white rounded text-xs font-semibold uppercase"
                >
                  Create
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* MODAL: Record Portability Estimate */}
      {showEstimateModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-xl border border-[#E2E8F0] p-6 max-w-lg w-full shadow-lg space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <h3 className="font-serif text-lg font-bold text-[#14213D]">Record Portability Estimate</h3>
            <form onSubmit={handleCreateEstimate} className="space-y-3">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[#64748B] mb-1">Conservative (INR)</label>
                  <input
                    type="number"
                    required
                    value={conservativeVal}
                    onChange={(e) => setConservativeVal(e.target.value)}
                    className="w-full px-2.5 py-1.5 border rounded text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[#64748B] mb-1 font-bold">Expected (INR)</label>
                  <input
                    type="number"
                    required
                    value={expectedVal}
                    onChange={(e) => setExpectedVal(e.target.value)}
                    className="w-full px-2.5 py-1.5 border border-[#14213D] rounded text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[#64748B] mb-1">Optimistic (INR)</label>
                  <input
                    type="number"
                    required
                    value={optimisticVal}
                    onChange={(e) => setOptimisticVal(e.target.value)}
                    className="w-full px-2.5 py-1.5 border rounded text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-[#64748B] mb-1">Confidence Level</label>
                <select
                  value={confidenceLevel}
                  onChange={(e) => setConfidenceLevel(e.target.value as 'HIGH' | 'MEDIUM' | 'LOW')}
                  className="w-full px-3 py-1.5 border rounded text-xs text-[#14213D]"
                >
                  <option value="HIGH">HIGH (Audited historical matter sheets)</option>
                  <option value="MEDIUM">MEDIUM (Client verbal attestations + historical mandates)</option>
                  <option value="LOW">LOW (Self-reported origination baseline)</option>
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[#64748B] mb-1">Audited %</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={auditedPct}
                    onChange={(e) => setAuditedPct(Number(e.target.value))}
                    className="w-full px-2 py-1 border rounded text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[#64748B] mb-1">Attested %</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={attestedPct}
                    onChange={(e) => setAttestedPct(Number(e.target.value))}
                    className="w-full px-2 py-1 border rounded text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[#64748B] mb-1">Self-Reported %</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={selfReportedPct}
                    onChange={(e) => setSelfReportedPct(Number(e.target.value))}
                    className="w-full px-2 py-1 border rounded text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-[#64748B] mb-1">Assumptions & Caveats</label>
                <textarea
                  rows={3}
                  value={assumptions}
                  onChange={(e) => setAssumptions(e.target.value)}
                  className="w-full px-3 py-2 border rounded text-xs text-[#14213D] outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEstimateModal(false)}
                  className="px-3 py-1.5 text-xs text-[#64748B]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#14213D] text-white rounded text-xs font-semibold uppercase"
                >
                  Save Revision
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* MODAL: Log Checkpoint */}
      {showCheckpointModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-xl border border-[#E2E8F0] p-6 max-w-md w-full shadow-lg space-y-4"
          >
            <h3 className="font-serif text-lg font-bold text-[#14213D]">Record Outcome Checkpoint</h3>
            <form onSubmit={handleCreateCheckpoint} className="space-y-3">
              <div>
                <label className="block text-xs font-mono uppercase text-[#64748B] mb-1">Milestone Day</label>
                <select
                  value={checkpointDay}
                  onChange={(e) => setCheckpointDay(e.target.value as 'DAY_30' | 'DAY_90' | 'DAY_180' | 'DAY_365')}
                  className="w-full px-3 py-1.5 border rounded text-xs"
                >
                  <option value="DAY_30">Day 30 (Initial onboarding)</option>
                  <option value="DAY_90">Day 90 (First quarterly review)</option>
                  <option value="DAY_180">Day 180 (Mid-year realization)</option>
                  <option value="DAY_365">Day 365 (Annual review & compensation)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-[#64748B] mb-1">
                  Actual Realized Origination (INR)
                </label>
                <input
                  type="number"
                  required
                  value={actualOriginationVal}
                  onChange={(e) => setActualOriginationVal(e.target.value)}
                  className="w-full px-3 py-1.5 border rounded text-xs font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[#64748B] mb-1">Clients Retained</label>
                  <input
                    type="number"
                    min={0}
                    value={clientsRetained}
                    onChange={(e) => setClientsRetained(Number(e.target.value))}
                    className="w-full px-2 py-1 border rounded text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-mono uppercase text-[#64748B] mb-1">Team Retained</label>
                  <input
                    type="number"
                    min={0}
                    value={teamMembersRetained}
                    onChange={(e) => setTeamMembersRetained(Number(e.target.value))}
                    className="w-full px-2 py-1 border rounded text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-[#64748B] mb-1">Evidence Verification</label>
                <select
                  value={checkpointEvidence}
                  onChange={(e) => setCheckpointEvidence(e.target.value as 'AUDITED' | 'ATTESTED' | 'SELF_REPORTED')}
                  className="w-full px-3 py-1.5 border rounded text-xs"
                >
                  <option value="AUDITED">Audited (Billing ledger / firm MIS verified)</option>
                  <option value="ATTESTED">Attested (Signed partner declaration)</option>
                  <option value="SELF_REPORTED">Self-Reported (Informal update)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-[#64748B] mb-1">Notes</label>
                <input
                  type="text"
                  value={checkpointNotes}
                  onChange={(e) => setCheckpointNotes(e.target.value)}
                  className="w-full px-3 py-1.5 border rounded text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCheckpointModal(false)}
                  className="px-3 py-1.5 text-xs text-[#64748B]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#14213D] text-white rounded text-xs font-semibold uppercase"
                >
                  Save Checkpoint
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
