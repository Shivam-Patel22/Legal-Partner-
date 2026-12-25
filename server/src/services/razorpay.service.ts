import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';
import { SystemSettingModel } from '../models/systemSetting.model.js';
import { decryptString, encryptString, type EncryptedPayload } from '../utils/crypto.js';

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

interface StoredRazorpayConfig {
  mode?: RazorpayMode;
  testKeyId?: string;
  testKeySecretEnc?: EncryptedPayload;
  liveKeyId?: string;
  liveKeySecretEnc?: EncryptedPayload;
  webhookSecretEnc?: EncryptedPayload;
}

interface ResolvedRazorpayConfig {
  mode: RazorpayMode;
  testKeyId: string;
  testKeySecret: string;
  liveKeyId: string;
  liveKeySecret: string;
  webhookSecret: string;
  source: 'database' | 'env';
}

const SETTING_KEY = 'razorpay_config';
const CACHE_TTL_MS = 10_000;
let configCache: { value: ResolvedRazorpayConfig; expiresAt: number } | null = null;

export function invalidateRazorpayCache(): void {
  configCache = null;
}

function safeDecrypt(payload?: EncryptedPayload): string {
  if (!payload?.encryptedData || !payload?.iv || !payload?.authTag) return '';
  try {
    return decryptString(payload);
  } catch {
    return '';
  }
}

export async function getRazorpayConfigAsync(): Promise<ResolvedRazorpayConfig> {
  const now = Date.now();
  if (configCache && configCache.expiresAt > now) {
    return configCache.value;
  }

  let dbCfg: StoredRazorpayConfig | null = null;
  if (mongoose.connection.readyState === 1) {
    try {
      const doc = await SystemSettingModel.findOne({ key: SETTING_KEY }).lean();
      if (doc?.value && typeof doc.value === 'object') {
        dbCfg = doc.value as StoredRazorpayConfig;
      }
    } catch {
      // Fallback to env if DB lookup fails
    }
  }

  const dbTestSecret = safeDecrypt(dbCfg?.testKeySecretEnc);
  const dbLiveSecret = safeDecrypt(dbCfg?.liveKeySecretEnc);
  const dbWebhookSecret = safeDecrypt(dbCfg?.webhookSecretEnc);

  let testKeyId = (dbCfg?.testKeyId || env.razorpay.testKeyId || '').trim();
  let testKeySecret = (dbTestSecret || env.razorpay.testKeySecret || '').trim();
  let liveKeyId = (dbCfg?.liveKeyId || env.razorpay.liveKeyId || '').trim();
  let liveKeySecret = (dbLiveSecret || env.razorpay.liveKeySecret || '').trim();

  // Fallback to single RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET pair if prefix matches mode
  if (env.razorpay.legacyKeyId && env.razorpay.legacyKeySecret) {
    if ((!testKeyId || !testKeySecret) && env.razorpay.legacyKeyId.startsWith('rzp_test_')) {
      testKeyId = env.razorpay.legacyKeyId;
      testKeySecret = env.razorpay.legacyKeySecret;
    }
    if ((!liveKeyId || !liveKeySecret) && env.razorpay.legacyKeyId.startsWith('rzp_live_')) {
      liveKeyId = env.razorpay.legacyKeyId;
      liveKeySecret = env.razorpay.legacyKeySecret;
    }
  }

  const mode: RazorpayMode =
    dbCfg?.mode === 'live' || dbCfg?.mode === 'test' ? dbCfg.mode : env.razorpay.mode;

  const resolved: ResolvedRazorpayConfig = {
    mode,
    testKeyId,
    testKeySecret,
    liveKeyId,
    liveKeySecret,
    webhookSecret: (dbWebhookSecret || env.razorpay.webhookSecret || '').trim(),
    source: dbCfg ? 'database' : 'env',
  };

  configCache = { value: resolved, expiresAt: now + CACHE_TTL_MS };
  return resolved;
}

export async function saveRazorpayConfig(
  input: {
    mode?: RazorpayMode;
    testKeyId?: string;
    testKeySecret?: string;
    liveKeyId?: string;
    liveKeySecret?: string;
    webhookSecret?: string;
  },
  updatedBy: string
): Promise<ResolvedRazorpayConfig> {
  const existingDoc = await SystemSettingModel.findOne({ key: SETTING_KEY });
  const prev: StoredRazorpayConfig =
    existingDoc?.value && typeof existingDoc.value === 'object'
      ? { ...(existingDoc.value as StoredRazorpayConfig) }
      : {};

  const next: StoredRazorpayConfig = { ...prev };
  if (input.mode === 'test' || input.mode === 'live') {
    next.mode = input.mode;
  }
  if (typeof input.testKeyId === 'string') {
    next.testKeyId = input.testKeyId.trim();
  }
  if (typeof input.testKeySecret === 'string' && input.testKeySecret.trim()) {
    next.testKeySecretEnc = encryptString(input.testKeySecret.trim());
  }
  if (typeof input.liveKeyId === 'string') {
    next.liveKeyId = input.liveKeyId.trim();
  }
  if (typeof input.liveKeySecret === 'string' && input.liveKeySecret.trim()) {
    next.liveKeySecretEnc = encryptString(input.liveKeySecret.trim());
  }
  if (typeof input.webhookSecret === 'string' && input.webhookSecret.trim()) {
    next.webhookSecretEnc = encryptString(input.webhookSecret.trim());
  }

  if (existingDoc) {
    existingDoc.value = next;
    existingDoc.updatedBy = updatedBy;
    await existingDoc.save();
  } else {
    await SystemSettingModel.create({
      key: SETTING_KEY,
      value: next,
      category: 'SYSTEM',
      label: 'Razorpay Payment Gateway Configuration',
      description: 'Encrypted Razorpay test/live credentials and active payment mode',
      updatedBy,
    });
  }

  invalidateRazorpayCache();
  return getRazorpayConfigAsync();
}

export async function getRazorpayPublicStatusAsync(includePublicKeyIds = false) {
  const cfg = await getRazorpayConfigAsync();
  const testConfigured = Boolean(cfg.testKeyId && cfg.testKeySecret);
  const liveConfigured = Boolean(cfg.liveKeyId && cfg.liveKeySecret);
  const activeConfigured = cfg.mode === 'live' ? liveConfigured : testConfigured;

  return {
    activeMode: cfg.mode,
    testConfigured,
    liveConfigured,
    activeConfigured,
    webhookConfigured: Boolean(cfg.webhookSecret),
    source: cfg.source,
    ...(includePublicKeyIds
      ? {
          testKeyId: cfg.testKeyId || '',
          liveKeyId: cfg.liveKeyId || '',
        }
      : {}),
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
  const cfg = await getRazorpayConfigAsync();
  const mode: RazorpayMode = params.mode || cfg.mode;
  const keyId = mode === 'live' ? cfg.liveKeyId : cfg.testKeyId;
  const keySecret = mode === 'live' ? cfg.liveKeySecret : cfg.testKeySecret;

  if (!keyId || !keySecret) {
    throw new AppError(
      `Razorpay ${mode} mode credentials are not configured.`,
      503,
      'RAZORPAY_NOT_CONFIGURED'
    );
  }

  const authHeader = `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`;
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
    keyId,
    mode,
  };
}

export async function verifyRazorpayPaymentSignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
  mode?: RazorpayMode;
}): Promise<boolean> {
  const cfg = await getRazorpayConfigAsync();
  const mode: RazorpayMode = params.mode || cfg.mode;
  const keySecret = mode === 'live' ? cfg.liveKeySecret : cfg.testKeySecret;
  if (!keySecret) return false;
  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${params.orderId}|${params.paymentId}`)
    .digest('hex');
  return timingSafeHexEqual(expected, params.signature);
}

export interface RazorpayPaymentEntity {
  id: string;
  entity: string;
  amount: number;
  currency: string;
  status: string;
  order_id?: string;
  method?: string;
  error_description?: string;
}

export async function fetchRazorpayPayment(
  paymentId: string,
  modeOverride?: RazorpayMode
): Promise<RazorpayPaymentEntity | null> {
  const cfg = await getRazorpayConfigAsync();
  const mode: RazorpayMode = modeOverride || cfg.mode;
  const keyId = mode === 'live' ? cfg.liveKeyId : cfg.testKeyId;
  const keySecret = mode === 'live' ? cfg.liveKeySecret : cfg.testKeySecret;
  if (!keyId || !keySecret || !paymentId) return null;

  const authHeader = `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`;
  try {
    const response = await fetch(
      `https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`,
      {
        method: 'GET',
        headers: { Authorization: authHeader },
        signal: AbortSignal.timeout(10_000),
      }
    );
    if (!response.ok) return null;
    const data = (await response.json()) as RazorpayPaymentEntity;
    return data && typeof data.id === 'string' ? data : null;
  } catch {
    return null;
  }
}

export async function fetchRazorpayOrderPayments(
  orderId: string,
  modeOverride?: RazorpayMode
): Promise<RazorpayPaymentEntity[]> {
  const cfg = await getRazorpayConfigAsync();
  const mode: RazorpayMode = modeOverride || cfg.mode;
  const keyId = mode === 'live' ? cfg.liveKeyId : cfg.testKeyId;
  const keySecret = mode === 'live' ? cfg.liveKeySecret : cfg.testKeySecret;
  if (!keyId || !keySecret || !orderId) return [];

  const authHeader = `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`;
  try {
    const response = await fetch(
      `https://api.razorpay.com/v1/orders/${encodeURIComponent(orderId)}/payments`,
      {
        method: 'GET',
        headers: { Authorization: authHeader },
        signal: AbortSignal.timeout(10_000),
      }
    );
    if (!response.ok) return [];
    const data = (await response.json()) as { items?: RazorpayPaymentEntity[] };
    return Array.isArray(data?.items) ? data.items : [];
  } catch {
    return [];
  }
}

export async function verifyRazorpayWebhookSignature(params: {
  rawBody: string;
  signature: string;
}): Promise<boolean> {
  const cfg = await getRazorpayConfigAsync();
  if (!cfg.webhookSecret || !params.signature) return false;
  const expected = crypto.createHmac('sha256', cfg.webhookSecret).update(params.rawBody).digest('hex');
  return timingSafeHexEqual(expected, params.signature);
}

export async function createRazorpayRefund(params: {
  paymentId: string;
  amountPaise?: number;
  notes?: Record<string, string>;
  mode?: RazorpayMode;
}): Promise<{ id: string; status: string; amount: number }> {
  const cfg = await getRazorpayConfigAsync();
  const mode: RazorpayMode = params.mode || cfg.mode;
  const keyId = mode === 'live' ? cfg.liveKeyId : cfg.testKeyId;
  const keySecret = mode === 'live' ? cfg.liveKeySecret : cfg.testKeySecret;

  if (!keyId || !keySecret) {
    throw new AppError(
      `Razorpay ${mode} mode credentials are not configured for refunds.`,
      503,
      'RAZORPAY_NOT_CONFIGURED'
    );
  }

  const authHeader = `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString('base64')}`;
  let response: Response;
  try {
    response = await fetch(
      `https://api.razorpay.com/v1/payments/${encodeURIComponent(params.paymentId)}/refund`,
      {
        method: 'POST',
        headers: {
          Authorization: authHeader,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...(params.amountPaise ? { amount: Math.round(params.amountPaise) } : {}),
          ...(params.notes ? { notes: params.notes } : {}),
        }),
        signal: AbortSignal.timeout(10_000),
      }
    );
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'TimeoutError';
    throw new AppError(
      isTimeout ? 'Razorpay refund request timed out.' : 'Unable to reach Razorpay refund API.',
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
      errObj?.description || `Razorpay refund failed (HTTP ${response.status}).`,
      502,
      'RAZORPAY_REFUND_FAILED',
      { providerStatus: response.status, providerCode: errObj?.code }
    );
  }

  return {
    id: parsed.id,
    status: typeof parsed.status === 'string' ? parsed.status : 'processed',
    amount: typeof parsed.amount === 'number' ? parsed.amount : params.amountPaise || 0,
  };
}
