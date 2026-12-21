'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { RefreshCw, Search, X } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { Card, StatusBadge } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export interface ContactEnquiryItem {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  status: 'NEW' | 'IN_PROGRESS' | 'RESOLVED' | 'ARCHIVED';
  createdAt: string;
}

interface Props {
  showToast: (type: 'success' | 'error', text: string) => void;
  onNewCountChange?: (count: number) => void;
}

const STATUS_LABELS: Record<ContactEnquiryItem['status'], string> = {
  NEW: 'New',
  IN_PROGRESS: 'In Review',
  RESOLVED: 'Resolved',
  ARCHIVED: 'Archived',
};

const PAGE_SIZE = 10;

function parseEnquirySubject(rawSubject: string): { enquiryType: string; subject: string } {
  const match = rawSubject.match(/^\[([^\]]+)\]\s*(.*)$/);
  if (match) {
    return {
      enquiryType: match[1].trim() || 'General Enquiry',
      subject: match[2].trim() || rawSubject,
    };
  }
  return { enquiryType: 'General Enquiry', subject: rawSubject };
}

export function ContactInquiriesSection({ showToast, onNewCountChange }: Props) {
  const [enquiries, setEnquiries] = useState<ContactEnquiryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ContactEnquiryItem['status']>('ALL');
  const [page, setPage] = useState(1);
  const [selectedEnquiry, setSelectedEnquiry] = useState<ContactEnquiryItem | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadEnquiries = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient<ContactEnquiryItem[]>('/cms-admin/enquiries');
      if (res.success && Array.isArray(res.data)) {
        setEnquiries(res.data);
        onNewCountChange?.(res.data.filter((item) => item.status === 'NEW').length);
      } else {
        setError(res.error?.message || 'Unable to load contact inquiries.');
      }
    } catch {
      setError('Unable to reach the server to load contact inquiries.');
    } finally {
      setLoading(false);
    }
  }, [onNewCountChange]);

  useEffect(() => {
    loadEnquiries();
  }, [loadEnquiries]);

  const filteredEnquiries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enquiries.filter((item) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (!q) return true;
      const { enquiryType, subject } = parseEnquirySubject(item.subject);
      return (
        item.name.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        (item.phone || '').toLowerCase().includes(q) ||
        enquiryType.toLowerCase().includes(q) ||
        subject.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q)
      );
    });
  }, [enquiries, searchQuery, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredEnquiries.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginatedEnquiries = filteredEnquiries.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const handleStatusUpdate = async (id: string, nextStatus: ContactEnquiryItem['status']) => {
    if (updatingId) return;
    setUpdatingId(id);
    try {
      const res = await apiClient<ContactEnquiryItem>(`/cms-admin/enquiries/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.success && res.data) {
        const updatedList = enquiries.map((item) =>
          item._id === id ? { ...item, status: res.data!.status } : item
        );
        setEnquiries(updatedList);
        onNewCountChange?.(updatedList.filter((item) => item.status === 'NEW').length);
        setSelectedEnquiry((prev) => (prev && prev._id === id ? { ...prev, status: res.data!.status } : prev));
        showToast('success', `Enquiry marked as ${STATUS_LABELS[nextStatus]}.`);
      } else {
        showToast('error', res.error?.message || 'Failed to update enquiry status.');
      }
    } catch {
      showToast('error', 'Failed to update enquiry status.');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <Card className="p-6 space-y-4 bg-[var(--lp-background)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Contact Inquiries</h1>
          <p className="text-xs text-[var(--lp-muted)]">
            Review inquiries submitted through the public Contact Us form.
          </p>
        </div>
        <Button variant="compact" onClick={loadEnquiries} disabled={loading}>
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          {loading ? 'Refreshing...' : 'Refresh'}
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_190px] gap-3 items-center w-full">
        <div className="relative w-full min-w-0">
          <Search className="w-4 h-4 text-[var(--lp-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
          <input
            type="text"
            autoComplete="off"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name, email, subject, or message..."
            className="lp-input !h-10 !py-0 !pl-10 !pr-3 w-full min-w-0 leading-normal box-border"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as 'ALL' | ContactEnquiryItem['status']);
            setPage(1);
          }}
          className="lp-input !h-10 !py-0 !px-3 w-full leading-normal box-border"
        >
          <option value="ALL">All Statuses</option>
          <option value="NEW">New</option>
          <option value="IN_PROGRESS">In Review</option>
          <option value="RESOLVED">Resolved</option>
          <option value="ARCHIVED">Archived</option>
        </select>
      </div>

      {error ? (
        <div className="p-4 rounded-xl border border-red-200 bg-red-50 text-xs font-medium text-red-700">
          {error}
        </div>
      ) : loading && enquiries.length === 0 ? (
        <p className="text-xs text-[var(--lp-muted)] py-6">Loading contact inquiries...</p>
      ) : filteredEnquiries.length === 0 ? (
        <p className="text-xs text-[var(--lp-muted)] py-6">
          {enquiries.length === 0
            ? 'No contact inquiries submitted yet.'
            : 'No contact inquiries match your current search or filter.'}
        </p>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--lp-border)] text-[var(--lp-muted)]">
                  <th className="py-2.5 px-3">Full Name</th>
                  <th className="py-2.5 px-3">Work Email</th>
                  <th className="py-2.5 px-3">Phone</th>
                  <th className="py-2.5 px-3">Enquiry Type</th>
                  <th className="py-2.5 px-3">Subject</th>
                  <th className="py-2.5 px-3">Message</th>
                  <th className="py-2.5 px-3">Submitted</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {paginatedEnquiries.map((enq) => {
                  const { enquiryType, subject } = parseEnquirySubject(enq.subject);
                  return (
                    <tr
                      key={enq._id}
                      onClick={() => setSelectedEnquiry(enq)}
                      className="border-b border-[var(--lp-border)]/60 hover:bg-[var(--lp-surface)]/60 cursor-pointer"
                    >
                      <td className="py-3 px-3 font-semibold text-[var(--lp-inverse)] whitespace-nowrap">
                        {enq.name}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">{enq.email}</td>
                      <td className="py-3 px-3 whitespace-nowrap text-[var(--lp-muted)]">
                        {enq.phone || '—'}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">{enquiryType}</td>
                      <td className="py-3 px-3 max-w-[180px] truncate font-medium text-[var(--lp-inverse)]">
                        {subject}
                      </td>
                      <td className="py-3 px-3 max-w-[220px] truncate text-[var(--lp-muted)]">
                        {enq.message}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap text-[var(--lp-muted)]">
                        {new Date(enq.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <StatusBadge
                          tone={
                            enq.status === 'RESOLVED'
                              ? 'accent'
                              : enq.status === 'NEW'
                                ? 'highlight'
                                : 'neutral'
                          }
                        >
                          {STATUS_LABELS[enq.status]}
                        </StatusBadge>
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <Button
                          variant="compact"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedEnquiry(enq);
                          }}
                        >
                          View
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2 text-xs text-[var(--lp-muted)]">
              <span>
                Showing {(currentPage - 1) * PAGE_SIZE + 1}–
                {Math.min(currentPage * PAGE_SIZE, filteredEnquiries.length)} of {filteredEnquiries.length}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="compact"
                  disabled={currentPage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <span>
                  Page {currentPage} of {totalPages}
                </span>
                <Button
                  variant="compact"
                  disabled={currentPage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {selectedEnquiry && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Contact Inquiry Details"
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
        >
          <Card className="w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 space-y-4 bg-[var(--lp-background)]">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--lp-muted)]">
                  {parseEnquirySubject(selectedEnquiry.subject).enquiryType}
                </p>
                <h2 className="lp-font-serif text-xl text-[var(--lp-inverse)]">
                  {parseEnquirySubject(selectedEnquiry.subject).subject}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedEnquiry(null)}
                aria-label="Close inquiry details"
                className="p-1.5 rounded-lg border border-[var(--lp-border)] hover:bg-[var(--lp-surface)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-[var(--lp-surface)] border border-[var(--lp-border)] text-xs">
              <div>
                <p className="text-[var(--lp-muted)]">Full Name</p>
                <p className="font-semibold text-[var(--lp-inverse)]">{selectedEnquiry.name}</p>
              </div>
              <div>
                <p className="text-[var(--lp-muted)]">Work Email</p>
                <p className="font-semibold text-[var(--lp-inverse)]">{selectedEnquiry.email}</p>
              </div>
              <div>
                <p className="text-[var(--lp-muted)]">Phone Number</p>
                <p className="font-semibold text-[var(--lp-inverse)]">{selectedEnquiry.phone || 'Not provided'}</p>
              </div>
              <div>
                <p className="text-[var(--lp-muted)]">Submission Date</p>
                <p className="font-semibold text-[var(--lp-inverse)]">
                  {new Date(selectedEnquiry.createdAt).toLocaleString()}
                </p>
              </div>
            </div>

            <div className="space-y-1.5 text-xs">
              <p className="text-[var(--lp-muted)] font-semibold uppercase tracking-wider">Message</p>
              <div className="p-4 rounded-xl border border-[var(--lp-border)] bg-[var(--lp-surface)]/40 text-sm text-[var(--lp-inverse)] whitespace-pre-wrap leading-relaxed">
                {selectedEnquiry.message}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--lp-border)]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-[var(--lp-muted)] mr-1">Update Status:</span>
                {(['NEW', 'IN_PROGRESS', 'RESOLVED'] as const).map((st) => (
                  <Button
                    key={st}
                    variant={selectedEnquiry.status === st ? 'primary' : 'compact'}
                    disabled={updatingId === selectedEnquiry._id || selectedEnquiry.status === st}
                    onClick={() => handleStatusUpdate(selectedEnquiry._id, st)}
                  >
                    {STATUS_LABELS[st]}
                  </Button>
                ))}
              </div>
              <Button variant="outline" onClick={() => setSelectedEnquiry(null)}>
                Close
              </Button>
            </div>
          </Card>
        </div>
      )}
    </Card>
  );
}
