import { describe, expect, it } from 'vitest';
import {
  DEFAULT_NOTIFICATION_PREFS,
  NOTIFICATION_PREF_ITEMS,
  OFFICIAL_LINKS,
  getAccountDeletionDisclosure,
  getBiometricStatusLabel,
  getTrustedDeviceDisclosure,
} from '../utils/settingsHelpers';

describe('Phase 5 — Settings & Account Management helpers', () => {
  it('defines notification preferences matching the backend auth/preferences contract', () => {
    expect(Object.keys(DEFAULT_NOTIFICATION_PREFS)).toEqual([
      'emailAlerts',
      'complianceDigest',
      'conflictNotification',
      'securityAlerts',
    ]);
    expect(NOTIFICATION_PREF_ITEMS.length).toBe(4);
    expect(NOTIFICATION_PREF_ITEMS.every((i) => i.key in DEFAULT_NOTIFICATION_PREFS)).toBe(true);
  });

  it('reports honest biometric capability and enrollment states', () => {
    expect(
      getBiometricStatusLabel({ hasHardware: false, isEnrolled: false, isEnabled: false, biometricType: 'none' })
    ).toBe('Not supported on this device');
    expect(
      getBiometricStatusLabel({ hasHardware: true, isEnrolled: false, isEnabled: false, biometricType: 'fingerprint' })
    ).toBe('No biometrics enrolled in device settings');
    expect(
      getBiometricStatusLabel({ hasHardware: true, isEnrolled: true, isEnabled: true, biometricType: 'face' })
    ).toBe('Face ID lock enabled');
    expect(
      getBiometricStatusLabel({ hasHardware: true, isEnrolled: true, isEnabled: false, biometricType: 'fingerprint' })
    ).toBe('Fingerprint available (disabled)');
  });

  it('exposes accurate disclosures for account deletion and trusted-device cookies', () => {
    expect(getAccountDeletionDisclosure()).toContain('backend deletion');
    expect(getTrustedDeviceDisclosure()).toContain('HttpOnly');
    expect(OFFICIAL_LINKS.privacy).toContain('mylegalteam.cv');
    expect(OFFICIAL_LINKS.terms).toContain('mylegalteam.cv');
  });
});
