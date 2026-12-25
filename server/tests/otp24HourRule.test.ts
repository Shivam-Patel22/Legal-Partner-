import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import type { Server } from 'node:http';
import mongoose from 'mongoose';
import { app } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { EmailOtpChallengeModel } from '../src/models/emailOtp.model.js';
import { UserModel } from '../src/models/user.model.js';
import { TrustedDeviceModel } from '../src/models/trustedDevice.model.js';
import { hashPassword } from '../src/utils/crypto.js';

describe('24-Hour Persistent OTP Rule Across Logout, Login & Multi-User', () => {
  const stamp = Date.now();
  const password = 'ValidPassword123!';
  const user1Email = `otp24-u1-${stamp}@mylegalteam.cv`;
  const user2Email = `otp24-u2-${stamp}@mylegalteam.cv`;

  let server: Server;
  let baseUrl = '';
  let user1Id = '';
  let user2Id = '';
  let sentOtpCount = 0;

  let prevForceOtp: string | undefined;
  let prevBrevo: string | undefined;
  let prevSenderEmail: string | undefined;
  let prevTestOtp: string | undefined;
  let prevProdTestOtp: string | undefined;

  async function postJson(path: string, body: unknown, token?: string) {
    const res = await fetch(`${baseUrl}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
    });
    const json = (await res.json()) as {
      success: boolean;
      data?: Record<string, unknown>;
      error?: { code: string; message: string };
    };
    return { status: res.status, body: json };
  }

  beforeAll(async () => {
    await connectDB();
    prevForceOtp = process.env.FORCE_EMAIL_OTP;
    prevBrevo = process.env.BREVO_API_KEY;
    prevSenderEmail = process.env.BREVO_SENDER_EMAIL;
    prevTestOtp = process.env.TEST_OTP_ENABLED;
    prevProdTestOtp = process.env.ALLOW_TEMP_PROD_TEST_OTP;

    process.env.FORCE_EMAIL_OTP = 'true';
    process.env.BREVO_API_KEY = 'xkeysib-mock-key-for-otp-test';
    process.env.BREVO_SENDER_EMAIL = 'noreply@mylegalteam.cv';

    // Intercept Brevo email API calls and extract the 6-digit OTP from HTML payload
    const realFetch = globalThis.fetch;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (url === 'https://api.brevo.com/v3/smtp/email') {
        sentOtpCount += 1;
        const payload = init?.body ? (JSON.parse(String(init.body)) as { htmlContent?: string }) : {};
        const match = payload.htmlContent?.match(/>(\d{6})</);
        (globalThis as Record<string, unknown>).__lastTestOtp = match?.[1] || '';
        return new Response(JSON.stringify({ messageId: `msg_${sentOtpCount}` }), {
          status: 201,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      return realFetch(input, init);
    });

    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    const port = (server.address() as { port: number }).port;
    baseUrl = `http://localhost:${port}`;

    const pwdHash = await hashPassword(password);
    const [u1, u2] = await Promise.all([
      UserModel.create({ fullName: 'OTP User 1', email: user1Email, passwordHash: pwdHash, role: 'CUSTOMER', isActive: true }),
      UserModel.create({ fullName: 'OTP User 2', email: user2Email, passwordHash: pwdHash, role: 'PROVIDER', isActive: true }),
    ]);
    user1Id = String(u1._id);
    user2Id = String(u2._id);
  });

  afterAll(async () => {
    vi.restoreAllMocks();
    if (prevForceOtp !== undefined) process.env.FORCE_EMAIL_OTP = prevForceOtp;
    else delete process.env.FORCE_EMAIL_OTP;
    if (prevBrevo !== undefined) process.env.BREVO_API_KEY = prevBrevo;
    else delete process.env.BREVO_API_KEY;
    if (prevSenderEmail !== undefined) process.env.BREVO_SENDER_EMAIL = prevSenderEmail;
    else delete process.env.BREVO_SENDER_EMAIL;
    if (prevTestOtp !== undefined) process.env.TEST_OTP_ENABLED = prevTestOtp;
    else delete process.env.TEST_OTP_ENABLED;
    if (prevProdTestOtp !== undefined) process.env.ALLOW_TEMP_PROD_TEST_OTP = prevProdTestOtp;
    else delete process.env.ALLOW_TEMP_PROD_TEST_OTP;

    await EmailOtpChallengeModel.deleteMany({ userId: { $in: [user1Id, user2Id] } });
    await TrustedDeviceModel.deleteMany({ userId: { $in: [user1Id, user2Id] } });
    await UserModel.deleteMany({ _id: { $in: [user1Id, user2Id] } });
    await new Promise((resolve) => server.close(resolve));
    await mongoose.connection.close();
  });

  it('requires OTP on first login, persists timestamp across logout, and skips OTP within 24h without cookies', async () => {
    // Incorrect password never bypasses auth
    const badLogin = await postJson('/api/v1/auth/login', { email: user1Email, password: 'WrongPassword!' });
    expect(badLogin.status).toBe(401);

    // 1. First login requires OTP
    const login1 = await postJson('/api/v1/auth/login', { email: user1Email, password });
    expect(login1.status).toBe(200);
    expect(login1.body.data?.otpRequired).toBe(true);
    const challengeId = String(login1.body.data?.challengeId || '');
    const otp1 = String((globalThis as Record<string, unknown>).__lastTestOtp || '');
    expect(otp1).toMatch(/^\d{6}$/);

    // 2. Verify OTP -> records lastOtpVerifiedAt on UserModel
    const verify1 = await postJson('/api/v1/auth/verify-otp', { challengeId, otp: otp1 });
    expect(verify1.status).toBe(200);
    const token1 = String(verify1.body.data?.token || '');
    expect(token1).toBeTruthy();

    const dbUserAfterVerify = await UserModel.findById(user1Id).select('lastOtpVerifiedAt').lean();
    expect(dbUserAfterVerify?.lastOtpVerifiedAt).toBeInstanceOf(Date);
    const savedTimestamp = dbUserAfterVerify!.lastOtpVerifiedAt!.getTime();

    // 3. Logout does NOT reset lastOtpVerifiedAt
    const logoutRes = await postJson('/api/v1/auth/logout', {}, token1);
    expect(logoutRes.status).toBe(200);
    const dbUserAfterLogout = await UserModel.findById(user1Id).select('lastOtpVerifiedAt').lean();
    expect(dbUserAfterLogout?.lastOtpVerifiedAt?.getTime()).toBe(savedTimestamp);

    // 4. Login again within 24 hours (with zero cookies!) -> NO OTP required
    const countBefore = sentOtpCount;
    const login2 = await postJson('/api/v1/auth/login', { email: user1Email, password });
    expect(login2.status).toBe(200);
    expect(login2.body.data?.otpRequired).toBeUndefined();
    expect(login2.body.data?.token).toBeTruthy();
    expect(sentOtpCount).toBe(countBefore);

    // 5. User 2 still requires OTP independently
    const u2Login = await postJson('/api/v1/auth/login', { email: user2Email, password });
    expect(u2Login.status).toBe(200);
    expect(u2Login.body.data?.otpRequired).toBe(true);
  });

  it('requires a new OTP after 24 hours and rejects expired OTP challenges', async () => {
    // Move User 1's lastOtpVerifiedAt back 24h + 1 minute
    const expiredWindow = new Date(Date.now() - (24 * 60 * 60 * 1000 + 60_000));
    await UserModel.updateOne({ _id: user1Id }, { $set: { lastOtpVerifiedAt: expiredWindow } });

    const loginAfter24h = await postJson('/api/v1/auth/login', { email: user1Email, password });
    expect(loginAfter24h.status).toBe(200);
    expect(loginAfter24h.body.data?.otpRequired).toBe(true);
    const challengeId = String(loginAfter24h.body.data?.challengeId || '');
    const otp = String((globalThis as Record<string, unknown>).__lastTestOtp || '');

    // Expire the OTP challenge itself -> verification must fail
    await EmailOtpChallengeModel.updateOne({ _id: challengeId }, { $set: { expiresAt: new Date(Date.now() - 1000) } });
    const expiredVerify = await postJson('/api/v1/auth/verify-otp', { challengeId, otp });
    expect(expiredVerify.status).toBe(401);
    expect(expiredVerify.body.error?.code).toBe('OTP_EXPIRED');
  });
});
