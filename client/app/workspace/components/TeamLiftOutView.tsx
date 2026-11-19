'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';
import { apiClient } from '@/lib/api';
import {
  Users,
  Briefcase,
  AlertCircle,
  PlusCircle,
  RefreshCw,
  Info,
  Shield,
  Layers,
  ChevronRight,
} from 'lucide-react';

interface LiftOutMember {
  candidateId: string;
  candidateName?: string;
  roleInGroup: string;
  portableBookEst?: string;
  noticePeriodMonths: number;
  criticality: 'KEY_PERSON' | 'ESSENTIAL' | 'COMPLEMENTARY';
}

interface LiftOutGroup {
  _id: string;
  name: string;
  leadCandidateId: string;
  originatingFirmId?: string;
  targetFirmId?: string;
  practiceArea: string;
  members: LiftOutMember[];
  aggregatedPortability: {
    totalEstimatedBook: string;
    combinedPortablePct: number;
    verifiedEvidenceMix: Record<string, number>;
  };
  keyPersonDependencies: string[];
  status: 'FORMING' | 'MARKET_READY' | 'UNDER_EVALUATION' | 'PLACED' | 'DISBANDED';
  disclaimer: string;
  createdAt: string;
}

interface MemberClearanceMatrix {
  candidateId: string;
  candidateName: string;
  roleInGroup: string;
  criticality: string;
  noticePeriodMonths: number;
  clearanceChecklist: string[];
  clearanceStatus: string;
}

export function TeamLiftOutView() {
  const [groups, setGroups] = useState<LiftOutGroup[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<LiftOutGroup | null>(null);
  const [clearanceMatrix, setClearanceMatrix] = useState<MemberClearanceMatrix[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // New group form
  const [newName, setNewName] = useState('');
  const [newLeadId, setNewLeadId] = useState('');
  const [newPractice, setNewPractice] = useState('Private Equity & M&A');
  const [newTotalBook, setNewTotalBook] = useState('£12.5M');
  const [submitting, setSubmitting] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get<LiftOutGroup[]>('/lift-outs');
      if (res.success && res.data) {
        setGroups(res.data);
        if (res.data.length > 0 && !selectedGroup) {
          setSelectedGroup(res.data[0]);
        }
      }
    } catch {
      // Continue
    } finally {
      setLoading(false);
    }
  }, [selectedGroup]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (selectedGroup) {
      apiClient
        .get<{ membersClearanceMatrix: MemberClearanceMatrix[] }>(
          `/lift-outs/${selectedGroup._id}/clearance-pack-matrix`
        )
        .then((res) => {
          if (res.success && res.data?.membersClearanceMatrix) {
            setClearanceMatrix(res.data.membersClearanceMatrix);
          }
        });
    }
  }, [selectedGroup]);

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newLeadId) return;
    setSubmitting(true);
    try {
      const res = await apiClient.post<{ group: LiftOutGroup }>('/lift-outs', {
        name: newName,
        leadCandidateId: newLeadId,
        practiceArea: newPractice,
        aggregatedPortability: {
          totalEstimatedBook: newTotalBook,
          combinedPortablePct: 75,
          verifiedEvidenceMix: { verified: 3, firmReported: 2 },
        },
        members: [
          {
            candidateId: newLeadId,
            candidateName: 'Lead Partner / Group Head',
            roleInGroup: 'LEAD_PARTNER',
            portableBookEst: newTotalBook,
            noticePeriodMonths: 6,
            criticality: 'KEY_PERSON',
          },
        ],
        keyPersonDependencies: ['Lead Partner client originations driving practice revenue'],
      });

      if (res.success) {
        setShowCreateModal(false);
        setNewName('');
        setNewLeadId('');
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
            <h1 className="text-2xl font-bold tracking-tight text-[#14213D]">Team Lift-Out Structuring</h1>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-800">
              Coordinated Lateral Moves
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Multi-partner team lift-out groups, aggregated portability portfolios, key-person dependencies, and member clearance matrices.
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
            New Lift-Out Team
          </button>
        </div>
      </div>

      {/* Mandatory Regulatory Disclaimer */}
      <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/70 text-amber-900 flex items-start gap-3 text-sm">
        <Info className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-semibold text-amber-950">Team Portability Governance Notice</p>
          <p className="mt-0.5 text-xs text-amber-800 leading-relaxed">
            Indicative collective assessment only. Team portability is subject to individual restrictive covenants, notice periods, and independent client choice.
          </p>
        </div>
      </div>

      {/* Main Grid: Groups List & Group Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Teams List */}
        <div className="lg:col-span-1 space-y-3">
          <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Formed Teams ({groups.length})</h2>
          <div className="space-y-2">
            {groups.length === 0 ? (
              <div className="p-8 text-center bg-white border border-slate-200 rounded-xl text-slate-400 text-sm">
                No team lift-out groups registered.
              </div>
            ) : (
              groups.map((g) => {
                const isSelected = selectedGroup?._id === g._id;
                return (
                  <button
                    key={g._id}
                    onClick={() => setSelectedGroup(g)}
                    className={`w-full text-left p-4 rounded-xl border transition ${
                      isSelected
                        ? 'border-[#14213D] bg-slate-50 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-[#14213D] truncate pr-2">{g.name}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 shrink-0">
                        {g.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">{g.practiceArea}</p>
                    <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
                      <span>{g.members?.length || 0} Members</span>
                      <span className="font-semibold text-[#14213D]">{g.aggregatedPortability?.totalEstimatedBook}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Selected Group Detail */}
        <div className="lg:col-span-2">
          {selectedGroup ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
              {/* Top Card: Aggregated Metrics */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <h3 className="text-xl font-bold text-[#14213D]">{selectedGroup.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">Practice: {selectedGroup.practiceArea}</p>
                  </div>
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Combined Portability: {selectedGroup.aggregatedPortability?.combinedPortablePct || 70}%
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      Collective Origination
                    </span>
                    <div className="mt-1 text-2xl font-black text-[#14213D]">
                      {selectedGroup.aggregatedPortability?.totalEstimatedBook}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Team Roster</span>
                    <div className="mt-1 text-2xl font-black text-[#14213D]">
                      {selectedGroup.members?.length || 0}
                    </div>
                    <span className="text-[11px] text-slate-400">Fee-earners</span>
                  </div>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Dependencies</span>
                    <div className="mt-1 text-2xl font-black text-[#FF6B5B]">
                      {selectedGroup.keyPersonDependencies?.length || 1}
                    </div>
                    <span className="text-[11px] text-slate-400">Key-person risks</span>
                  </div>
                </div>

                {/* Key Person Dependencies */}
                {selectedGroup.keyPersonDependencies && selectedGroup.keyPersonDependencies.length > 0 && (
                  <div className="p-3.5 rounded-xl border border-amber-200 bg-amber-50/50 text-xs text-amber-900 space-y-1">
                    <div className="flex items-center gap-1.5 font-bold">
                      <AlertCircle className="w-4 h-4 text-amber-600" />
                      Key-Person Dependency Notes
                    </div>
                    <ul className="list-disc pl-5 space-y-0.5 text-[11px] text-amber-800">
                      {selectedGroup.keyPersonDependencies.map((dep, idx) => (
                        <li key={idx}>{dep}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Members Table */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#14213D]" />
                    <h4 className="text-sm font-bold text-[#14213D]">Team Roster &amp; Criticality</h4>
                  </div>
                </div>

                <div className="overflow-x-auto border border-slate-100 rounded-lg">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                      <tr>
                        <th className="py-2.5 px-3">Member Role</th>
                        <th className="py-2.5 px-3">Candidate Ref</th>
                        <th className="py-2.5 px-3">Notice Period</th>
                        <th className="py-2.5 px-3">Portability Est.</th>
                        <th className="py-2.5 px-3">Criticality</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-slate-700">
                      {selectedGroup.members.map((m, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/60">
                          <td className="py-2.5 px-3 font-semibold text-slate-900">{m.roleInGroup.replace('_', ' ')}</td>
                          <td className="py-2.5 px-3 text-slate-500 font-mono">{m.candidateId.slice(0, 10)}...</td>
                          <td className="py-2.5 px-3 text-slate-500">{m.noticePeriodMonths} months</td>
                          <td className="py-2.5 px-3 font-medium text-slate-900">{m.portableBookEst || 'N/A'}</td>
                          <td className="py-2.5 px-3">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                m.criticality === 'KEY_PERSON'
                                  ? 'bg-rose-100 text-rose-800'
                                  : m.criticality === 'ESSENTIAL'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {m.criticality}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Clearance Matrix per Member */}
              {clearanceMatrix && clearanceMatrix.length > 0 && (
                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3">
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-emerald-600" />
                    <h4 className="text-sm font-bold text-[#14213D]">Member Clearance Matrices</h4>
                  </div>
                  <div className="space-y-2">
                    {clearanceMatrix.map((cm, idx) => (
                      <div key={idx} className="p-3 rounded-lg border border-slate-100 bg-slate-50/50 text-xs space-y-1">
                        <div className="flex items-center justify-between font-bold text-slate-800">
                          <span>{cm.candidateName}</span>
                          <span className="text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                            {cm.clearanceStatus}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500 flex-wrap pt-1">
                          {cm.clearanceChecklist.map((item, i) => (
                            <span key={i} className="inline-flex items-center gap-1 bg-white px-2 py-0.5 rounded border border-slate-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                              {item}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          ) : (
            <div className="p-12 text-center bg-white border border-slate-200 rounded-xl text-slate-400 text-sm">
              Select a team lift-out group to inspect collective portability.
            </div>
          )}
        </div>
      </div>

      {/* Create Team Lift-Out Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className="text-lg font-bold text-[#14213D]">Structure Team Lift-Out Group</h3>
            <form onSubmit={handleCreateGroup} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Group Title</label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Energy Projects &amp; Infrastructure Group"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-[#14213D]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Lead Partner Candidate Ref / ID
                </label>
                <input
                  type="text"
                  required
                  value={newLeadId}
                  onChange={(e) => setNewLeadId(e.target.value)}
                  placeholder="e.g. 6afe..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-[#14213D]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Practice Area</label>
                <input
                  type="text"
                  value={newPractice}
                  onChange={(e) => setNewPractice(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-[#14213D]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Combined Estimated Book
                </label>
                <input
                  type="text"
                  value={newTotalBook}
                  onChange={(e) => setNewTotalBook(e.target.value)}
                  placeholder="e.g. £14.0M"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-[#14213D]"
                />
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
                  {submitting ? 'Creating...' : 'Create Team Group'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
