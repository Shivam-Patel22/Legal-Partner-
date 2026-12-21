import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';

export type RazorpayMode = 'test' | 'live';

export interface RazorpayCredentials {
  mode: RazorpayMode;
  keyId: string;
  keySecret: string;
  configured: boolean;
}

export interface RazorpayOrderResult {
  id: string;
  entity: string;
  amount: number;
  amount_paid: number;
  amount_due: number;
  currency: string;
  receipt: string;
  status: string;
}

export function getRazorpayMode(): RazorpayMode {
  return env.razorpay.mode;
}

export function getRazorpayCredentials(requestedMode?: RazorpayMode): RazorpayCredentials {
  const mode: RazorpayMode = requestedMode || getRazorpayMode();

  let keyId = mode === 'live' ? env.razorpay.liveKeyId : env.razorpay.testKeyId;
  let keySecret = mode === 'live' ? env.razorpay.liveKeySecret : env.razorpay.testKeySecret;

  // Fallback to single RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET pair if prefix matches requested mode
  if ((!keyId || !keySecret) && env.razorpay.legacyKeyId && env.razorpay.legacyKeySecret) {
    const legacyIsLive = env.razorpay.legacyKeyId.startsWith('rzp_live_');
    const legacyIsTest = env.razorpay.legacyKeyId.startsWith('rzp_test_');
    if ((mode === 'live' && legacyIsLive) || (mode === 'test' && legacyIsTest)) {
      keyId = env.razorpay.legacyKeyId;
      keySecret = env.razorpay.legacyKeySecret;
    }
  }

  return {
    mode,
    keyId,
    keySecret,
    configured: Boolean(keyId && keySecret),
  };
}

export function getRazorpayPublicStatus() {
  const activeMode = getRazorpayMode();
  const testCreds = getRazorpayCredentials('test');
  const liveCreds = getRazorpayCredentials('live');
  const activeCreds = activeMode === 'live' ? liveCreds : testCreds;

  return {
    activeMode,
    testConfigured: testCreds.configured,
    liveConfigured: liveCreds.configured,
    activeConfigured: activeCreds.configured,
    webhookConfigured: Boolean(env.razorpay.webhookSecret),
  };
}

function timingSafeHexEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function createRazorpayOrder(params: {
  amountPaise: number;
  currency: string;
  receipt: string;
  notes?: Record<string, string>;
  mode?: RazorpayMode;
}): Promise<{ order: RazorpayOrderResult; keyId: string; mode: RazorpayMode }> {
  const creds = getRazorpayCredentials(params.mode);
  if (!creds.configured) {
    throw new AppError(
      `Razorpay ${creds.mode} mode credentials are not configured on the server.`,
      503,
      'RAZORPAY_NOT_CONFIGURED'
    );
  }

  const authHeader = `Basic ${Buffer.from(`${creds.keyId}:${creds.keySecret}`).toString('base64')}`;
  let response: Response;
  try {
    response = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: authHeader,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: Math.round(params.amountPaise),
        currency: params.currency.toUpperCase(),
        receipt: params.receipt.slice(0, 40),
        notes: params.notes || {},
      }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'TimeoutError';
    throw new AppError(
      isTimeout ? 'Razorpay order request timed out.' : 'Unable to reach Razorpay API.',
      504,
      'RAZORPAY_UNREACHABLE'
    );
  }

  const rawText = await response.text();
  let parsed: Record<string, unknown> = {};
  try {
    parsed = rawText ? (JSON.parse(rawText) as Record<string, unknown>) : {};
  } catch {
    // Non-JSON response
  }

  if (!response.ok || typeof parsed.id !== 'string') {
    const errObj = parsed.error as { description?: string; code?: string } | undefined;
    throw new AppError(
      errObj?.description || `Razorpay order creation failed (HTTP ${response.status}).`,
      502,
      'RAZORPAY_ORDER_FAILED',
      { providerStatus: response.status, providerCode: errObj?.code }
    );
  }

  return {
    order: parsed as unknown as RazorpayOrderResult,
    keyId: creds.keyId,
    mode: creds.mode,
  };
}

export function verifyRazorpayPaymentSignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
  mode?: RazorpayMode;
}): boolean {
  const creds = getRazorpayCredentials(params.mode);
  if (!creds.configured) return false;
  const expected = crypto
    .createHmac('sha256', creds.keySecret)
    .update(`${params.orderId}|${params.paymentId}`)
    .digest('hex');
  return timingSafeHexEqual(expected, params.signature);
}

export function verifyRazorpayWebhookSignature(params: {
  rawBody: string;
  signature: string;
}): boolean {
  const secret = env.razorpay.webhookSecret;
  if (!secret || !params.signature) return false;
  const expected = crypto.createHmac('sha256', secret).update(params.rawBody).digest('hex');
  return timingSafeHexEqual(expected, params.signature);
}
