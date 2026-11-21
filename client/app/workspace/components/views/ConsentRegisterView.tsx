'use client';

import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '@/lib/api';
import { ConsentReviewModal } from './ConsentReviewModal';

interface ConsentRecord {
  id: string;
  referenceCode: string;
  candidateRef: string;
  targetFirm: string;
  targetFirmTier?: string;
  stage: string;
  purpose: string;
  status: 'REQUESTED' | 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED' | 'ESCALATED' | 'EXECUTED_SEALED' | 'WITHDRAWN';
  signatureMethod: string;
  signedAt?: string;
  expiresAt?: string;
  retentionExpiryDate?: string;
  recordHash: string;
  previousHash: string;
  auditEntries?: Array<{
    action: string;
    performedBy: string;
    performedByRole: string;
    timestamp: string;
    notes?: string;
    hash: string;
  }>;
}

interface NdaRecord {
  id: string;
  referenceCode: string;
  candidateRef: string;
  firmName: string;
  firmTier?: string;
  type: string;
  status: 'PENDING' | 'SIGNED' | 'EXECUTED' | 'EXPIRED' | 'TERMINATED';
  signedAt?: string;
  executedAt?: string;
  expiresAt?: string;
  documentHash: string;
}

interface SummaryCounts {
  total: number;
  pending: number;
  executed: number;
  withdrawn: number;
  expiringSoon: number;
}

interface ConsentRegisterViewProps {
  userRole?: string;
}

export function ConsentRegisterView({ userRole }: ConsentRegisterViewProps) {
  const [activeTab, setActiveTab] = useState<'consents' | 'ndas'>('consents');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [consents, setConsents] = useState<ConsentRecord[]>([]);
  const [ndas, setNdas] = useState<NdaRecord[]>([]);
  const [summary, setSummary] = useState<SummaryCounts>({ total: 0, pending: 0, executed: 0, withdrawn: 0, expiringSoon: 0 });
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [selectedConsent, setSelectedConsent] = useState<ConsentRecord | null>(null);

  const isComplianceOrAdmin = ['COMPLIANCE_OFFICER', 'SUPER_ADMIN', 'PLATFORM_ADMIN'].includes(userRole || '');

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [consentsRes, summaryRes, ndasRes] = await Promise.all([
        apiClient<ConsentRecord[]>('/consents'),
        apiClient<SummaryCounts>('/consents/summary'),
        apiClient<NdaRecord[]>('/ndas'),
      ]);

      if (consentsRes.success && consentsRes.data) {
        setConsents(consentsRes.data);
      }
      if (summaryRes.success && summaryRes.data) {
        setSummary(summaryRes.data);
      }
      if (ndasRes.success && ndasRes.data) {
        setNdas(ndasRes.data);
      }
    } catch {
      // Handled via local state
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleWithdraw = async (id: string) => {
    const reason = prompt('Please enter the reason for statutory DPDP consent withdrawal:');
    if (!reason) return;

    try {
      const res = await apiClient.patch(`/consents/${id}/withdraw`, { notes: reason });
      if (res.success) {
        fetchData();
      }
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Withdrawal failed.');
    }
  };

  const filteredConsents = consents.filter((c) => {
    const matchesStatus = statusFilter === 'ALL' || c.status === statusFilter;
    const matchesSearch =
      !searchQuery ||
      c.referenceCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.candidateRef.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.targetFirm.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const filteredNdas = ndas.filter((n) => {
    const matchesStatus = statusFilter === 'ALL' || n.status === statusFilter;
    const matchesSearch =
      !searchQuery ||
      n.referenceCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.candidateRef.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.firmName.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="max-w-[1600px] w-full mx-auto px-6 md:px-8 py-6 space-y-6">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-[#14213D]">Consent &amp; NDA Governance Register</h2>
          <p className="text-xs text-[#64748B]">
            DPDP Act 2023 statutory candidate consent &amp; SRA Chapter 3 institutional confidentiality agreements.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-[#F1F5F9] p-1 rounded-lg border border-[#E2E8F0]">
          <button
            onClick={() => {
              setActiveTab('consents');
              setStatusFilter('ALL');
            }}
            className={`px-3 py-1.5 rounded text-xs font-semibold transition cursor-pointer ${
              activeTab === 'consents' ? 'bg-[#14213D] text-white' : 'text-[#64748B] hover:text-[#14213D]'
            }`}
          >
            Candidate Consents ({consents.length})
          </button>
          <button
            onClick={() => {
              setActiveTab('ndas');
              setStatusFilter('ALL');
            }}
            className={`px-3 py-1.5 rounded text-xs font-semibold transition cursor-pointer ${
              activeTab === 'ndas' ? 'bg-[#14213D] text-white' : 'text-[#64748B] hover:text-[#14213D]'
            }`}
          >
            Bilateral NDAs ({ndas.length})
          </button>
        </div>
      </div>

      {/* STATUTORY SUMMARY KPIS */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs">
          <span className="text-[10px] uppercase tracking-wider font-semibold text-[#64748B]">Total Consents</span>
          <div className="font-serif text-2xl font-bold text-[#14213D] mt-1">{summary.total}</div>
          <span className="text-[10px] text-[#64748B] font-mono mt-0.5 block">Audited Register</span>
        </div>
        <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs">
          <span className="text-[10px] uppercase tracking-wider font-semibold text-[#64748B]">Pending Review</span>
          <div className="font-serif text-2xl font-bold text-amber-600 mt-1">{summary.pending}</div>
          <span className="text-[10px] text-amber-700 bg-amber-50 px-1.5 py-0.2 rounded font-mono inline-block mt-0.5">
            Ethics Action Required
          </span>
        </div>
        <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs">
          <span className="text-[10px] uppercase tracking-wider font-semibold text-[#64748B]">Executed &amp; Sealed</span>
          <div className="font-serif text-2xl font-bold text-emerald-700 mt-1">{summary.executed}</div>
          <span className="text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded font-mono inline-block mt-0.5">
            HMAC Immutable
          </span>
        </div>
        <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs">
          <span className="text-[10px] uppercase tracking-wider font-semibold text-[#64748B]">Active NDAs</span>
          <div className="font-serif text-2xl font-bold text-[#14213D] mt-1">{ndas.length}</div>
          <span className="text-[10px] text-[#64748B] font-mono mt-0.5 block">Bilateral Agreements</span>
        </div>
        <div className="bg-white rounded-lg p-3.5 border border-[#E2E8F0] shadow-2xs">
          <span className="text-[10px] uppercase tracking-wider font-semibold text-[#64748B]">Expiring Soon (30d)</span>
          <div className="font-serif text-2xl font-bold text-[#14213D] mt-1">{summary.expiringSoon}</div>
          <span className="text-[10px] text-[#64748B] font-mono mt-0.5 block">Retention Expiry</span>
        </div>
      </div>

      {/* FILTER CONTROLS & SEARCH */}
      <div className="bg-white rounded-lg border border-[#E2E8F0] p-4 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
        <div className="flex flex-wrap gap-1.5 w-full md:w-auto">
          {activeTab === 'consents' ? (
            <>
              {['ALL', 'PENDING_REVIEW', 'APPROVED', 'EXECUTED_SEALED', 'WITHDRAWN'].map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 rounded text-xs font-semibold transition cursor-pointer ${
                    statusFilter === st
                      ? 'bg-[#14213D] text-white'
                      : 'bg-[#F1F5F9] text-[#64748B] hover:text-[#14213D]'
                  }`}
                >
                  {st.replace(/_/g, ' ')}
                </button>
              ))}
            </>
          ) : (
            <>
              {['ALL', 'EXECUTED', 'SIGNED', 'PENDING', 'EXPIRED'].map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 rounded text-xs font-semibold transition cursor-pointer ${
                    statusFilter === st
                      ? 'bg-[#14213D] text-white'
                      : 'bg-[#F1F5F9] text-[#64748B] hover:text-[#14213D]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </>
          )}
        </div>

        <div className="relative w-full md:w-64">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Ref, Firm..."
            className="w-full px-3 py-1.5 pl-8 bg-[#F8FAFC] border border-[#E2E8F0] rounded text-xs text-[#14213D] placeholder-[#94A3B8] focus:outline-none focus:border-[#14213D]"
          />
          <svg
            className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#94A3B8]"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
      </div>

      {/* REGISTER DATA TABLE */}
      {activeTab === 'consents' ? (
        <div className="bg-white rounded-lg border border-[#E2E8F0] shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-xs text-[#64748B]">Loading consent records...</div>
          ) : filteredConsents.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#64748B]">No consent records matching the selected criteria.</div>
          ) : (
            <div className="divide-y divide-[#E2E8F0]">
              {filteredConsents.map((c) => (
                <div key={c.id} className="p-4 hover:bg-[#F8FAFC] transition">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-bold text-xs text-[#14213D]">{c.referenceCode}</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#F1F5F9] text-[#64748B] border border-[#E2E8F0]">
                          Cand: {c.candidateRef}
                        </span>
                        <span className="text-xs font-semibold text-[#14213D]">{c.targetFirm}</span>
                        <span className="text-[10px] text-[#64748B]">({c.targetFirmTier || 'Tier-1'})</span>
                      </div>
                      <p className="text-xs text-[#64748B]">{c.purpose}</p>
                      <div className="flex items-center gap-2 text-[10px] text-[#94A3B8] font-mono">
                        <span>Stage: {c.stage}</span>
                        <span>&bull;</span>
                        <span>Method: {c.signatureMethod}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0 self-end md:self-auto">
                      <div className="text-right">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                            c.status === 'EXECUTED_SEALED'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : c.status === 'APPROVED'
                              ? 'bg-blue-50 text-blue-800 border-blue-200'
                              : c.status === 'WITHDRAWN'
                              ? 'bg-gray-100 text-gray-700 border-gray-300'
                              : c.status === 'REJECTED'
                              ? 'bg-red-50 text-red-800 border-red-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          {c.status.replace(/_/g, ' ')}
                        </span>
                        <div className="text-[10px] text-[#94A3B8] font-mono mt-0.5">
                          Hash: {c.recordHash ? `${c.recordHash.slice(0, 8)}...` : 'genesis'}
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        {isComplianceOrAdmin && c.status !== 'WITHDRAWN' && (
                          <button
                            onClick={() => {
                              setSelectedConsent(c);
                              setReviewModalOpen(true);
                            }}
                            className="px-2.5 py-1 bg-[#14213D] text-white hover:bg-[#000A24] text-[11px] font-semibold rounded transition cursor-pointer shadow-2xs"
                          >
                            Adjudicate
                          </button>
                        )}
                        {c.status !== 'WITHDRAWN' && (
                          <button
                            onClick={() => handleWithdraw(c.id)}
                            className="px-2 py-1 bg-white text-red-700 border border-red-200 hover:bg-red-50 text-[11px] font-semibold rounded transition cursor-pointer"
                            title="Exercise DPDP candidate right of withdrawal"
                          >
                            Withdraw
                          </button>
                        )}
                        <button
                          onClick={() => setExpandedId(expandedId === c.id ? null : c.id)}
                          className="px-2 py-1 bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#14213D] text-[11px] font-semibold rounded border border-[#CBD5E1] transition cursor-pointer"
                        >
                          {expandedId === c.id ? 'Hide Audit' : 'Audit Trail'}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* EXPANDABLE AUDIT TRAIL */}
                  {expandedId === c.id && (
                    <div className="mt-3.5 pt-3.5 border-t border-[#E2E8F0] bg-[#F8FAFC] p-3 rounded space-y-2 text-xs">
                      <div className="flex justify-between items-center text-[11px] font-bold text-[#14213D] pb-1 border-b border-[#E2E8F0]">
                        <span>Cryptographic Audit Entries</span>
                        <span className="font-mono text-[10px] text-[#64748B]">SHA-256 Merkle Chained</span>
                      </div>
                      {c.auditEntries && c.auditEntries.length > 0 ? (
                        <div className="space-y-1.5">
                          {c.auditEntries.map((a, idx) => (
                            <div key={idx} className="flex justify-between items-start text-[11px]">
                              <div>
                                <span className="font-semibold text-[#14213D]">{a.action}</span>
                                <span className="text-[#64748B] ml-2">by {a.performedBy} ({a.performedByRole})</span>
                                {a.notes && <p className="text-[#64748B] text-[10px] mt-0.5">{a.notes}</p>}
                              </div>
                              <span className="text-[10px] text-[#94A3B8] font-mono shrink-0">
                                {new Date(a.timestamp).toLocaleString()}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[11px] text-[#64748B]">No prior audit entries logged.</p>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* BILATERAL NDAS TABLE */
        <div className="bg-white rounded-lg border border-[#E2E8F0] shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-xs text-[#64748B]">Loading bilateral NDAs...</div>
          ) : filteredNdas.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#64748B]">No NDAs matching the selected criteria.</div>
          ) : (
            <div className="divide-y divide-[#E2E8F0]">
              {filteredNdas.map((n) => (
                <div key={n.id} className="p-4 hover:bg-[#F8FAFC] transition flex items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-xs text-[#14213D]">{n.referenceCode}</span>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#F1F5F9] text-[#64748B] border border-[#E2E8F0]">
                        Cand: {n.candidateRef}
                      </span>
                      <span className="text-xs font-semibold text-[#14213D]">{n.firmName}</span>
                    </div>
                    <p className="text-xs text-[#64748B]">{n.type}</p>
                    <div className="text-[10px] text-[#94A3B8] font-mono">
                      Governing Law: England and Wales (SRA Compliant) &bull; Doc Hash: {n.documentHash ? n.documentHash.slice(0, 10) + '...' : 'pending'}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                        n.status === 'EXECUTED'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : n.status === 'SIGNED'
                          ? 'bg-blue-50 text-blue-800 border-blue-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      {n.status}
                    </span>
                    {n.expiresAt && (
                      <span className="block text-[10px] text-[#64748B] font-mono mt-0.5">
                        Expires: {new Date(n.expiresAt).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* STATUTORY DISCLAIMER */}
      <div className="p-3.5 rounded bg-[#F8FAFC] border border-[#E2E8F0] text-[11px] text-[#64748B] leading-relaxed">
        <strong className="text-[#14213D]">DPDP Act 2023 &amp; SRA Chapter 3 Notice:</strong> Candidate disclosure authorizations are affirmative, unbundled, and revocable. Bilateral Non-Disclosure Agreements remain strictly enforceable under English law. All consent grants are cryptographically sealed with SHA-256 hash chaining.
      </div>

      {/* REVIEW MODAL */}
      <ConsentReviewModal
        isOpen={reviewModalOpen}
        onClose={() => {
          setReviewModalOpen(false);
          setSelectedConsent(null);
        }}
        consent={selectedConsent}
        onSuccess={fetchData}
      />
    </div>
  );
}
