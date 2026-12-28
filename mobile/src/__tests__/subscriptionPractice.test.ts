import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PLAN_FEATURES,
  getPlanDisplayName,
  getRemainingDaysLabel,
  getRequiredPlanLabel,
  getSubscriptionSourceLabel,
  getSubscriptionStatusInfo,
  hasSubscriptionFeature,
  isPlanAtLeast,
  isTaskOverdue,
  normalizePlanKey,
  validateAppointmentInput,
  validateBillingDocInput,
  validateCustomRoleInput,
  validateDepartmentInput,
  validateFollowUpInput,
  validateTaskInput,
} from '../utils/subscriptionHelpers';
import { ProviderSubscriptionEntitlements } from '../api/marketplaceTypes';

describe('Phase 4.2 — Subscription entitlement normalization & inheritance', () => {
  it('normalizes legacy and CMS plan keys while displaying Business for firm', () => {
    expect(normalizePlanKey('basic')).toBe('starter');
    expect(normalizePlanKey('pro')).toBe('professional');
    expect(normalizePlanKey('business')).toBe('firm');
    expect(normalizePlanKey('firm')).toBe('firm');
    expect(normalizePlanKey('enterprise')).toBe('enterprise');

    expect(getPlanDisplayName('firm')).toBe('Business');
    expect(getPlanDisplayName('business', 'Firm')).toBe('Business');
    expect(getPlanDisplayName('enterprise', 'Enterprise')).toBe('Enterprise');
    expect(getPlanDisplayName('professional', 'Professional')).toBe('Professional');
    expect(getPlanDisplayName('starter', 'Starter')).toBe('Starter');
    expect(getPlanDisplayName('enterprise', 'Platform Admin')).toBe('Platform Admin');
  });

  it('enforces cumulative tier inheritance so Enterprise never loses lower-tier features', () => {
    const partialEnterpriseSub: ProviderSubscriptionEntitlements = {
      isActive: true,
      isExpired: false,
      status: 'ACTIVE',
      source: 'ADMIN_GRANT',
      planKey: 'enterprise',
      rawPlanKey: 'enterprise',
      planName: 'Enterprise',
      startDate: '2026-12-01T00:00:00.000Z',
      endDate: '2027-01-31T00:00:00.000Z',
      enabledFeatures: ['customRoles', 'departmentManagement'],
      limits: { maxActiveJobs: null },
    };

    expect(hasSubscriptionFeature(partialEnterpriseSub, 'basicTaskManagement')).toBe(true);
    expect(hasSubscriptionFeature(partialEnterpriseSub, 'followUpManagement')).toBe(true);
    expect(hasSubscriptionFeature(partialEnterpriseSub, 'invoiceGenerator')).toBe(true);
    expect(hasSubscriptionFeature(partialEnterpriseSub, 'teamWorkload')).toBe(true);
    expect(hasSubscriptionFeature(partialEnterpriseSub, 'departmentManagement')).toBe(true);
    expect(isPlanAtLeast('enterprise', 'professional')).toBe(true);
    expect(isPlanAtLeast('enterprise', 'firm')).toBe(true);
  });

  it('restricts higher-tier features for active Starter and expired paid plans', () => {
    const starterSub: ProviderSubscriptionEntitlements = {
      isActive: true,
      isExpired: false,
      status: 'ACTIVE',
      source: 'DEFAULT',
      planKey: 'starter',
      rawPlanKey: 'starter',
      planName: 'Starter',
      enabledFeatures: [...DEFAULT_PLAN_FEATURES.starter],
      limits: { maxActiveJobs: 1 },
    };

    expect(hasSubscriptionFeature(starterSub, 'basicTaskManagement')).toBe(true);
    expect(hasSubscriptionFeature(starterSub, 'appointmentManagement')).toBe(true);
    expect(hasSubscriptionFeature(starterSub, 'advancedAnalytics')).toBe(false);
    expect(hasSubscriptionFeature(starterSub, 'teamWorkload')).toBe(false);
    expect(hasSubscriptionFeature(starterSub, 'departmentManagement')).toBe(false);
    expect(getRequiredPlanLabel('teamWorkload')).toBe('Business');

    const expiredSub: ProviderSubscriptionEntitlements = {
      ...starterSub,
      isActive: false,
      isExpired: true,
      status: 'EXPIRED',
      planKey: 'starter',
      rawPlanKey: 'enterprise',
      planName: 'Enterprise',
    };
    expect(hasSubscriptionFeature(expiredSub, 'customDashboard')).toBe(false);
    expect(getSubscriptionStatusInfo(expiredSub)).toEqual({ label: 'EXPIRED', tone: 'danger' });
  });

  it('treats admin-granted active subscriptions as ACTIVE with Admin Granted source', () => {
    const adminGrantSub: ProviderSubscriptionEntitlements = {
      isActive: true,
      isExpired: false,
      status: 'ACTIVE',
      source: 'ADMIN_GRANT',
      planKey: 'firm',
      rawPlanKey: 'firm',
      planName: 'Firm',
      enabledFeatures: [...DEFAULT_PLAN_FEATURES.firm],
      limits: { maxActiveJobs: 10 },
    };
    expect(getSubscriptionStatusInfo(adminGrantSub)).toEqual({ label: 'ACTIVE', tone: 'success' });
    expect(getSubscriptionSourceLabel(adminGrantSub.source)).toBe('Admin Granted');
    expect(getPlanDisplayName(adminGrantSub.planKey, adminGrantSub.planName)).toBe('Business');
  });

  it('computes remaining duration labels and overdue task states', () => {
    expect(getRemainingDaysLabel(null)).toBe('No expiry date');
    const past = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();
    expect(getRemainingDaysLabel(past)).toContain('Expired');
    expect(isTaskOverdue(past, 'TODO')).toBe(true);
    expect(isTaskOverdue(past, 'COMPLETED')).toBe(false);
  });
});

describe('Phase 4.2 — Practice Management form validators', () => {
  it('validates task, appointment, follow-up, billing, department, and role inputs', () => {
    expect(validateTaskInput({ title: '' })).toBe('Task title is required.');
    expect(validateTaskInput({ title: 'Draft reply', dueDate: 'invalid' })).toContain('valid date');
    expect(validateTaskInput({ title: 'Draft reply', dueDate: '2026-12-31' })).toBeNull();

    expect(validateAppointmentInput({ title: '', startsAt: '2026-12-30T10:00' })).toContain('required');
    expect(validateAppointmentInput({ title: 'Call', startsAt: '2026-12-30T10:00' })).toBeNull();

    expect(validateFollowUpInput({ description: 'Check NDA', followUpDate: 'bad' })).toContain('Valid');
    expect(validateFollowUpInput({ description: 'Check NDA', followUpDate: '2026-12-30' })).toBeNull();

    expect(
      validateBillingDocInput({
        customerName: 'Acme LLP',
        description: 'Retainer',
        quantity: '0',
        rate: '1000',
      })
    ).toContain('Quantity');
    expect(
      validateBillingDocInput({
        customerName: 'Acme LLP',
        description: 'Retainer',
        quantity: '2',
        rate: '5000',
        taxRate: '18',
      })
    ).toBeNull();

    expect(validateDepartmentInput('')).toBe('Department name is required.');
    expect(validateDepartmentInput('Corporate M&A')).toBeNull();

    expect(validateCustomRoleInput('')).toBe('Role name is required.');
    expect(validateCustomRoleInput('Practice Lead')).toBeNull();
  });
});
