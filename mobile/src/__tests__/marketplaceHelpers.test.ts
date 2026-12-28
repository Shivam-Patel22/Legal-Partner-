import { describe, expect, it } from 'vitest';
import {
  formatBookingStatus,
  getBookingStatusTone,
  getInvoiceDisplayStatus,
  getMarketplacePaymentNotice,
  isInvoicePayable,
  validateManualPaymentRef,
  validateQuotationInput,
  validateServiceInput,
} from '../utils/marketplaceHelpers';

describe('Phase 4.4 — Marketplace helpers (services, bookings, quotes, invoices)', () => {
  it('maps booking statuses cleanly to labels and tones', () => {
    expect(formatBookingStatus('QUOTATION_SENT')).toBe('QUOTATION SENT');
    expect(getBookingStatusTone('COMPLETED')).toBe('success');
    expect(getBookingStatusTone('CANCELLED')).toBe('error');
    expect(getBookingStatusTone('REJECTED')).toBe('error');
    expect(getBookingStatusTone('QUOTATION_SENT')).toBe('warning');
    expect(getBookingStatusTone('IN_PROGRESS')).toBe('info');
  });

  it('maps invoice statuses safely and never marks VOID/CANCELLED/PAID invoices payable', () => {
    expect(getInvoiceDisplayStatus({ status: 'PAID' })).toEqual({
      label: 'Paid',
      tone: 'success',
      filterBucket: 'PAID',
    });
    expect(getInvoiceDisplayStatus({ status: 'ISSUED' })).toEqual({
      label: 'Pending',
      tone: 'warning',
      filterBucket: 'PENDING',
    });
    expect(getInvoiceDisplayStatus({ status: 'VOID' })).toEqual({
      label: 'Cancelled',
      tone: 'neutral',
      filterBucket: 'CANCELLED',
    });
    expect(getInvoiceDisplayStatus({ status: 'OVERDUE' }).tone).toBe('error');

    expect(isInvoicePayable({ status: 'ISSUED', totalAmount: 5000, outstandingAmount: 5000 })).toBe(true);
    expect(isInvoicePayable({ status: 'PAID', totalAmount: 5000, outstandingAmount: 0 })).toBe(false);
    expect(isInvoicePayable({ status: 'VOID', totalAmount: 5000, outstandingAmount: 5000 })).toBe(false);
    expect(isInvoicePayable({ status: 'CANCELLED', totalAmount: 5000, outstandingAmount: 5000 })).toBe(false);
  });

  it('validates quotation, manual UTR reference, and service creation inputs', () => {
    expect(validateQuotationInput({ amount: '0', scopeNotes: 'Detailed scope here' })).toContain('greater than 0');
    expect(validateQuotationInput({ amount: '12000', scopeNotes: 'Short' })).toContain('at least 10');
    expect(validateQuotationInput({ amount: '12000', scopeNotes: 'Complete drafting & review scope' })).toBeNull();

    expect(validateManualPaymentRef({ externalReference: '12', outstandingAmount: 1000 })).toContain('at least 4');
    expect(validateManualPaymentRef({ externalReference: 'UTR123456', outstandingAmount: 0 })).toContain('no outstanding');
    expect(validateManualPaymentRef({ externalReference: 'UTR123456', outstandingAmount: 5000 })).toBeNull();

    expect(validateServiceInput({ title: 'IP', shortDescription: 'Full trademark filing', pricingModel: 'FIXED', price: '4999' })).toContain('title');
    expect(validateServiceInput({ title: 'Trademark Filing', shortDescription: 'Full trademark filing support', pricingModel: 'FIXED', price: '' })).toContain('price');
    expect(validateServiceInput({ title: 'Trademark Filing', shortDescription: 'Full trademark filing support', pricingModel: 'QUOTATION' })).toBeNull();
  });

  it('keeps marketplace payment verification messaging separate from subscriptions', () => {
    const msg = getMarketplacePaymentNotice();
    expect(msg).toContain('pending');
    expect(msg).toContain('separate');
  });
});
