import { PricingPlan, ProviderSubscriptionEntitlements } from '../api/marketplaceTypes';
import { getPlanDisplayName, isPlanAtLeast, normalizePlanKey } from './subscriptionHelpers';

export type BillingCycle = 'monthly' | 'yearly';

export interface StoreBillingComplianceState {
  nativeRazorpayAllowed: boolean;
  reasonCode: 'STORE_POLICY_REVIEW_REQUIRED';
  message: string;
}

/**
 * Digital provider subscriptions consumed inside the mobile app require
 * Google Play Billing / Apple In-App Purchase (or an approved alternative
 * billing enrollment). Keep unapproved external checkout disabled until
 * explicit platform-compliant billing approval is obtained.
 */
export function getStoreBillingComplianceState(): StoreBillingComplianceState {
  return {
    nativeRazorpayAllowed: false,
    reasonCode: 'STORE_POLICY_REVIEW_REQUIRED',
    message:
      'In-app checkout for digital subscriptions is disabled pending Google Play Billing / Apple In-App Purchase compliance and a custom Expo development build.',
  };
}

export function getAuthoritativePlanPrice(
  plan: PricingPlan,
  billingCycle: BillingCycle
): number | null {
  if (plan.isCustomPricing) return null;
  const raw = billingCycle === 'yearly' ? plan.yearlyPrice : plan.monthlyPrice;
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 0) return null;
  return raw;
}

export function calculateYearlySavingsPercent(plan: PricingPlan): number | null {
  if (
    typeof plan.monthlyPrice !== 'number' ||
    typeof plan.yearlyPrice !== 'number' ||
    plan.monthlyPrice <= 0 ||
    plan.yearlyPrice <= 0
  ) {
    return null;
  }
  const annualBaseline = plan.monthlyPrice * 12;
  if (plan.yearlyPrice >= annualBaseline) return null;
  const pct = Math.round(((annualBaseline - plan.yearlyPrice) / annualBaseline) * 100);
  return pct > 0 ? pct : null;
}

export function formatCurrencyAmount(amount: number | null | undefined, currency = 'INR'): string {
  if (typeof amount !== 'number' || !Number.isFinite(amount)) return 'Custom';
  if (amount === 0) return `${currency} 0`;
  return `${currency} ${amount.toLocaleString('en-IN')}`;
}

export function getPlanActionState(
  plan: PricingPlan,
  currentSub: ProviderSubscriptionEntitlements | null | undefined
): { label: string; isCurrent: boolean; isEnterpriseContact: boolean } {
  const planCanonical = normalizePlanKey(plan.planKey);
  const currentCanonical = currentSub
    ? normalizePlanKey(currentSub.planKey || currentSub.rawPlanKey)
    : null;
  const isCurrentActive = Boolean(
    currentSub && currentSub.isActive && !currentSub.isExpired && currentCanonical === planCanonical
  );

  if (planCanonical === 'enterprise' && plan.isCustomPricing) {
    return {
      label: isCurrentActive ? 'Current Plan (Enterprise)' : 'Contact Sales',
      isCurrent: isCurrentActive,
      isEnterpriseContact: true,
    };
  }
  if (isCurrentActive) {
    return {
      label: currentSub?.source === 'ADMIN_GRANT' ? 'Current Plan (Admin Granted)' : 'Current Plan',
      isCurrent: true,
      isEnterpriseContact: false,
    };
  }
  if (currentSub?.isExpired && currentCanonical === planCanonical) {
    return {
      label: 'Renew Plan',
      isCurrent: false,
      isEnterpriseContact: false,
    };
  }
  if (currentCanonical && isPlanAtLeast(planCanonical, currentCanonical) && planCanonical !== currentCanonical) {
    return {
      label: `Upgrade to ${getPlanDisplayName(plan.planKey, plan.name)}`,
      isCurrent: false,
      isEnterpriseContact: false,
    };
  }
  return {
    label: `Select ${getPlanDisplayName(plan.planKey, plan.name)}`,
    isCurrent: false,
    isEnterpriseContact: false,
  };
}

export function getPaymentStatusInfo(
  status?: string | null
): { label: string; tone: 'success' | 'warning' | 'error' | 'neutral' } {
  switch ((status || '').toUpperCase()) {
    case 'SUCCESS':
      return { label: 'SUCCESS', tone: 'success' };
    case 'PENDING':
      return { label: 'PENDING', tone: 'warning' };
    case 'CREATED':
      return { label: 'CREATED', tone: 'warning' };
    case 'FAILED':
      return { label: 'FAILED', tone: 'error' };
    case 'CANCELLED':
      return { label: 'CANCELLED', tone: 'neutral' };
    default:
      return { label: (status || 'UNKNOWN').toUpperCase(), tone: 'neutral' };
  }
}

export function createIdempotencyKey(
  userId: string,
  planKey: string,
  billingCycle: BillingCycle,
  timestampMs = Date.now()
): string {
  return `mob_${userId.slice(0, 12)}_${planKey.toLowerCase()}_${billingCycle}_${timestampMs}`;
}
