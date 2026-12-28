import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { CustomTextInput, PasswordInput } from '@/components/forms/Inputs';
import { PrimaryButton } from '@/components/common/Buttons';
import { ErrorMessage } from '@/components/common/Feedback';
import { authService } from '@/services/auth/authService';
import { colors, radii, spacing, typography } from '@/theme';

export default function ResetPasswordScreen() {
  const router = useRouter();
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleReset = async () => {
    if (loading) return;
    setError(null);
    if (!token.trim()) {
      setError('Please enter your reset token.');
      return;
    }
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.resetPassword(token, newPassword);
      if (!res.success) {
        setError(res.error?.message || 'Could not reset password.');
        return;
      }
      setDone(true);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer scrollable keyboardAware edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Reset Password" showBack />
      <View style={styles.body}>
        {error ? <ErrorMessage message={error} /> : null}
        {done ? (
          <View style={styles.successBox}>
            <Text style={styles.successText}>
              Your password has been updated. You can now sign in with your new password.
            </Text>
            <PrimaryButton
              label="Go to Sign In"
              onPress={() => router.replace('/(auth)/login')}
              style={styles.loginBtn}
            />
          </View>
        ) : (
          <>
            <CustomTextInput
              label="Reset Token"
              value={token}
              onChangeText={setToken}
              placeholder="Paste reset token"
              autoCapitalize="none"
            />
            <PasswordInput
              label="New Password"
              value={newPassword}
              onChangeText={setNewPassword}
              placeholder="Minimum 8 characters"
            />
            <PasswordInput
              label="Confirm New Password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Re-enter password"
            />
            <PrimaryButton label="Update Password" onPress={handleReset} loading={loading} />
          </>
        )}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingTop: spacing.lg,
  },
  successBox: {
    backgroundColor: colors.successBg,
    borderRadius: radii.md,
    padding: spacing.lg,
  },
  successText: {
    ...typography.body,
    color: colors.success,
    marginBottom: spacing.lg,
  },
  loginBtn: {
    marginTop: spacing.sm,
  },
});
