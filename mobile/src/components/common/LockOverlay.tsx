import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Lock, Fingerprint, LogOut } from 'lucide-react-native';
import { Button } from './Button';
import { Card } from './Card';
import { useAuth } from '../../auth/authContext';
import { useBiometrics } from '../../auth/useBiometrics';
import { colors, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';

export function LockOverlay() {
  const { isLocked, user, unlockWithBiometrics, logout } = useAuth();
  const { isEnabled, promptBiometricUnlock, biometricType } = useBiometrics();

  useEffect(() => {
    if (isLocked && isEnabled) {
      // Auto-prompt biometrics upon lock
      promptBiometricUnlock().then((success) => {
        if (success) {
          unlockWithBiometrics();
        }
      });
    }
  }, [isLocked, isEnabled, promptBiometricUnlock, unlockWithBiometrics]);

  if (!isLocked) return null;

  const handleManualUnlock = async () => {
    const success = await promptBiometricUnlock();
    if (success) {
      await unlockWithBiometrics();
    }
  };

  return (
    <View
      style={styles.overlay}
      accessibilityViewIsModal={true}
      importantForAccessibility="yes"
    >
      <Card style={styles.card}>
        <View style={styles.iconCircle}>
          <Lock size={32} color={colors.navy.primary} />
        </View>

        <Text style={styles.title}>Confidential Session Locked</Text>
        <Text style={styles.subtitle}>
          Workspace locked due to inactivity. Verify your identity to continue.
        </Text>

        <View style={styles.userBox}>
          <Text style={styles.userName}>{user?.fullName || 'Authorized Colleague'}</Text>
          <Text style={styles.userEmail}>{user?.email}</Text>
        </View>

        {isEnabled ? (
          <Button
            label={`Unlock with ${biometricType === 'face' ? 'Face ID' : 'Biometrics'}`}
            onPress={handleManualUnlock}
            variant="coral"
            icon={<Fingerprint size={18} color={colors.white} />}
            style={styles.unlockButton}
          />
        ) : null}

        <Button
          label="Sign Out & Re-login"
          onPress={logout}
          variant="outline"
          icon={<LogOut size={16} color={colors.navy.primary} />}
          style={styles.logoutButton}
        />
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(15, 23, 42, 0.92)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
    zIndex: 99999,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    padding: spacing['2xl'],
    alignItems: 'center',
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.canvas.cool,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.base,
  },
  title: {
    ...typography.h2,
    color: colors.navy.primary,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  subtitle: {
    ...typography.bodySmall,
    color: colors.slate.muted,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  userBox: {
    width: '100%',
    backgroundColor: colors.canvas.cool,
    padding: spacing.md,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  userName: {
    ...typography.bodyMedium,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
  },
  userEmail: {
    ...typography.caption,
    color: colors.slate.muted,
  },
  unlockButton: {
    width: '100%',
    marginBottom: spacing.sm,
  },
  logoutButton: {
    width: '100%',
  },
});
