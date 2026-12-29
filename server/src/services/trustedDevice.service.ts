import crypto from 'node:crypto';
import type { CookieOptions, Request, Response } from 'express';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { TrustedDeviceModel } from '../models/trustedDevice.model.js';

export const TRUSTED_DEVICE_COOKIE = 'lp_trusted_device';
export const CLIENT_PLATFORM_HEADER = 'x-client-platform';
export const TRUSTED_DEVICE_HEADER = 'x-trusted-device';
export const NATIVE_TOKEN_HASH_PREFIX = 'mobile:';
export const TRUSTED_DEVICE_TTL_MS = 24 * 60 * 60 * 1000; // Exactly 24 hours

export function hashTrustedDeviceToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function hashNativeTrustedDeviceToken(rawToken: string): string {
  return `${NATIVE_TOKEN_HASH_PREFIX}${hashTrustedDeviceToken(rawToken)}`;
}

export function isMobileClientRequest(req: Request): boolean {
  return (req.get(CLIENT_PLATFORM_HEADER) || '').trim().toLowerCase() === 'mobile';
}

export function getTrustedDeviceCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? 'none' : 'lax',
    maxAge: TRUSTED_DEVICE_TTL_MS,
    path: '/',
  };
}

/**
 * Generates a cryptographically secure trusted-device token after successful OTP verification,
 * persists only its SHA-256 hash in MongoDB with a fixed 24-hour expiry, and sets an HttpOnly cookie.
 */
export async function issueTrustedDevice(
  res: Response,
  userId: string,
  userAgent?: string
): Promise<void> {
  if (mongoose.connection.readyState !== 1) return;

  const rawToken = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashTrustedDeviceToken(rawToken);
  const verifiedAt = new Date();
  const expiresAt = new Date(verifiedAt.getTime() + TRUSTED_DEVICE_TTL_MS);

  await TrustedDeviceModel.create({
    userId,
    tokenHash,
    deviceName: userAgent ? userAgent.slice(0, 180) : undefined,
    verifiedAt,
    expiresAt,
  });

  res.cookie(TRUSTED_DEVICE_COOKIE, rawToken, getTrustedDeviceCookieOptions());
}

/**
 * Generates an opaque native mobile trusted-device credential after successful server-side OTP verification.
 * Stored strictly under the `mobile:` hash prefix so browser cookies and native headers can never cross-authorize.
 */
export async function issueNativeTrustedDevice(
  userId: string,
  userAgent?: string
): Promise<{ token: string; expiresAt: string } | null> {
  if (mongoose.connection.readyState !== 1) return null;

  const rawToken = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashNativeTrustedDeviceToken(rawToken);
  const verifiedAt = new Date();
  const expiresAt = new Date(verifiedAt.getTime() + TRUSTED_DEVICE_TTL_MS);

  await TrustedDeviceModel.create({
    userId,
    tokenHash,
    deviceName: userAgent ? `mobile:${userAgent}`.slice(0, 180) : 'mobile',
    verifiedAt,
    expiresAt,
  });

  return { token: rawToken, expiresAt: expiresAt.toISOString() };
}

/**
 * Checks whether the incoming browser carries a valid, unrevoked, unexpired trusted-device token
 * bound specifically to `userId`. Does NOT extend or renew `expiresAt`.
 */
export async function isTrustedDeviceValid(req: Request, userId: string): Promise<boolean> {
  const rawToken = req.cookies?.[TRUSTED_DEVICE_COOKIE] as string | undefined;
  if (!rawToken || rawToken.length < 32) return false;
  if (mongoose.connection.readyState !== 1) return false;

  const tokenHash = hashTrustedDeviceToken(rawToken);
  const record = await TrustedDeviceModel.findOne({
    userId,
    tokenHash,
    revokedAt: { $exists: false },
    expiresAt: { $gt: new Date() },
  })
    .select('_id')
    .lean();

  return Boolean(record);
}

/**
 * Checks whether an incoming native mobile request carries a valid, unrevoked, unexpired
 * `X-Trusted-Device` credential bound specifically to `userId`. Does NOT extend `expiresAt`.
 */
export async function isNativeTrustedDeviceValid(req: Request, userId: string): Promise<boolean> {
  const rawToken = (req.get(TRUSTED_DEVICE_HEADER) || '').trim();
  if (!rawToken || rawToken.length < 32) return false;
  if (mongoose.connection.readyState !== 1) return false;

  const tokenHash = hashNativeTrustedDeviceToken(rawToken);
  const record = await TrustedDeviceModel.findOne({
    userId,
    tokenHash,
    revokedAt: { $exists: false },
    expiresAt: { $gt: new Date() },
  })
    .select('_id')
    .lean();

  return Boolean(record);
}

/**
 * Revokes all active trusted devices for a user (used on password change, logout-all, or admin revocation).
 * Normal logout intentionally does NOT call this.
 */
export async function revokeAllTrustedDevices(userId: string): Promise<void> {
  if (mongoose.connection.readyState !== 1) return;
  await TrustedDeviceModel.updateMany(
    { userId, revokedAt: { $exists: false } },
    { $set: { revokedAt: new Date() } }
  );
}

export function clearTrustedDeviceCookie(res: Response): void {
  res.clearCookie(TRUSTED_DEVICE_COOKIE, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: env.isProduction ? 'none' : 'lax',
    path: '/',
  });
}
