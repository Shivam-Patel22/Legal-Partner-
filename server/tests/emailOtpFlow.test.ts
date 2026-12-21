import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import type { Server } from 'node:http';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { UserModel } from '../src/models/user.model.js';
import { EmailOtpChallengeModel } from '../src/models/emailOtp.model.js';
import { hashPasswordSync } from '../src/utils/crypto.js';
import * as brevoService from '../src/services/brevoEmail.service.js';

describe('Email OTP Two-Factor Authentication Flow', () => {
  let server: Server;
  let baseUrl = '';
  const createdUserIds: string[] = [];
  const sentOtps: Array<{ to: string; otp: string }> = [];

  beforeAll(async () => {
    process.env.FORCE_EMAIL_OTP = 'true';
    await connectDB();
    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;
    baseUrl = `http://localhost:${port}`;

    vi.spyOn(brevoService, 'sendBrevoEmail').mockImplementation(async (payload) => {
      const match = payload.textContent?.match(/\b(\d{6})\b/);
      if (match) {
        sentOtps.push({ to: payload.to, otp: match[1] });
      }
      return { messageId: `mock-msg-${Date.now()}` };
    });
  });

  afterAll(async () => {
    delete process.env.FORCE_EMAIL_OTP;
    vi.restoreAllMocks();
    if (createdUserIds.length > 0) {
      await EmailOtpChallengeModel.deleteMany({ userId: { $in: createdUserIds } });
      await UserModel.deleteMany({
        _id: { $in: createdUserIds.map((id) => new mongoose.Types.ObjectId(id)) },
      });
    }
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  async function createTestUser(role: 'CUSTOMER' | 'SUPER_ADMIN' | 'PROVIDER_ADMIN', suffix: string) {
    const email = `otp-${role.toLowerCase()}-${suffix}@test.local`;
    const user = await UserModel.create({
      email,
      passwordHash: hashPasswordSync('StrongPass123!'),
      fullName: `OTP ${role} User`,
      role,
      isActive: true,
      approvalStatus: 'APPROVED',
      emailVerified: true,
    });
    createdUserIds.push(String(user._id));
    return user.email;
  }

  it('requires 6-digit email OTP after password auth for Customer, Provider, and Admin, and prevents replay', async () => {
    const suffix = String(Date.now());
    const roles: Array<'CUSTOMER' | 'PROVIDER_ADMIN' | 'SUPER_ADMIN'> = [
      'CUSTOMER',
      'PROVIDER_ADMIN',
      'SUPER_ADMIN',
    ];

    for (const role of roles) {
      const email = await createTestUser(role, `${suffix}-${role}`);
      const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: 'StrongPass123!' }),
      });
      expect(loginRes.status).toBe(200);
      const loginJson = (await loginRes.json()) as {
        data: { otpRequired: boolean; challengeId: string; maskedEmail: string; token?: string };
      };
      expect(loginJson.data.otpRequired).toBe(true);
      expect(loginJson.data.challengeId).toBeTruthy();
      expect(loginJson.data.token).toBeUndefined();
      expect(loginRes.headers.get('set-cookie')).toBeNull();

      const sent = sentOtps.filter((item) => item.to === email).pop();
      expect(sent?.otp).toMatch(/^\d{6}$/);

      // Verify OTP
      const verifyRes = await fetch(`${baseUrl}/api/v1/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challengeId: loginJson.data.challengeId, otp: sent!.otp }),
      });
      expect(verifyRes.status).toBe(200);
      const verifyJson = (await verifyRes.json()) as {
        data: { token: string; user: { role: string } };
      };
      expect(verifyJson.data.token).toBeTruthy();
      expect(verifyJson.data.user.role).toBe(role);

      // Replay attempt must fail
      const replayRes = await fetch(`${baseUrl}/api/v1/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challengeId: loginJson.data.challengeId, otp: sent!.otp }),
      });
      expect(replayRes.status).toBe(401);

      // Logout invalidates session
      const logoutRes = await fetch(`${baseUrl}/api/v1/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${verifyJson.data.token}` },
      });
      expect(logoutRes.status).toBe(200);
    }
  });

  it('enforces max 5 incorrect OTP attempts and 60s resend cooldown', async () => {
    const email = await createTestUser('CUSTOMER', `limits-${Date.now()}`);
    const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'StrongPass123!' }),
    });
    const loginJson = (await loginRes.json()) as { data: { challengeId: string } };
    const challengeId = loginJson.data.challengeId;

    // Resend cooldown within 60s
    const resendRes = await fetch(`${baseUrl}/api/v1/auth/resend-otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ challengeId }),
    });
    expect(resendRes.status).toBe(429);

    // 5 wrong attempts lock out the challenge
    for (let i = 1; i <= 5; i++) {
      const badRes = await fetch(`${baseUrl}/api/v1/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ challengeId, otp: '000000' }),
      });
      expect(badRes.status).toBe(i < 5 ? 401 : 429);
    }
  });
});
