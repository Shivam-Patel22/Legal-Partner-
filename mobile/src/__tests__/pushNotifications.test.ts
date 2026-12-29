import { describe, expect, it, vi, beforeEach } from 'vitest';

const { mockPost, mockClient } = vi.hoisted(() => ({
  mockPost: vi.fn(),
  mockClient: vi.fn(),
}));

vi.mock('../api/client', () => {
  const fn = Object.assign(mockClient, { post: mockPost });
  return { apiClient: fn };
});

import {
  ANDROID_NOTIFICATION_CHANNELS,
  isValidExpoPushToken,
  registerDevicePushToken,
  resolveNotificationRoute,
  unregisterDevicePushToken,
} from '../utils/pushNotifications';

describe('Phase 7.2.7 — Native Push Notification Helpers & Allowlist', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('validates Expo push token format and defines Android channels', () => {
    expect(isValidExpoPushToken('ExponentPushToken[abc1234567890]')).toBe(true);
    expect(isValidExpoPushToken('bad-token')).toBe(false);
    expect(ANDROID_NOTIFICATION_CHANNELS.map((c) => c.id)).toEqual([
      'general',
      'messages',
      'bookings',
      'recruitment',
      'practice',
      'security',
    ]);
  });

  it('maps notification types strictly to allowlisted role-appropriate routes', () => {
    expect(resolveNotificationRoute('MESSAGE_NEW', 'CUSTOMER')).toBe('/(customer)/messages');
    expect(resolveNotificationRoute('INTERVIEW_UPDATED', 'CUSTOMER')).toBe('/(customer)/applications');
    expect(resolveNotificationRoute('BOOKING_ACCEPTED', 'PROVIDER_ADMIN')).toBe('/(provider)/bookings');
    expect(resolveNotificationRoute('APPOINTMENT_REMINDER', 'PROVIDER')).toBe('/(provider)/practice');
    expect(resolveNotificationRoute('PROVIDER_VERIFICATION', 'PLATFORM_ADMIN')).toBe('/(admin)/providers');
    // Arbitrary unknown strings fall back safely instead of navigating externally
    expect(resolveNotificationRoute('https://evil.example', 'CUSTOMER')).toBe('/(customer)/notifications');
  });

  it('registers valid tokens and rejects invalid tokens before hitting network', async () => {
    const bad = await registerDevicePushToken({ token: 'invalid', platform: 'ANDROID' });
    expect(bad.ok).toBe(false);
    expect(mockPost).not.toHaveBeenCalled();

    mockPost.mockResolvedValueOnce({ success: true });
    const good = await registerDevicePushToken({
      token: 'ExponentPushToken[validToken12345]',
      platform: 'ANDROID',
    });
    expect(good.ok).toBe(true);
    expect(mockPost).toHaveBeenCalledWith(
      '/notifications/device-token',
      expect.objectContaining({ platform: 'ANDROID' })
    );
  });

  it('unregisters current device token cleanly on logout', async () => {
    mockClient.mockResolvedValueOnce({ success: true });
    const res = await unregisterDevicePushToken({ token: 'ExponentPushToken[validToken12345]' });
    expect(res.ok).toBe(true);
    expect(mockClient).toHaveBeenCalledWith(
      '/notifications/device-token',
      expect.objectContaining({ method: 'DELETE' })
    );
  });
});
