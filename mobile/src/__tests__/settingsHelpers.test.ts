import { describe, expect, it } from 'vitest';
import {
  DEFAULT_NOTIFICATION_PREFS,
  NOTIFICATION_PREF_ITEMS,
  OFFICIAL_LINKS,
  getAccountDeletionDisclosure,
  getBiometricStatusLabel,
  getDeleteAccountErrorMessage,
  getTrustedDeviceDisclosure,
  isSelfDeleteAllowed,
  validateDeleteAccountInput,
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
    expect(getAccountDeletionDisclosure()).toContain('anonymizes');
    expect(getTrustedDeviceDisclosure()).toContain('HttpOnly');
    expect(OFFICIAL_LINKS.privacy).toContain('mylegalteam.cv');
    expect(OFFICIAL_LINKS.terms).toContain('mylegalteam.cv');
  });

  it('validates account deletion confirmation and blocks protected admin roles', () => {
    expect(isSelfDeleteAllowed('CUSTOMER')).toBe(true);
    expect(isSelfDeleteAllowed('PROVIDER')).toBe(true);
    expect(isSelfDeleteAllowed('SUPER_ADMIN')).toBe(false);
    expect(isSelfDeleteAllowed('PLATFORM_ADMIN')).toBe(false);

    expect(validateDeleteAccountInput({ password: '', confirmation: 'DELETE' })).toContain('password');
    expect(validateDeleteAccountInput({ password: 'secret', confirmation: 'delete' })).toContain('DELETE');
    expect(validateDeleteAccountInput({ password: 'secret', confirmation: 'DELETE' })).toBeNull();
  });

  it('maps server account deletion error codes including FEATURE_DISABLED to user-safe copy', () => {
    expect(getDeleteAccountErrorMessage('FEATURE_DISABLED')).toContain('currently unavailable');
    expect(getDeleteAccountErrorMessage('INVALID_PASSWORD')).toContain('incorrect');
    expect(getDeleteAccountErrorMessage('ALREADY_DELETED')).toContain('already been deleted');
    expect(getDeleteAccountErrorMessage('PROTECTED_ACCOUNT')).toContain('administrator');
    expect(getDeleteAccountErrorMessage('SOLE_COMPANY_OWNER', 'Transfer ownership first.')).toBe(
      'Transfer ownership first.'
    );
    expect(getDeleteAccountErrorMessage('RATE_LIMITED', 'Try again in 60s.')).toBe('Try again in 60s.');
    expect(getDeleteAccountErrorMessage('UNKNOWN')).toBe('Unable to delete account.');
  });
});
