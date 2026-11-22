import { useState, useEffect, useCallback } from 'react';
import * as LocalAuthentication from 'expo-local-authentication';
import { secureAuthStorage } from './secureStore';

export interface UseBiometricsResult {
  hasHardware: boolean;
  isEnrolled: boolean;
  isEnabled: boolean;
  biometricType: 'face' | 'fingerprint' | 'biometrics' | 'none';
  toggleBiometrics: (enable: boolean) => Promise<{ success: boolean; error?: string }>;
  promptBiometricUnlock: () => Promise<boolean>;
}

export function useBiometrics(): UseBiometricsResult {
  const [hasHardware, setHasHardware] = useState(false);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [isEnabled, setIsEnabled] = useState(false);
  const [biometricType, setBiometricType] = useState<'face' | 'fingerprint' | 'biometrics' | 'none'>('none');

  useEffect(() => {
    async function checkCapabilities() {
      try {
        const hardware = await LocalAuthentication.hasHardwareAsync();
        const enrolled = await LocalAuthentication.isEnrolledAsync();
        const enabled = await secureAuthStorage.isBiometricEnabled();

        setHasHardware(hardware);
        setIsEnrolled(enrolled);
        setIsEnabled(enabled);

        if (hardware && enrolled) {
          const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
          if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
            setBiometricType('face');
          } else if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
            setBiometricType('fingerprint');
          } else {
            setBiometricType('biometrics');
          }
        }
      } catch {
        // Fallback for unsupported devices
        setHasHardware(false);
        setIsEnrolled(false);
      }
    }

    checkCapabilities();
  }, []);

  const toggleBiometrics = useCallback(
    async (enable: boolean): Promise<{ success: boolean; error?: string }> => {
      if (enable) {
        if (!hasHardware || !isEnrolled) {
          return {
            success: false,
            error: 'Biometric hardware is not configured or enrolled on this device.',
          };
        }

        // Test authentication before enabling
        const result = await LocalAuthentication.authenticateAsync({
          promptMessage: 'Confirm biometric identity to enable quick resume unlock',
          fallbackLabel: 'Use Password',
          cancelLabel: 'Cancel',
          disableDeviceFallback: false,
        });

        if (!result.success) {
          return { success: false, error: 'Biometric verification cancelled or failed.' };
        }

        await secureAuthStorage.setBiometricEnabled(true);
        setIsEnabled(true);
        return { success: true };
      } else {
        await secureAuthStorage.setBiometricEnabled(false);
        setIsEnabled(false);
        return { success: true };
      }
    },
    [hasHardware, isEnrolled]
  );

  const promptBiometricUnlock = useCallback(async (): Promise<boolean> => {
    if (!isEnabled || !hasHardware || !isEnrolled) {
      return false;
    }

    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Unlock Legal Partner Workspace',
        fallbackLabel: 'Use Password',
        cancelLabel: 'Sign Out',
        disableDeviceFallback: false,
      });

      return result.success;
    } catch {
      return false;
    }
  }, [isEnabled, hasHardware, isEnrolled]);

  return {
    hasHardware,
    isEnrolled,
    isEnabled,
    biometricType,
    toggleBiometrics,
    promptBiometricUnlock,
  };
}
