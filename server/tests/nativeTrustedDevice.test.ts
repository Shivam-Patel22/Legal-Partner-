import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Server } from 'node:http';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { UserModel } from '../src/models/user.model.js';
import { TrustedDeviceModel } from '../src/models/trustedDevice.model.js';
import {
  TRUSTED_DEVICE_TTL_MS,
  hashNativeTrustedDeviceToken,
  issueNativeTrustedDevice,
  revokeAllTrustedDevices,
} from '../src/services/trustedDevice.service.js';
import { hashPasswordSync } from '../src/utils/crypto.js';
import { createSessionToken } from '../src/utils/token.js';

describe('Native 24-Hour Trusted-Device OTP (Isolated DB Integration)', () => {
  let server: Server;
  let baseUrl = '';
  const userIds: string[] = [];

  async function mkUser(emailPrefix: string) {
    const email = `${emailPrefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@test.local`;
    const password = 'StrongPass123!';
    const user = await UserModel.create({
      email,
      passwordHash: hashPasswordSync(password),
      fullName: `TD Test ${emailPrefix}`,
      role: 'CUSTOMER',
      isActive: true,
      tokenVersion: 0,
      lastOtpVerifiedAt: new Date(), // Even if user-level timestamp is fresh, mobile must NOT trust it
    });
    const id = String(user._id);
    userIds.push(id);
    const jwt = createSessionToken({ id, email, role: 'CUSTOMER', fullName: user.fullName, tokenVersion: 0 });
    return { user, id, email, password, jwt };
  }

  beforeAll(async () => {
    if (env.isProduction || env.MONGODB_URI.includes('mongodb+srv://')) {
      throw new Error('REFUSING to run native trusted-device DB tests against non-isolated/production DB.');
    }
    await connectDB();
    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;
    baseUrl = `http://localhost:${port}`;
  });

  afterAll(async () => {
    if (userIds.length > 0) {
      await TrustedDeviceModel.deleteMany({ userId: { $in: userIds } });
      await UserModel.deleteMany({ _id: { $in: userIds.map((id) => new mongoose.Types.ObjectId(id)) } });
    }
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  it('stores only hashed native credential with fixed 24h TTL and rejects cross-account/protected-API use', async () => {
    const u1 = await mkUser('td-u1');
    const u2 = await mkUser('td-u2');

    const issued = await issueNativeTrustedDevice(u1.id, 'ExpoTest/1.0');
    expect(issued).toBeTruthy();
    expect(issued!.token.length).toBeGreaterThanOrEqual(32);

    const record = await TrustedDeviceModel.findOne({ userId: u1.id }).lean();
    expect(record).toBeTruthy();
    expect(record!.tokenHash).toBe(hashNativeTrustedDeviceToken(issued!.token));
    expect(record!.tokenHash).not.toBe(issued!.token);
    const ttlDelta = record!.expiresAt.getTime() - record!.verifiedAt.getTime();
    expect(ttlDelta).toBe(TRUSTED_DEVICE_TTL_MS);

    // Trusted-device token must NOT authenticate protected APIs directly
    const meRes = await fetch(`${baseUrl}/api/v1/auth/me`, {
      headers: {
        'X-Client-Platform': 'mobile',
        'X-Trusted-Device': issued!.token,
      },
    });
    expect(meRes.status).toBe(401);

    // Invalid password must be rejected even with valid trusted-device token
    const badPwd = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Client-Platform': 'mobile',
        'X-Trusted-Device': issued!.token,
      },
      body: JSON.stringify({ email: u1.email, password: 'WrongPassword!' }),
    });
    expect(badPwd.status).toBe(401);

    // Valid password + valid native token succeeds without extending expiresAt
    const beforeExpires = record!.expiresAt.getTime();
    const okLogin = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Client-Platform': 'mobile',
        'X-Trusted-Device': issued!.token,
      },
      body: JSON.stringify({ email: u1.email, password: u1.password }),
    });
    expect(okLogin.status).toBe(200);
    const afterRecord = await TrustedDeviceModel.findById(record!._id).lean();
    expect(afterRecord!.expiresAt.getTime()).toBe(beforeExpires);

    // Revoking trust marks record revokedAt
    await revokeAllTrustedDevices(u1.id);
    const revokedRecord = await TrustedDeviceModel.findById(record!._id).lean();
    expect(revokedRecord!.revokedAt).toBeTruthy();

    // Ensure u2 cannot match u1's token
    const crossCount = await TrustedDeviceModel.countDocuments({
      userId: u2.id,
      tokenHash: hashNativeTrustedDeviceToken(issued!.token),
    });
    expect(crossCount).toBe(0);
  });
});
