'use client';

import { useState, useEffect, useCallback } from 'react';
import { Search, CheckCircle2, XCircle, Clock, AlertTriangle, X, UserCheck, UserX, Shield } from 'lucide-react';
import { apiClient } from '@/lib/api';

interface AccessRequestItem {
  _id: string;
  fullName: string;
  position: string;
  requestedRole: string;
  phone: string;
  email: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  submittedAt: string;
  reviewedBy?: string;
  reviewedByRole?: string;
  reviewedAt?: string;
  assignedRole?: string;
  assignedFirmId?: string;
  assignedCandidateId?: string;
  reviewNote?: string;
  rejectionReason?: string;
  createdUserId?: string;
  createdAt: string;
}

interface AccessRequestsResponse {
  requests: AccessRequestItem[];
  counts: {
    total: number;
    pending: number;
    approved: number;
    rejected: number;
  };
  page: number;
  totalPages: number;
  totalFiltered: number;
}

interface AccessRequestsSectionProps {
  currentUserRole?: string;
  onCountChange?: (pendingCount: number) => void;
  onUserApproved?: (user?: any) => void;
  showBanner?: (message: string) => void;
}

const WHITELIST_ROLES = [
  'RECRUITER',
  'SENIOR_CONSULTANT',
  'CONSULTANT',
  'RESEARCH_ANALYST',
  'ACCOUNT_MANAGER',
  'FIRM_USER',
  'CANDIDATE',
  'COMPLIANCE_OFFICER',
];

export function AccessRequestsSection({
  currentUserRole,
  onCountChange,
  onUserApproved,
  showBanner,
}: AccessRequestsSectionProps) {
  const [requests, setRequests] = useState<AccessRequestItem[]>([]);
  const [counts, setCounts] = useState({ total: 0, pending: 0, approved: 0, rejected: 0 });
  const [activeTab, setActiveTab] = useState<'PENDING' | 'APPROVED' | 'REJECTED' | 'ALL'>('PENDING');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Selected request for details or adjudication
  const [selectedRequest, setSelectedRequest] = useState<AccessRequestItem | null>(null);
  const [modalMode, setModalMode] = useState<'details' | 'approve' | 'reject' | 'bulk-reject'>('details');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkProcessing, setBulkProcessing] = useState(false);

  // Form states for approval
  const [assignedRole, setAssignedRole] = useState('');
  const [approvalFirmId, setApprovalFirmId] = useState('');
  const [approvalCandidateId, setApprovalCandidateId] = useState('');
  const [approvalNote, setApprovalNote] = useState('');
  const [submittingApproval, setSubmittingApproval] = useState(false);

  // Form states for rejection
  const [rejectionReason, setRejectionReason] = useState('');
  const [submittingRejection, setSubmittingRejection] = useState(false);

  const isSuperAdmin = currentUserRole === 'SUPER_ADMIN';

  const fetchRequests = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qParam = search.trim() ? `&q=${encodeURIComponent(search.trim())}` : '';
      const statusParam = `status=${activeTab}`;
      const res = await apiClient<AccessRequestsResponse>(`/admin/access-requests?${statusParam}${qParam}`);

      if (res.success && res.data) {
        setRequests(res.data.requests);
        setCounts(res.data.counts);
        setSelectedIds(new Set());
        if (onCountChange) {
          onCountChange(res.data.counts.pending);
        }
      } else {
        setError(res.error?.message || 'Failed to load access requests.');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to connect to administration server.');
    } finally {
      setLoading(false);
    }
  }, [activeTab, search, onCountChange]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const openApproveModal = (req: AccessRequestItem) => {
    setSelectedRequest(req);
    setAssignedRole(req.requestedRole);
    setApprovalFirmId('');
    setApprovalCandidateId('');
    setApprovalNote('');
    setModalMode('approve');
  };

  const openRejectModal = (req: AccessRequestItem) => {
    setSelectedRequest(req);
    setRejectionReason('');
    setModalMode('reject');
  };

  const openDetailsModal = (req: AccessRequestItem) => {
    setSelectedRequest(req);
    setModalMode('details');
  };

  const pendingRequests = requests.filter((r) => r.status === 'PENDING');
  const allPendingSelected =
    pendingRequests.length > 0 && pendingRequests.every((r) => selectedIds.has(r._id));

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (allPendingSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(pendingRequests.map((r) => r._id)));
    }
  };

  const handleBulkApprove = async () => {
    const targets = pendingRequests.filter((r) => selectedIds.has(r._id));
    if (targets.length === 0) return;
    if (!window.confirm(`Approve ${targets.length} selected pending access request(s) with their requested roles?`)) {
      return;
    }
    setBulkProcessing(true);
    setError(null);
    let succeeded = 0;
    for (const item of targets) {
      const res = await apiClient<{ user?: any }>(`/admin/access-requests/${item._id}/approve`, {
        method: 'POST',
        body: JSON.stringify({ role: item.requestedRole }),
      });
      if (res.success) {
        succeeded += 1;
        if (onUserApproved && res.data?.user) onUserApproved(res.data.user);
      } else {
        setError(res.error?.message || `Failed to approve ${item.email}.`);
      }
    }
    setBulkProcessing(false);
    if (succeeded > 0 && showBanner) {
      showBanner(`Approved ${succeeded} access request(s).`);
    }
    fetchRequests();
  };

  const handleBulkReject = async () => {
    const targets = pendingRequests.filter((r) => selectedIds.has(r._id));
    if (targets.length === 0) return;
    if (rejectionReason.trim().length < 10) {
      alert('Rejection reason must be at least 10 characters.');
      return;
    }
    setBulkProcessing(true);
    setError(null);
    let succeeded = 0;
    for (const item of targets) {
      const res = await apiClient(`/admin/access-requests/${item._id}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason: rejectionReason.trim() }),
      });
      if (res.success) {
        succeeded += 1;
      } else {
        setError(res.error?.message || `Failed to reject ${item.email}.`);
      }
    }
    setBulkProcessing(false);
    setModalMode('details');
    setRejectionReason('');
    if (succeeded > 0 && showBanner) {
      showBanner(`Rejected ${succeeded} access request(s).`);
    }
    fetchRequests();
  };

  const closeModal = () => {
    setSelectedRequest(null);
    setModalMode('details');
    setSubmittingApproval(false);
    setSubmittingRejection(false);
  };

  const handleApprove = async () => {
    if (!selectedRequest) return;
    setSubmittingApproval(true);
    try {
      const body: Record<string, string> = {
        role: assignedRole || selectedRequest.requestedRole,
      };
      if (approvalFirmId.trim()) body.firmId = approvalFirmId.trim();
      if (approvalCandidateId.trim()) body.candidateId = approvalCandidateId.trim();
      if (approvalNote.trim()) body.note = approvalNote.trim();

      const res = await apiClient<{ message: string; userId: string; user?: any }>(
        `/admin/access-requests/${selectedRequest._id}/approve`,
        {
          method: 'POST',
          body: JSON.stringify(body),
        }
      );

      if (!res.success) {
        alert(res.error?.message || 'Approval failed.');
        setSubmittingApproval(false);
        return;
      }

      if (showBanner) {
        showBanner('User created. They can now sign in with the email and password they chose.');
      }
      closeModal();
      fetchRequests();
      if (onUserApproved) {
        onUserApproved(res.data?.user);
      }
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Network error during approval.');
      setSubmittingApproval(false);
    }
  };

  const handleReject = async () => {
    if (!selectedRequest) return;
    if (rejectionReason.trim().length < 10) {
      alert('Rejection reason must be at least 10 characters.');
      return;
    }
    setSubmittingRejection(true);
    try {
      const res = await apiClient<{ message: string }>(
        `/admin/access-requests/${selectedRequest._id}/reject`,
        {
          method: 'POST',
          body: JSON.stringify({ reason: rejectionReason.trim() }),
        }
      );

      if (!res.success) {
        alert(res.error?.message || 'Rejection failed.');
        setSubmittingRejection(false);
        return;
      }

      if (showBanner) {
        showBanner('Access request rejected.');
      }
      closeModal();
      fetchRequests();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Network error during rejection.');
      setSubmittingRejection(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-[#DCE4EF]">
        <div>
          <h1 className="text-xl font-bold font-serif text-[#14213D] tracking-tight">
            Platform Access Requests & Onboarding
          </h1>
          <p className="text-xs text-[#64748B] mt-1">
            Review, verify, and approve inbound access applications. Users cannot authenticate until formally provisioned by an administrator.
          </p>
        </div>
      </div>

      {/* Tabs & Search Filter Bar */}
      <div className="p-3 rounded-xl bg-white border border-[#DCE4EF] shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Status Tabs */}
        <div className="flex items-center gap-1.5 w-full md:w-auto">
          {(
            [
              { id: 'PENDING', label: 'Pending', count: counts.pending },
              { id: 'APPROVED', label: 'Approved', count: counts.approved },
              { id: 'REJECTED', label: 'Rejected', count: counts.rejected },
              { id: 'ALL', label: 'All Requests', count: counts.total },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
                activeTab === tab.id
                  ? 'bg-[#14213D] text-white shadow-xs'
                  : 'text-[#64748B] hover:text-[#14213D] hover:bg-[#F8FAFC]'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-[10px] font-mono px-1.5 py-0.2 rounded ${
                  activeTab === tab.id ? 'bg-white/20 text-white' : 'bg-[#F1F5F9] text-[#64748B]'
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Search by name, email, or role..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#F8FAFC] border border-[#DCE4EF] focus:border-[#14213D] rounded-lg pl-9 pr-3.5 py-2 text-xs text-[#14213D] placeholder-[#64748B] outline-none transition"
          />
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Bulk selection bar (when pending requests are selected) */}
      {selectedIds.size > 0 && (
        <div className="p-3 rounded-xl bg-[#F1F5F9] border border-[#DCE4EF] flex flex-wrap items-center justify-between gap-3 text-xs">
          <span className="font-semibold text-[#14213D]">
            {selectedIds.size} pending request{selectedIds.size === 1 ? '' : 's'} selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setSelectedIds(new Set())}
              disabled={bulkProcessing}
              className="px-2.5 py-1 rounded bg-white hover:bg-[#F8FAFC] text-[#64748B] border border-[#DCE4EF] text-[11px] font-medium transition disabled:opacity-50"
            >
              Deselect All
            </button>
            <button
              onClick={handleBulkApprove}
              disabled={bulkProcessing}
              className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold transition disabled:opacity-50"
            >
              {bulkProcessing ? 'Processing...' : 'Approve Selected'}
            </button>
            <button
              onClick={() => {
                setRejectionReason('');
                setModalMode('bulk-reject');
              }}
              disabled={bulkProcessing}
              className="px-2.5 py-1 rounded bg-red-600 hover:bg-red-700 text-white text-[11px] font-semibold transition disabled:opacity-50"
            >
              Reject Selected
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="rounded-xl bg-white border border-[#DCE4EF] shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F8FAFC] text-[#64748B] font-semibold border-b border-[#DCE4EF]">
              <tr>
                <th className="py-3 px-4 w-10">
                  <input
                    type="checkbox"
                    aria-label="Select all pending requests"
                    checked={allPendingSelected}
                    disabled={pendingRequests.length === 0}
                    onChange={toggleSelectAll}
                    className="rounded border-[#DCE4EF] text-[#14213D] focus:ring-[#14213D] cursor-pointer disabled:opacity-40"
                  />
                </th>
                <th className="py-3 px-4 font-mono uppercase text-[10px]">Applicant</th>
                <th className="py-3 px-4 font-mono uppercase text-[10px]">Position</th>
                <th className="py-3 px-4 font-mono uppercase text-[10px]">Requested Role</th>
                <th className="py-3 px-4 font-mono uppercase text-[10px]">Phone</th>
                <th className="py-3 px-4 font-mono uppercase text-[10px]">Submitted</th>
                <th className="py-3 px-4 font-mono uppercase text-[10px]">Status</th>
                <th className="py-3 px-4 text-right font-mono uppercase text-[10px]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE4EF]/60 text-[#14213D]">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-[#64748B]">
                    <div className="flex flex-col items-center gap-2">
                      <div className="w-6 h-6 border-2 border-[#14213D] border-t-transparent rounded-full animate-spin" />
                      <span>Loading access requests...</span>
                    </div>
                  </td>
                </tr>
              ) : requests.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-[#64748B]">
                    No access requests found matching the selected filter.
                  </td>
                </tr>
              ) : (
                requests.map((req) => {
                  const isPending = req.status === 'PENDING';
                  const isSelected = selectedIds.has(req._id);
                  return (
                  <tr
                    key={req._id}
                    onClick={() => (isPending ? toggleSelect(req._id) : openDetailsModal(req))}
                    className={`transition cursor-pointer ${
                      isSelected ? 'bg-[#F1F5F9]' : 'hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
                      {isPending && (
                        <input
                          type="checkbox"
                          aria-label={`Select ${req.fullName}`}
                          checked={isSelected}
                          onChange={() => toggleSelect(req._id)}
                          className="rounded border-[#DCE4EF] text-[#14213D] focus:ring-[#14213D] cursor-pointer"
                        />
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#14213D]">{req.fullName}</div>
                      <div className="text-[11px] text-[#64748B] font-mono">{req.email}</div>
                    </td>
                    <td className="py-3 px-4 text-[#14213D] font-medium">{req.position}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-[#F1F5F9] text-[#14213D] border border-[#DCE4EF]">
                        {req.requestedRole}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[#64748B] font-mono text-[11px]">{req.phone}</td>
                    <td className="py-3 px-4 text-[#64748B] font-mono text-[11px]">
                      {new Date(req.submittedAt || req.createdAt).toLocaleDateString('en-GB', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-3 px-4">
                      {req.status === 'PENDING' && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 font-semibold">
                          <Clock className="w-3 h-3" /> Pending Review
                        </span>
                      )}
                      {req.status === 'APPROVED' && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                          <CheckCircle2 className="w-3 h-3" /> Approved
                        </span>
                      )}
                      {req.status === 'REJECTED' && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded bg-red-50 text-red-700 border border-red-200 font-semibold">
                          <XCircle className="w-3 h-3" /> Rejected
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                      {req.status === 'PENDING' ? (
                        <>
                          <button
                            onClick={() => openDetailsModal(req)}
                            className="px-2.5 py-1 rounded bg-white hover:bg-[#F8FAFC] text-[#14213D] border border-[#DCE4EF] text-[11px] font-medium transition"
                          >
                            Review
                          </button>
                          <button
                            onClick={() => openApproveModal(req)}
                            className="px-2.5 py-1 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-semibold transition"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => openRejectModal(req)}
                            className="px-2.5 py-1 rounded bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-[11px] font-semibold transition"
                          >
                            Reject
                          </button>
                        </>
                      ) : (
                        <button
                          onClick={() => openDetailsModal(req)}
                          className="px-2.5 py-1 rounded bg-white hover:bg-[#F8FAFC] text-[#64748B] border border-[#DCE4EF] text-[11px] font-medium transition"
                        >
                          View Details
                        </button>
                      )}
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Adjudication Modals */}
      {selectedRequest && modalMode === 'approve' && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-[#DCE4EF] p-6 max-w-lg w-full shadow-lg space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#DCE4EF]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <UserCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-sm text-[#14213D]">Approve Access Request</h3>
                  <p className="text-[11px] text-[#64748B]">Provision a platform user account</p>
                </div>
              </div>
              <button onClick={closeModal} className="text-[#64748B] hover:text-[#14213D] p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-[#F8FAFC] rounded-lg border border-[#DCE4EF] text-xs space-y-1">
              <div>
                <span className="text-[#64748B]">Applicant: </span>
                <span className="font-semibold text-[#14213D]">{selectedRequest.fullName}</span>
              </div>
              <div>
                <span className="text-[#64748B]">Work Email: </span>
                <span className="font-mono text-[#14213D]">{selectedRequest.email}</span>
              </div>
              <div>
                <span className="text-[#64748B]">Applied Position: </span>
                <span className="font-medium text-[#14213D]">{selectedRequest.position}</span>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase font-mono text-[#64748B] mb-1">
                  Assigned Platform Role
                </label>
                <select
                  value={assignedRole}
                  onChange={(e) => setAssignedRole(e.target.value)}
                  className="w-full bg-white border border-[#DCE4EF] focus:border-[#14213D] rounded-lg p-2 text-xs text-[#14213D] outline-none"
                >
                  {WHITELIST_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                  {isSuperAdmin && (
                    <>
                      <option value="PLATFORM_ADMIN">PLATFORM_ADMIN (Root Privileges)</option>
                      <option value="SUPER_ADMIN">SUPER_ADMIN (Executive Clearance)</option>
                    </>
                  )}
                </select>
              </div>

              {assignedRole === 'FIRM_USER' && (
                <div>
                  <label className="block text-[11px] font-semibold uppercase font-mono text-[#64748B] mb-1">
                    Assign Law Firm ID (Optional)
                  </label>
                  <input
                    type="text"
                    value={approvalFirmId}
                    onChange={(e) => setApprovalFirmId(e.target.value)}
                    placeholder="Enter Firm MongoDB ObjectId..."
                    className="w-full bg-white border border-[#DCE4EF] rounded-lg p-2 text-xs text-[#14213D] outline-none font-mono"
                  />
                </div>
              )}

              {assignedRole === 'CANDIDATE' && (
                <div>
                  <label className="block text-[11px] font-semibold uppercase font-mono text-[#64748B] mb-1">
                    Assign Candidate Reference (Optional)
                  </label>
                  <input
                    type="text"
                    value={approvalCandidateId}
                    onChange={(e) => setApprovalCandidateId(e.target.value)}
                    placeholder="e.g. REF-7718"
                    className="w-full bg-white border border-[#DCE4EF] rounded-lg p-2 text-xs text-[#14213D] outline-none font-mono"
                  />
                </div>
              )}

              <div>
                <label className="block text-[11px] font-semibold uppercase font-mono text-[#64748B] mb-1">
                  Internal Governance Note (Optional)
                </label>
                <input
                  type="text"
                  value={approvalNote}
                  onChange={(e) => setApprovalNote(e.target.value)}
                  placeholder="e.g. Identity verified via firm partner directory."
                  className="w-full bg-white border border-[#DCE4EF] rounded-lg p-2 text-xs text-[#14213D] outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE4EF]">
              <button
                onClick={closeModal}
                disabled={submittingApproval}
                className="px-3.5 py-2 rounded-lg bg-white border border-[#DCE4EF] text-xs font-medium text-[#64748B] hover:text-[#14213D]"
              >
                Cancel
              </button>
              <button
                onClick={handleApprove}
                disabled={submittingApproval}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs disabled:opacity-50"
              >
                {submittingApproval ? 'Provisioning...' : 'Approve & Provision Account'}
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedRequest && modalMode === 'reject' && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-[#DCE4EF] p-6 max-w-lg w-full shadow-lg space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#DCE4EF]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-red-50 text-red-700 flex items-center justify-center">
                  <UserX className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-sm text-[#14213D]">Reject Access Request</h3>
                  <p className="text-[11px] text-[#64748B]">Provide an audited explanation for rejection</p>
                </div>
              </div>
              <button onClick={closeModal} className="text-[#64748B] hover:text-[#14213D] p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-[#F8FAFC] rounded-lg border border-[#DCE4EF] text-xs space-y-1">
              <div>
                <span className="text-[#64748B]">Applicant: </span>
                <span className="font-semibold text-[#14213D]">{selectedRequest.fullName}</span>
              </div>
              <div>
                <span className="text-[#64748B]">Email: </span>
                <span className="font-mono text-[#14213D]">{selectedRequest.email}</span>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase font-mono text-[#64748B] mb-1">
                Rejection Reason (Required, 10–300 chars)
              </label>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                rows={3}
                placeholder="State the compliance or policy reason for rejecting this application..."
                className="w-full bg-white border border-[#DCE4EF] focus:border-red-400 rounded-lg p-2 text-xs text-[#14213D] outline-none"
              />
              <span className="text-[10px] text-[#64748B] font-mono mt-0.5 block">
                {rejectionReason.length} / 300 characters
              </span>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE4EF]">
              <button
                onClick={closeModal}
                disabled={submittingRejection}
                className="px-3.5 py-2 rounded-lg bg-white border border-[#DCE4EF] text-xs font-medium text-[#64748B] hover:text-[#14213D]"
              >
                Cancel
              </button>
              <button
                onClick={handleReject}
                disabled={submittingRejection || rejectionReason.trim().length < 10}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold shadow-xs disabled:opacity-50"
              >
                {submittingRejection ? 'Rejecting...' : 'Reject Request'}
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedRequest && modalMode === 'details' && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-[#DCE4EF] p-6 max-w-lg w-full shadow-lg space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#DCE4EF]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-slate-100 text-[#14213D] flex items-center justify-center">
                  <Shield className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-sm text-[#14213D]">Application Record</h3>
                  <p className="text-[11px] text-[#64748B]">Audited access request details</p>
                </div>
              </div>
              <button onClick={closeModal} className="text-[#64748B] hover:text-[#14213D] p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between py-1 border-b border-[#DCE4EF]/60">
                <span className="text-[#64748B]">Full Name:</span>
                <span className="font-semibold text-[#14213D]">{selectedRequest.fullName}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#DCE4EF]/60">
                <span className="text-[#64748B]">Email Address:</span>
                <span className="font-mono text-[#14213D]">{selectedRequest.email}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#DCE4EF]/60">
                <span className="text-[#64748B]">Contact Phone:</span>
                <span className="font-mono text-[#14213D]">{selectedRequest.phone}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#DCE4EF]/60">
                <span className="text-[#64748B]">Applied Position:</span>
                <span className="font-medium text-[#14213D]">{selectedRequest.position}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#DCE4EF]/60">
                <span className="text-[#64748B]">Requested Role:</span>
                <span className="font-mono text-[#14213D]">{selectedRequest.requestedRole}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-[#DCE4EF]/60">
                <span className="text-[#64748B]">Status:</span>
                <span className="font-mono font-semibold">{selectedRequest.status}</span>
              </div>
              {selectedRequest.reviewedBy && (
                <div className="flex justify-between py-1 border-b border-[#DCE4EF]/60">
                  <span className="text-[#64748B]">Reviewed By:</span>
                  <span className="text-[#14213D]">
                    {selectedRequest.reviewedBy} ({selectedRequest.reviewedByRole || 'Admin'})
                  </span>
                </div>
              )}
              {selectedRequest.reviewedAt && (
                <div className="flex justify-between py-1 border-b border-[#DCE4EF]/60">
                  <span className="text-[#64748B]">Reviewed Date:</span>
                  <span className="font-mono text-[#14213D]">
                    {new Date(selectedRequest.reviewedAt).toLocaleString('en-GB')}
                  </span>
                </div>
              )}
              {selectedRequest.assignedRole && (
                <div className="flex justify-between py-1 border-b border-[#DCE4EF]/60">
                  <span className="text-[#64748B]">Assigned Role:</span>
                  <span className="font-mono font-semibold text-emerald-700">
                    {selectedRequest.assignedRole}
                  </span>
                </div>
              )}
              {selectedRequest.rejectionReason && (
                <div className="py-1">
                  <span className="text-[#64748B] block mb-1">Rejection Reason:</span>
                  <p className="p-2.5 rounded bg-red-50 text-red-800 text-[11px] leading-relaxed">
                    {selectedRequest.rejectionReason}
                  </p>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE4EF]">
              {selectedRequest.status === 'PENDING' && (
                <>
                  <button
                    onClick={() => openRejectModal(selectedRequest)}
                    className="px-3.5 py-2 rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold"
                  >
                    Reject
                  </button>
                  <button
                    onClick={() => openApproveModal(selectedRequest)}
                    className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs"
                  >
                    Approve
                  </button>
                </>
              )}
              <button
                onClick={closeModal}
                className="px-4 py-2 rounded-lg bg-[#14213D] text-white text-xs font-semibold shadow-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {modalMode === 'bulk-reject' && selectedIds.size > 0 && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-[#DCE4EF] p-6 max-w-lg w-full shadow-lg space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#DCE4EF]">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-red-50 text-red-700 flex items-center justify-center">
                  <UserX className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-serif font-bold text-sm text-[#14213D]">
                    Reject {selectedIds.size} Selected Request{selectedIds.size === 1 ? '' : 's'}
                  </h3>
                  <p className="text-[11px] text-[#64748B]">Provide an audited explanation for rejection</p>
                </div>
              </div>
              <button onClick={() => setModalMode('details')} className="text-[#64748B] hover:text-[#14213D] p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-semibold uppercase font-mono text-[#64748B] mb-1">
                Rejection Reason (Required, 10–300 chars)
              </label>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                rows={3}
                placeholder="State the compliance or policy reason for rejecting these applications..."
                className="w-full bg-white border border-[#DCE4EF] focus:border-red-400 rounded-lg p-2 text-xs text-[#14213D] outline-none"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE4EF]">
              <button
                onClick={() => setModalMode('details')}
                disabled={bulkProcessing}
                className="px-3.5 py-2 rounded-lg bg-white border border-[#DCE4EF] text-xs font-medium text-[#64748B] hover:text-[#14213D]"
              >
                Cancel
              </button>
              <button
                onClick={handleBulkReject}
                disabled={bulkProcessing || rejectionReason.trim().length < 10}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold shadow-xs disabled:opacity-50"
              >
                {bulkProcessing ? 'Rejecting...' : 'Confirm Bulk Rejection'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
