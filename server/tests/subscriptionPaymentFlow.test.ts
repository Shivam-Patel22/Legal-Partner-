import { describe, it, expect } from 'vitest';
import mongoose from 'mongoose';
import {
  canTransitionPaymentStatus,
  type ISubscriptionInvoice,
} from '../src/models/subscriptionPayment.model.js';
import {
  getPaymentGatewayAdapter,
  sanitizeFailureReason,
} from '../src/services/paymentGateway.adapter.js';
import { buildSubscriptionInvoicePdf } from '../src/utils/pdfInvoice.js';

describe('Subscription Payment Flow Unit Safeguards', () => {
  it('enforces forward-only payment status transitions and never downgrades SUCCESS', () => {
    expect(canTransitionPaymentStatus('CREATED', 'PENDING')).toBe(true);
    expect(canTransitionPaymentStatus('CREATED', 'SUCCESS')).toBe(true);
    expect(canTransitionPaymentStatus('PENDING', 'SUCCESS')).toBe(true);
    expect(canTransitionPaymentStatus('PENDING', 'FAILED')).toBe(true);
    expect(canTransitionPaymentStatus('PENDING', 'CANCELLED')).toBe(true);

    // Delayed/out-of-order webhooks must NEVER downgrade a verified SUCCESS payment
    expect(canTransitionPaymentStatus('SUCCESS', 'FAILED')).toBe(false);
    expect(canTransitionPaymentStatus('SUCCESS', 'CANCELLED')).toBe(false);
    expect(canTransitionPaymentStatus('SUCCESS', 'PENDING')).toBe(false);
    expect(canTransitionPaymentStatus('SUCCESS', 'CREATED')).toBe(false);

    // Terminal failure/cancellation must not flip back to SUCCESS automatically
    expect(canTransitionPaymentStatus('FAILED', 'SUCCESS')).toBe(false);
    expect(canTransitionPaymentStatus('CANCELLED', 'SUCCESS')).toBe(false);
  });

  it('sanitizes gateway failure messages without leaking internal secrets or errors', () => {
    expect(sanitizeFailureReason('Card declined by issuer')).toBe('Payment declined by bank.');
    expect(sanitizeFailureReason('Insufficient balance in account')).toBe('Insufficient funds.');
    expect(sanitizeFailureReason('Payment session timeout')).toBe('Payment session expired.');
    expect(sanitizeFailureReason('Invalid webhook signature')).toBe('Payment verification failed.');
    expect(sanitizeFailureReason('MongoError: secret key leaked in stack trace')).toBe(
      'Transaction could not be completed.'
    );
    expect(sanitizeFailureReason(undefined)).toBeUndefined();
  });

  it('uses unconfigured gateway adapter safely without simulating payments', async () => {
    const adapter = getPaymentGatewayAdapter();
    expect(adapter.isConfigured).toBe(false);
    expect(adapter.name).toBe('UNCONFIGURED');

    await expect(
      adapter.createOrder({
        transactionId: 'TXN-TEST-001',
        amount: 1499,
        currency: 'INR',
        planKey: 'professional',
        planName: 'Professional',
        customerEmail: 'test@example.com',
        customerName: 'Test User',
        returnUrls: {
          success: 'https://www.mylegalteam.cv/payment/success',
          failed: 'https://www.mylegalteam.cv/payment/failed',
          pending: 'https://www.mylegalteam.cv/payment/pending',
          cancelled: 'https://www.mylegalteam.cv/payment/cancelled',
        },
      })
    ).rejects.toThrow(/awaiting official provider configuration/i);

    const verification = await adapter.verifyPayment({ transactionId: 'TXN-TEST-001' });
    expect(verification.verified).toBe(false);
    expect(verification.status).toBe('PENDING');
  });

  it('generates a valid downloadable PDF invoice without inventing legal details', () => {
    const mockInvoice = {
      invoiceNumber: 'SUB-INV-2026-ABC123',
      transactionId: 'TXN-TEST-XYZ',
      userId: new mongoose.Types.ObjectId(),
      planName: 'Professional',
      planKey: 'professional',
      billingCycle: 'monthly',
      subtotal: 1499,
      taxRate: 0,
      taxAmount: 0,
      totalAmount: 1499,
      currency: 'INR',
      status: 'PAID',
      paymentMethod: 'UPI',
      issuedAt: new Date('2026-12-22T04:00:00Z'),
      paidAt: new Date('2026-12-22T04:00:00Z'),
      subscriptionStartDate: new Date('2026-12-22T04:00:00Z'),
      subscriptionEndDate: new Date('2027-01-22T04:00:00Z'),
      customerSnapshot: {
        fullName: 'Asha Mehta',
        email: 'asha@example.com',
      },
      companySnapshot: {
        name: 'My Legal Team',
        website: 'https://www.mylegalteam.cv',
      },
    } as unknown as ISubscriptionInvoice;

    const buffer = buildSubscriptionInvoicePdf(mockInvoice);
    const pdfText = buffer.toString('utf8');

    expect(pdfText.startsWith('%PDF-1.4')).toBe(true);
    expect(pdfText.trimEnd().endsWith('%%EOF')).toBe(true);
    expect(pdfText).toContain('SUB-INV-2026-ABC123');
    expect(pdfText).toContain('TXN-TEST-XYZ');
    expect(pdfText).toContain('STATUS: PAID');
    expect(pdfText).toContain('Professional Plan');
    expect(pdfText).not.toContain('GSTIN:');
  });
});
