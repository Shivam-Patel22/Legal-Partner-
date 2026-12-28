import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { CustomTextInput } from '@/components/forms/Inputs';
import { PrimaryButton, SecondaryButton } from '@/components/common/Buttons';
import { ErrorMessage } from '@/components/common/Feedback';
import { authService } from '@/services/auth/authService';
import { colors, radii, spacing, typography } from '@/theme';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentMessage, setSentMessage] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (loading) return;
    setError(null);
    const trimmed = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.forgotPassword(trimmed);
      if (!res.success) {
        setError(res.error?.message || 'Unable to process request.');
        return;
      }
      setSentMessage(
        res.data?.message || 'If an account matches that email, reset instructions have been sent.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer scrollable keyboardAware edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Forgot Password" showBack />
      <View style={styles.body}>
        <Text style={styles.desc}>
          Enter your registered email address and we will send password reset instructions.
        </Text>
        {error ? <ErrorMessage message={error} /> : null}
        {sentMessage ? (
          <View style={styles.successBox}>
            <Text style={styles.successText}>{sentMessage}</Text>
          </View>
        ) : null}

        <CustomTextInput
          label="Email Address"
          value={email}
          onChangeText={setEmail}
          placeholder="name@firm.com"
          keyboardType="email-address"
          autoCapitalize="none"
        />

        <PrimaryButton label="Send Reset Instructions" onPress={handleSubmit} loading={loading} />
        <SecondaryButton
          label="Have a reset token? Reset Password"
          onPress={() => router.push('/(auth)/reset-password')}
          style={styles.secondaryBtn}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingTop: spacing.lg,
  },
  desc: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
  },
  successBox: {
    backgroundColor: colors.successBg,
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  successText: {
    ...typography.bodySm,
    color: colors.success,
  },
  secondaryBtn: {
    marginTop: spacing.md,
  },
});
