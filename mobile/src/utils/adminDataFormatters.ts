import { normalizeStatus } from './adminStatusUtils';

export function formatAdminCurrency(
  amount?: number | string | null,
  currency = 'INR'
): string {
  if (amount === undefined || amount === null || amount === '') {
    return 'Unavailable';
  }
  const num = typeof amount === 'number' ? amount : Number(String(amount).replace(/[^0-9.-]/g, ''));
  if (!Number.isFinite(num)) {
    return String(amount);
  }
  const symbol = currency.toUpperCase() === 'INR' ? '₹' : `${currency.toUpperCase()} `;
  return `${symbol}${num.toLocaleString('en-IN')}`;
}

export function formatPlanPrice(raw?: string | number | null): string {
  if (raw === undefined || raw === null) return 'Price unavailable';
  const trimmed = String(raw).trim();
  if (!trimmed) return 'Price unavailable';
  if (trimmed === '0') return '₹0';
  if (/^[₹$€£]/.test(trimmed) || /[a-zA-Z]/.test(trimmed)) {
    return trimmed;
  }
  const num = Number(trimmed);
  if (Number.isFinite(num)) {
    return `₹${num.toLocaleString('en-IN')}`;
  }
  return trimmed;
}

export function formatDateShort(raw?: string | Date | null): string {
  if (!raw) return '—';
  const d = raw instanceof Date ? raw : new Date(raw);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(raw?: string | Date | null): string {
  if (!raw) return '—';
  const d = raw instanceof Date ? raw : new Date(raw);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function extractAdminList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    const keys = [
      'items',
      'users',
      'requests',
      'logs',
      'settings',
      'applications',
      'categories',
      'enquiries',
      'services',
      'companies',
      'bookings',
      'transactions',
      'roles',
      'plans',
      'reports',
      'rules',
      'workshops',
      'conflicts',
    ];
    for (const k of keys) {
      if (Array.isArray(obj[k])) return obj[k] as T[];
    }
  }
  return [];
}

export function getServiceModerationActions(
  tab: 'services' | 'categories' | 'jobs',
  rawStatus?: string | null
): {
  canApprove: boolean;
  canReject: boolean;
  canPause: boolean;
  canReactivate: boolean;
} {
  const status = normalizeStatus(rawStatus);
  if (tab === 'services') {
    if (status === 'PENDING_APPROVAL' || status === 'PENDING' || status === 'DRAFT') {
      return { canApprove: true, canReject: true, canPause: false, canReactivate: false };
    }
    if (status === 'ACTIVE') {
      return { canApprove: false, canReject: false, canPause: true, canReactivate: false };
    }
    if (status === 'PAUSED') {
      return { canApprove: false, canReject: false, canPause: false, canReactivate: true };
    }
    return { canApprove: false, canReject: false, canPause: false, canReactivate: false };
  }

  if (status === 'PENDING' || status === 'PENDING_APPROVAL' || status === 'DRAFT') {
    return { canApprove: true, canReject: true, canPause: false, canReactivate: false };
  }
  return { canApprove: false, canReject: false, canPause: false, canReactivate: false };
}
