import { describe, expect, it } from 'vitest';
import {
  buildSafePushPayload,
  isPushAllowedByPreferences,
  isValidExpoPushToken,
} from '../src/services/pushNotification.service.js';

describe('Phase 7.2.7 — Push Notification Service Helpers (DB-independent)', () => {
  it('validates genuine Expo push token formats and rejects invalid tokens', () => {
    expect(isValidExpoPushToken('ExponentPushToken[abcdef1234567890]')).toBe(true);
    expect(isValidExpoPushToken('ExpoPushToken[xyz_9876543210]')).toBe(true);
    expect(isValidExpoPushToken('not-a-token')).toBe(false);
    expect(isValidExpoPushToken('ExponentPushToken[short]')).toBe(false);
    expect(isValidExpoPushToken('')).toBe(false);
  });

  it('builds minimal privacy-safe lock-screen payloads', () => {
    const msg = buildSafePushPayload('MESSAGE_RECEIVED', 'n1');
    expect(msg.channelId).toBe('messages');
    expect(msg.body).toBe('You have a new message.');
    expect(msg.data).toEqual({ type: 'MESSAGE_RECEIVED', notificationId: 'n1' });

    const iv = buildSafePushPayload('INTERVIEW_UPDATED', 'n2');
    expect(iv.channelId).toBe('recruitment');
    expect(iv.body).toContain('interview schedule');

    const sec = buildSafePushPayload('SECURITY_ALERT', 'n3');
    expect(sec.channelId).toBe('security');
    expect(sec.body).toContain('security update');
  });

  it('respects user push notification preferences', () => {
    expect(isPushAllowedByPreferences(undefined, 'MESSAGE_RECEIVED')).toBe(true);
    expect(isPushAllowedByPreferences({ pushEnabled: false }, 'MESSAGE_RECEIVED')).toBe(false);
    expect(isPushAllowedByPreferences({ pushMessages: false }, 'MESSAGE_RECEIVED')).toBe(false);
    expect(isPushAllowedByPreferences({ pushBookings: false }, 'BOOKING_ACCEPTED')).toBe(false);
    expect(isPushAllowedByPreferences({ pushRecruitment: false }, 'INTERVIEW_SCHEDULED')).toBe(false);
    expect(isPushAllowedByPreferences({ securityAlerts: false }, 'SECURITY_ALERT')).toBe(false);
    expect(isPushAllowedByPreferences({ pushMessages: false }, 'BOOKING_ACCEPTED')).toBe(true);
  });
});
