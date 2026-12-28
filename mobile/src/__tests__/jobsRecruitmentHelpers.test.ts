import { describe, it, expect } from 'vitest';
import {
  canWithdrawApplication,
  formatJobEnumLabel,
  formatQuotaLabel,
  formatSalaryRange,
  getApplicationStatusTone,
  isJobDeadlineExpired,
  normalizeScreeningQuestions,
  validateInternalNote,
  validateInterviewInput,
} from '../utils/jobsHelpers';

describe('Phase 4.1 Jobs & Recruitment Helpers', () => {
  it('formats enum labels and salary ranges cleanly', () => {
    expect(formatJobEnumLabel('INTERVIEW_SCHEDULED')).toBe('Interview Scheduled');
    expect(formatSalaryRange({ minSalary: 500000, maxSalary: 800000, salaryPeriod: 'ANNUALLY' })).toContain('/yr');
    expect(formatSalaryRange({ minSalary: 30000, salaryPeriod: 'MONTHLY' })).toContain('/mo');
    expect(formatSalaryRange({})).toBeNull();
  });

  it('normalizes legacy string and object screening questions', () => {
    expect(
      normalizeScreeningQuestions([
        '  Years of litigation experience?  ',
        { text: 'Bar council number', required: true },
        { text: '   ', required: false },
      ])
    ).toEqual([
      { text: 'Years of litigation experience?', required: false },
      { text: 'Bar council number', required: true },
    ]);
  });

  it('checks UTC deadline expiry accurately', () => {
    const now = new Date('2026-12-28T10:00:00.000Z');
    expect(isJobDeadlineExpired('2026-12-27T23:59:59.999Z', now)).toBe(true);
    expect(isJobDeadlineExpired('2026-12-28T00:00:00.000Z', now)).toBe(false);
    expect(isJobDeadlineExpired('2027-01-15T23:59:59.999Z', now)).toBe(false);
    expect(isJobDeadlineExpired(undefined, now)).toBe(false);
  });

  it('maps application statuses, withdrawal rules, and quotas accurately', () => {
    expect(getApplicationStatusTone('SELECTED')).toBe('success');
    expect(getApplicationStatusTone('INTERVIEW_SCHEDULED')).toBe('warning');
    expect(getApplicationStatusTone('REJECTED')).toBe('alert');
    expect(canWithdrawApplication('APPLIED')).toBe(true);
    expect(canWithdrawApplication('SHORTLISTED')).toBe(true);
    expect(canWithdrawApplication('SELECTED')).toBe(false);
    expect(canWithdrawApplication('WITHDRAWN')).toBe(false);
    expect(formatQuotaLabel(2, 3)).toBe('2 / 3');
    expect(formatQuotaLabel(5, null)).toBe('5 / Unlimited');
  });

  it('validates interview scheduling and internal applicant notes', () => {
    expect(
      validateInterviewInput({
        interviewDate: '2027-01-15',
        interviewTime: '11:00 AM',
        locationOrInstructions: 'https://meet.example.com/room',
      })
    ).toEqual({ ok: true });
    expect(
      validateInterviewInput({
        interviewDate: '15-01-2027',
        interviewTime: '11:00 AM',
        locationOrInstructions: 'Office',
      }).ok
    ).toBe(false);
    expect(
      validateInterviewInput({
        interviewDate: '2027-01-15',
        interviewTime: '',
        locationOrInstructions: 'Office',
      }).ok
    ).toBe(false);
    expect(validateInternalNote('  Strong litigation background.  ')).toEqual({
      ok: true,
      text: 'Strong litigation background.',
    });
    expect(validateInternalNote('   ').ok).toBe(false);
    expect(validateInternalNote('a'.repeat(1001)).ok).toBe(false);
  });
});
