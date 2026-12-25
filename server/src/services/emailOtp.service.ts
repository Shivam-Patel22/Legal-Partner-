import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { EmailOtpChallengeModel } from '../models/emailOtp.model.js';
import { AppError } from '../middleware/errorHandler.js';
import { sendBrevoEmail } from './brevoEmail.service.js';

const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes
const RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds
const MAX_ATTEMPTS = 5;
const MAX_RESENDS_PER_HOUR = 5;

export interface OtpUserSnapshot {
  id: string;
  email: string;
  role: string;
  fullName: string;
  companyId?: string;
  firmId?: string;
}

export const TEST_OTP_ALLOWLIST: ReadonlySet<string> = new Set([
  'test.starter@mylegalteam.cv',
  'test.professional@mylegalteam.cv',
  'test.firm@mylegalteam.cv',
  'test.enterprise@mylegalteam.cv',
]);

export function isTestOtpEnabled(): boolean {
  if (process.env.TEST_OTP_ENABLED !== 'true') return false;
  if (process.env.NODE_ENV !== 'production') return true;
  return process.env.ALLOW_TEMP_PROD_TEST_OTP === 'true';
}

export function getTestOtpForEmail(email: string): string | null {
  if (!isTestOtpEnabled()) return null;
  const normalized = (email || '').trim().toLowerCase();
  if (!TEST_OTP_ALLOWLIST.has(normalized)) return null;
  const code = (process.env.TEST_OTP_CODE || '').trim();
  return /^\d{6}$/.test(code) ? code : null;
}

export function isEmailOtpEnabled(): boolean {
  return (
    Boolean(process.env.BREVO_API_KEY?.trim()) ||
    process.env.FORCE_EMAIL_OTP === 'true' ||
    isTestOtpEnabled()
  );
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!local || !domain) return '***';
  if (local.length <= 2) return `${local[0] || '*'}***@${domain}`;
  return `${local[0]}***${local[local.length - 1]}@${domain}`;
}

function generateSixDigitOtp(): string {
  return crypto.randomInt(100000, 1000000).toString();
}

function hashOtp(challengeId: string, otp: string): string {
  return crypto.createHash('sha256').update(`${challengeId}:${otp}`).digest('hex');
}

function timingSafeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'hex');
  const bufB = Buffer.from(b, 'hex');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

async function dispatchOtpEmail(email: string, fullName: string, otp: string): Promise<void> {
  const subject = 'My Legal Team — Your Sign-In Verification Code';
  const textContent = `Hello ${fullName || 'User'},\n\nYour 6-digit verification code is: ${otp}\n\nThis code expires in 5 minutes. If you did not request this sign-in, please ignore this email.`;
  const htmlContent = `<div style="font-family:sans-serif;line-height:1.6;color:#080808;">
    <p>Hello ${fullName || 'User'},</p>
    <p>Your 6-digit verification code for <strong>My Legal Team</strong> is:</p>
    <p style="font-size:28px;font-weight:700;letter-spacing:6px;margin:16px 0;">${otp}</p>
    <p>This code expires in <strong>5 minutes</strong>. Do not share it with anyone.</p>
  </div>`;

  await sendBrevoEmail({ to: email, subject, htmlContent, textContent });
}

export async function createAndSendOtpChallenge(user: OtpUserSnapshot, ipAddress?: string) {
  const now = new Date();
  // Prevent duplicate OTP generation from simultaneous login requests within 5 seconds
  const recentActive = await EmailOtpChallengeModel.findOne({
    userId: user.id,
    consumedAt: { $exists: false },
    expiresAt: { $gt: now },
    lastSentAt: { $gte: new Date(now.getTime() - 5000) },
  })
    .select('_id email')
    .lean();
  if (recentActive) {
    return {
      challengeId: String(recentActive._id),
      maskedEmail: maskEmail(recentActive.email),
      expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
      resendCooldownSeconds: Math.floor(RESEND_COOLDOWN_MS / 1000),
    };
  }

  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const recentChallenges = await EmailOtpChallengeModel.countDocuments({
    userId: user.id,
    createdAt: { $gte: oneHourAgo },
  });
  if (recentChallenges >= MAX_RESENDS_PER_HOUR * 2) {
    throw new AppError('Too many verification requests. Please try again later.', 429, 'RATE_LIMIT_EXCEEDED');
  }

  // Invalidate any previous active OTPs for this user
  await EmailOtpChallengeModel.updateMany(
    { userId: user.id, consumedAt: { $exists: false } },
    { $set: { consumedAt: new Date() } }
  );

  const challengeId = new mongoose.Types.ObjectId();
  const testOtp = getTestOtpForEmail(user.email);
  const otp = testOtp ?? generateSixDigitOtp();
  const otpHash = hashOtp(String(challengeId), otp);

  await EmailOtpChallengeModel.create({
    _id: challengeId,
    userId: user.id,
    email: user.email.toLowerCase(),
    role: user.role,
    fullName: user.fullName,
    companyId: user.companyId,
    firmId: user.firmId,
    otpHash,
    attempts: 0,
    resendCount: 0,
    lastSentAt: now,
    expiresAt: new Date(now.getTime() + OTP_TTL_MS),
    ipAddress,
  });

  if (!testOtp) {
    try {
      await dispatchOtpEmail(user.email, user.fullName, otp);
    } catch (err) {
      // Remove undelivered challenge so transient email timeouts do not consume hourly rate limits
      await EmailOtpChallengeModel.deleteOne({ _id: challengeId }).catch(() => {});
      throw err;
    }
  }

  return {
    challengeId: String(challengeId),
    maskedEmail: maskEmail(user.email),
    expiresInSeconds: 300,
    resendCooldownSeconds: 60,
  };
}

export async function verifyOtpChallenge(challengeId: string, otp: string): Promise<OtpUserSnapshot> {
  if (!mongoose.Types.ObjectId.isValid(challengeId) || !/^\d{6}$/.test(otp)) {
    throw new AppError('Invalid verification code format.', 400, 'INVALID_OTP');
  }

  const challenge = await EmailOtpChallengeModel.findById(challengeId);
  if (!challenge || challenge.consumedAt) {
    throw new AppError('Verification session is invalid or has already been used.', 401, 'OTP_INVALID_OR_USED');
  }

  if (challenge.expiresAt.getTime() <= Date.now()) {
    challenge.consumedAt = new Date();
    await challenge.save();
    throw new AppError('Verification code has expired. Please request a new code.', 401, 'OTP_EXPIRED');
  }

  if (challenge.attempts >= MAX_ATTEMPTS) {
    challenge.consumedAt = new Date();
    await challenge.save();
    throw new AppError('Maximum verification attempts exceeded. Please sign in again.', 429, 'OTP_MAX_ATTEMPTS');
  }

  const candidateHash = hashOtp(String(challenge._id), otp);
  if (!timingSafeEqualHex(candidateHash, challenge.otpHash)) {
    challenge.attempts += 1;
    if (challenge.attempts >= MAX_ATTEMPTS) {
      challenge.consumedAt = new Date();
    }
    await challenge.save();
    const remaining = Math.max(0, MAX_ATTEMPTS - challenge.attempts);
    throw new AppError(
      remaining > 0
        ? `Incorrect verification code. ${remaining} attempt(s) remaining.`
        : 'Maximum verification attempts exceeded. Please sign in again.',
      remaining > 0 ? 401 : 429,
      remaining > 0 ? 'INVALID_OTP' : 'OTP_MAX_ATTEMPTS'
    );
  }

  challenge.consumedAt = new Date();
  await challenge.save();

  return {
    id: challenge.userId,
    email: challenge.email,
    role: challenge.role,
    fullName: challenge.fullName,
    companyId: challenge.companyId,
    firmId: challenge.firmId,
  };
}

export async function resendOtpChallenge(challengeId: string) {
  if (!mongoose.Types.ObjectId.isValid(challengeId)) {
    throw new AppError('Invalid verification session.', 400, 'INVALID_CHALLENGE');
  }

  const challenge = await EmailOtpChallengeModel.findById(challengeId);
  if (!challenge || challenge.consumedAt) {
    throw new AppError('Verification session is invalid or expired. Please sign in again.', 401, 'OTP_INVALID_OR_USED');
  }

  const elapsedMs = Date.now() - challenge.lastSentAt.getTime();
  if (elapsedMs < RESEND_COOLDOWN_MS) {
    const retryAfterSeconds = Math.ceil((RESEND_COOLDOWN_MS - elapsedMs) / 1000);
    throw new AppError(
      `Please wait ${retryAfterSeconds}s before requesting another code.`,
      429,
      'OTP_RESEND_COOLDOWN',
      { retryAfterSeconds }
    );
  }

  if (challenge.resendCount >= MAX_RESENDS_PER_HOUR) {
    throw new AppError('Maximum resend limit reached for this hour. Please try again later.', 429, 'OTP_RESEND_LIMIT');
  }

  const now = new Date();
  const testOtp = getTestOtpForEmail(challenge.email);
  const otp = testOtp ?? generateSixDigitOtp();
  challenge.otpHash = hashOtp(String(challenge._id), otp);
  challenge.attempts = 0;
  challenge.resendCount += 1;
  challenge.lastSentAt = now;
  challenge.expiresAt = new Date(now.getTime() + OTP_TTL_MS);
  await challenge.save();

  if (!testOtp) {
    await dispatchOtpEmail(challenge.email, challenge.fullName, otp);
  }

  return {
    challengeId: String(challenge._id),
    maskedEmail: maskEmail(challenge.email),
    expiresInSeconds: 300,
    resendCooldownSeconds: 60,
  };
}
