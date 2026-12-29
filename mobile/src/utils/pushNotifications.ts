import { apiClient } from '../api/client';
import { ENDPOINTS } from '../api/endpoints';

const EXPO_TOKEN_RE = /^(ExponentPushToken|ExpoPushToken)\[[A-Za-z0-9_-]{10,}\]$/;

export function isValidExpoPushToken(token?: string | null): boolean {
  if (!token) return false;
  return EXPO_TOKEN_RE.test(token.trim());
}

export const ANDROID_NOTIFICATION_CHANNELS = [
  { id: 'general', name: 'General Updates', importance: 'default' },
  { id: 'messages', name: 'Messages', importance: 'high' },
  { id: 'bookings', name: 'Bookings & Billing', importance: 'high' },
  { id: 'recruitment', name: 'Recruitment & Interviews', importance: 'high' },
  { id: 'practice', name: 'Practice Reminders', importance: 'default' },
  { id: 'security', name: 'Security Alerts', importance: 'high' },
] as const;

/**
 * Explicit allowlist mapping notification types to authenticated native routes.
 * Never navigates to arbitrary URLs supplied inside push payloads.
 */
export function resolveNotificationRoute(
  type?: string | null,
  role?: string | null
): string {
  const t = (type || '').toUpperCase();
  const r = (role || '').toUpperCase();
  const isProvider = ['PROVIDER', 'PROVIDER_ADMIN', 'PROVIDER_MEMBER'].includes(r);
  const isAdmin = r === 'SUPER_ADMIN' || r === 'PLATFORM_ADMIN';

  if (isAdmin) {
    if (t.includes('PROVIDER') || t.includes('COMPANY')) return '/(admin)/providers';
    if (t.includes('SERVICE')) return '/(admin)/services';
    if (t.includes('INVOICE') || t.includes('PAYMENT')) return '/(admin)/invoices';
    return '/(admin)';
  }

  if (isProvider) {
    if (t.includes('MESSAGE')) return '/(provider)/messages';
    if (t.includes('BOOKING') || t.includes('QUOTATION')) return '/(provider)/bookings';
    if (t.includes('INVOICE') || t.includes('PAYMENT')) return '/(provider)/invoices';
    if (t.includes('JOB') || t.includes('INTERVIEW')) return '/(provider)/jobs';
    if (t.includes('APPOINTMENT') || t.includes('TASK') || t.includes('FOLLOW')) {
      return '/(provider)/practice';
    }
    return '/(provider)/notifications';
  }

  if (t.includes('MESSAGE')) return '/(customer)/messages';
  if (t.includes('BOOKING') || t.includes('QUOTATION')) return '/(customer)/bookings';
  if (t.includes('INVOICE') || t.includes('PAYMENT')) return '/(customer)/invoices';
  if (t.includes('JOB') || t.includes('INTERVIEW')) return '/(customer)/applications';
  return '/(customer)/notifications';
}

export async function registerDevicePushToken(input: {
  token: string;
  platform: 'ANDROID' | 'IOS';
  deviceRegistrationId?: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isValidExpoPushToken(input.token)) {
    return { ok: false, error: 'Invalid Expo push token format.' };
  }
  try {
    const res = await apiClient.post(ENDPOINTS.NOTIFICATION_DEVICE_TOKEN, {
      token: input.token.trim(),
      platform: input.platform,
      ...(input.deviceRegistrationId ? { deviceRegistrationId: input.deviceRegistrationId } : {}),
    });
    if (!res.success) {
      return { ok: false, error: res.error?.message || 'Unable to register push token.' };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Network error while registering push notifications.' };
  }
}

export async function unregisterDevicePushToken(options: {
  token?: string;
  all?: boolean;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!options.all && !options.token) {
    return { ok: false, error: 'Push token or all=true is required.' };
  }
  try {
    const res = await apiClient(ENDPOINTS.NOTIFICATION_DEVICE_TOKEN, {
      method: 'DELETE',
      body: JSON.stringify(options),
    });
    if (!res.success) {
      return { ok: false, error: res.error?.message || 'Unable to unregister push token.' };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Network error while unregistering push notifications.' };
  }
}
