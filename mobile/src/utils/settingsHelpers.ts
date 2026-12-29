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
  return 'Deleting your account permanently disables sign-in and anonymizes your personal profile. Legally required invoices, payments, and audit logs are retained securely.';
}

export function isSelfDeleteAllowed(role?: string | null): boolean {
  const normalized = (role || '').toUpperCase();
  return normalized !== 'SUPER_ADMIN' && normalized !== 'PLATFORM_ADMIN';
}

export function validateDeleteAccountInput(input: {
  password: string;
  confirmation: string;
}): string | null {
  if (!input.password) return 'Enter your current password to confirm deletion.';
  if (input.confirmation.trim() !== 'DELETE') {
    return 'Type DELETE in uppercase to confirm account deletion.';
  }
  return null;
}

export function getDeleteAccountErrorMessage(code?: string, fallback?: string): string {
  switch (code) {
    case 'FEATURE_DISABLED':
      return 'Self-service account deletion is currently unavailable. Please contact support to request account deletion.';
    case 'SOLE_COMPANY_OWNER':
      return fallback || 'Transfer organization ownership before deleting your personal account.';
    case 'ALREADY_DELETED':
      return 'This account has already been deleted.';
    case 'INVALID_PASSWORD':
      return 'Current password is incorrect.';
    case 'PROTECTED_ACCOUNT':
      return 'Protected administrator accounts cannot be deleted via self-service.';
    case 'RATE_LIMITED':
      return fallback || 'Too many deletion attempts. Please wait and try again.';
    default:
      return fallback || 'Unable to delete account.';
  }
}

export function getTrustedDeviceDisclosure(): string {
  return 'The 24-hour trusted-device OTP remember feature currently relies on an HttpOnly browser cookie on the web and is not yet available natively in the mobile app.';
}

export const OFFICIAL_LINKS = {
  website: 'https://www.mylegalteam.cv',
  privacy: 'https://www.mylegalteam.cv/legal/privacy',
  terms: 'https://www.mylegalteam.cv/legal/terms',
} as const;
