import { describe, expect, it } from 'vitest';
import {
  buildMarketplaceInvoicePdf,
  sanitizePdfFilename,
  type MarketplaceInvoicePdfInput,
} from '../src/utils/pdfInvoice.js';

function baseInvoice(overrides: Partial<MarketplaceInvoicePdfInput> = {}): MarketplaceInvoicePdfInput {
  return {
    invoiceNumber: 'INV-TEST-001',
    serviceName: 'Corporate Filing & Advisory',
    status: 'PAID',
    currency: 'INR',
    issuedAt: '2026-12-20T10:00:00.000Z',
    dueDate: '2027-01-03T10:00:00.000Z',
    paidAt: '2026-12-21T12:30:00.000Z',
    subtotal: 10000,
    discountAmount: 500,
    taxRate: 18,
    taxAmount: 1710,
    totalAmount: 11210,
    amountPaid: 11210,
    outstandingAmount: 0,
    paymentTerms: 'Due within 14 days of issue',
    notes: 'Thank you for your business.',
    bookingCode: 'LP-BK-TEST01',
    lineItems: [
      { description: 'Company Incorporation Filing', quantity: 1, unitPrice: 10000, amount: 10000 },
    ],
    providerSnapshot: {
      name: 'Apex Legal Associates LLP',
      address: '120 Nariman Point, Mumbai, Maharashtra 400021',
      email: 'billing@apexlegal.example',
      phone: '+91 22 5555 0100',
    },
    customerSnapshot: {
      name: 'Riya Sharma',
      companyName: 'Horizon Tech Pvt Ltd',
      billingAddress: '45 MG Road, Bengaluru 560001',
      email: 'riya@horizontech.example',
    },
    ...overrides,
  };
}

describe('Marketplace Invoice PDF Generator (DB-independent unit tests)', () => {
  it('sanitizes invoice filenames safely against header injection and path traversal', () => {
    expect(sanitizePdfFilename('INV-2026/01\r\nSet-Cookie: bad')).toBe('INV-2026_01Set-Cookie_bad');
    expect(sanitizePdfFilename('../../../etc/passwd')).toBe('etc_passwd');
    expect(sanitizePdfFilename('')).toBe('invoice');
    expect(sanitizePdfFilename('A'.repeat(120)).length).toBeLessThanOrEqual(64);
  });

  it('generates a valid single-page PDF 1.4 buffer for a standard Paid invoice without mutating input', () => {
    const input = baseInvoice();
    const snapshot = JSON.stringify(input);
    const buf = buildMarketplaceInvoicePdf(input, [
      {
        amount: 11210,
        currency: 'INR',
        status: 'PAID',
        paymentMethod: 'BANK_TRANSFER',
        externalReference: 'UTR123456789',
        receiptNumber: 'RCPT-001',
      },
    ]);
    const text = buf.toString('utf8');

    expect(text.startsWith('%PDF-1.4')).toBe(true);
    expect(text.trimEnd().endsWith('%%EOF')).toBe(true);
    expect(text).toContain('/Count 1');
    expect(text).toContain('MY LEGAL TEAM');
    expect(text).toContain('INV-TEST-001');
    expect(text).toContain('STATUS: PAID');
    expect(text).toContain('Apex Legal Associates LLP');
    expect(text).toContain('Riya Sharma');
    expect(text).toContain('UTR123456789');
    expect(text).toContain('RCPT-001');
    expect(text).not.toContain('GSTIN:'); // Never invents missing GSTIN
    expect(JSON.stringify(input)).toBe(snapshot);
  });

  it('displays PENDING status and balance due for unpaid invoices', () => {
    const buf = buildMarketplaceInvoicePdf(
      baseInvoice({
        status: 'ISSUED',
        amountPaid: 0,
        outstandingAmount: 11210,
        paidAt: undefined,
      })
    );
    const text = buf.toString('utf8');
    expect(text).toContain('STATUS: PENDING');
    expect(text).not.toContain('STATUS: PAID');
    expect(text).toContain('Balance Due:');
    expect(text).toContain('INR 11,210.00');
  });

  it('displays CANCELLED status for VOID invoices', () => {
    const buf = buildMarketplaceInvoicePdf(baseInvoice({ status: 'VOID' }));
    expect(buf.toString('utf8')).toContain('STATUS: CANCELLED');
  });

  it('handles Unicode (rupee symbol, dashes, smart quotes), long addresses, and multi-page line items', () => {
    const manyItems = Array.from({ length: 40 }, (_, i) => ({
      description: `Legal Review — Clause Set #${i + 1} for “Master Services Agreement” (₹500 ref)`,
      quantity: 1,
      unitPrice: 500,
      amount: 500,
    }));
    const buf = buildMarketplaceInvoicePdf(
      baseInvoice({
        invoiceNumber: 'INV-MULTI-040',
        lineItems: manyItems,
        subtotal: 20000,
        discountAmount: 0,
        taxRate: 0,
        taxAmount: 0,
        totalAmount: 20000,
        amountPaid: 0,
        outstandingAmount: 20000,
        status: 'ISSUED',
        providerSnapshot: {
          name: 'Very Long Legal Advisory Firm Name With Multiple Practice Specialties LLP',
          address:
            'Suite 1405, Tower B, International Trade Centre, Bandra Kurla Complex, Mumbai, Maharashtra 400051, India',
        },
      })
    );
    const text = buf.toString('utf8');
    expect(text.startsWith('%PDF-1.4')).toBe(true);
    expect(text.trimEnd().endsWith('%%EOF')).toBe(true);
    expect(text).toContain('Page 1 of 3');
    expect(text).toContain('Page 2 of 3');
    expect(text).toContain('Page 3 of 3');
    expect(text).toContain('INR 500 ref');
  });
});
