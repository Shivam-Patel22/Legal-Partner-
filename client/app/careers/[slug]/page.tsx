'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, MapPin, Clock, CheckCircle2, Upload } from 'lucide-react';
import { apiClient } from '@/lib/api';
import type { CmsJobOpening } from '@/lib/cms';
import { MarketplaceNavbar } from '@/components/marketplace/MarketplaceNavbar';
import { MarketplaceFooter } from '@/components/marketplace/MarketplaceFooter';
import { Card, StatusBadge } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

const ALLOWED_RESUME_EXT_MIME: Record<string, string> = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

export default function CareerDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug;
  const [opening, setOpening] = useState<CmsJobOpening | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [applicantName, setApplicantName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [qualifications, setQualifications] = useState('');
  const [experience, setExperience] = useState('');
  const [coverLetter, setCoverLetter] = useState('');
  const [resumeFile, setResumeFile] = useState<{ fileName: string; mimeType: string; contentBase64: string } | null>(
    null
  );
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!slug) return;
    apiClient<CmsJobOpening>(`/cms/careers/${slug}`).then((res) => {
      if (res.success && res.data) {
        setOpening(res.data);
      } else {
        setNotFound(true);
      }
      setLoading(false);
    });
  }, [slug]);

  const handleResumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    const allowedMimes = new Set(Object.values(ALLOWED_RESUME_EXT_MIME));
    const resolvedMime = file.type && allowedMimes.has(file.type) ? file.type : ALLOWED_RESUME_EXT_MIME[ext];
    if (!resolvedMime || (file.type && !allowedMimes.has(file.type))) {
      setFormError('Resume must be a PDF or DOCX file.');
      return;
    }
    if (file.size === 0 || file.size > 2 * 1024 * 1024) {
      setFormError('Resume file size must be between 1 byte and 2 MB.');
      return;
    }
    setFormError(null);
    const reader = new FileReader();
    reader.onload = () => {
      setResumeFile({
        fileName: file.name,
        mimeType: resolvedMime,
        contentBase64: String(reader.result || ''),
      });
    };
    reader.onerror = () => setFormError('Unable to read resume file.');
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!opening || submitting) return;
    if (!resumeFile) {
      setFormError('Please upload your resume or CV (PDF or DOCX, max 2 MB).');
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      const res = await apiClient(`/cms/careers/${opening.slug}/apply`, {
        method: 'POST',
        timeoutMs: 60000,
        body: JSON.stringify({
          applicantName: applicantName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          qualifications: qualifications.trim(),
          experience: experience.trim(),
          coverLetter: coverLetter.trim() || undefined,
          resumeFileName: resumeFile.fileName,
          resumeMimeType: resumeFile.mimeType,
          resumeContentBase64: resumeFile.contentBase64,
          privacyAccepted,
        }),
      });
      if (res.success) {
        setSubmitted(true);
      } else {
        setFormError(res.error?.message || 'Unable to submit application.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--lp-background)] text-[var(--lp-text)]">
      <MarketplaceNavbar />
      <main className="flex-1 max-w-[1000px] w-full mx-auto px-4 sm:px-6 py-12 space-y-6">
        <Link href="/careers" className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--lp-inverse)] underline">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Careers
        </Link>

        {loading ? (
          <p className="text-sm text-[var(--lp-muted)]">Loading role details...</p>
        ) : notFound || !opening ? (
          <Card className="p-8 space-y-2 bg-[var(--lp-surface)]">
            <h1 className="lp-font-serif text-3xl text-[var(--lp-inverse)]">Opening Unavailable</h1>
            <p className="text-sm text-[var(--lp-muted)]">This career opening is closed or no longer available.</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-5">
              <Card className="p-6 space-y-4 bg-[var(--lp-surface)]">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge tone="accent">{opening.employmentType.replace('_', ' ')}</StatusBadge>
                  <span className="text-xs font-semibold text-[var(--lp-muted)]">{opening.department}</span>
                </div>
                <h1 className="lp-font-serif text-3xl sm:text-4xl text-[var(--lp-inverse)]">{opening.title}</h1>
                <div className="flex flex-wrap gap-4 text-xs text-[var(--lp-muted)]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" /> {opening.location}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> {opening.experienceRequired}
                  </span>
                </div>
                <p className="text-sm leading-relaxed whitespace-pre-line">{opening.description}</p>

                {opening.responsibilities?.length > 0 && (
                  <div className="space-y-1.5">
                    <h2 className="font-bold text-sm text-[var(--lp-inverse)]">Key Responsibilities</h2>
                    <ul className="list-disc pl-5 text-xs space-y-1">
                      {opening.responsibilities.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {opening.eligibility?.length > 0 && (
                  <div className="space-y-1.5">
                    <h2 className="font-bold text-sm text-[var(--lp-inverse)]">Eligibility Requirements</h2>
                    <ul className="list-disc pl-5 text-xs space-y-1">
                      {opening.eligibility.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {opening.skills?.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {opening.skills.map((s) => (
                      <span
                        key={s}
                        className="px-2.5 py-1 rounded-full text-[11px] font-semibold border border-[var(--lp-border)] bg-[var(--lp-background)]"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                )}
              </Card>
            </div>

            <div className="lg:col-span-5">
              <Card className="p-6 space-y-4 bg-[var(--lp-surface)]">
                <h2 className="lp-font-serif text-2xl text-[var(--lp-inverse)]">Apply for this Role</h2>
                {submitted ? (
                  <div className="space-y-3 py-4">
                    <div className="flex items-center gap-2 text-[var(--lp-accent)] font-bold text-sm">
                      <CheckCircle2 className="w-5 h-5" />
                      Application Received
                    </div>
                    <p className="text-xs text-[var(--lp-text)] leading-relaxed">
                      Thank you for applying for <strong>{opening.title}</strong>. Our recruitment team will review your application.
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-3">
                    {formError && (
                      <p role="alert" className="text-xs font-bold text-[var(--lp-primary-highlight)]">
                        {formError}
                      </p>
                    )}
                    <div>
                      <label className="lp-label" htmlFor="app-name">Full Name *</label>
                      <input
                        id="app-name"
                        required
                        minLength={2}
                        value={applicantName}
                        onChange={(e) => setApplicantName(e.target.value)}
                        className="lp-input"
                      />
                    </div>
                    <div>
                      <label className="lp-label" htmlFor="app-email">Email *</label>
                      <input
                        id="app-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="lp-input"
                      />
                    </div>
                    <div>
                      <label className="lp-label" htmlFor="app-phone">Phone *</label>
                      <input
                        id="app-phone"
                        required
                        minLength={7}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="lp-input"
                      />
                    </div>
                    <div>
                      <label className="lp-label" htmlFor="app-qual">Qualifications *</label>
                      <input
                        id="app-qual"
                        required
                        value={qualifications}
                        onChange={(e) => setQualifications(e.target.value)}
                        placeholder="e.g. LL.B / B.Tech"
                        className="lp-input"
                      />
                    </div>
                    <div>
                      <label className="lp-label" htmlFor="app-exp">Relevant Experience *</label>
                      <input
                        id="app-exp"
                        required
                        value={experience}
                        onChange={(e) => setExperience(e.target.value)}
                        placeholder="e.g. 2 years in corporate law"
                        className="lp-input"
                      />
                    </div>
                    <div>
                      <label className="lp-label" htmlFor="app-cover">Cover Letter (Optional)</label>
                      <textarea
                        id="app-cover"
                        rows={3}
                        value={coverLetter}
                        onChange={(e) => setCoverLetter(e.target.value)}
                        className="lp-input"
                      />
                    </div>
                    <div>
                      <label className="lp-label">Resume / CV (PDF or DOCX, max 2 MB) *</label>
                      <label className="mt-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-[var(--lp-border)] bg-[var(--lp-background)] text-xs font-bold cursor-pointer">
                        <Upload className="w-4 h-4" />
                        {resumeFile ? resumeFile.fileName : 'Select Resume File'}
                        <input
                          type="file"
                          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                          className="sr-only"
                          onChange={handleResumeChange}
                        />
                      </label>
                    </div>
                    <label className="flex items-start gap-2 text-xs cursor-pointer">
                      <input
                        type="checkbox"
                        required
                        checked={privacyAccepted}
                        onChange={(e) => setPrivacyAccepted(e.target.checked)}
                        className="mt-0.5"
                      />
                      <span>
                        I agree to the{' '}
                        <Link href="/privacy" className="underline font-bold">
                          Privacy Policy
                        </Link>{' '}
                        for processing my application.
                      </span>
                    </label>
                    <Button type="submit" variant="primary" loading={submitting} className="w-full">
                      Submit Application
                    </Button>
                  </form>
                )}
              </Card>
            </div>
          </div>
        )}
      </main>
      <MarketplaceFooter />
    </div>
  );
}
