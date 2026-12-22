'use client';

import { useCallback, useEffect, useState } from 'react';
import { Briefcase, Loader2, RefreshCw } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { Card, StatusBadge } from '@/components/ui/Card';

interface AdminJobRow {
  _id: string;
  jobTitle: string;
  companyName: string;
  jobCategory: string;
  status: string;
  reportsCount: number;
  applicationCount: number;
}

export function AdminJobsSection() {
  const [jobs, setJobs] = useState<AdminJobRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [newCategory, setNewCategory] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient<AdminJobRow[]>('/jobs/admin/listings');
      if (res.success && Array.isArray(res.data)) setJobs(res.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const setStatus = async (jobId: string, status: string) => {
    const res = await apiClient(`/jobs/admin/listings/${jobId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (res.success) {
      setMsg(`Updated job status to ${status}.`);
      await load();
    }
  };

  const addCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategory.trim()) return;
    const res = await apiClient('/jobs/admin/categories', {
      method: 'POST',
      body: JSON.stringify({ name: newCategory.trim() }),
    });
    if (res.success) {
      setNewCategory('');
      setMsg('Job category added.');
    } else {
      setMsg(res.error?.message || 'Unable to add category.');
    }
  };

  return (
    <Card className="p-6 space-y-5 bg-[var(--lp-background)] border border-[var(--lp-border)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Briefcase className="w-4 h-4 text-[var(--lp-accent)]" />
          <h2 className="lp-font-serif text-xl text-[var(--lp-inverse)]">Jobs &amp; Recruitment Moderation</h2>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="rounded-full border border-[var(--lp-border)] px-3 py-1 text-xs font-semibold inline-flex items-center gap-1"
        >
          <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      {msg && <p className="text-xs font-semibold text-[var(--lp-accent)]">{msg}</p>}

      <form onSubmit={addCategory} className="flex flex-wrap gap-2 text-xs">
        <input
          value={newCategory}
          onChange={(e) => setNewCategory(e.target.value)}
          placeholder="Add job category (e.g. Taxation)"
          className="lp-input !h-9 !py-0 max-w-xs"
        />
        <button type="submit" className="rounded-full bg-[#080808] text-white px-4 h-9 font-semibold">
          Add Category
        </button>
      </form>

      {loading ? (
        <div className="py-6 flex items-center justify-center gap-2 text-xs text-[var(--lp-muted)]">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading jobs...
        </div>
      ) : jobs.length === 0 ? (
        <p className="text-sm text-[var(--lp-muted)]">No job postings submitted yet.</p>
      ) : (
        <div className="space-y-2">
          {jobs.map((job) => (
            <div
              key={job._id}
              className="rounded-xl border border-[var(--lp-border)] p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
            >
              <div>
                <p className="font-bold text-[var(--lp-inverse)]">{job.jobTitle}</p>
                <p className="text-[var(--lp-muted)]">
                  {job.companyName} · {job.jobCategory} · {job.applicationCount} apps
                  {job.reportsCount > 0 ? ` · ${job.reportsCount} report(s)` : ''}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <StatusBadge tone={job.status === 'PUBLISHED' ? 'accent' : 'neutral'}>
                  {job.status}
                </StatusBadge>
                <button
                  type="button"
                  onClick={() => void setStatus(job._id, 'PUBLISHED')}
                  className="rounded-full border border-[var(--lp-border)] px-2.5 py-1 font-semibold"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => void setStatus(job._id, 'PAUSED')}
                  className="rounded-full border border-[var(--lp-border)] px-2.5 py-1 font-semibold"
                >
                  Pause
                </button>
                <button
                  type="button"
                  onClick={() => void setStatus(job._id, 'REJECTED')}
                  className="rounded-full border border-red-300 text-red-600 px-2.5 py-1 font-semibold"
                >
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
