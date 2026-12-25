'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Download, Loader2, Lock, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { apiClient, getApiBaseUrl } from '@/lib/api';
import { Card, StatusBadge } from '@/components/ui/Card';

interface ScreeningQuestionItem {
  text: string;
  required: boolean;
}

type RawScreeningQuestion = string | ScreeningQuestionItem;

function normalizeQuestions(raw?: RawScreeningQuestion[] | null): ScreeningQuestionItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) =>
      typeof item === 'string'
        ? { text: item.trim(), required: false }
        : { text: String(item?.text || '').trim(), required: Boolean(item?.required) }
    )
    .filter((item) => item.text.length > 0);
}

interface EmployerJob {
  _id: string;
  jobTitle: string;
  jobCategory: string;
  location: string;
  employmentType: string;
  workMode: string;
  status: string;
  applicationCount: number;
  applicationDeadline?: string;
  screeningQuestions?: RawScreeningQuestion[];
  createdAt: string;
}

interface QuotaInfo {
  planKey: string;
  planName: string;
  activeCount: number;
  maxActiveJobs: number | null;
  canPublishMore: boolean;
  canUseScreeningQuestions?: boolean;
}

interface EmployerApplication {
  _id: string;
  referenceCode: string;
  candidateName: string;
  email: string;
  qualification: string;
  experience: string;
  applicationStatus: string;
  screeningAnswers?: Array<{ question: string; answer: string }>;
  jobId?: { _id?: string; jobTitle?: string } | null;
  createdAt: string;
}

interface EmployerAnalytics {
  totalJobs: number;
  activeJobs: number;
  totalApplications: number;
  interviewsScheduled: number;
}

export function EmployerJobsPanel() {
  const [subTab, setSubTab] = useState<'listings' | 'post' | 'applications' | 'analytics'>('listings');
  const [listings, setListings] = useState<EmployerJob[]>([]);
  const [quota, setQuota] = useState<QuotaInfo | null>(null);
  const [apps, setApps] = useState<EmployerApplication[]>([]);
  const [analytics, setAnalytics] = useState<EmployerAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [limitReached, setLimitReached] = useState(false);
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [screeningQuestions, setScreeningQuestions] = useState<ScreeningQuestionItem[]>([]);

  const [form, setForm] = useState({
    jobTitle: '',
    jobCategory: 'Accounting & Finance',
    location: '',
    employmentType: 'FULL_TIME',
    workMode: 'ON_SITE',
    minSalary: '',
    maxSalary: '',
    experienceMin: '0',
    qualification: '',
    skillsText: '',
    numberOfOpenings: '1',
    description: '',
    responsibilities: '',
    applicationDeadline: '',
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [listRes, appRes, anRes] = await Promise.all([
        apiClient<{ listings: EmployerJob[]; quota: QuotaInfo }>('/jobs/employer/listings'),
        apiClient<EmployerApplication[]>('/jobs/employer/applications'),
        apiClient<EmployerAnalytics>('/jobs/employer/analytics'),
      ]);
      if (listRes.success && listRes.data) {
        setListings(listRes.data.listings || []);
        setQuota(listRes.data.quota || null);
      }
      if (appRes.success && Array.isArray(appRes.data)) setApps(appRes.data);
      if (anRes.success && anRes.data) setAnalytics(anRes.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleCreate = async (e: React.FormEvent, publishNow: boolean) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setNotice(null);
    setLimitReached(false);

    try {
      const payload = {
      jobTitle: form.jobTitle.trim(),
      jobCategory: form.jobCategory,
      location: form.location.trim(),
      employmentType: form.employmentType,
      workMode: form.workMode,
      minSalary: form.minSalary ? Number(form.minSalary) : undefined,
      maxSalary: form.maxSalary ? Number(form.maxSalary) : undefined,
      experienceMin: Number(form.experienceMin) || 0,
      qualification: form.qualification.trim(),
      requiredSkills: form.skillsText.split(',').map((s) => s.trim()).filter(Boolean),
      numberOfOpenings: Number(form.numberOfOpenings) || 1,
      description: form.description.trim(),
      responsibilities: form.responsibilities.trim() || undefined,
      applicationDeadline: form.applicationDeadline || undefined,
      screeningQuestions: screeningQuestions
        .map((q) => ({ text: q.text.trim(), required: Boolean(q.required) }))
        .filter((q) => q.text.length > 0),
    };

    const res = editingJobId
      ? await apiClient<EmployerJob>(`/jobs/employer/listings/${editingJobId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        })
      : await apiClient<EmployerJob>('/jobs/employer/listings', {
          method: 'POST',
          body: JSON.stringify(payload),
        });

    if (!res.success || !res.data) {
      setNotice(res.error?.message || 'Unable to save job posting.');
      return;
    }

    if (editingJobId) {
      setEditingJobId(null);
      setScreeningQuestions([]);
      setNotice('Job updated successfully.');
      setSubTab('listings');
      await loadAll();
      return;
    }

    if (publishNow) {
      const pubRes = await apiClient(`/jobs/employer/listings/${res.data._id}/publish`, {
        method: 'POST',
      });
      if (!pubRes.success) {
        if (pubRes.error?.code === 'JOB_LIMIT_REACHED') setLimitReached(true);
        // Track created draft ID so retrying does not create duplicate drafts
        setEditingJobId(res.data._id);
        setNotice(pubRes.error?.message || 'Saved as draft, but could not publish.');
        await loadAll();
        return;
      }
      setNotice('Job published successfully.');
    } else {
      setNotice('Job saved as draft.');
    }

    setForm({
      jobTitle: '',
      jobCategory: 'Accounting & Finance',
      location: '',
      employmentType: 'FULL_TIME',
      workMode: 'ON_SITE',
      minSalary: '',
      maxSalary: '',
      experienceMin: '0',
      qualification: '',
      skillsText: '',
      numberOfOpenings: '1',
      description: '',
      responsibilities: '',
      applicationDeadline: '',
    });
    setScreeningQuestions([]);
    setSubTab('listings');
    await loadAll();
    } finally {
      setSaving(false);
    }
  };

  const handleJobStatus = async (id: string, status: string) => {
    setNotice(null);
    setLimitReached(false);
    const res = await apiClient(`/jobs/employer/listings/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (!res.success) {
      if (res.error?.code === 'JOB_LIMIT_REACHED') setLimitReached(true);
      setNotice(res.error?.message || 'Unable to update job status.');
      return;
    }
    await loadAll();
  };

  const handleDeleteDraft = async (id: string) => {
    if (!window.confirm('Delete this draft job posting?')) return;
    const res = await apiClient(`/jobs/employer/listings/${id}`, { method: 'DELETE' });
    if (res.success) await loadAll();
    else setNotice(res.error?.message || 'Unable to delete draft.');
  };

  const handleAppStatus = async (appId: string, status: string) => {
    const res = await apiClient(`/jobs/employer/applications/${appId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (res.success) await loadAll();
    else setNotice(res.error?.message || 'Unable to update application status.');
  };

  const handleScheduleInterview = async (appId: string) => {
    const date = window.prompt('Interview date (YYYY-MM-DD):');
    if (!date) return;
    const time = window.prompt('Interview time (e.g. 11:00 AM):');
    if (!time) return;
    const location = window.prompt('Location or online meeting instructions:');
    if (!location) return;
    const res = await apiClient('/jobs/employer/interviews', {
      method: 'POST',
      body: JSON.stringify({
        applicationId: appId,
        interviewDate: date,
        interviewTime: time,
        interviewType: 'ONLINE',
        locationOrInstructions: location,
      }),
    });
    if (res.success) {
      setNotice('Interview scheduled and candidate notified.');
      await loadAll();
    } else {
      setNotice(res.error?.message || 'Unable to schedule interview.');
    }
  };

  const exportCsv = async () => {
    const res = await fetch(`${getApiBaseUrl()}/jobs/employer/applications/export`, {
      credentials: 'include',
    });
    if (!res.ok) {
      setNotice('CSV applicant export requires the Professional plan or higher.');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'job-applications.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <Card className="p-6 space-y-5 bg-[var(--lp-background)] border border-[var(--lp-border)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="lp-font-serif text-xl text-[var(--lp-inverse)]">Jobs &amp; Recruitment</h3>
          {quota && (
            <p className="text-xs text-[var(--lp-muted)]">
              Active Jobs: <strong>{quota.activeCount}</strong> /{' '}
              <strong>{quota.maxActiveJobs === null ? 'Unlimited' : quota.maxActiveJobs}</strong> ({quota.planName} Plan)
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {(['listings', 'post', 'applications', 'analytics'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setSubTab(t)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition-colors ${
                subTab === t
                  ? 'bg-[#080808] text-white border-[#080808]'
                  : 'border-[var(--lp-border)] text-[var(--lp-inverse)]'
              }`}
            >
              {t === 'post' ? '+ Post a Job' : t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
          <button
            type="button"
            onClick={() => void loadAll()}
            className="rounded-full border border-[var(--lp-border)] px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1"
          >
            <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-[var(--lp-border)] bg-[var(--lp-surface)] px-4 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium text-[var(--lp-inverse)]">{notice}</span>
          {limitReached && (
            <Link
              href="/providers/pricing"
              className="rounded-full bg-[#080808] text-white px-3 py-1 text-[11px] font-semibold"
            >
              Upgrade Plan
            </Link>
          )}
        </div>
      )}

      {loading ? (
        <div className="py-6 flex items-center justify-center gap-2 text-xs text-[var(--lp-muted)]">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading recruitment data...
        </div>
      ) : subTab === 'listings' ? (
        listings.length === 0 ? (
          <p className="text-sm text-[var(--lp-muted)]">No job listings yet. Click &ldquo;+ Post a Job&rdquo; to publish your first vacancy.</p>
        ) : (
          <div className="space-y-3">
            {listings.map((job) => (
              <div
                key={job._id}
                className="rounded-xl border border-[var(--lp-border)] p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div>
                  <p className="text-sm font-bold text-[var(--lp-inverse)]">{job.jobTitle}</p>
                  <p className="text-[var(--lp-muted)]">
                    {job.jobCategory} · {job.location} · {job.applicationCount} Applicant{job.applicationCount === 1 ? '' : 's'}
                    {job.applicationDeadline && (
                      <>
                        {' · Deadline: '}
                        {new Date(job.applicationDeadline).toLocaleDateString('en-IN')}
                        {new Date(job.applicationDeadline).getTime() <
                        Date.UTC(
                          new Date().getUTCFullYear(),
                          new Date().getUTCMonth(),
                          new Date().getUTCDate()
                        )
                          ? ' (Expired — hidden from public Jobs)'
                          : ''}
                      </>
                    )}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge tone={job.status === 'PUBLISHED' ? 'accent' : 'neutral'}>
                    {job.status}
                  </StatusBadge>
                  <Link
                    href={`/jobs/${job._id}`}
                    className="rounded-full border border-[var(--lp-border)] px-3 py-1 font-semibold"
                  >
                    Preview
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingJobId(job._id);
                      setForm((prev) => ({
                        ...prev,
                        jobTitle: job.jobTitle,
                        jobCategory: job.jobCategory,
                        location: job.location,
                        employmentType: job.employmentType,
                        workMode: job.workMode,
                        applicationDeadline: job.applicationDeadline
                          ? new Date(job.applicationDeadline).toISOString().slice(0, 10)
                          : '',
                      }));
                      setScreeningQuestions(normalizeQuestions(job.screeningQuestions));
                      setSubTab('post');
                    }}
                    className="rounded-full border border-[var(--lp-border)] px-3 py-1 font-semibold"
                  >
                    Edit
                  </button>
                  {job.status === 'DRAFT' && (
                    <>
                      <button
                        type="button"
                        onClick={() => void handleJobStatus(job._id, 'PUBLISHED')}
                        className="rounded-full bg-[#080808] text-white px-3 py-1 font-semibold"
                      >
                        Publish
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteDraft(job._id)}
                        className="rounded-full border border-red-300 text-red-600 px-3 py-1 font-semibold"
                      >
                        Delete
                      </button>
                    </>
                  )}
                  {job.status === 'PUBLISHED' && (
                    <>
                      <button
                        type="button"
                        onClick={() => void handleJobStatus(job._id, 'PAUSED')}
                        className="rounded-full border border-[var(--lp-border)] px-3 py-1 font-semibold"
                      >
                        Pause
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleJobStatus(job._id, 'FILLED')}
                        className="rounded-full border border-[var(--lp-border)] px-3 py-1 font-semibold"
                      >
                        Mark Filled
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleJobStatus(job._id, 'CLOSED')}
                        className="rounded-full border border-[var(--lp-border)] px-3 py-1 font-semibold"
                      >
                        Close
                      </button>
                    </>
                  )}
                  {job.status === 'PAUSED' && (
                    <button
                      type="button"
                      onClick={() => void handleJobStatus(job._id, 'PUBLISHED')}
                      className="rounded-full bg-[#080808] text-white px-3 py-1 font-semibold"
                    >
                      Reopen
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      ) : subTab === 'post' ? (
        <form onSubmit={(e) => void handleCreate(e, true)} className="grid sm:grid-cols-2 gap-3 text-xs">
          <input
            required
            placeholder="Job Title *"
            value={form.jobTitle}
            onChange={(e) => setForm((p) => ({ ...p, jobTitle: e.target.value }))}
            className="lp-input !h-9 !py-0"
          />
          <select
            value={form.jobCategory}
            onChange={(e) => setForm((p) => ({ ...p, jobCategory: e.target.value }))}
            className="lp-input !h-9 !py-0"
          >
            {[
              'Accounting & Finance',
              'Legal & Compliance',
              'Human Resources',
              'Administration',
              'Marketing & Sales',
              'Technology & IT',
              'Operations',
              'Business Management',
              'Customer Support',
              'Other',
            ].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input
            required
            placeholder="Location *"
            value={form.location}
            onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
            className="lp-input !h-9 !py-0"
          />
          <select
            value={form.employmentType}
            onChange={(e) => setForm((p) => ({ ...p, employmentType: e.target.value }))}
            className="lp-input !h-9 !py-0"
          >
            <option value="FULL_TIME">Full-time</option>
            <option value="PART_TIME">Part-time</option>
            <option value="INTERNSHIP">Internship</option>
            <option value="CONTRACT">Contract</option>
            <option value="FREELANCE">Freelance</option>
          </select>
          <select
            value={form.workMode}
            onChange={(e) => setForm((p) => ({ ...p, workMode: e.target.value }))}
            className="lp-input !h-9 !py-0"
          >
            <option value="ON_SITE">On-site</option>
            <option value="REMOTE">Remote</option>
            <option value="HYBRID">Hybrid</option>
          </select>
          <input
            required
            placeholder="Minimum Qualification *"
            value={form.qualification}
            onChange={(e) => setForm((p) => ({ ...p, qualification: e.target.value }))}
            className="lp-input !h-9 !py-0"
          />
          <input
            type="number"
            min="0"
            placeholder="Min Salary (optional)"
            value={form.minSalary}
            onChange={(e) => setForm((p) => ({ ...p, minSalary: e.target.value }))}
            className="lp-input !h-9 !py-0"
          />
          <input
            type="number"
            min="0"
            placeholder="Max Salary (optional)"
            value={form.maxSalary}
            onChange={(e) => setForm((p) => ({ ...p, maxSalary: e.target.value }))}
            className="lp-input !h-9 !py-0"
          />
          <input
            placeholder="Required Skills (comma-separated)"
            value={form.skillsText}
            onChange={(e) => setForm((p) => ({ ...p, skillsText: e.target.value }))}
            className="lp-input !h-9 !py-0"
          />
          <input
            type="date"
            value={form.applicationDeadline}
            onChange={(e) => setForm((p) => ({ ...p, applicationDeadline: e.target.value }))}
            className="lp-input !h-9 !py-0"
          />
          <textarea
            required
            rows={3}
            placeholder="Detailed Job Description *"
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            className="lp-input sm:col-span-2"
          />

          {/* Screening Questions (Optional) */}
          <div className="sm:col-span-2 rounded-xl border border-[var(--lp-border)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-bold text-[var(--lp-inverse)]">
                  Screening Questions (Optional)
                </h4>
                <p className="text-[11px] text-[var(--lp-muted)]">
                  Add questions that candidates should answer when applying for this job.
                </p>
              </div>
              {quota && quota.canUseScreeningQuestions === false ? (
                <Link
                  href="/providers/pricing"
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--lp-border)] bg-[var(--lp-surface)] px-3 py-1 text-[11px] font-semibold text-[var(--lp-inverse)]"
                >
                  <Lock className="w-3 h-3" /> Upgrade to Professional
                </Link>
              ) : (
                <button
                  type="button"
                  disabled={screeningQuestions.length >= 10}
                  onClick={() =>
                    setScreeningQuestions((prev) => [...prev, { text: '', required: false }])
                  }
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--lp-border)] px-3 py-1 text-[11px] font-semibold text-[var(--lp-inverse)] disabled:opacity-50"
                >
                  <Plus className="w-3 h-3" /> Add Question
                </button>
              )}
            </div>

            {screeningQuestions.length > 0 && (
              <div className="space-y-2">
                {screeningQuestions.map((q, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-lg border border-[var(--lp-border)] p-2.5"
                  >
                    <span className="text-[11px] font-semibold text-[var(--lp-muted)] shrink-0">
                      Q{idx + 1}.
                    </span>
                    <input
                      type="text"
                      maxLength={240}
                      value={q.text}
                      onChange={(e) =>
                        setScreeningQuestions((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, text: e.target.value } : item
                          )
                        )
                      }
                      placeholder="Enter screening question..."
                      className="lp-input !h-8 !py-0 flex-1 text-xs"
                    />
                    <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--lp-inverse)] shrink-0 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={q.required}
                        onChange={(e) =>
                          setScreeningQuestions((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, required: e.target.checked } : item
                            )
                          )
                        }
                      />
                      Required
                    </label>
                    <button
                      type="button"
                      aria-label={`Remove question ${idx + 1}`}
                      onClick={() =>
                        setScreeningQuestions((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="inline-flex items-center justify-center rounded-full border border-red-200 text-red-600 p-1.5 shrink-0 hover:bg-red-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="sm:col-span-2 flex flex-wrap gap-2">
            {editingJobId ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setEditingJobId(null);
                    setSubTab('listings');
                  }}
                  className="rounded-full border border-[var(--lp-border)] px-5 py-2 font-semibold"
                >
                  Cancel Edit
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-full bg-[#080808] text-white px-5 py-2 font-semibold"
                >
                  Save Changes
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={(e) => void handleCreate(e, false)}
                  className="rounded-full border border-[var(--lp-border)] px-5 py-2 font-semibold"
                >
                  Save as Draft
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-full bg-[#080808] text-white px-5 py-2 font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" /> Publish Job
                </button>
              </>
            )}
          </div>
        </form>
      ) : subTab === 'applications' ? (
        <div className="space-y-3">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => void exportCsv()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--lp-border)] px-3 py-1.5 text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </div>
          {apps.length === 0 ? (
            <p className="text-sm text-[var(--lp-muted)]">No applications received yet.</p>
          ) : (
            apps.map((app) => (
              <div key={app._id} className="rounded-xl border border-[var(--lp-border)] p-4 text-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-sm text-[var(--lp-inverse)]">{app.candidateName}</p>
                    <p className="text-[var(--lp-muted)]">
                      {app.jobId?.jobTitle || 'Job'} · {app.qualification} · {app.experience}
                    </p>
                  </div>
                  <StatusBadge tone="highlight">{app.applicationStatus.replace(/_/g, ' ')}</StatusBadge>
                </div>
                {app.screeningAnswers && app.screeningAnswers.length > 0 && (
                  <div className="rounded-lg bg-[var(--lp-surface)] border border-[var(--lp-border)] p-3 space-y-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--lp-muted)]">
                      Screening Questions &amp; Answers
                    </p>
                    {app.screeningAnswers.map((qa, idx) => (
                      <div key={idx} className="space-y-0.5 text-xs">
                        <p className="font-semibold text-[var(--lp-inverse)]">
                          Question {idx + 1}: {qa.question}
                        </p>
                        <p className="text-[var(--lp-muted)]">Answer: {qa.answer}</p>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void handleAppStatus(app._id, 'SHORTLISTED')}
                    className="rounded-full border border-[var(--lp-border)] px-3 py-1 font-semibold"
                  >
                    Shortlist
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleScheduleInterview(app._id)}
                    className="rounded-full border border-[var(--lp-border)] px-3 py-1 font-semibold"
                  >
                    Schedule Interview
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleAppStatus(app._id, 'SELECTED')}
                    className="rounded-full bg-[#1F7A4C] text-white px-3 py-1 font-semibold"
                  >
                    Select
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleAppStatus(app._id, 'REJECTED')}
                    className="rounded-full border border-red-300 text-red-600 px-3 py-1 font-semibold"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'Total Jobs', value: analytics?.totalJobs ?? 0 },
            { label: 'Active Jobs', value: analytics?.activeJobs ?? 0 },
            { label: 'Total Applications', value: analytics?.totalApplications ?? 0 },
            { label: 'Interviews Scheduled', value: analytics?.interviewsScheduled ?? 0 },
          ].map((m) => (
            <div key={m.label} className="rounded-xl border border-[var(--lp-border)] p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--lp-muted)]">
                {m.label}
              </p>
              <p className="text-2xl font-bold text-[var(--lp-inverse)] mt-1">{m.value}</p>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
