import { describe, expect, it } from 'vitest';
import {
  calculateYearlySavingsPercent,
  createIdempotencyKey,
  formatCurrencyAmount,
  getAuthoritativePlanPrice,
  getPaymentStatusInfo,
  getPlanActionState,
  getStoreBillingComplianceState,
} from '../utils/pricingHelpers';
import { PricingPlan, ProviderSubscriptionEntitlements } from '../api/marketplaceTypes';

const STARTER_PLAN: PricingPlan = {
  planKey: 'starter',
  name: 'Starter',
  monthlyPrice: 0,
  yearlyPrice: 0,
  currency: 'INR',
};

const BUSINESS_PLAN: PricingPlan = {
  planKey: 'firm',
  name: 'Firm',
  monthlyPrice: 2000,
  yearlyPrice: 19200,
  currency: 'INR',
  isRecommended: true,
};

const ENTERPRISE_PLAN: PricingPlan = {
  planKey: 'enterprise',
  name: 'Enterprise',
  isCustomPricing: true,
  currency: 'INR',
};

describe('Phase 4.3 — Pricing & store-billing compliance helpers', () => {
  it('keeps non-compliant native Razorpay checkout disabled pending store policy approval', () => {
    const state = getStoreBillingComplianceState();
    expect(state.nativeRazorpayAllowed).toBe(false);
    expect(state.reasonCode).toBe('STORE_POLICY_REVIEW_REQUIRED');
  });

  it('uses authoritative monthly/yearly prices without fabricating discounts', () => {
    expect(getAuthoritativePlanPrice(BUSINESS_PLAN, 'monthly')).toBe(2000);
    expect(getAuthoritativePlanPrice(BUSINESS_PLAN, 'yearly')).toBe(19200);
    expect(getAuthoritativePlanPrice(ENTERPRISE_PLAN, 'monthly')).toBeNull();

    expect(calculateYearlySavingsPercent(BUSINESS_PLAN)).toBe(20);
    expect(calculateYearlySavingsPercent(STARTER_PLAN)).toBeNull();
    expect(calculateYearlySavingsPercent({ planKey: 'pro', name: 'Pro', monthlyPrice: 1000, yearlyPrice: 12000 })).toBeNull();

    expect(formatCurrencyAmount(19200, 'INR')).toBe('INR 19,200');
    expect(formatCurrencyAmount(null, 'INR')).toBe('Custom');
  });

  it('normalizes Business display label and protects active admin-granted plans', () => {
    const adminGrantSub: ProviderSubscriptionEntitlements = {
      isActive: true,
      isExpired: false,
      status: 'ACTIVE',
      source: 'ADMIN_GRANT',
      planKey: 'firm',
      rawPlanKey: 'firm',
      planName: 'Firm',
      enabledFeatures: [],
      limits: {},
    };
    expect(getPlanActionState(BUSINESS_PLAN, adminGrantSub)).toEqual({
      label: 'Current Plan (Admin Granted)',
      isCurrent: true,
      isEnterpriseContact: false,
    });
    expect(getPlanActionState(ENTERPRISE_PLAN, adminGrantSub)).toEqual({
      label: 'Contact Sales',
      isCurrent: false,
      isEnterpriseContact: true,
    });

    const starterSub: ProviderSubscriptionEntitlements = {
      isActive: true,
      isExpired: false,
      status: 'ACTIVE',
      source: 'DEFAULT',
      planKey: 'starter',
      rawPlanKey: 'starter',
      planName: 'Starter',
      enabledFeatures: [],
      limits: {},
    };
    expect(getPlanActionState(BUSINESS_PLAN, starterSub).label).toBe('Upgrade to Business');
  });

  it('maps all backend payment statuses and generates deterministic idempotency keys', () => {
    expect(getPaymentStatusInfo('SUCCESS')).toEqual({ label: 'SUCCESS', tone: 'success' });
    expect(getPaymentStatusInfo('PENDING')).toEqual({ label: 'PENDING', tone: 'warning' });
    expect(getPaymentStatusInfo('CREATED')).toEqual({ label: 'CREATED', tone: 'warning' });
    expect(getPaymentStatusInfo('FAILED')).toEqual({ label: 'FAILED', tone: 'error' });
    expect(getPaymentStatusInfo('CANCELLED')).toEqual({ label: 'CANCELLED', tone: 'neutral' });

    const key = createIdempotencyKey('user_1234567890abcdef', 'firm', 'yearly', 1700000000000);
    expect(key).toBe('mob_user_1234567_firm_yearly_1700000000000');
  });
});
