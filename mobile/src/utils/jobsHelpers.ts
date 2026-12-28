import type { RawScreeningQuestion, ScreeningQuestionItem } from '../api/marketplaceTypes';

export function formatJobEnumLabel(value?: string | null): string {
  if (!value) return '';
  return value
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function formatSalaryRange(params: {
  minSalary?: number;
  maxSalary?: number;
  salaryPeriod?: string;
}): string | null {
  const { minSalary, maxSalary, salaryPeriod } = params;
  if (!minSalary && !maxSalary) return null;
  const period =
    salaryPeriod === 'MONTHLY' ? '/mo' : salaryPeriod === 'HOURLY' ? '/hr' : '/yr';
  if (minSalary && maxSalary) {
    return `₹${minSalary.toLocaleString('en-IN')} – ₹${maxSalary.toLocaleString('en-IN')}${period}`;
  }
  if (minSalary) return `From ₹${minSalary.toLocaleString('en-IN')}${period}`;
  return `Up to ₹${maxSalary!.toLocaleString('en-IN')}${period}`;
}

export function normalizeScreeningQuestions(
  raw?: readonly RawScreeningQuestion[] | null
): ScreeningQuestionItem[] {
  if (!Array.isArray(raw)) return [];
  const out: ScreeningQuestionItem[] = [];
  for (const item of raw) {
    if (typeof item === 'string') {
      const text = item.trim();
      if (text) out.push({ text, required: false });
    } else if (item && typeof item === 'object' && typeof item.text === 'string') {
      const text = item.text.trim();
      if (text) out.push({ text, required: Boolean(item.required) });
    }
  }
  return out;
}

export function isJobDeadlineExpired(deadline?: string | null, now: Date = new Date()): boolean {
  if (!deadline) return false;
  const parsed = new Date(deadline);
  if (Number.isNaN(parsed.getTime())) return false;
  const startOfTodayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return parsed.getTime() < startOfTodayUtc;
}

export function getApplicationStatusTone(
  status: string
): 'success' | 'warning' | 'alert' | 'neutral' {
  if (status === 'SELECTED' || status === 'SHORTLISTED') return 'success';
  if (status === 'INTERVIEW_SCHEDULED' || status === 'UNDER_REVIEW') return 'warning';
  if (status === 'REJECTED') return 'alert';
  return 'neutral';
}

export function canWithdrawApplication(status: string): boolean {
  return !['SELECTED', 'REJECTED', 'WITHDRAWN'].includes(status);
}

export function formatQuotaLabel(activeCount: number, maxActiveJobs: number | null): string {
  return `${activeCount} / ${maxActiveJobs === null ? 'Unlimited' : maxActiveJobs}`;
}

export function validateInterviewInput(params: {
  interviewDate: string;
  interviewTime: string;
  locationOrInstructions: string;
}): { ok: true } | { ok: false; error: string } {
  const date = params.interviewDate.trim();
  const time = params.interviewTime.trim();
  const loc = params.locationOrInstructions.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) {
    return { ok: false, error: 'Enter a valid interview date (YYYY-MM-DD).' };
  }
  if (time.length < 2) {
    return { ok: false, error: 'Enter a valid interview time (e.g. 11:00 AM).' };
  }
  if (loc.length < 2) {
    return { ok: false, error: 'Enter meeting link or location instructions.' };
  }
  return { ok: true };
}

export function validateInternalNote(body: string): { ok: true; text: string } | { ok: false; error: string } {
  const text = body.trim();
  if (!text) return { ok: false, error: 'Note text cannot be empty.' };
  if (text.length > 1000) return { ok: false, error: 'Note must be 1,000 characters or fewer.' };
  return { ok: true, text };
}
