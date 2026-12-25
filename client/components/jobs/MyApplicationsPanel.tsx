'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Briefcase,
  Building2,
  Calendar,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Loader2,
  RefreshCw,
  Search,
} from 'lucide-react';
import { apiClient } from '@/lib/api';
import { Card, StatusBadge } from '@/components/ui/Card';

interface CandidateInterview {
  _id: string;
  interviewDate: string;
  interviewTime: string;
  interviewType: string;
  locationOrInstructions: string;
  status: string;
}

interface CandidateApplicationRow {
  _id: string;
  referenceCode: string;
  applicationStatus: string;
  coverLetter?: string;
  resumeUrl?: string;
  portfolioUrl?: string;
  screeningAnswers?: Array<{ question: string; answer: string }>;
  createdAt: string;
  updatedAt: string;
  jobId?: {
    jobTitle?: string;
    jobCategory?: string;
    companyName?: string;
    companyLogoUrl?: string;
    location?: string;
    employmentType?: string;
    workMode?: string;
    description?: string;
    minSalary?: number;
    maxSalary?: number;
    salaryPeriod?: string;
  } | null;
  interviews?: CandidateInterview[];
}

function toneForStatus(status: string): 'accent' | 'highlight' | 'inverse' | 'neutral' {
  if (status === 'SELECTED' || status === 'SHORTLISTED') return 'accent';
  if (status === 'INTERVIEW_SCHEDULED' || status === 'UNDER_REVIEW') return 'highlight';
  if (status === 'REJECTED') return 'inverse';
  return 'neutral';
}

function formatEnumLabel(val?: string) {
  if (!val) return '';
  return val
    .toLowerCase()
    .split('_')
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(' ');
}

function formatDate(val?: string) {
  if (!val) return '—';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function MyApplicationsPanel() {
  const [apps, setApps] = useState<CandidateApplicationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient<CandidateApplicationRow[]>('/jobs/applications/my');
      if (res.success && Array.isArray(res.data)) {
        setApps(res.data);
      } else {
        setError(res.error?.message || 'Unable to load applications.');
      }
    } catch {
      setError('Unable to connect to the server to load your applications.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const stats = useMemo(
    () => ({
      total: apps.length,
      underReview: apps.filter((a) => a.applicationStatus === 'UNDER_REVIEW').length,
      shortlisted: apps.filter((a) => a.applicationStatus === 'SHORTLISTED').length,
      interviews: apps.filter((a) => a.applicationStatus === 'INTERVIEW_SCHEDULED').length,
      selected: apps.filter((a) => a.applicationStatus === 'SELECTED').length,
      rejected: apps.filter((a) => a.applicationStatus === 'REJECTED').length,
    }),
    [apps]
  );

  const filteredApps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return apps.filter((app) => {
      if (statusFilter && app.applicationStatus !== statusFilter) return false;
      if (q) {
        const title = (app.jobId?.jobTitle || '').toLowerCase();
        const company = (app.jobId?.companyName || '').toLowerCase();
        const ref = (app.referenceCode || '').toLowerCase();
        if (!title.includes(q) && !company.includes(q) && !ref.includes(q)) return false;
      }
      return true;
    });
  }, [apps, search, statusFilter]);

  const handleWithdraw = async (id: string) => {
    if (!window.confirm('Withdraw this job application?')) return;
    const res = await apiClient(`/jobs/applications/${id}/withdraw`, { method: 'PATCH' });
    if (res.success) {
      await load();
    } else {
      setError(res.error?.message || 'Unable to withdraw application.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">My Applications</h2>
          <p className="text-xs text-[var(--lp-muted)]">
            Track your job applications, interview schedules and recruitment status.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--lp-border)] px-3.5 py-1.5 text-xs font-semibold text-[var(--lp-inverse)] hover:bg-[var(--lp-surface)] disabled:opacity-60"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Real Summary Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Total Applications', value: stats.total },
          { label: 'Under Review', value: stats.underReview },
          { label: 'Shortlisted', value: stats.shortlisted },
          { label: 'Interviews Scheduled', value: stats.interviews },
          { label: 'Selected', value: stats.selected },
          { label: 'Rejected', value: stats.rejected },
        ].map((item) => (
          <Card key={item.label} className="p-4 bg-[var(--lp-background)] border border-[var(--lp-border)]">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--lp-muted)]">
              {item.label}
            </p>
            <p className="text-xl font-bold text-[var(--lp-inverse)] mt-1">{item.value}</p>
          </Card>
        ))}
      </div>

      <Card className="p-6 space-y-4 bg-[var(--lp-background)] border border-[var(--lp-border)]">
        {/* Search & Status Filter */}
        {apps.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="relative sm:col-span-2">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--lp-muted)]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by job title, company, or reference..."
                className="lp-input !h-9 !pl-8 !py-0 w-full text-xs"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="lp-input !h-9 !py-0 text-xs"
            >
              <option value="">All Statuses</option>
              <option value="APPLIED">Applied</option>
              <option value="UNDER_REVIEW">Under Review</option>
              <option value="SHORTLISTED">Shortlisted</option>
              <option value="INTERVIEW_SCHEDULED">Interview Scheduled</option>
              <option value="SELECTED">Selected</option>
              <option value="REJECTED">Rejected</option>
              <option value="WITHDRAWN">Withdrawn</option>
            </select>
          </div>
        )}

        {error && <p className="text-xs font-medium text-red-600">{error}</p>}

        {loading ? (
          <div className="py-8 flex items-center justify-center gap-2 text-xs text-[var(--lp-muted)]">
            <Loader2 className="w-4 h-4 animate-spin" /> Loading applications...
          </div>
        ) : apps.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <Briefcase className="w-8 h-8 mx-auto text-[var(--lp-accent)]" />
            <p className="text-sm font-medium text-[var(--lp-inverse)]">
              You have not applied for any jobs yet.
            </p>
            <Link
              href="/jobs"
              className="inline-flex items-center justify-center rounded-full bg-[#080808] text-white px-5 py-2 text-xs font-semibold"
            >
              Browse Jobs
            </Link>
          </div>
        ) : filteredApps.length === 0 ? (
          <p className="text-sm text-[var(--lp-muted)] py-6 text-center">
            No applications match the selected search or status filter.
          </p>
        ) : (
          <div className="space-y-3">
            {filteredApps.map((app) => {
              const isExpanded = expandedId === app._id;
              return (
                <div
                  key={app._id}
                  className="rounded-xl border border-[var(--lp-border)] p-4 space-y-3 text-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface)] flex items-center justify-center shrink-0 overflow-hidden">
                        {app.jobId?.companyLogoUrl ? (
                          <img
                            src={app.jobId.companyLogoUrl}
                            alt={app.jobId.companyName || 'Company'}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Building2 className="w-4 h-4 text-[var(--lp-accent)]" />
                        )}
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-sm font-bold text-[var(--lp-inverse)] truncate">
                          {app.jobId?.jobTitle || 'Job Vacancy'}
                        </p>
                        <p className="text-[var(--lp-muted)]">
                          {app.jobId?.companyName || 'Employer'}
                          {app.jobId?.location ? ` · ${app.jobId.location}` : ''}
                          {app.jobId?.employmentType
                            ? ` · ${formatEnumLabel(app.jobId.employmentType)}`
                            : ''}
                        </p>
                        <p className="text-[11px] text-[var(--lp-muted)]">
                          Ref: <span className="font-mono font-semibold">{app.referenceCode}</span> ·
                          Applied: {formatDate(app.createdAt)} · Updated: {formatDate(app.updatedAt)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge tone={toneForStatus(app.applicationStatus)}>
                        {formatEnumLabel(app.applicationStatus)}
                      </StatusBadge>
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : app._id)}
                        className="inline-flex items-center gap-1 rounded-full border border-[var(--lp-border)] px-3 py-1 font-semibold text-[var(--lp-inverse)]"
                      >
                        {isExpanded ? (
                          <>
                            Hide Details <ChevronUp className="w-3.5 h-3.5" />
                          </>
                        ) : (
                          <>
                            View Details <ChevronDown className="w-3.5 h-3.5" />
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Scheduled Interviews Summary */}
                  {app.interviews && app.interviews.length > 0 && (
                    <div className="rounded-lg bg-[var(--lp-surface)] border border-[var(--lp-border)] p-3 space-y-1.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--lp-muted)]">
                        Interview Details
                      </p>
                      {app.interviews.map((iv) => (
                        <p key={iv._id} className="flex items-start gap-1.5 text-xs">
                          <Calendar className="w-3.5 h-3.5 text-[var(--lp-accent)] shrink-0 mt-0.5" />
                          <span>
                            <strong>{formatEnumLabel(iv.interviewType)}</strong> ·{' '}
                            {iv.interviewDate} at {iv.interviewTime} — {iv.locationOrInstructions}{' '}
                            <span className="font-semibold">({formatEnumLabel(iv.status)})</span>
                          </span>
                        </p>
                      ))}
                    </div>
                  )}

                  {/* Expanded Details */}
                  {isExpanded && (
                    <div className="rounded-lg border border-[var(--lp-border)] bg-[var(--lp-surface)]/50 p-4 space-y-3">
                      {app.jobId?.description && (
                        <div className="space-y-1">
                          <p className="font-bold text-[var(--lp-inverse)]">Job Overview</p>
                          <p className="text-[var(--lp-muted)] whitespace-pre-line leading-relaxed">
                            {app.jobId.description}
                          </p>
                        </div>
                      )}

                      {app.coverLetter && (
                        <div className="space-y-1">
                          <p className="font-bold text-[var(--lp-inverse)]">Your Cover Letter</p>
                          <p className="text-[var(--lp-muted)] whitespace-pre-line">
                            {app.coverLetter}
                          </p>
                        </div>
                      )}

                      {(app.resumeUrl || app.portfolioUrl) && (
                        <div className="flex flex-wrap gap-3">
                          {app.resumeUrl && (
                            <a
                              href={app.resumeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-semibold text-[var(--lp-accent)] hover:underline"
                            >
                              Submitted Resume <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                          {app.portfolioUrl && (
                            <a
                              href={app.portfolioUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-semibold text-[var(--lp-accent)] hover:underline"
                            >
                              Portfolio / Profile <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      )}

                      {app.screeningAnswers && app.screeningAnswers.length > 0 && (
                        <div className="space-y-1.5 pt-2 border-t border-[var(--lp-border)]">
                          <p className="font-bold text-[var(--lp-inverse)]">
                            Screening Questions &amp; Answers
                          </p>
                          {app.screeningAnswers.map((qa, idx) => (
                            <div key={idx} className="space-y-0.5">
                              <p className="font-semibold text-[var(--lp-inverse)]">
                                Question {idx + 1}: {qa.question}
                              </p>
                              <p className="text-[var(--lp-muted)]">Answer: {qa.answer}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {!['SELECTED', 'REJECTED', 'WITHDRAWN'].includes(app.applicationStatus) && (
                    <button
                      type="button"
                      onClick={() => void handleWithdraw(app._id)}
                      className="text-[11px] font-semibold text-red-600 hover:underline"
                    >
                      Withdraw Application
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
