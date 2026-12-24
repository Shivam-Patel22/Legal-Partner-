import { AppError } from '../middleware/errorHandler.js';
import type { SubscriptionPaymentStatus } from '../models/subscriptionPayment.model.js';
import {
  createRazorpayOrder,
  fetchRazorpayOrderPayments,
  fetchRazorpayPayment,
  getRazorpayConfigAsync,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
  type RazorpayMode,
} from './razorpay.service.js';

export interface CreateGatewayOrderInput {
  transactionId: string;
  amount: number;
  currency: string;
  planKey: string;
  planName: string;
  customerEmail: string;
  customerName: string;
  returnUrls: {
    success: string;
    failed: string;
    pending: string;
    cancelled: string;
  };
}

export interface CreateGatewayOrderResult {
  gateway: string;
  gatewayOrderId: string;
  checkoutUrl?: string;
  publicKey?: string;
  mode: 'test' | 'live';
  clientPayload?: Record<string, unknown>;
}

export interface VerifyGatewayPaymentInput {
  transactionId: string;
  gatewayOrderId?: string;
  gatewayPaymentId?: string;
  signature?: string;
  gatewayMode?: RazorpayMode;
  payload?: Record<string, unknown>;
}

export interface GatewayVerificationResult {
  verified: boolean;
  status: SubscriptionPaymentStatus;
  amount?: number;
  currency?: string;
  gatewayPaymentId?: string;
  paymentMethod?: string;
  failureReason?: string;
}

export interface ParsedWebhookEvent {
  eventId: string;
  gatewayOrderId?: string;
  transactionId?: string;
  gatewayPaymentId?: string;
  status: SubscriptionPaymentStatus;
  amount?: number;
  currency?: string;
  paymentMethod?: string;
  failureReason?: string;
}

export interface PaymentGatewayAdapter {
  readonly name: string;
  readonly isConfigured: boolean;
  createOrder(input: CreateGatewayOrderInput): Promise<CreateGatewayOrderResult>;
  verifyPayment(input: VerifyGatewayPaymentInput): Promise<GatewayVerificationResult>;
  fetchTransactionStatus(params: {
    transactionId: string;
    gatewayOrderId?: string;
    gatewayPaymentId?: string;
    gatewayMode?: RazorpayMode;
  }): Promise<GatewayVerificationResult | null>;
  verifyWebhookSignature(rawBody: string, headers: Record<string, string | string[] | undefined>): Promise<boolean>;
  parseWebhookEvent(body: unknown): ParsedWebhookEvent | null;
}

/**
 * Default adapter used until the company supplies official payment gateway
 * API documentation and credentials. Never simulates or fakes a real payment.
 */
class UnconfiguredGatewayAdapter implements PaymentGatewayAdapter {
  readonly name = 'UNCONFIGURED';
  readonly isConfigured = false;

  async createOrder(): Promise<CreateGatewayOrderResult> {
    throw new AppError(
      'Online payment gateway is awaiting official provider configuration. Please try again once payments are enabled.',
      503,
      'PAYMENT_GATEWAY_NOT_CONFIGURED'
    );
  }

  async verifyPayment(): Promise<GatewayVerificationResult> {
    return {
      verified: false,
      status: 'PENDING',
      failureReason: 'Payment gateway is not yet configured for verification.',
    };
  }

  async fetchTransactionStatus(): Promise<GatewayVerificationResult | null> {
    return null;
  }

  async verifyWebhookSignature(): Promise<boolean> {
    return false;
  }

  parseWebhookEvent(): ParsedWebhookEvent | null {
    return null;
  }
}

const unconfiguredAdapter = new UnconfiguredGatewayAdapter();

/**
 * Razorpay Standard Checkout adapter wired directly to the existing dynamic
 * encrypted credential configuration in `razorpay.service.ts`.
 */
class RazorpayGatewayAdapter implements PaymentGatewayAdapter {
  readonly name = 'RAZORPAY';
  readonly isConfigured = true;
  private readonly mode: RazorpayMode;

  constructor(mode: RazorpayMode) {
    this.mode = mode;
  }

  async createOrder(input: CreateGatewayOrderInput): Promise<CreateGatewayOrderResult> {
    const amountPaise = Math.round(input.amount * 100);
    const { order, keyId, mode } = await createRazorpayOrder({
      amountPaise,
      currency: input.currency,
      receipt: input.transactionId,
      mode: this.mode,
      notes: {
        transactionId: input.transactionId,
        planKey: input.planKey,
        planName: input.planName,
        customerEmail: input.customerEmail,
        purpose: 'subscription_plan',
      },
    });

    return {
      gateway: 'RAZORPAY',
      gatewayOrderId: order.id,
      publicKey: keyId,
      mode,
      clientPayload: {
        keyId,
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        mode,
        businessName: 'Legal Partner',
        description: `${input.planName} Plan Subscription`,
        prefill: {
          name: input.customerName,
          email: input.customerEmail,
        },
      },
    };
  }

  async verifyPayment(input: VerifyGatewayPaymentInput): Promise<GatewayVerificationResult> {
    const orderId = (input.gatewayOrderId || '').trim();
    const paymentId = (input.gatewayPaymentId || '').trim();
    const signature = (input.signature || '').trim();
    const mode: RazorpayMode = input.gatewayMode || this.mode;

    if (!orderId || !paymentId || !signature) {
      return {
        verified: false,
        status: 'FAILED',
        failureReason: 'Incomplete Razorpay payment verification details.',
      };
    }

    const sigValid = await verifyRazorpayPaymentSignature({
      orderId,
      paymentId,
      signature,
      mode,
    });
    if (!sigValid) {
      return {
        verified: false,
        status: 'FAILED',
        failureReason: 'Payment verification failed.',
      };
    }

    // Confirm payment is actually captured on Razorpay and matches the order ID
    const remotePayment = await fetchRazorpayPayment(paymentId, mode);
    if (!remotePayment) {
      return {
        verified: false,
        status: 'PENDING',
        gatewayPaymentId: paymentId,
        failureReason: 'Payment verification is pending confirmation from Razorpay.',
      };
    }

    if (remotePayment.order_id && remotePayment.order_id !== orderId) {
      return {
        verified: false,
        status: 'FAILED',
        failureReason: 'Payment verification failed.',
      };
    }

    const amountRupees = Math.round((remotePayment.amount || 0)) / 100;
    if (remotePayment.status === 'captured') {
      return {
        verified: true,
        status: 'SUCCESS',
        amount: amountRupees,
        currency: remotePayment.currency,
        gatewayPaymentId: remotePayment.id,
        paymentMethod: remotePayment.method,
      };
    }

    if (remotePayment.status === 'failed') {
      return {
        verified: false,
        status: 'FAILED',
        amount: amountRupees,
        currency: remotePayment.currency,
        gatewayPaymentId: remotePayment.id,
        failureReason: sanitizeFailureReason(remotePayment.error_description) || 'Payment failed.',
      };
    }

    return {
      verified: false,
      status: 'PENDING',
      amount: amountRupees,
      currency: remotePayment.currency,
      gatewayPaymentId: remotePayment.id,
      paymentMethod: remotePayment.method,
    };
  }

  async fetchTransactionStatus(params: {
    transactionId: string;
    gatewayOrderId?: string;
    gatewayPaymentId?: string;
    gatewayMode?: RazorpayMode;
  }): Promise<GatewayVerificationResult | null> {
    const mode: RazorpayMode = params.gatewayMode || this.mode;
    if (params.gatewayPaymentId) {
      const p = await fetchRazorpayPayment(params.gatewayPaymentId, mode);
      if (p) {
        const amountRupees = Math.round((p.amount || 0)) / 100;
        if (p.status === 'captured') {
          return {
            verified: true,
            status: 'SUCCESS',
            amount: amountRupees,
            currency: p.currency,
            gatewayPaymentId: p.id,
            paymentMethod: p.method,
          };
        }
        if (p.status === 'failed') {
          return {
            verified: false,
            status: 'FAILED',
            gatewayPaymentId: p.id,
            failureReason: sanitizeFailureReason(p.error_description) || 'Payment failed.',
          };
        }
        return { verified: false, status: 'PENDING', gatewayPaymentId: p.id, paymentMethod: p.method };
      }
    }

    if (!params.gatewayOrderId) return null;
    const payments = await fetchRazorpayOrderPayments(params.gatewayOrderId, mode);
    if (payments.length === 0) return null;

    const captured = payments.find((p) => p.status === 'captured');
    if (captured) {
      return {
        verified: true,
        status: 'SUCCESS',
        amount: Math.round((captured.amount || 0)) / 100,
        currency: captured.currency,
        gatewayPaymentId: captured.id,
        paymentMethod: captured.method,
      };
    }

    const pending = payments.find((p) => p.status === 'created' || p.status === 'authorized');
    if (pending) {
      return {
        verified: false,
        status: 'PENDING',
        gatewayPaymentId: pending.id,
        paymentMethod: pending.method,
      };
    }

    const failed = payments[0];
    return {
      verified: false,
      status: 'FAILED',
      gatewayPaymentId: failed.id,
      failureReason: sanitizeFailureReason(failed.error_description) || 'Payment failed.',
    };
  }

  async verifyWebhookSignature(
    rawBody: string,
    headers: Record<string, string | string[] | undefined>
  ): Promise<boolean> {
    const rawSig = headers['x-razorpay-signature'];
    const signature = Array.isArray(rawSig) ? rawSig[0] : rawSig || '';
    return verifyRazorpayWebhookSignature({ rawBody, signature });
  }

  parseWebhookEvent(body: unknown): ParsedWebhookEvent | null {
    const payload = body as {
      event?: string;
      payload?: {
        payment?: {
          entity?: {
            id?: string;
            order_id?: string;
            amount?: number;
            currency?: string;
            status?: string;
            method?: string;
            error_description?: string;
            notes?: { transactionId?: string };
          };
        };
        order?: {
          entity?: {
            id?: string;
            amount?: number;
            currency?: string;
            notes?: { transactionId?: string };
          };
        };
      };
    };

    const eventName = payload?.event || '';
    const payment = payload?.payload?.payment?.entity;
    const order = payload?.payload?.order?.entity;

    if (eventName === 'payment.captured' || eventName === 'order.paid') {
      const entity = payment || undefined;
      const gatewayOrderId = entity?.order_id || order?.id;
      const transactionId = entity?.notes?.transactionId || order?.notes?.transactionId;
      const rawAmount = entity?.amount ?? order?.amount;
      if (!gatewayOrderId && !transactionId) return null;
      return {
        eventId: `${eventName}:${entity?.id || gatewayOrderId || transactionId}`,
        gatewayOrderId,
        transactionId,
        gatewayPaymentId: entity?.id,
        status: 'SUCCESS',
        amount: typeof rawAmount === 'number' ? Math.round(rawAmount) / 100 : undefined,
        currency: entity?.currency || order?.currency,
        paymentMethod: entity?.method,
      };
    }

    if (eventName === 'payment.failed' && payment) {
      return {
        eventId: `${eventName}:${payment.id || payment.order_id}`,
        gatewayOrderId: payment.order_id,
        transactionId: payment.notes?.transactionId,
        gatewayPaymentId: payment.id,
        status: 'FAILED',
        amount: typeof payment.amount === 'number' ? Math.round(payment.amount) / 100 : undefined,
        currency: payment.currency,
        paymentMethod: payment.method,
        failureReason: sanitizeFailureReason(payment.error_description) || 'Payment failed.',
      };
    }

    return null;
  }
}

/**
 * Resolves the active payment gateway adapter dynamically using the existing
 * encrypted Razorpay configuration stored in MongoDB (with env fallback).
 */
export async function getActivePaymentGatewayAdapter(): Promise<PaymentGatewayAdapter> {
  try {
    const cfg = await getRazorpayConfigAsync();
    const activeConfigured =
      cfg.mode === 'live'
        ? Boolean(cfg.liveKeyId && cfg.liveKeySecret)
        : Boolean(cfg.testKeyId && cfg.testKeySecret);
    if (activeConfigured) {
      return new RazorpayGatewayAdapter(cfg.mode);
    }
  } catch {
    // Fall back gracefully if dynamic configuration lookup fails
  }
  return getPaymentGatewayAdapter();
}

export function getPaymentGatewayAdapter(): PaymentGatewayAdapter {
  const provider = (process.env.PAYMENT_GATEWAY_PROVIDER || '').trim().toUpperCase();

  switch (provider) {
    case 'RAZORPAY':
      return new RazorpayGatewayAdapter(
        (process.env.RAZORPAY_MODE || '').toLowerCase() === 'live' ? 'live' : 'test'
      );
    default:
      return unconfiguredAdapter;
  }
}

export function sanitizeFailureReason(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const text = String(raw).trim();
  if (!text) return undefined;
  // Never leak stack traces, internal error codes, keys, or verbose gateway payloads
  if (/(stack|secret|key|token|bearer|mongo|syntaxerror|typeerror|econnrefused)/i.test(text)) {
    return 'Transaction could not be completed.';
  }
  if (/insufficient/i.test(text)) return 'Insufficient funds.';
  if (/declin|reject/i.test(text)) return 'Payment declined by bank.';
  if (/expir|timeout/i.test(text)) return 'Payment session expired.';
  if (/cancel/i.test(text)) return 'Payment was cancelled before completion.';
  if (/verif|signature/i.test(text)) return 'Payment verification failed.';
  return text.length > 140 ? 'Transaction could not be completed.' : text;
}
