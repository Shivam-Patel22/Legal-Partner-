import { describe, expect, it } from 'vitest';
import {
  ALLOWED_PROVIDER_SERVICE_STATUSES,
  formatInvoiceShareText,
  getNextServiceActionStatus,
  validateCmsPartnerInput,
  validateCmsTestimonialInput,
} from '../utils/invoiceShare';

describe('Phase 7.1 — Service status fix, Invoice share & CMS validators', () => {
  it('never emits ACTIVE in provider PATCH /services/:id status transitions', () => {
    expect(ALLOWED_PROVIDER_SERVICE_STATUSES).not.toContain('ACTIVE');
    expect(getNextServiceActionStatus('ACTIVE')).toEqual({
      nextStatus: 'PAUSED',
      buttonLabel: 'Pause',
    });
    expect(getNextServiceActionStatus('PAUSED')).toEqual({
      nextStatus: 'PENDING_APPROVAL',
      buttonLabel: 'Submit for Approval',
    });
    expect(getNextServiceActionStatus('DRAFT').nextStatus).toBe('PENDING_APPROVAL');
  });

  it('formats invoice summary text accurately with Paid/Pending/Cancelled labels', () => {
    const text = formatInvoiceShareText(
      {
        _id: 'inv-1',
        invoiceNumber: 'INV-1001',
        serviceName: 'Trademark Filing',
        status: 'VOID',
        subtotal: 5000,
        taxAmount: 900,
        totalAmount: 5900,
        amountPaid: 0,
        currency: 'INR',
        issuedAt: '2026-12-20T00:00:00.000Z',
        lineItems: [],
        providerSnapshot: { name: 'Lex Advisors' },
        customerSnapshot: { name: 'Acme Pvt Ltd' },
      },
      [
        {
          _id: 'p-1',
          amount: 1000,
          currency: 'INR',
          status: 'PENDING',
          externalReference: 'UTR1234',
          createdAt: '2026-12-21T00:00:00.000Z',
        },
      ]
    );
    expect(text).toContain('INV-1001');
    expect(text).toContain('Status: Cancelled');
    expect(text).toContain('From: Lex Advisors');
    expect(text).toContain('To: Acme Pvt Ltd');
    expect(text).toContain('UTR1234');
  });

  it('validates CMS partner and testimonial inputs', () => {
    expect(validateCmsPartnerInput('A')).toContain('at least 2');
    expect(validateCmsPartnerInput('Global Law Partners')).toBeNull();
    expect(validateCmsTestimonialInput({ authorName: 'A', quote: 'Great legal team!' })).toContain('Author');
    expect(validateCmsTestimonialInput({ authorName: 'Asha', quote: 'Short' })).toContain('at least 10');
    expect(validateCmsTestimonialInput({ authorName: 'Asha', quote: 'Fast and trustworthy service.' })).toBeNull();
  });
});
