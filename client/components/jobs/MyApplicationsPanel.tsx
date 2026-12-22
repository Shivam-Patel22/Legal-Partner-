'use client';

import { useCallback, useEffect, useState } from 'react';
import { Calendar, Loader2, RefreshCw } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { Card, StatusBadge } from '@/components/ui/Card';

interface CandidateApplicationRow {
  _id: string;
  referenceCode: string;
  applicationStatus: string;
  createdAt: string;
  updatedAt: string;
  jobId?: { jobTitle?: string; companyName?: string; location?: string } | null;
  interviews?: Array<{
    _id: string;
    interviewDate: string;
    interviewTime: string;
    interviewType: string;
    locationOrInstructions: string;
    status: string;
  }>;
}

function toneForStatus(status: string): 'accent' | 'highlight' | 'inverse' | 'neutral' {
  if (status === 'SELECTED' || status === 'SHORTLISTED') return 'accent';
  if (status === 'INTERVIEW_SCHEDULED' || status === 'UNDER_REVIEW') return 'highlight';
  if (status === 'REJECTED') return 'inverse';
  return 'neutral';
}

export function MyApplicationsPanel() {
  const [apps, setApps] = useState<CandidateApplicationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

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
    <Card className="p-6 space-y-4 bg-[var(--lp-background)] border border-[var(--lp-border)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="lp-font-serif text-xl text-[var(--lp-inverse)]">My Job Applications</h3>
        <button
          type="button"
          onClick={() => void load()}
          className="inline-flex items-center gap-1 rounded-full border border-[var(--lp-border)] px-3 py-1 text-xs font-semibold"
        >
          <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      {error && <p className="text-xs font-medium text-red-600">{error}</p>}

      {loading ? (
        <div className="py-6 flex items-center justify-center gap-2 text-xs text-[var(--lp-muted)]">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading applications...
        </div>
      ) : apps.length === 0 ? (
        <p className="text-sm text-[var(--lp-muted)]">You have not applied to any jobs yet.</p>
      ) : (
        <div className="space-y-3">
          {apps.map((app) => (
            <div
              key={app._id}
              className="rounded-xl border border-[var(--lp-border)] p-4 space-y-2 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-[var(--lp-inverse)]">
                    {app.jobId?.jobTitle || 'Job Vacancy'}
                  </p>
                  <p className="text-[var(--lp-muted)]">
                    {app.jobId?.companyName || 'Employer'} · Ref:{' '}
                    <span className="font-mono font-semibold">{app.referenceCode}</span>
                  </p>
                </div>
                <StatusBadge tone={toneForStatus(app.applicationStatus)}>
                  {app.applicationStatus.replace(/_/g, ' ')}
                </StatusBadge>
              </div>
              {app.interviews && app.interviews.length > 0 && (
                <div className="rounded-lg bg-[var(--lp-surface)] p-2.5 space-y-1">
                  {app.interviews.map((iv) => (
                    <p key={iv._id} className="flex items-center gap-1.5 text-[11px]">
                      <Calendar className="w-3.5 h-3.5 text-[var(--lp-accent)]" />
                      <span>
                        <strong>{iv.interviewType}</strong> on {iv.interviewDate} at {iv.interviewTime} —{' '}
                        {iv.locationOrInstructions} ({iv.status})
                      </span>
                    </p>
                  ))}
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
          ))}
        </div>
      )}
    </Card>
  );
}
