export type StatusTone = 'success' | 'danger' | 'warning' | 'info' | 'neutral';

const ACTIONABLE_APPROVAL_STATUSES = new Set([
  'PENDING',
  'PENDING_APPROVAL',
  'SUBMITTED',
  'UNDER_REVIEW',
]);

const SUCCESS_STATUSES = new Set([
  'APPROVED',
  'VERIFIED',
  'ACTIVE',
  'PUBLISHED',
  'COMPLETED',
  'RESOLVED',
  'PAID',
  'ACCEPTED',
]);

const DANGER_STATUSES = new Set([
  'REJECTED',
  'SUSPENDED',
  'INACTIVE',
  'ARCHIVED',
  'CANCELLED',
  'FAILED',
  'OVERDUE',
  'VOID',
  'REFUNDED',
]);

const INFO_STATUSES = new Set([
  'UNDER_REVIEW',
  'SUBMITTED',
  'IN_PROGRESS',
  'NEW',
  'ISSUED',
  'QUOTATION_SENT',
]);

const WARNING_STATUSES = new Set([
  'PENDING',
  'PENDING_APPROVAL',
  'DRAFT',
  'PAUSED',
  'UNPAID',
  'PARTIALLY_PAID',
  'AWAITING_CUSTOMER_APPROVAL',
  'ADDITIONAL_INFO_REQUIRED',
]);

export function normalizeStatus(raw?: string | null, fallback = 'PENDING'): string {
  const cleaned = (raw ?? '').trim().toUpperCase();
  return cleaned || fallback;
}

export function getStatusTone(raw?: string | null): StatusTone {
  const status = normalizeStatus(raw);
  if (SUCCESS_STATUSES.has(status)) return 'success';
  if (DANGER_STATUSES.has(status)) return 'danger';
  if (INFO_STATUSES.has(status)) return 'info';
  if (WARNING_STATUSES.has(status)) return 'warning';
  return 'neutral';
}

export function mapStatusToneToBadgeTone(
  tone: StatusTone
): 'success' | 'error' | 'warning' | 'info' | 'neutral' {
  return tone === 'danger' ? 'error' : tone;
}

export function canApproveOrReject(raw?: string | null): boolean {
  return ACTIONABLE_APPROVAL_STATUSES.has(normalizeStatus(raw));
}

export function getProviderActions(verificationStatus?: string | null): {
  canVerify: boolean;
  canReject: boolean;
} {
  const status = normalizeStatus(verificationStatus);
  if (status === 'VERIFIED' || status === 'REJECTED' || status === 'SUSPENDED') {
    return { canVerify: false, canReject: false };
  }
  return { canVerify: true, canReject: true };
}
