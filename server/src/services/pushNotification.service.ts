import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { DevicePushTokenModel } from '../models/devicePushToken.model.js';
import { UserModel } from '../models/user.model.js';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const EXPO_TOKEN_RE = /^(ExponentPushToken|ExpoPushToken)\[[A-Za-z0-9_-]{10,}\]$/;

export function isValidExpoPushToken(token?: string | null): boolean {
  if (!token) return false;
  return EXPO_TOKEN_RE.test(token.trim());
}

export interface SafePushPayload {
  title: string;
  body: string;
  channelId: 'general' | 'messages' | 'bookings' | 'recruitment' | 'practice' | 'security';
  data: {
    type: string;
    notificationId: string;
  };
}

/**
 * Generates minimal lock-screen-safe notification text.
 * Never includes confidential case details, message contents, PII, OTPs, or tokens.
 */
export function buildSafePushPayload(type: string, notificationId: string): SafePushPayload {
  const t = (type || '').toUpperCase();
  if (t.includes('MESSAGE')) {
    return {
      title: 'My Legal Team',
      body: 'You have a new message.',
      channelId: 'messages',
      data: { type: t, notificationId },
    };
  }
  if (t.includes('BOOKING') || t.includes('QUOTATION') || t.includes('QUOTE') || t.includes('INVOICE') || t.includes('PAYMENT')) {
    return {
      title: 'My Legal Team',
      body: 'Your booking or billing status has been updated.',
      channelId: 'bookings',
      data: { type: t, notificationId },
    };
  }
  if (t.includes('INTERVIEW') || t.includes('JOB_APPLICATION')) {
    return {
      title: 'My Legal Team',
      body: t.includes('INTERVIEW')
        ? 'Your interview schedule has been updated.'
        : 'You have a recruitment update.',
      channelId: 'recruitment',
      data: { type: t, notificationId },
    };
  }
  if (t.includes('APPOINTMENT') || t.includes('TASK') || t.includes('FOLLOW')) {
    return {
      title: 'My Legal Team',
      body: 'You have an upcoming practice reminder.',
      channelId: 'practice',
      data: { type: t, notificationId },
    };
  }
  if (t.includes('SECURITY') || t.includes('PASSWORD') || t.includes('LOGIN')) {
    return {
      title: 'My Legal Team',
      body: 'There is a security update on your account.',
      channelId: 'security',
      data: { type: t, notificationId },
    };
  }
  return {
    title: 'My Legal Team',
    body: 'You have a new notification.',
    channelId: 'general',
    data: { type: t || 'GENERAL', notificationId },
  };
}

export function isPushAllowedByPreferences(
  prefs: Record<string, unknown> | undefined | null,
  type: string
): boolean {
  if (!prefs) return true;
  if (prefs.pushEnabled === false) return false;
  const t = (type || '').toUpperCase();
  if (t.includes('MESSAGE') && prefs.pushMessages === false) return false;
  if ((t.includes('BOOKING') || t.includes('INVOICE') || t.includes('PAYMENT')) && prefs.pushBookings === false) {
    return false;
  }
  if ((t.includes('INTERVIEW') || t.includes('JOB')) && prefs.pushRecruitment === false) return false;
  if ((t.includes('APPOINTMENT') || t.includes('TASK')) && prefs.pushPractice === false) return false;
  if (t.includes('SECURITY') && prefs.securityAlerts === false) return false;
  return true;
}

export async function revokeAllDevicePushTokens(userId: string): Promise<void> {
  if (mongoose.connection.readyState !== 1 || !mongoose.Types.ObjectId.isValid(userId)) return;
  await DevicePushTokenModel.updateMany(
    { userId: new mongoose.Types.ObjectId(userId), isActive: true },
    { $set: { isActive: false, revokedAt: new Date() } }
  );
}

export async function revokeDevicePushToken(userId: string, rawToken: string): Promise<number> {
  if (mongoose.connection.readyState !== 1 || !mongoose.Types.ObjectId.isValid(userId)) return 0;
  const res = await DevicePushTokenModel.updateOne(
    { userId: new mongoose.Types.ObjectId(userId), token: rawToken.trim(), isActive: true },
    { $set: { isActive: false, revokedAt: new Date() } }
  );
  return res.modifiedCount;
}

export async function dispatchPushToUser(
  userId: string,
  notification: { id: string; type: string }
): Promise<{ sent: number; deactivated: number; skippedReason?: string }> {
  if (!env.features.NATIVE_PUSH_NOTIFICATIONS) {
    return { sent: 0, deactivated: 0, skippedReason: 'feature_disabled' };
  }
  if (mongoose.connection.readyState !== 1 || !mongoose.Types.ObjectId.isValid(userId)) {
    return { sent: 0, deactivated: 0, skippedReason: 'db_unavailable' };
  }

  const user = await UserModel.findById(userId)
    .select('isActive isSuspended deletedAt preferences')
    .lean();
  if (!user || !user.isActive || user.isSuspended || user.deletedAt) {
    return { sent: 0, deactivated: 0, skippedReason: 'user_ineligible' };
  }
  if (!isPushAllowedByPreferences(user.preferences as Record<string, unknown> | undefined, notification.type)) {
    return { sent: 0, deactivated: 0, skippedReason: 'preference_disabled' };
  }

  const devices = await DevicePushTokenModel.find({
    userId: new mongoose.Types.ObjectId(userId),
    isActive: true,
  })
    .select('_id token')
    .lean();
  if (devices.length === 0) {
    return { sent: 0, deactivated: 0, skippedReason: 'no_active_devices' };
  }

  const payload = buildSafePushPayload(notification.type, notification.id);
  const messages = devices.map((d) => ({
    to: d.token,
    title: payload.title,
    body: payload.body,
    data: payload.data,
    channelId: payload.channelId,
    sound: 'default',
  }));

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(messages),
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    if (!res.ok) {
      return { sent: 0, deactivated: 0, skippedReason: `provider_http_${res.status}` };
    }
    const json = (await res.json()) as {
      data?: Array<{ status?: string; details?: { error?: string } }>;
    };
    const tickets = Array.isArray(json.data) ? json.data : [];
    let sent = 0;
    let deactivated = 0;
    const deliveredIds: mongoose.Types.ObjectId[] = [];
    const invalidIds: mongoose.Types.ObjectId[] = [];

    tickets.forEach((ticket, idx) => {
      const device = devices[idx];
      if (!device) return;
      if (ticket.status === 'ok') {
        sent += 1;
        deliveredIds.push(device._id);
      } else if (ticket.details?.error === 'DeviceNotRegistered') {
        deactivated += 1;
        invalidIds.push(device._id);
      }
    });

    if (deliveredIds.length > 0) {
      await DevicePushTokenModel.updateMany(
        { _id: { $in: deliveredIds } },
        { $set: { lastDeliveredAt: new Date() } }
      );
    }
    if (invalidIds.length > 0) {
      await DevicePushTokenModel.updateMany(
        { _id: { $in: invalidIds } },
        { $set: { isActive: false, revokedAt: new Date() } }
      );
    }
    return { sent, deactivated };
  } catch {
    clearTimeout(timeoutId);
    return { sent: 0, deactivated: 0, skippedReason: 'network_error' };
  }
}
