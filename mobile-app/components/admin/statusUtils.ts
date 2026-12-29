export type StatusTone = 'success' | 'danger' | 'warning' | 'info' | 'neutral';

const ACTIONABLE_APPROVAL_STATUSES = new Set([
  'PENDING',
  'PENDING_APPROVAL',
  'SUBMITTED',
  'UNDER_REVIEW',
]);

const SUCCESS_STATUSES = new Set(['APPROVED', 'VERIFIED', 'ACTIVE']);
const DANGER_STATUSES = new Set(['REJECTED', 'SUSPENDED', 'INACTIVE', 'ARCHIVED']);
const INFO_STATUSES = new Set(['UNDER_REVIEW', 'SUBMITTED']);
const WARNING_STATUSES = new Set(['PENDING', 'PENDING_APPROVAL', 'DRAFT', 'PAUSED']);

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
