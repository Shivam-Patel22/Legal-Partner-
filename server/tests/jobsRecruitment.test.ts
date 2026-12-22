import { describe, it, expect } from 'vitest';
import { DEFAULT_PLAN_LIMITS } from '../src/config/subscriptionFeatures.js';
import { DEFAULT_JOB_CATEGORIES } from '../src/models/recruitment.model.js';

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
});
