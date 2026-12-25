'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  RefreshCw,
  Search,
  ShieldAlert,
  X,
  XCircle,
} from 'lucide-react';
import { apiClient, getApiBaseUrl } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Card, StatusBadge } from '@/components/ui/Card';

interface ConsultantApplication {
  _id: string;
  userId: string;
  name: string;
  email: string;
  phone: string;
  expertise: string[];
  yearsOfExperience: number;
  bio: string;
  hourlyRate: number;
  currency: string;
  status: 'pending' | 'approved' | 'rejected' | 'suspended';
  rejectionReason?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
  documentId?: {
    _id: string;
    fileName: string;
    mimeType: string;
    sizeBytes: number;
  };
}

interface AdminConsultantBooking {
  _id: string;
  bookingCode: string;
  date: string;
  startTime: string;
  durationMinutes: number;
  totalAmount: number;
  commissionAmount: number;
  consultantAmount: number;
  currency: string;
  status: string;
  razorpayPaymentId?: string;
  payoutStatus: 'pending' | 'paid';
  consultantId?: { name?: string; email?: string };
  customerId?: { fullName?: string; email?: string };
}

interface AdminBookingsSummary {
  totalGross: number;
  totalCommission: number;
  totalConsultantNet: number;
  payoutsDue: number;
  payoutsPaid: number;
}

function statusTone(status: ConsultantApplication['status']): 'accent' | 'highlight' | 'neutral' {
  if (status === 'approved') return 'accent';
  if (status === 'pending') return 'neutral';
  return 'highlight';
}

export function AdminConsultantsSection({
  onNotify,
}: {
  onNotify: (type: 'success' | 'error', text: string) => void;
}) {
  const [subTab, setSubTab] = useState<'applications' | 'bookings'>('applications');
  const [applications, setApplications] = useState<ConsultantApplication[]>([]);
  const [adminBookings, setAdminBookings] = useState<AdminConsultantBooking[]>([]);
  const [bookingSummary, setBookingSummary] = useState<AdminBookingsSummary | null>(null);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);

  const [rejectTarget, setRejectTarget] = useState<ConsultantApplication | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadApplications = useCallback(async (status = statusFilter, q = search) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (status !== 'ALL') params.set('status', status);
      if (q.trim()) params.set('search', q.trim());
      const qs = params.toString() ? `?${params.toString()}` : '';
      const [appRes, bkRes] = await Promise.all([
        apiClient<ConsultantApplication[]>(`/consultants/admin/applications${qs}`),
        apiClient<{ summary: AdminBookingsSummary; bookings: AdminConsultantBooking[] }>('/consultants/admin/bookings'),
      ]);
      if (appRes.success && Array.isArray(appRes.data)) {
        setApplications(appRes.data);
      }
      if (bkRes.success && bkRes.data) {
        setAdminBookings(bkRes.data.bookings || []);
        setBookingSummary(bkRes.data.summary || null);
      }
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    void loadApplications();
  }, [loadApplications]);

  const handleStatusChange = async (
    app: ConsultantApplication,
    status: 'approved' | 'rejected' | 'suspended',
    reason?: string
  ) => {
    setSubmitting(true);
    try {
      const res = await apiClient<ConsultantApplication>(`/consultants/admin/applications/${app._id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          ...(reason ? { rejectionReason: reason } : {}),
        }),
      });
      if (!res.success) {
        onNotify('error', res.error?.message || 'Failed to update consultant status.');
        return;
      }
      onNotify('success', `${app.name} marked as ${status.toUpperCase()}.`);
      setRejectTarget(null);
      setRejectReason('');
      void loadApplications();
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkPayoutPaid = async (booking: AdminConsultantBooking) => {
    setSubmitting(true);
    try {
      const res = await apiClient(`/consultants/admin/bookings/${booking._id}/payout`, {
        method: 'PATCH',
        body: JSON.stringify({}),
      });
      if (!res.success) {
        onNotify('error', res.error?.message || 'Failed to mark payout as paid.');
        return;
      }
      onNotify('success', `Payout marked as PAID for ${booking.bookingCode}.`);
      void loadApplications();
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadDocument = async (app: ConsultantApplication) => {
    if (!app.documentId?._id) {
      onNotify('error', 'No verification document attached.');
      return;
    }
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('lp_token') : null;
      const res = await fetch(`${getApiBaseUrl()}/documents/${app.documentId._id}/download`, {
        credentials: 'include',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) {
        onNotify('error', 'Unable to download verification document.');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = app.documentId.fileName || 'consultant-document';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      onNotify('error', 'Document download failed.');
    }
  };

  return (
    <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Consultants</h1>
          <p className="text-xs text-[var(--lp-muted)]">
            Review independent Legal Consultant applications, verify private ID/qualification documents, and manage approvals.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={subTab === 'applications' ? 'primary' : 'outline'}
            onClick={() => setSubTab('applications')}
          >
            Applications ({applications.length})
          </Button>
          <Button
            variant={subTab === 'bookings' ? 'primary' : 'outline'}
            onClick={() => setSubTab('bookings')}
          >
            Bookings &amp; Payouts ({adminBookings.length})
          </Button>
          <Button variant="outline" onClick={() => void loadApplications()} disabled={loading}>
            <RefreshCw className={`w-3.5 h-3.5 mr-1.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {subTab === 'bookings' ? (
        <div className="space-y-4">
          {bookingSummary && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl border border-[var(--lp-border)]">
                <span className="text-[var(--lp-muted)]">Gross Bookings</span>
                <p className="lp-font-serif text-xl text-[var(--lp-inverse)] mt-0.5">
                  INR {bookingSummary.totalGross.toLocaleString()}
                </p>
              </div>
              <div className="p-3 rounded-xl border border-[var(--lp-border)]">
                <span className="text-[var(--lp-muted)]">Commission Earned (20%)</span>
                <p className="lp-font-serif text-xl text-[var(--lp-accent)] mt-0.5">
                  INR {bookingSummary.totalCommission.toLocaleString()}
                </p>
              </div>
              <div className="p-3 rounded-xl border border-[var(--lp-border)]">
                <span className="text-[var(--lp-muted)]">Payouts Due (80%)</span>
                <p className="lp-font-serif text-xl text-[var(--lp-inverse)] mt-0.5">
                  INR {bookingSummary.payoutsDue.toLocaleString()}
                </p>
              </div>
              <div className="p-3 rounded-xl border border-[var(--lp-border)]">
                <span className="text-[var(--lp-muted)]">Payouts Paid</span>
                <p className="lp-font-serif text-xl text-[var(--lp-inverse)] mt-0.5">
                  INR {bookingSummary.payoutsPaid.toLocaleString()}
                </p>
              </div>
            </div>
          )}

          {adminBookings.length === 0 ? (
            <p className="text-xs text-[var(--lp-muted)]">No consultant bookings yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--lp-border)] text-[var(--lp-muted)]">
                    <th className="py-2 px-3">Booking</th>
                    <th className="py-2 px-3">Consultant</th>
                    <th className="py-2 px-3">Customer</th>
                    <th className="py-2 px-3">Total / Comm / Net</th>
                    <th className="py-2 px-3">Payment ID</th>
                    <th className="py-2 px-3">Status</th>
                    <th className="py-2 px-3">Payout</th>
                    <th className="py-2 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {adminBookings.map((b) => (
                    <tr key={b._id} className="border-b border-[var(--lp-border)]/60">
                      <td className="py-2.5 px-3">
                        <p className="font-bold text-[var(--lp-inverse)]">{b.bookingCode}</p>
                        <p className="text-[var(--lp-muted)]">{b.date} {b.startTime}</p>
                      </td>
                      <td className="py-2.5 px-3">{b.consultantId?.name || '—'}</td>
                      <td className="py-2.5 px-3">{b.customerId?.fullName || b.customerId?.email || '—'}</td>
                      <td className="py-2.5 px-3">
                        {b.currency} {b.totalAmount.toLocaleString()} / {b.commissionAmount.toLocaleString()} /{' '}
                        <strong>{b.consultantAmount.toLocaleString()}</strong>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px]">{b.razorpayPaymentId || '—'}</td>
                      <td className="py-2.5 px-3">
                        <StatusBadge tone={b.status === 'confirmed' || b.status === 'completed' ? 'accent' : 'highlight'}>
                          {b.status.toUpperCase()}
                        </StatusBadge>
                      </td>
                      <td className="py-2.5 px-3">
                        <StatusBadge tone={b.payoutStatus === 'paid' ? 'accent' : 'neutral'}>
                          {b.payoutStatus.toUpperCase()}
                        </StatusBadge>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        {['confirmed', 'completed'].includes(b.status) && b.payoutStatus !== 'paid' && (
                          <Button variant="compact" disabled={submitting} onClick={() => void handleMarkPayoutPaid(b)}>
                            Mark Payout Paid
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
      <>
      <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_180px] gap-2">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--lp-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search consultants by name, email, or expertise..."
            className="lp-input !pl-9 w-full"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="lp-input w-full"
        >
          <option value="ALL">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="suspended">Suspended</option>
        </select>
      </div>

      {loading && applications.length === 0 ? (
        <p className="text-xs text-[var(--lp-muted)]">Loading consultant applications...</p>
      ) : applications.length === 0 ? (
        <p className="text-xs text-[var(--lp-muted)]">No consultant applications found.</p>
      ) : (
        <div className="space-y-3">
          {applications.map((app) => (
            <div
              key={app._id}
              className="p-4 rounded-xl border border-[var(--lp-border)] space-y-3 text-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold text-sm text-[var(--lp-inverse)]">{app.name}</p>
                    <StatusBadge tone={statusTone(app.status)}>{app.status.toUpperCase()}</StatusBadge>
                  </div>
                  <p className="text-[var(--lp-muted)]">
                    {app.email} &middot; {app.phone} &middot; {app.yearsOfExperience} yrs exp &middot;{' '}
                    <strong className="text-[var(--lp-inverse)]">
                      {app.currency} {app.hourlyRate.toLocaleString()}/hr
                    </strong>
                  </p>
                  <p className="text-[var(--lp-text)]">
                    <span className="font-semibold">Expertise:</span> {app.expertise.join(', ')}
                  </p>
                  <p className="text-[var(--lp-muted)] line-clamp-2">{app.bio}</p>
                  {app.rejectionReason && (
                    <p className="text-red-700 font-medium">Reason: {app.rejectionReason}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {app.documentId && (
                    <Button variant="outline" onClick={() => void handleDownloadDocument(app)}>
                      <Download className="w-3.5 h-3.5 mr-1" />
                      View Doc ({Math.round(app.documentId.sizeBytes / 1024)} KB)
                    </Button>
                  )}
                  {app.status !== 'approved' && (
                    <Button
                      variant="primary"
                      disabled={submitting}
                      onClick={() => void handleStatusChange(app, 'approved')}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Approve
                    </Button>
                  )}
                  {app.status !== 'rejected' && (
                    <Button
                      variant="destructive"
                      disabled={submitting}
                      onClick={() => {
                        setRejectTarget(app);
                        setRejectReason('');
                      }}
                    >
                      <XCircle className="w-3.5 h-3.5 mr-1" /> Reject
                    </Button>
                  )}
                  {app.status === 'approved' && (
                    <Button
                      variant="outline"
                      disabled={submitting}
                      onClick={() => void handleStatusChange(app, 'suspended', 'Suspended by Platform Admin')}
                    >
                      <ShieldAlert className="w-3.5 h-3.5 mr-1" /> Suspend
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      </>
      )}

      {rejectTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-[var(--lp-background)] border border-[var(--lp-border)] rounded-2xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="lp-font-serif text-xl text-[var(--lp-inverse)]">Reject Consultant Application</h2>
                <p className="text-xs text-[var(--lp-muted)]">{rejectTarget.name} &middot; {rejectTarget.email}</p>
              </div>
              <button type="button" onClick={() => setRejectTarget(null)} className="p-1 text-[var(--lp-muted)]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold">Rejection Reason *</label>
              <textarea
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Explain why the application was rejected (sent to applicant by email)..."
                className="lp-input w-full"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setRejectTarget(null)}>Cancel</Button>
              <Button
                variant="destructive"
                disabled={submitting || rejectReason.trim().length < 3}
                onClick={() => void handleStatusChange(rejectTarget, 'rejected', rejectReason.trim())}
              >
                {submitting ? 'Submitting...' : 'Confirm Rejection'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
