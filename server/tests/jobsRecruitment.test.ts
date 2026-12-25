import { describe, it, expect } from 'vitest';
import { DEFAULT_PLAN_LIMITS } from '../src/config/subscriptionFeatures.js';
import { DEFAULT_JOB_CATEGORIES } from '../src/models/recruitment.model.js';
import {
  buildPublicJobsFilter,
  computeEffectiveMaxActiveJobs,
  getStartOfTodayUtc,
} from '../src/routes/jobs.routes.js';

describe('Jobs & Recruitment Module Configuration', () => {
  it('configures default active-job posting limits across all four subscription plans', () => {
    expect(DEFAULT_PLAN_LIMITS.starter.maxActiveJobs).toBe(1);
    expect(DEFAULT_PLAN_LIMITS.professional.maxActiveJobs).toBe(3);
    expect(DEFAULT_PLAN_LIMITS.firm.maxActiveJobs).toBe(10);
    expect(DEFAULT_PLAN_LIMITS.enterprise.maxActiveJobs).toBeNull();
  });

  it('seeds all required default job categories', () => {
    expect(DEFAULT_JOB_CATEGORIES).toContain('Accounting & Finance');
    expect(DEFAULT_JOB_CATEGORIES).toContain('Legal & Compliance');
    expect(DEFAULT_JOB_CATEGORIES).toContain('Human Resources');
    expect(DEFAULT_JOB_CATEGORIES).toContain('Technology & IT');
    expect(DEFAULT_JOB_CATEGORIES).toContain('Other');
    expect(DEFAULT_JOB_CATEGORIES.length).toBeGreaterThanOrEqual(10);
  });

  it('builds a public job filter that only matches PUBLISHED and non-expired listings', () => {
    const now = new Date('2026-12-24T12:30:00.000Z');
    const filter = buildPublicJobsFilter({}, now);
    expect(filter.status).toBe('PUBLISHED');
    expect(filter.$or).toEqual([
      { applicationDeadline: { $exists: false } },
      { applicationDeadline: null },
      { applicationDeadline: { $gte: getStartOfTodayUtc(now) } },
    ]);
    expect(filter.experienceMin).toBeUndefined();
    expect(filter.maxSalary).toBeUndefined();
  });

  it('ignores empty maxExperience and minSalary query params instead of hiding jobs', () => {
    const now = new Date('2026-12-24T12:30:00.000Z');
    const filter = buildPublicJobsFilter(
      { maxExperience: '', minSalary: '   ', q: '   ', employmentType: '' },
      now
    );
    expect(filter.experienceMin).toBeUndefined();
    expect(filter.maxSalary).toBeUndefined();
    expect(filter.$and).toBeUndefined();
    expect(filter.employmentType).toBeUndefined();
  });

  it('applies valid numeric maxExperience and minSalary filters when provided', () => {
    const now = new Date('2026-12-24T12:30:00.000Z');
    const filter = buildPublicJobsFilter({ maxExperience: '0', minSalary: '300000' }, now);
    expect(filter.experienceMin).toEqual({ $lte: 0 });
    expect(filter.maxSalary).toEqual({ $gte: 300000 });
  });

  it('falls back to plan defaults when maxActiveJobs is null/undefined on non-enterprise plans', () => {
    expect(computeEffectiveMaxActiveJobs('starter', null)).toBe(1);
    expect(computeEffectiveMaxActiveJobs('starter', undefined)).toBe(1);
    expect(computeEffectiveMaxActiveJobs('professional', null)).toBe(3);
    expect(computeEffectiveMaxActiveJobs('professional', undefined)).toBe(3);
    expect(computeEffectiveMaxActiveJobs('firm', null)).toBe(10);
    expect(computeEffectiveMaxActiveJobs('business', null)).toBe(10);
    expect(computeEffectiveMaxActiveJobs('enterprise', null)).toBeNull();
    expect(computeEffectiveMaxActiveJobs('enterprise', undefined)).toBeNull();
  });

  it('respects explicit numeric maxActiveJobs overrides on any plan', () => {
    expect(computeEffectiveMaxActiveJobs('professional', 5)).toBe(5);
    expect(computeEffectiveMaxActiveJobs('starter', 0)).toBe(0);
    expect(computeEffectiveMaxActiveJobs('enterprise', 25)).toBe(25);
  });
});
