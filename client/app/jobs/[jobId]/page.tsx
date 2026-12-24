'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Flag, Loader2, MapPin } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { CustomNavbar } from '@/components/home/lawtrades/CustomNavbar';
import { CustomFooter } from '@/components/home/lawtrades/CustomFooter';

interface ScreeningQuestionItem {
  text: string;
  required: boolean;
}

type RawScreeningQuestion = string | ScreeningQuestionItem;

function normalizeScreeningQuestions(raw?: RawScreeningQuestion[] | null): ScreeningQuestionItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) =>
      typeof item === 'string'
        ? { text: item.trim(), required: false }
        : { text: String(item?.text || '').trim(), required: Boolean(item?.required) }
    )
    .filter((item) => item.text.length > 0);
}

interface JobDetail {
  _id: string;
  jobTitle: string;
  jobCategory: string;
  companyName: string;
  location: string;
  employmentType: string;
  workMode: string;
  minSalary?: number;
  maxSalary?: number;
  salaryPeriod?: string;
  experienceMin: number;
  experienceMax?: number;
  qualification: string;
  requiredSkills: string[];
  numberOfOpenings: number;
  aboutCompany?: string;
  description: string;
  responsibilities?: string;
  requirements?: string;
  additionalInstructions?: string;
  applicationDeadline?: string;
  screeningQuestions?: RawScreeningQuestion[];
  status: string;
  publishedAt?: string;
}

export default function JobDetailPage() {
  const params = useParams();
  const router = useRouter();
  const jobId = String(params?.jobId || '');

  const [job, setJob] = useState<JobDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Application form
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<{ referenceCode: string; jobTitle: string } | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [form, setForm] = useState({
    candidateName: '',
    email: '',
    phone: '',
    location: '',
    qualification: '',
    experience: '',
    skillsText: '',
    coverLetter: '',
    resumeUrl: '',
    portfolioUrl: '',
    consent: false,
  });
  const [screeningAnswerMap, setScreeningAnswerMap] = useState<Record<string, string>>({});

  // Report job
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reportMsg, setReportMsg] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('lp_user');
      if (raw) {
        const u = JSON.parse(raw) as { fullName?: string; email?: string };
        setForm((prev) => ({
          ...prev,
          candidateName: prev.candidateName || u.fullName || '',
          email: prev.email || u.email || '',
        }));
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (!jobId) return;
    setLoading(true);
    apiClient<JobDetail>(`/jobs/${encodeURIComponent(jobId)}`)
      .then((res) => {
        if (res.success && res.data) {
          setJob(res.data);
        } else {
          setError(res.error?.message || 'This job vacancy is no longer available.');
        }
      })
      .finally(() => setLoading(false));
  }, [jobId]);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !job) return;
    setSubmitting(true);
    setSubmitError(null);

    try {
      const skills = form.skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const normalizedQuestions = normalizeScreeningQuestions(job.screeningQuestions);
      for (let i = 0; i < normalizedQuestions.length; i++) {
        const q = normalizedQuestions[i];
        if (q.required && !(screeningAnswerMap[q.text] || '').trim()) {
          setSubmitError(`Please answer required screening question ${i + 1}: ${q.text}`);
          setSubmitting(false);
          return;
        }
      }

      const screeningAnswers = normalizedQuestions
        .map((q) => ({ question: q.text, answer: (screeningAnswerMap[q.text] || '').trim() }))
        .filter((qa) => qa.answer.length > 0);

      const res = await apiClient<{ referenceCode: string; jobTitle: string }>(
        `/jobs/${encodeURIComponent(job._id)}/apply`,
        {
          method: 'POST',
          body: JSON.stringify({
            candidateName: form.candidateName.trim(),
            email: form.email.trim(),
            phone: form.phone.trim(),
            location: form.location.trim(),
            qualification: form.qualification.trim(),
            experience: form.experience.trim(),
            skills,
            coverLetter: form.coverLetter.trim() || undefined,
            resumeUrl: form.resumeUrl.trim() || undefined,
            portfolioUrl: form.portfolioUrl.trim() || undefined,
            consent: form.consent,
            screeningAnswers,
          }),
        }
      );

      if (!res.success) {
        if (res.error?.code === 'UNAUTHORIZED') {
          router.push(`/auth/login?next=${encodeURIComponent(`/jobs/${job._id}#apply`)}`);
          return;
        }
        setSubmitError(res.error?.message || 'Unable to submit application. Please check all fields.');
        return;
      }

      if (res.data) {
        setSubmitSuccess({ referenceCode: res.data.referenceCode, jobTitle: res.data.jobTitle });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!job || !reportReason.trim()) return;
    const res = await apiClient(`/jobs/${encodeURIComponent(job._id)}/report`, {
      method: 'POST',
      body: JSON.stringify({ reason: reportReason.trim() }),
    });
    if (res.success) {
      setReportMsg('Thank you. This listing has been flagged for admin review.');
      setReportReason('');
    } else {
      setReportMsg(res.error?.message || 'Please sign in to report a job listing.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F4EF] text-[#080808] antialiased">
      <CustomNavbar />

      <main className="flex-1 max-w-[1100px] w-full mx-auto px-5 sm:px-8 py-10 sm:py-14 space-y-8">
        <Link
          href="/jobs"
          className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#414141] hover:text-[#080808]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Jobs
        </Link>

        {loading ? (
          <div className="py-16 flex items-center justify-center gap-2 text-[#5C5A55]">
            <Loader2 className="w-5 h-5 animate-spin" />
            Loading job details...
          </div>
        ) : !job ? (
          <div className="rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF] p-10 text-center space-y-3">
            <h1 className="text-[22px] font-bold">Vacancy Unavailable</h1>
            <p className="text-[14px] text-[#5C5A55]">{error}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Job Information */}
            <div className="lg:col-span-7 space-y-6">
              <div className="rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF] p-6 sm:p-8 space-y-4">
                <div className="space-y-1">
                  <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#438E91]">
                    {job.jobCategory}
                  </p>
                  <h1 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.02em]">
                    {job.jobTitle}
                  </h1>
                  <p className="text-[15px] font-semibold text-[#414141]">{job.companyName}</p>
                </div>

                <div className="flex flex-wrap gap-2 text-[12px] font-semibold">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F7F4EF] border border-[#DCD8D1] px-3 py-1">
                    <MapPin className="w-3.5 h-3.5 text-[#438E91]" />
                    {job.location}
                  </span>
                  <span className="rounded-full bg-[#E4F0E8] px-3 py-1">
                    {job.employmentType.replace(/_/g, ' ')}
                  </span>
                  <span className="rounded-full bg-[#F7F4EF] border border-[#DCD8D1] px-3 py-1">
                    {job.workMode.replace(/_/g, ' ')}
                  </span>
                  <span className="rounded-full bg-[#F7F4EF] border border-[#DCD8D1] px-3 py-1">
                    {job.numberOfOpenings} Opening{job.numberOfOpenings === 1 ? '' : 's'}
                  </span>
                </div>

                {job.aboutCompany && (
                  <div className="pt-4 border-t border-[#DCD8D1] space-y-1.5">
                    <h2 className="text-[15px] font-bold">About {job.companyName}</h2>
                    <p className="text-[14px] text-[#414141] leading-relaxed whitespace-pre-line">
                      {job.aboutCompany}
                    </p>
                  </div>
                )}

                <div className="pt-4 border-t border-[#DCD8D1] space-y-1.5">
                  <h2 className="text-[15px] font-bold">Job Overview</h2>
                  <p className="text-[14px] text-[#414141] leading-relaxed whitespace-pre-line">
                    {job.description}
                  </p>
                </div>

                {job.responsibilities && (
                  <div className="pt-4 border-t border-[#DCD8D1] space-y-1.5">
                    <h2 className="text-[15px] font-bold">Responsibilities</h2>
                    <p className="text-[14px] text-[#414141] leading-relaxed whitespace-pre-line">
                      {job.responsibilities}
                    </p>
                  </div>
                )}

                <div className="pt-4 border-t border-[#DCD8D1] space-y-2">
                  <h2 className="text-[15px] font-bold">Requirements</h2>
                  <p className="text-[14px] text-[#414141]">
                    <strong>Qualification:</strong> {job.qualification}
                  </p>
                  <p className="text-[14px] text-[#414141]">
                    <strong>Experience:</strong> {job.experienceMin}
                    {job.experienceMax ? `–${job.experienceMax}` : '+'} years
                  </p>
                  {job.requiredSkills.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {job.requiredSkills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-full bg-[#F7F4EF] border border-[#DCD8D1] px-3 py-1 text-[12px] font-medium"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-[#DCD8D1]">
                  <button
                    type="button"
                    onClick={() => setShowReport((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#5C5A55] hover:text-[#A62626]"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    Report Suspicious Job
                  </button>
                  {showReport && (
                    <form onSubmit={handleReport} className="mt-3 space-y-2">
                      <textarea
                        rows={2}
                        value={reportReason}
                        onChange={(e) => setReportReason(e.target.value)}
                        placeholder="Describe why this listing seems suspicious..."
                        className="w-full rounded-xl border border-[#DCD8D1] p-3 text-[13px]"
                      />
                      <button
                        type="submit"
                        className="rounded-full border border-[#A62626] text-[#A62626] px-4 py-1.5 text-[12px] font-semibold"
                      >
                        Submit Report
                      </button>
                      {reportMsg && <p className="text-[12px] text-[#414141]">{reportMsg}</p>}
                    </form>
                  )}
                </div>
              </div>
            </div>

            {/* Right: Application Form */}
            <aside id="apply" className="lg:col-span-5 rounded-2xl border border-[#DCD8D1] bg-[#FFFFFF] p-6 sm:p-7 space-y-5">
              {submitSuccess ? (
                <div className="text-center space-y-3 py-6">
                  <CheckCircle2 className="w-12 h-12 mx-auto text-[#1F7A4C]" />
                  <h2 className="text-[20px] font-bold">Application Submitted Successfully!</h2>
                  <p className="text-[14px] text-[#414141]">
                    Your application for <strong>{submitSuccess.jobTitle}</strong> has been received.
                  </p>
                  <p className="font-mono text-[13px] font-bold text-[#438E91]">
                    Ref: {submitSuccess.referenceCode}
                  </p>
                  <Link
                    href="/workspace"
                    className="inline-flex items-center justify-center rounded-full bg-[#080808] text-[#FFFFFF] px-6 py-2.5 text-[13px] font-semibold"
                  >
                    View My Applications
                  </Link>
                </div>
              ) : (
                <>
                  <div>
                    <h2 className="text-[20px] font-bold">Apply for this role</h2>
                    <p className="text-[13px] text-[#5C5A55]">
                      Share your details securely with {job.companyName}.
                    </p>
                  </div>
                  {submitError && (
                    <p className="rounded-xl bg-[#FDECEC] border border-[#F5C2C2] px-3 py-2 text-[13px] text-[#A62626] font-medium">
                      {submitError}
                    </p>
                  )}
                  <form onSubmit={handleApply} className="space-y-3 text-[13px]">
                    <input
                      required
                      placeholder="Full Name *"
                      value={form.candidateName}
                      onChange={(e) => setForm((p) => ({ ...p, candidateName: e.target.value }))}
                      className="w-full h-10 px-3 rounded-xl border border-[#DCD8D1]"
                    />
                    <input
                      required
                      type="email"
                      placeholder="Email Address *"
                      value={form.email}
                      onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                      className="w-full h-10 px-3 rounded-xl border border-[#DCD8D1]"
                    />
                    <input
                      required
                      placeholder="Phone Number *"
                      value={form.phone}
                      onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                      className="w-full h-10 px-3 rounded-xl border border-[#DCD8D1]"
                    />
                    <input
                      required
                      placeholder="Current Location *"
                      value={form.location}
                      onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
                      className="w-full h-10 px-3 rounded-xl border border-[#DCD8D1]"
                    />
                    <input
                      required
                      placeholder="Educational Qualification *"
                      value={form.qualification}
                      onChange={(e) => setForm((p) => ({ ...p, qualification: e.target.value }))}
                      className="w-full h-10 px-3 rounded-xl border border-[#DCD8D1]"
                    />
                    <input
                      required
                      placeholder="Work Experience (e.g. 3 years) *"
                      value={form.experience}
                      onChange={(e) => setForm((p) => ({ ...p, experience: e.target.value }))}
                      className="w-full h-10 px-3 rounded-xl border border-[#DCD8D1]"
                    />
                    <input
                      placeholder="Skills (comma-separated)"
                      value={form.skillsText}
                      onChange={(e) => setForm((p) => ({ ...p, skillsText: e.target.value }))}
                      className="w-full h-10 px-3 rounded-xl border border-[#DCD8D1]"
                    />
                    <input
                      type="url"
                      placeholder="Resume / CV Link (https://...)"
                      value={form.resumeUrl}
                      onChange={(e) => setForm((p) => ({ ...p, resumeUrl: e.target.value }))}
                      className="w-full h-10 px-3 rounded-xl border border-[#DCD8D1]"
                    />
                    <input
                      type="url"
                      placeholder="Portfolio / LinkedIn URL (optional)"
                      value={form.portfolioUrl}
                      onChange={(e) => setForm((p) => ({ ...p, portfolioUrl: e.target.value }))}
                      className="w-full h-10 px-3 rounded-xl border border-[#DCD8D1]"
                    />
                    <textarea
                      rows={3}
                      placeholder="Short cover letter (optional)"
                      value={form.coverLetter}
                      onChange={(e) => setForm((p) => ({ ...p, coverLetter: e.target.value }))}
                      className="w-full p-3 rounded-xl border border-[#DCD8D1]"
                    />
                    {normalizeScreeningQuestions(job.screeningQuestions).length > 0 && (
                      <div className="rounded-xl border border-[#DCD8D1] bg-[#F7F4EF]/60 p-3.5 space-y-3">
                        <p className="text-[12px] font-bold text-[#080808]">Screening Questions</p>
                        {normalizeScreeningQuestions(job.screeningQuestions).map((q, idx) => (
                          <div key={`${idx}-${q.text}`} className="space-y-1">
                            <label className="block text-[12px] font-medium text-[#080808]">
                              {idx + 1}. {q.text}
                              {q.required && <span className="text-[#A62626]"> *</span>}
                            </label>
                            <textarea
                              rows={2}
                              required={q.required}
                              maxLength={800}
                              value={screeningAnswerMap[q.text] || ''}
                              onChange={(e) =>
                                setScreeningAnswerMap((prev) => ({
                                  ...prev,
                                  [q.text]: e.target.value,
                                }))
                              }
                              placeholder="Enter your answer..."
                              className="w-full p-2.5 rounded-xl border border-[#DCD8D1] bg-[#FFFFFF] text-[13px]"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                    <label className="flex items-start gap-2 cursor-pointer text-[12px] text-[#414141]">
                      <input
                        required
                        type="checkbox"
                        checked={form.consent}
                        onChange={(e) => setForm((p) => ({ ...p, consent: e.target.checked }))}
                        className="mt-0.5"
                      />
                      <span>
                        I consent to sharing my application details with {job.companyName} for recruitment purposes.
                      </span>
                    </label>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full h-11 rounded-full bg-[#080808] text-[#FFFFFF] text-[14px] font-semibold hover:bg-[#1f1f1f] transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2"
                    >
                      {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                      Submit Application
                    </button>
                  </form>
                </>
              )}
            </aside>
          </div>
        )}
      </main>

      <CustomFooter />
    </div>
  );
}
