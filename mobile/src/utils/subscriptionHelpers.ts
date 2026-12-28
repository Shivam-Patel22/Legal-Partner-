import { ProviderSubscriptionEntitlements } from '../api/marketplaceTypes';

export type CanonicalPlanKey = 'starter' | 'professional' | 'firm' | 'enterprise';

const PLAN_ORDER: Record<CanonicalPlanKey, number> = {
  starter: 1,
  professional: 2,
  firm: 3,
  enterprise: 4,
};

const STARTER_FEATURES = [
  'profileManagement',
  'basicDashboard',
  'clientManagement',
  'enquiryManagement',
  'appointmentManagement',
  'basicTaskManagement',
  'calendar',
  'basicNotifications',
  'subscriptionManagement',
  'paymentHistory',
  'basicActivity',
] as const;

const PROFESSIONAL_FEATURES = [
  'advancedAnalytics',
  'advancedEnquiryManagement',
  'advancedTaskManagement',
  'followUpManagement',
  'deadlineReminders',
  'advancedCalendar',
  'invoiceGenerator',
  'quotationGenerator',
  'reportExport',
  'documentTemplates',
  'monthlyReports',
  'advancedSearch',
  'advancedActivityHistory',
] as const;

const FIRM_FEATURES = [
  'teamManagement',
  'teamMemberAccounts',
  'roleBasedPermissions',
  'taskAssignment',
  'sharedCalendar',
  'teamActivityDashboard',
  'internalComments',
  'teamReports',
  'teamWorkload',
  'adminActivityLog',
  'advancedDashboardFilters',
] as const;

const ENTERPRISE_FEATURES = [
  'customRoles',
  'departmentManagement',
  'organisationMonitoring',
  'customReports',
  'bulkCSVExport',
  'customDashboard',
  'advancedAuditLogs',
  'customisationSettings',
  'prioritySupport',
] as const;

export const DEFAULT_PLAN_FEATURES: Record<CanonicalPlanKey, readonly string[]> = {
  starter: [...STARTER_FEATURES],
  professional: [...STARTER_FEATURES, ...PROFESSIONAL_FEATURES],
  firm: [...STARTER_FEATURES, ...PROFESSIONAL_FEATURES, ...FIRM_FEATURES],
  enterprise: [
    ...STARTER_FEATURES,
    ...PROFESSIONAL_FEATURES,
    ...FIRM_FEATURES,
    ...ENTERPRISE_FEATURES,
  ],
};

/**
 * Normalizes backend/CMS plan keys (including historical 'business' / 'pro' / 'basic')
 * into the canonical 4-tier hierarchy while keeping internal backend keys intact.
 */
export function normalizePlanKey(rawKey?: string | null): CanonicalPlanKey {
  const key = (rawKey || '').trim().toLowerCase();
  if (key === 'enterprise') return 'enterprise';
  if (key === 'firm' || key === 'business' || key === 'team') return 'firm';
  if (key === 'professional' || key === 'pro') return 'professional';
  return 'starter';
}

/**
 * Always renders the approved user-facing brand label ("Business" instead of "Firm").
 */
export function getPlanDisplayName(rawKey?: string | null, fallbackName?: string | null): string {
  const trimmedFallback = (fallbackName || '').trim();
  const lowerFallback = trimmedFallback.toLowerCase();
  if (lowerFallback === 'platform admin') return 'Platform Admin';
  if (lowerFallback === 'firm' || lowerFallback === 'business') return 'Business';
  const canonical = normalizePlanKey(rawKey || fallbackName);
  switch (canonical) {
    case 'enterprise':
      return 'Enterprise';
    case 'firm':
      return 'Business';
    case 'professional':
      return 'Professional';
    case 'starter':
    default:
      return trimmedFallback && lowerFallback !== 'firm' ? trimmedFallback : 'Starter';
  }
}

export function getRequiredPlanForFeature(featureKey: string): CanonicalPlanKey {
  if ((STARTER_FEATURES as readonly string[]).includes(featureKey)) return 'starter';
  if ((PROFESSIONAL_FEATURES as readonly string[]).includes(featureKey)) return 'professional';
  if ((FIRM_FEATURES as readonly string[]).includes(featureKey)) return 'firm';
  return 'enterprise';
}

export function getRequiredPlanLabel(featureKey: string): string {
  return getPlanDisplayName(getRequiredPlanForFeature(featureKey));
}

export function isPlanAtLeast(
  currentRaw?: string | null,
  requiredRaw?: string | null
): boolean {
  const current = normalizePlanKey(currentRaw);
  const required = normalizePlanKey(requiredRaw);
  return PLAN_ORDER[current] >= PLAN_ORDER[required];
}

/**
 * Centralized entitlement check using authoritative backend enabledFeatures first,
 * falling back to cumulative tier inheritance only if enabledFeatures is absent.
 */
export function hasSubscriptionFeature(
  subscription: ProviderSubscriptionEntitlements | null | undefined,
  featureKey: string
): boolean {
  if (!subscription) return false;
  if (Array.isArray(subscription.enabledFeatures) && subscription.enabledFeatures.length > 0) {
    if (subscription.enabledFeatures.includes(featureKey)) return true;
    // Defensive cumulative inheritance check for active higher-tier subscriptions
    if (subscription.isActive && !subscription.isExpired) {
      const requiredPlan = getRequiredPlanForFeature(featureKey);
      return isPlanAtLeast(subscription.planKey || subscription.rawPlanKey, requiredPlan);
    }
    return false;
  }
  if (!subscription.isActive || subscription.isExpired) {
    return (STARTER_FEATURES as readonly string[]).includes(featureKey);
  }
  const canonical = normalizePlanKey(subscription.planKey || subscription.rawPlanKey);
  return DEFAULT_PLAN_FEATURES[canonical].includes(featureKey);
}

export function getSubscriptionStatusInfo(
  subscription: ProviderSubscriptionEntitlements | null | undefined
): { label: string; tone: 'success' | 'warning' | 'danger' | 'neutral' } {
  if (!subscription) return { label: 'Loading', tone: 'neutral' };
  const status = (subscription.status || 'NONE').toUpperCase();
  if (subscription.isExpired || status === 'EXPIRED') {
    return { label: 'EXPIRED', tone: 'danger' };
  }
  if (status === 'CANCELLED') return { label: 'CANCELLED', tone: 'danger' };
  if (status === 'SUSPENDED') return { label: 'SUSPENDED', tone: 'danger' };
  if (status === 'PENDING') return { label: 'PENDING', tone: 'warning' };
  if (status === 'ACTIVE' || subscription.isActive) {
    return { label: status === 'NONE' ? 'STARTER (DEFAULT)' : 'ACTIVE', tone: 'success' };
  }
  return { label: status, tone: 'neutral' };
}

export function getSubscriptionSourceLabel(source?: string | null): string {
  switch ((source || '').toUpperCase()) {
    case 'ADMIN_GRANT':
      return 'Admin Granted';
    case 'PAYMENT':
      return 'Paid Subscription';
    case 'DEFAULT':
      return 'Default Plan';
    default:
      return 'Standard';
  }
}

export function getRemainingDaysLabel(endDate?: string | null): string {
  if (!endDate) return 'No expiry date';
  const target = Date.parse(endDate);
  if (Number.isNaN(target)) return 'Unknown';
  const diffDays = Math.ceil((target - Date.now()) / (24 * 60 * 60 * 1000));
  if (diffDays < 0) return `Expired ${Math.abs(diffDays)} day${Math.abs(diffDays) === 1 ? '' : 's'} ago`;
  if (diffDays === 0) return 'Expires today';
  return `${diffDays} day${diffDays === 1 ? '' : 's'} remaining`;
}

export function formatShortDate(value?: string | null): string {
  if (!value) return '—';
  const ts = Date.parse(value);
  if (Number.isNaN(ts)) return '—';
  return new Date(ts).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function isTaskOverdue(dueDate?: string | null, status?: string | null): boolean {
  if (!dueDate) return false;
  if (status === 'COMPLETED' || status === 'CANCELLED') return false;
  const ts = Date.parse(dueDate);
  return !Number.isNaN(ts) && ts < Date.now();
}

export function validateTaskInput(input: { title: string; dueDate?: string }): string | null {
  if (!input.title.trim()) return 'Task title is required.';
  if (input.title.trim().length > 200) return 'Task title must be 200 characters or fewer.';
  if (input.dueDate && input.dueDate.trim() && Number.isNaN(Date.parse(input.dueDate.trim()))) {
    return 'Due date must be a valid date (YYYY-MM-DD).';
  }
  return null;
}

export function validateAppointmentInput(input: {
  title: string;
  startsAt: string;
}): string | null {
  if (!input.title.trim()) return 'Appointment title is required.';
  if (!input.startsAt.trim() || Number.isNaN(Date.parse(input.startsAt.trim()))) {
    return 'Valid start date/time is required (e.g. 2026-12-30T10:30).';
  }
  return null;
}

export function validateFollowUpInput(input: {
  description: string;
  followUpDate: string;
}): string | null {
  if (!input.description.trim()) return 'Follow-up description is required.';
  if (!input.followUpDate.trim() || Number.isNaN(Date.parse(input.followUpDate.trim()))) {
    return 'Valid follow-up date is required (YYYY-MM-DD).';
  }
  return null;
}

export function validateBillingDocInput(input: {
  customerName: string;
  description: string;
  quantity: string;
  rate: string;
  taxRate?: string;
}): string | null {
  if (!input.customerName.trim()) return 'Customer name is required.';
  if (!input.description.trim()) return 'Line item description is required.';
  const qty = Number(input.quantity);
  const rate = Number(input.rate);
  if (!Number.isFinite(qty) || qty < 1) return 'Quantity must be at least 1.';
  if (!Number.isFinite(rate) || rate < 0) return 'Rate must be 0 or greater.';
  if (input.taxRate && input.taxRate.trim()) {
    const tax = Number(input.taxRate);
    if (!Number.isFinite(tax) || tax < 0 || tax > 100) return 'Tax rate must be between 0 and 100.';
  }
  return null;
}

export function validateDepartmentInput(name: string): string | null {
  if (!name.trim()) return 'Department name is required.';
  if (name.trim().length > 120) return 'Department name must be 120 characters or fewer.';
  return null;
}

export function validateCustomRoleInput(name: string): string | null {
  if (!name.trim()) return 'Role name is required.';
  if (name.trim().length > 100) return 'Role name must be 100 characters or fewer.';
  return null;
}
