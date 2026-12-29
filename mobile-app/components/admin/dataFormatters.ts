import { normalizeStatus } from './statusUtils';

export function formatCurrency(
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

export interface NormalizedBooking {
  id: string;
  bookingCode: string;
  status: string;
  pricingModel?: string;
  agreedPrice?: number;
  currency: string;
  requirementsSummary?: string;
  serviceTitle: string;
  companyName?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  cancelledReason?: string;
  completedAt?: string;
  createdAt?: string;
  statusHistory: Array<{
    status: string;
    changedByRole?: string;
    note?: string;
    changedAt?: string;
  }>;
}

export function normalizeBookingRecord(raw: Record<string, unknown>): NormalizedBooking {
  const serviceObj =
    (raw.serviceId && typeof raw.serviceId === 'object'
      ? (raw.serviceId as Record<string, unknown>)
      : raw.service && typeof raw.service === 'object'
        ? (raw.service as Record<string, unknown>)
        : null);
  const companyObj =
    (raw.companyId && typeof raw.companyId === 'object'
      ? (raw.companyId as Record<string, unknown>)
      : raw.company && typeof raw.company === 'object'
        ? (raw.company as Record<string, unknown>)
        : null);
  const customerObj =
    (raw.customerId && typeof raw.customerId === 'object'
      ? (raw.customerId as Record<string, unknown>)
      : raw.customer && typeof raw.customer === 'object'
        ? (raw.customer as Record<string, unknown>)
        : null);
  const customerDetails =
    raw.customerDetails && typeof raw.customerDetails === 'object'
      ? (raw.customerDetails as Record<string, unknown>)
      : null;

  const id = String(raw._id || '');
  const bookingCode = String(
    raw.bookingCode || raw.referenceCode || (id ? `BK-${id.slice(-6).toUpperCase()}` : 'N/A')
  );

  return {
    id,
    bookingCode,
    status: normalizeStatus(raw.status as string | undefined),
    pricingModel: typeof raw.pricingModel === 'string' ? raw.pricingModel : undefined,
    agreedPrice:
      typeof raw.agreedPrice === 'number'
        ? raw.agreedPrice
        : typeof raw.quotedAmount === 'number'
          ? raw.quotedAmount
          : undefined,
    currency: typeof raw.currency === 'string' && raw.currency ? raw.currency : 'INR',
    requirementsSummary:
      typeof raw.requirementsSummary === 'string'
        ? raw.requirementsSummary
        : typeof raw.notes === 'string'
          ? raw.notes
          : undefined,
    serviceTitle: String(
      serviceObj?.title || raw.serviceTitle || 'Legal Service Request'
    ),
    companyName: companyObj?.name ? String(companyObj.name) : undefined,
    customerName: customerObj?.fullName
      ? String(customerObj.fullName)
      : customerDetails?.fullName
        ? String(customerDetails.fullName)
        : undefined,
    customerEmail: customerObj?.email
      ? String(customerObj.email)
      : customerDetails?.email
        ? String(customerDetails.email)
        : undefined,
    customerPhone: customerDetails?.phone ? String(customerDetails.phone) : undefined,
    cancelledReason: typeof raw.cancelledReason === 'string' ? raw.cancelledReason : undefined,
    completedAt: typeof raw.completedAt === 'string' ? raw.completedAt : undefined,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : undefined,
    statusHistory: Array.isArray(raw.statusHistory)
      ? (raw.statusHistory as Array<{
          status: string;
          changedByRole?: string;
          note?: string;
          changedAt?: string;
        }>)
      : [],
  };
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
