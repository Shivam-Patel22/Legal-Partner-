export interface UserNotificationPrefs {
  emailAlerts: boolean;
  complianceDigest: boolean;
  conflictNotification: boolean;
  securityAlerts: boolean;
}

export const DEFAULT_NOTIFICATION_PREFS: UserNotificationPrefs = {
  emailAlerts: true,
  complianceDigest: true,
  conflictNotification: true,
  securityAlerts: true,
};

export const NOTIFICATION_PREF_ITEMS: ReadonlyArray<{
  key: keyof UserNotificationPrefs;
  label: string;
  description: string;
}> = [
  {
    key: 'emailAlerts',
    label: 'Email Alerts',
    description: 'Important updates regarding bookings, quotes, and account activity.',
  },
  {
    key: 'securityAlerts',
    label: 'Security Alerts',
    description: 'Notifications for sign-ins, password changes, and security events.',
  },
  {
    key: 'complianceDigest',
    label: 'Compliance Digest',
    description: 'Periodic summary of deadlines and verification reminders.',
  },
  {
    key: 'conflictNotification',
    label: 'Conflict & Review Alerts',
    description: 'Updates on review activity and workspace conflicts.',
  },
];

export function getBiometricStatusLabel(input: {
  hasHardware: boolean;
  isEnrolled: boolean;
  isEnabled: boolean;
  biometricType: 'face' | 'fingerprint' | 'biometrics' | 'none';
}): string {
  if (!input.hasHardware) return 'Not supported on this device';
  if (!input.isEnrolled) return 'No biometrics enrolled in device settings';
  const typeLabel =
    input.biometricType === 'face'
      ? 'Face ID'
      : input.biometricType === 'fingerprint'
        ? 'Fingerprint'
        : 'Biometrics';
  return input.isEnabled ? `${typeLabel} lock enabled` : `${typeLabel} available (disabled)`;
}

export function getAccountDeletionDisclosure(): string {
  return 'In-app account deletion requires an approved backend deletion & legal retention endpoint before Play Store / App Store submission. Contact support to request account review.';
}

export function getTrustedDeviceDisclosure(): string {
  return 'The 24-hour trusted-device OTP remember feature currently relies on an HttpOnly browser cookie on the web and is not yet available natively in the mobile app.';
}

export const OFFICIAL_LINKS = {
  website: 'https://www.mylegalteam.cv',
  privacy: 'https://www.mylegalteam.cv/legal/privacy',
  terms: 'https://www.mylegalteam.cv/legal/terms',
} as const;
