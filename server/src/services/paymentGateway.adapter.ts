import { AppError } from '../middleware/errorHandler.js';
import type { SubscriptionPaymentStatus } from '../models/subscriptionPayment.model.js';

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
 * Returns the active gateway-independent payment adapter.
 *
 * When the company supplies gateway credentials & API documentation:
 * 1. Implement `PaymentGatewayAdapter` in a dedicated file (e.g. `services/gateways/<provider>.adapter.ts`).
 * 2. Set `PAYMENT_GATEWAY_PROVIDER=<provider>` in server environment variables.
 * 3. Register and return that adapter here.
 */
export function getPaymentGatewayAdapter(): PaymentGatewayAdapter {
  const provider = (process.env.PAYMENT_GATEWAY_PROVIDER || '').trim().toUpperCase();

  switch (provider) {
    // Future company-provided gateway adapters plug in here without touching route logic.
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
