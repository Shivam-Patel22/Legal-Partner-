import { InvoiceRecord } from '../api/marketplaceTypes';

export type BadgeTone = 'neutral' | 'success' | 'warning' | 'error' | 'info';

export function formatBookingStatus(status?: string | null): string {
  return (status || 'PENDING').replace(/_/g, ' ');
}

export function getBookingStatusTone(status?: string | null): BadgeTone {
  switch ((status || '').toUpperCase()) {
    case 'COMPLETED':
      return 'success';
    case 'CANCELLED':
    case 'REJECTED':
      return 'error';
    case 'QUOTATION_SENT':
    case 'UNDER_REVIEW':
    case 'PENDING':
      return 'warning';
    case 'ACCEPTED':
    case 'IN_PROGRESS':
      return 'info';
    default:
      return 'neutral';
  }
}

export function getInvoiceDisplayStatus(
  invoice: Pick<InvoiceRecord, 'status' | 'effectiveStatus' | 'paymentStatus'>
): { label: string; tone: BadgeTone; filterBucket: 'PAID' | 'PENDING' | 'CANCELLED' } {
  const raw = (invoice.paymentStatus || invoice.effectiveStatus || invoice.status || '').toUpperCase();
  if (raw === 'PAID') {
    return { label: 'Paid', tone: 'success', filterBucket: 'PAID' };
  }
  if (raw === 'VOID' || raw === 'CANCELLED') {
    return { label: 'Cancelled', tone: 'neutral', filterBucket: 'CANCELLED' };
  }
  if (raw === 'OVERDUE') {
    return { label: 'Pending (Overdue)', tone: 'error', filterBucket: 'PENDING' };
  }
  if (raw === 'PARTIALLY_PAID') {
    return { label: 'Pending (Partial)', tone: 'warning', filterBucket: 'PENDING' };
  }
  return { label: 'Pending', tone: 'warning', filterBucket: 'PENDING' };
}

export function isInvoicePayable(
  invoice: Pick<InvoiceRecord, 'status' | 'effectiveStatus' | 'paymentStatus' | 'outstandingAmount' | 'totalAmount'> | null | undefined
): boolean {
  if (!invoice) return false;
  const raw = (invoice.status || invoice.effectiveStatus || '').toUpperCase();
  if (raw === 'PAID' || raw === 'VOID' || raw === 'CANCELLED') return false;
  const outstanding = invoice.outstandingAmount ?? invoice.totalAmount ?? 0;
  return outstanding > 0;
}

export function validateQuotationInput(input: {
  amount: string;
  scopeNotes: string;
}): string | null {
  const num = Number(input.amount);
  if (!Number.isFinite(num) || num <= 0) {
    return 'Enter a valid quotation amount greater than 0.';
  }
  if (input.scopeNotes.trim().length < 10) {
    return 'Scope notes must be at least 10 characters.';
  }
  return null;
}

export function validateManualPaymentRef(input: {
  externalReference: string;
  outstandingAmount: number;
}): string | null {
  if (input.outstandingAmount <= 0) {
    return 'This invoice has no outstanding balance.';
  }
  const ref = input.externalReference.trim();
  if (ref.length < 4) {
    return 'Enter a valid UTR or transaction reference (at least 4 characters).';
  }
  return null;
}

export function validateServiceInput(input: {
  title: string;
  shortDescription: string;
  pricingModel: 'FIXED' | 'STARTING_FROM' | 'QUOTATION';
  price?: string;
}): string | null {
  if (input.title.trim().length < 3) {
    return 'Service title must be at least 3 characters.';
  }
  if (input.shortDescription.trim().length < 10) {
    return 'Short description must be at least 10 characters.';
  }
  if (input.pricingModel !== 'QUOTATION') {
    const num = Number(input.price || '');
    if (!Number.isFinite(num) || num <= 0) {
      return 'Enter a valid service price greater than 0.';
    }
  }
  return null;
}

export function getMarketplacePaymentNotice(): string {
  return 'Manual UTR/bank references are recorded as pending until verified by the provider. Digital provider subscription billing remains separate.';
}
