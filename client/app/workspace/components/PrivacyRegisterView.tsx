'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'motion/react';
import { apiClient } from '@/lib/api';
import {
  Lock,
  Clock,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  RefreshCw,
  PlusCircle,
  FileCheck2,
  Trash2,
} from 'lucide-react';

interface ConsentRecord {
  _id: string;
  candidateId: string;
  firmId?: string;
  purpose: string;
  unbundledConsentFlags: {
    lateralRepresentation: boolean;
    conflictReview: boolean;
    portabilityVerification: boolean;
  };
  status: 'ACTIVE' | 'WITHDRAWN';
  grantedAt: string;
  withdrawnAt?: string;
  retentionExpiryDate: string;
}

interface DataRequest {
  _id: string;
  candidateId: string;
  requestType: 'ACCESS' | 'CORRECTION' | 'ERASURE' | 'WITHDRAW_CONSENT';
  status: 'PENDING' | 'FULFILLED' | 'REJECTED';
  deadlineAt: string;
  requestedAt: string;
  resolvedAt?: string;
  notes?: string;
}

interface BreachIncident {
  _id: string;
  incidentRef: string;
  title: string;
  detectedAt: string;
  deadline72h: string;
  status: 'RECORDED' | 'REPORTED_TO_DPB' | 'RESOLVED';
  affectedPrincipalsCount: number;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  description: string;
  hoursRemaining?: number;
  isPastDeadline?: boolean;
}

export function PrivacyRegisterView() {
  const [consents, setConsents] = useState<ConsentRecord[]>([]);
  const [requests, setRequests] = useState<DataRequest[]>([]);
  const [breaches, setBreaches] = useState<BreachIncident[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'consents' | 'requests' | 'breaches'>('breaches');

  // New Breach Modal
  const [showBreachModal, setShowBreachModal] = useState(false);
  const [breachTitle, setBreachTitle] = useState('');
  const [breachSeverity, setBreachSeverity] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'>('MEDIUM');
  const [breachAffected, setBreachAffected] = useState(1);
  const [breachDesc, setBreachDesc] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Quick Erasure Execution Modal
  const [showErasureModal, setShowErasureModal] = useState(false);
  const [erasureCandidateRef, setErasureCandidateRef] = useState('');
  const [erasureReceipt, setErasureReceipt] = useState<Record<string, unknown> | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [consentsRes, requestsRes, breachesRes] = await Promise.all([
        apiClient.get<ConsentRecord[]>('/dpdp/consents'),
        apiClient.get<DataRequest[]>('/dpdp/requests'),
        apiClient.get<BreachIncident[]>('/dpdp/breaches'),
      ]);

      if (consentsRes.success && consentsRes.data) setConsents(consentsRes.data);
      if (requestsRes.success && requestsRes.data) setRequests(requestsRes.data);
      if (breachesRes.success && breachesRes.data) setBreaches(breachesRes.data);
    } catch {
      // Continue
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleCreateBreach = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!breachTitle || !breachDesc) return;
    setSubmitting(true);
    try {
      const res = await apiClient.post<{ incident: BreachIncident }>('/dpdp/breaches', {
        title: breachTitle,
        severity: breachSeverity,
        affectedPrincipalsCount: Number(breachAffected),
        description: breachDesc,
      });
      if (res.success) {
        setShowBreachModal(false);
        setBreachTitle('');
        setBreachDesc('');
        await fetchData();
      }
    } catch {
      // Continue
    } finally {
      setSubmitting(false);
    }
  };

  const handleExecuteErasure = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!erasureCandidateRef) return;
    setSubmitting(true);
    try {
      const res = await apiClient.post<Record<string, unknown>>('/dpdp/execute-erasure', {
        candidateRef: erasureCandidateRef,
      });
      if (res.success && res.data) {
        setErasureReceipt(res.data);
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
            <h1 className="text-2xl font-bold tracking-tight text-[#14213D]">DPDP Privacy Register</h1>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-800">
              Statutory Governance
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Digital Personal Data Protection Act compliance register, 72-hour breach notice countdown, and cryptographic erasure proofs.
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
            onClick={() => {
              setErasureReceipt(null);
              setShowErasureModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-rose-300 bg-rose-50 text-rose-700 text-sm font-medium hover:bg-rose-100 transition shadow-xs"
          >
            <Trash2 className="w-4 h-4" />
            Execute Erasure
          </button>
          <button
            onClick={() => setShowBreachModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#14213D] text-white text-sm font-medium hover:bg-[#1f3158] transition shadow-sm"
          >
            <PlusCircle className="w-4 h-4 text-[#FF6B5B]" />
            Record Incident
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200">
        <button
          onClick={() => setActiveTab('breaches')}
          className={`pb-3 px-3 text-sm font-semibold transition border-b-2 flex items-center gap-2 ${
            activeTab === 'breaches'
              ? 'border-[#14213D] text-[#14213D]'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Clock className="w-4 h-4 text-amber-500" />
          72h Breach Register ({breaches.length})
        </button>
        <button
          onClick={() => setActiveTab('requests')}
          className={`pb-3 px-3 text-sm font-semibold transition border-b-2 flex items-center gap-2 ${
            activeTab === 'requests'
              ? 'border-[#14213D] text-[#14213D]'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <FileCheck2 className="w-4 h-4 text-blue-500" />
          Data Principal Requests ({requests.length})
        </button>
        <button
          onClick={() => setActiveTab('consents')}
          className={`pb-3 px-3 text-sm font-semibold transition border-b-2 flex items-center gap-2 ${
            activeTab === 'consents'
              ? 'border-[#14213D] text-[#14213D]'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Lock className="w-4 h-4 text-emerald-500" />
          Unbundled Consents ({consents.length})
        </button>
      </div>

      {/* Tab 1: 72h Breach Register */}
      {activeTab === 'breaches' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
          {breaches.length === 0 ? (
            <div className="p-12 text-center bg-white border border-slate-200 rounded-xl text-slate-500 text-sm">
              <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              No security incidents or data breaches recorded. Full DPDP statutory adherence.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {breaches.map((b) => (
                <div
                  key={b._id}
                  className={`p-5 rounded-xl border bg-white shadow-sm space-y-3 ${
                    b.isPastDeadline ? 'border-rose-400 bg-rose-50/20' : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold text-slate-500">{b.incidentRef}</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            b.severity === 'CRITICAL'
                              ? 'bg-rose-100 text-rose-800'
                              : b.severity === 'HIGH'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-100 text-slate-800'
                          }`}
                        >
                          {b.severity}
                        </span>
                      </div>
                      <h3 className="font-bold text-base text-[#14213D] mt-1">{b.title}</h3>
                    </div>

                    <div className="text-right">
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 text-xs font-bold">
                        <Clock className="w-3.5 h-3.5 text-amber-600" />
                        {b.hoursRemaining !== undefined ? `${b.hoursRemaining}h remaining` : '72h window'}
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 line-clamp-2">{b.description}</p>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-400">
                    <span>Affected Principals: {b.affectedPrincipalsCount}</span>
                    <span>Status: {b.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      )}

      {/* Tab 2: Data Principal Requests */}
      {activeTab === 'requests' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className="overflow-x-auto border border-slate-200 rounded-xl bg-white shadow-sm">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <tr>
                  <th className="py-3 px-4">Candidate ID</th>
                  <th className="py-3 px-4">Request Type</th>
                  <th className="py-3 px-4">Statutory Deadline</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Requested At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {requests.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      No active Data Principal rights requests pending.
                    </td>
                  </tr>
                ) : (
                  requests.map((r) => (
                    <tr key={r._id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono font-medium text-slate-900">
                        {r.candidateId.slice(0, 10)}...
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#14213D]">{r.requestType}</td>
                      <td className="py-3 px-4 text-slate-500">
                        {new Date(r.deadlineAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`font-semibold px-2 py-0.5 rounded-full text-[10px] ${
                            r.status === 'FULFILLED'
                              ? 'bg-emerald-100 text-emerald-800'
                              : r.status === 'PENDING'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {r.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-400">
                        {new Date(r.requestedAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}

      {/* Tab 3: Unbundled Consents */}
      {activeTab === 'consents' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <div className="overflow-x-auto border border-slate-200 rounded-xl bg-white shadow-sm">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                <tr>
                  <th className="py-3 px-4">Candidate Ref</th>
                  <th className="py-3 px-4">Purpose</th>
                  <th className="py-3 px-4">Unbundled Permissions</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Retention Expiry</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {consents.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      No consent records logged.
                    </td>
                  </tr>
                ) : (
                  consents.map((c) => (
                    <tr key={c._id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono font-medium text-slate-900">
                        {c.candidateId.slice(0, 10)}...
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#14213D]">{c.purpose}</td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                              c.unbundledConsentFlags?.lateralRepresentation
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-slate-100 text-slate-400'
                            }`}
                          >
                            Lateral
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                              c.unbundledConsentFlags?.conflictReview
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-slate-100 text-slate-400'
                            }`}
                          >
                            Conflicts
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                              c.unbundledConsentFlags?.portabilityVerification
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-slate-100 text-slate-400'
                            }`}
                          >
                            Portability
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`font-semibold px-2 py-0.5 rounded-full text-[10px] ${
                            c.status === 'ACTIVE'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {c.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-500">
                        {new Date(c.retentionExpiryDate).toLocaleDateString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}

      {/* Record Incident Modal */}
      {showBreachModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className="text-lg font-bold text-[#14213D]">Record Security Incident / Breach</h3>
            <form onSubmit={handleCreateBreach} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Incident Title</label>
                <input
                  type="text"
                  required
                  value={breachTitle}
                  onChange={(e) => setBreachTitle(e.target.value)}
                  placeholder="e.g. Unauthorized access attempt"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-[#14213D]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Severity</label>
                <select
                  value={breachSeverity}
                  onChange={(e) => setBreachSeverity(e.target.value as any)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-[#14213D]"
                >
                  <option value="LOW">LOW</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="HIGH">HIGH</option>
                  <option value="CRITICAL">CRITICAL</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                  Estimated Affected Principals
                </label>
                <input
                  type="number"
                  min="0"
                  value={breachAffected}
                  onChange={(e) => setBreachAffected(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-[#14213D]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Description &amp; Facts</label>
                <textarea
                  required
                  rows={3}
                  value={breachDesc}
                  onChange={(e) => setBreachDesc(e.target.value)}
                  placeholder="Provide objective facts of detection..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-[#14213D]"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setShowBreachModal(false)}
                  className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg bg-[#14213D] text-white text-xs font-semibold hover:bg-[#1f3158] transition"
                >
                  {submitting ? 'Recording...' : 'Record Incident'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Execute Erasure Modal */}
      {showErasureModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <h3 className="text-lg font-bold text-[#14213D]">Execute Right to Erasure</h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Permanently redacts non-statutory candidate data, withdraws all consents, and issues an immutable cryptographic proof receipt.
            </p>

            {erasureReceipt ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
                <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  Erasure Receipt Issued
                </div>
                <div className="text-xs text-slate-600 font-mono break-all space-y-1">
                  <div><strong>Receipt:</strong> {String(erasureReceipt.receiptId)}</div>
                  <div><strong>Proof:</strong> {String(erasureReceipt.cryptographicProof).slice(0, 24)}...</div>
                </div>
                <button
                  onClick={() => setShowErasureModal(false)}
                  className="mt-3 w-full py-2 bg-[#14213D] text-white text-xs font-semibold rounded-lg"
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleExecuteErasure} className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">
                    Candidate Reference / ID
                  </label>
                  <input
                    type="text"
                    required
                    value={erasureCandidateRef}
                    onChange={(e) => setErasureCandidateRef(e.target.value)}
                    placeholder="e.g. 6afe..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-hidden focus:border-[#14213D]"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowErasureModal(false)}
                    className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 transition"
                  >
                    {submitting ? 'Executing...' : 'Confirm Erasure'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
