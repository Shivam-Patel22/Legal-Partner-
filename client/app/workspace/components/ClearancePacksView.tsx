'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';
import { apiClient } from '@/lib/api';
import {
  ShieldAlert,
  ShieldCheck,
  Clock,
  Download,
  PlusCircle,
  AlertCircle,
  FileText,
  RefreshCw,
  Info,
  CheckCircle2,
  XCircle,
} from 'lucide-react';

interface AssessedParty {
  name: string;
  role: string;
  matterType?: string;
  status: 'CLEAR' | 'POTENTIAL_CONFLICT' | 'BLOCKED';
  notes?: string;
}

interface ClearancePack {
  _id: string;
  candidateId: string;
  mandateId?: string;
  firmId: string;
  createdBy: string;
  partiesAssessed: AssessedParty[];
  ethicalWallsRequired: boolean;
  ethicalWallDetails?: string;
  status: 'DRAFT' | 'READY' | 'SUBMITTED' | 'CLEARED' | 'BLOCKED';
  minimumNecessaryScope: string;
  clearedAt?: string;
  submittedAt?: string;
  disclaimer: string;
  createdAt: string;
}

interface TimingAnalytics {
  totalClearedPacks: number;
  averageDaysToClear: number;
  benchmarkTargetDays: number;
  legalNotice: string;
}

export function ClearancePacksView() {
  const [packs, setPacks] = useState<ClearancePack[]>([]);
  const [timing, setTiming] = useState<TimingAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPack, setSelectedPack] = useState<ClearancePack | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // New pack form state
  const [newCandidateId, setNewCandidateId] = useState('');
  const [newFirmId, setNewFirmId] = useState('');
  const [newPartyName, setNewPartyName] = useState('');
  const [newPartyRole, setNewPartyRole] = useState('Adverse Party');
  const [newEthicalWalls, setNewEthicalWalls] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [packsRes, timingRes] = await Promise.all([
        apiClient.get<ClearancePack[]>('/clearance-packs'),
        apiClient.get<TimingAnalytics>('/analytics/clearance-timing'),
      ]);

      if (packsRes.success && packsRes.data) {
        setPacks(packsRes.data);
        if (packsRes.data.length > 0 && !selectedPack) {
          setSelectedPack(packsRes.data[0]);
        }
      }
      if (timingRes.success && timingRes.data) {
        setTiming(timingRes.data);
      }
    } catch {
      // Continue
    } finally {
      setLoading(false);
    }
  }, [selectedPack]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleExport = async (format: 'json' | 'csv') => {
    if (!selectedPack) return;
    setIsExporting(true);
    try {
      if (format === 'csv') {
        window.open(`/api/v1/clearance-packs/${selectedPack._id}/export?format=csv`, '_blank');
      } else {
        const res = await apiClient.get<Record<string, unknown>>(`/clearance-packs/${selectedPack._id}/export?format=json`);
        if (res.success) {
          const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `clearance-pack-${selectedPack._id}.json`;
          a.click();
          URL.revokeObjectURL(url);
        }
      }
    } catch {
      // Continue
    } finally {
      setIsExporting(false);
    }
  };

  const handleCreatePack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCandidateId || !newFirmId) return;
    setSubmitting(true);
    try {
      const res = await apiClient.post<{ pack: ClearancePack }>('/clearance-packs', {
        candidateId: newCandidateId,
        firmId: newFirmId,
        partiesAssessed: newPartyName
          ? [
              {
                name: newPartyName,
                role: newPartyRole,
                status: 'CLEAR',
              },
            ]
          : [],
        ethicalWallsRequired: newEthicalWalls,
      });

      if (res.success && res.data?.pack) {
        setShowCreateModal(false);
        setNewCandidateId('');
        setNewFirmId('');
        setNewPartyName('');
        await fetchData();
      }
    } catch {
      // Continue
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-[#14213D]">Conflict-Ready Clearance Packs</h1>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
              SRA Compliant Scope
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Pre-cleared adverse parties, matter conflict matrices, ethical walls, and time-to-clear benchmarking.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchData()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#14213D] text-white text-sm font-medium hover:bg-[#1f3158] transition shadow-sm"
          >
            <PlusCircle className="w-4 h-4 text-[#FF6B5B]" />
            New Clearance Pack
          </button>
        </div>
      </div>

      {/* Mandatory Statutory Disclaimer Banner */}
      <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/70 text-amber-900 flex items-start gap-3 text-sm">
        <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold text-amber-950">Mandatory SRA Governance Notice</p>
          <p className="mt-0.5 text-xs text-amber-800 leading-relaxed">
            Indicative only. Final conflict clearance and legal review rest with the hiring firm&apos;s authorised legal team.
            Information is disclosed under the minimum necessary scope rule.
          </p>
        </div>
      </div>

      {/* Analytics Summary */}
      {timing && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
              <span>Avg Time to Clear</span>
              <Clock className="w-4 h-4 text-indigo-500" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-[#14213D]">{timing.averageDaysToClear}</span>
              <span className="text-sm font-medium text-slate-500">days</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">Benchmark target: {timing.benchmarkTargetDays} days</p>
          </div>

          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
              <span>Cleared Packs</span>
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-[#14213D]">{timing.totalClearedPacks}</span>
              <span className="text-sm font-medium text-slate-500">mandates</span>
            </div>
            <p className="mt-1 text-xs text-emerald-600 font-medium">Without ethical wall violations</p>
          </div>

          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
            <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
              <span>Active Scope</span>
              <FileText className="w-4 h-4 text-[#FF6B5B]" />
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-[#14213D]">{packs.length}</span>
              <span className="text-sm font-medium text-slate-500">active packs</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">Minimum necessary disclosures</p>
          </div>
        </div>
      )}

      {/* Main Grid: Pack List & Detail View */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Packs Sidebar List */}
        <div className="lg:col-span-1 space-y-3">
          <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Clearance Dossiers</h2>
          <div className="space-y-2">
            {packs.length === 0 ? (
              <div className="p-8 text-center bg-white border border-slate-200 rounded-xl text-slate-500 text-sm">
                No clearance packs recorded.
              </div>
            ) : (
              packs.map((pack) => {
                const isSelected = selectedPack?._id === pack._id;
                return (
                  <button
                    key={pack._id}
                    onClick={() => setSelectedPack(pack)}
                    className={`w-full text-left p-4 rounded-xl border transition ${
                      isSelected
                        ? 'border-[#14213D] bg-slate-50 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm text-[#14213D]">
                        Pack #{pack._id.slice(-6).toUpperCase()}
                      </span>
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                          pack.status === 'CLEARED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : pack.status === 'BLOCKED'
                            ? 'bg-rose-100 text-rose-800'
                            : pack.status === 'SUBMITTED'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {pack.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500 truncate">
                      Parties Assessed: {pack.partiesAssessed?.length || 0}
                    </p>
                    <div className="mt-2 text-[11px] text-slate-400">
                      Created: {new Date(pack.createdAt).toLocaleDateString()}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Selected Pack Details */}
        <div className="lg:col-span-2">
          {selectedPack ? (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-6 shadow-sm"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-[#14213D]">
                      Dossier #{selectedPack._id.slice(-8).toUpperCase()}
                    </h3>
                    <span className="text-xs font-semibold text-slate-500">
                      Candidate: {String(selectedPack.candidateId).slice(-6)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Scope: {selectedPack.minimumNecessaryScope}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleExport('json')}
                    disabled={isExporting}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                  >
                    <Download className="w-3.5 h-3.5 text-slate-500" />
                    JSON
                  </button>
                  <button
                    onClick={() => handleExport('csv')}
                    disabled={isExporting}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                  >
                    <Download className="w-3.5 h-3.5 text-slate-500" />
                    CSV
                  </button>
                </div>
              </div>

              {/* Ethical Walls Card */}
              <div
                className={`p-4 rounded-xl border flex items-start gap-3 ${
                  selectedPack.ethicalWallsRequired
                    ? 'border-amber-300 bg-amber-50/50'
                    : 'border-emerald-200 bg-emerald-50/40'
                }`}
              >
                {selectedPack.ethicalWallsRequired ? (
                  <ShieldAlert className="w-5 h-5 text-amber-600 mt-0.5 shrink-0" />
                ) : (
                  <ShieldCheck className="w-5 h-5 text-emerald-600 mt-0.5 shrink-0" />
                )}
                <div>
                  <h4 className="text-sm font-semibold text-slate-900">
                    {selectedPack.ethicalWallsRequired
                      ? 'Information Barrier (Ethical Wall) Mandated'
                      : 'No Ethical Barrier Required'}
                  </h4>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {selectedPack.ethicalWallDetails ||
                      'No specific screening protocols required under current partner matter portfolio.'}
                  </p>
                </div>
              </div>

              {/* Parties Assessed Table */}
              <div>
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
                  Parties &amp; Matters Assessed ({selectedPack.partiesAssessed?.length || 0})
                </h4>
                {selectedPack.partiesAssessed?.length === 0 ? (
                  <p className="text-xs text-slate-400 py-3">No conflict parties registered in this pack.</p>
                ) : (
                  <div className="overflow-x-auto border border-slate-100 rounded-lg">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                        <tr>
                          <th className="py-2.5 px-3">Party Name</th>
                          <th className="py-2.5 px-3">Role</th>
                          <th className="py-2.5 px-3">Matter Context</th>
                          <th className="py-2.5 px-3">Conflict Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {selectedPack.partiesAssessed.map((party, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/60">
                            <td className="py-2.5 px-3 font-medium text-slate-900">{party.name}</td>
                            <td className="py-2.5 px-3 text-slate-500">{party.role}</td>
                            <td className="py-2.5 px-3 text-slate-500">{party.matterType || 'General Commercial'}</td>
                            <td className="py-2.5 px-3">
                              <span
                                className={`inline-flex items-center gap-1 font-semibold px-2 py-0.5 rounded-full text-[10px] ${
                                  party.status === 'CLEAR'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : party.status === 'BLOCKED'
                                    ? 'bg-rose-100 text-rose-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}
                              >
                                {party.status === 'CLEAR' && <CheckCircle2 className="w-3 h-3" />}
                                {party.status === 'BLOCKED' && <XCircle className="w-3 h-3" />}
                                {party.status === 'POTENTIAL_CONFLICT' && <AlertCircle className="w-3 h-3" />}
                                {party.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </motion.div>
          ) : (
            <div className="p-12 text-center bg-white border border-slate-200 rounded-xl text-slate-400 text-sm">
              Select a clearance pack to inspect conflict matrix and timeline.
            </div>
          )}
        </div>
      </div>

      {/* Create Clearance Pack Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className="text-lg font-bold text-[#14213D]">Initiate Conflict Clearance Pack</h3>
            <form onSubmit={handleCreatePack} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Candidate Reference / ID
                </label>
                <input
                  type="text"
                  required
                  value={newCandidateId}
                  onChange={(e) => setNewCandidateId(e.target.value)}
                  placeholder="e.g. 6afe..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-[#14213D]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Firm Reference / ID
                </label>
                <input
                  type="text"
                  required
                  value={newFirmId}
                  onChange={(e) => setNewFirmId(e.target.value)}
                  placeholder="e.g. 6afe..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-[#14213D]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Primary Adverse Party
                </label>
                <input
                  type="text"
                  value={newPartyName}
                  onChange={(e) => setNewPartyName(e.target.value)}
                  placeholder="e.g. Global Tech Holdings Corp"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-[#14213D]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Party Role</label>
                <select
                  value={newPartyRole}
                  onChange={(e) => setNewPartyRole(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-[#14213D]"
                >
                  <option value="Adverse Party">Adverse Party</option>
                  <option value="Client (Direct)">Client (Direct)</option>
                  <option value="Interested Third Party">Interested Third Party</option>
                </select>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="walls"
                  checked={newEthicalWalls}
                  onChange={(e) => setNewEthicalWalls(e.target.checked)}
                  className="rounded text-[#14213D] focus:ring-0"
                />
                <label htmlFor="walls" className="text-xs text-slate-700 font-medium">
                  Ethical Wall Required for this candidate
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg bg-[#14213D] text-white text-xs font-semibold hover:bg-[#1f3158] transition"
                >
                  {submitting ? 'Creating...' : 'Create Pack'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
