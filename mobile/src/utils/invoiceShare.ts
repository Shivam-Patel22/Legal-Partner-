import { InvoiceRecord, PaymentRecord } from '../api/marketplaceTypes';
import { getInvoiceDisplayStatus } from './marketplaceHelpers';

export const ALLOWED_PROVIDER_SERVICE_STATUSES = [
  'DRAFT',
  'PENDING_APPROVAL',
  'PAUSED',
  'ARCHIVED',
] as const;

export type ProviderServiceMutableStatus = (typeof ALLOWED_PROVIDER_SERVICE_STATUSES)[number];

export function getNextServiceActionStatus(currentStatus?: string | null): {
  nextStatus: ProviderServiceMutableStatus;
  buttonLabel: string;
} {
  const cur = (currentStatus || '').toUpperCase();
  if (cur === 'ACTIVE') {
    return { nextStatus: 'PAUSED', buttonLabel: 'Pause' };
  }
  return { nextStatus: 'PENDING_APPROVAL', buttonLabel: 'Submit for Approval' };
}

export function formatInvoiceShareText(
  invoice: InvoiceRecord,
  payments: PaymentRecord[] = []
): string {
  const st = getInvoiceDisplayStatus(invoice);
  const lines = [
    'MY LEGAL TEAM — INVOICE SUMMARY',
    `Invoice #: ${invoice.invoiceNumber}`,
    `Service: ${invoice.serviceName || 'Legal Service'}`,
    `Status: ${st.label}`,
    `Total: ${invoice.currency} ${invoice.totalAmount.toLocaleString('en-IN')}`,
    `Paid: ${invoice.currency} ${(invoice.amountPaid || 0).toLocaleString('en-IN')}`,
  ];
  if (invoice.providerSnapshot?.name) {
    lines.push(`From: ${invoice.providerSnapshot.name}`);
  }
  if (invoice.customerSnapshot?.name) {
    lines.push(`To: ${invoice.customerSnapshot.name}`);
  }
  if (payments.length > 0) {
    lines.push('Payments:');
    for (const p of payments) {
      lines.push(
        `- ${p.currency} ${p.amount.toLocaleString('en-IN')} (${p.status})${
          p.externalReference ? ` Ref: ${p.externalReference}` : ''
        }`
      );
    }
  }
  return lines.join('\n');
}

export function validateCmsPartnerInput(name: string): string | null {
  if (name.trim().length < 2) return 'Partner name must be at least 2 characters.';
  return null;
}

export function validateCmsTestimonialInput(input: {
  authorName: string;
  quote: string;
}): string | null {
  if (input.authorName.trim().length < 2) return 'Author name is required.';
  if (input.quote.trim().length < 10) return 'Testimonial quote must be at least 10 characters.';
  return null;
}
