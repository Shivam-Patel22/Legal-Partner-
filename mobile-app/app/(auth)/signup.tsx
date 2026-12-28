import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { CustomTextInput, PasswordInput } from '@/components/forms/Inputs';
import { PrimaryButton } from '@/components/common/Buttons';
import { ErrorMessage } from '@/components/common/Feedback';
import { authService } from '@/services/auth/authService';
import { useAuth } from '@/context/AuthContext';
import { colors, radii, spacing, typography } from '@/theme';

export default function SignupScreen() {
  const router = useRouter();
  const { setSession } = useAuth();

  const [role, setRole] = useState<'CUSTOMER' | 'PROVIDER'>('CUSTOMER');
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otpChallenge, setOtpChallenge] = useState<{
    challengeId: string;
    maskedEmail: string;
  } | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSignup = async () => {
    if (loading) return;
    setError(null);

    if (fullName.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    const trimmedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (role === 'PROVIDER' && companyName.trim().length < 2) {
      setError('Please enter your law firm or legal company name.');
      return;
    }
    if (
      password.length < 10 ||
      !/[a-z]/.test(password) ||
      !/[A-Z]/.test(password) ||
      !/[0-9]/.test(password) ||
      !/[^A-Za-z0-9]/.test(password)
    ) {
      setError(
        'Password must be at least 10 characters with uppercase, lowercase, number, and symbol.'
      );
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.signup({
        fullName: fullName.trim(),
        email: trimmedEmail,
        password,
        role,
        companyName: role === 'PROVIDER' ? companyName.trim() : undefined,
        phone: phone.trim() || undefined,
      });

      if (!res.success || !res.data) {
        setError(res.error?.message || 'Registration failed.');
        return;
      }

      if (res.data.otpRequired && res.data.challengeId) {
        setOtpChallenge({
          challengeId: res.data.challengeId,
          maskedEmail: res.data.maskedEmail || trimmedEmail,
        });
        return;
      }

      if (res.data.token && res.data.user) {
        await setSession(res.data.token, res.data.user);
        router.replace('/(tabs)');
      } else {
        router.replace('/(auth)/login');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (!otpChallenge || loading) return;
    setError(null);
    const cleaned = otpCode.replace(/\D/g, '');
    if (cleaned.length !== 6) {
      setError('Please enter the 6-digit verification code.');
      return;
    }
    setLoading(true);
    try {
      const res = await authService.verifyOtp(otpChallenge.challengeId, cleaned);
      if (!res.success || !res.data?.token || !res.data?.user) {
        setError(res.error?.message || 'Invalid or expired OTP.');
        return;
      }
      await setSession(res.data.token, res.data.user);
      router.replace('/(tabs)');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer scrollable keyboardAware edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title={otpChallenge ? 'Verify Email' : 'Create Account'} showBack />

      <View style={styles.body}>
        {error ? <ErrorMessage message={error} /> : null}

        {!otpChallenge ? (
          <>
            <Text style={styles.roleLabel}>I am joining as a</Text>
            <View style={styles.roleRow}>
              {(['CUSTOMER', 'PROVIDER'] as const).map((r) => {
                const selected = role === r;
                return (
                  <Pressable
                    key={r}
                    onPress={() => setRole(r)}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    style={[styles.roleChip, selected && styles.roleChipActive]}
                  >
                    <Text style={[styles.roleText, selected && styles.roleTextActive]}>
                      {r === 'CUSTOMER' ? 'Client / Buyer' : 'Law Firm / Provider'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <CustomTextInput
              label="Full Name"
              value={fullName}
              onChangeText={setFullName}
              placeholder="Jane Doe"
            />
            {role === 'PROVIDER' ? (
              <CustomTextInput
                label="Law Firm / Company Name"
                value={companyName}
                onChangeText={setCompanyName}
                placeholder="Apex Legal LLP"
              />
            ) : null}
            <CustomTextInput
              label="Email Address"
              value={email}
              onChangeText={setEmail}
              placeholder="name@firm.com"
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <CustomTextInput
              label="Phone (Optional)"
              value={phone}
              onChangeText={setPhone}
              placeholder="+1 555 010 2020"
              keyboardType="phone-pad"
            />
            <PasswordInput
              label="Password"
              value={password}
              onChangeText={setPassword}
              placeholder="Minimum 8 characters"
            />
            <PasswordInput
              label="Confirm Password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Re-enter password"
            />

            <PrimaryButton label="Create Account" onPress={handleSignup} loading={loading} />
          </>
        ) : (
          <>
            <Text style={styles.otpHint}>
              Enter the 6-digit verification code sent to {otpChallenge.maskedEmail}.
            </Text>
            <CustomTextInput
              label="6-Digit OTP"
              value={otpCode}
              onChangeText={setOtpCode}
              keyboardType="number-pad"
              maxLength={6}
              placeholder="123456"
            />
            <PrimaryButton label="Verify & Continue" onPress={handleVerifyOtp} loading={loading} />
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
  roleLabel: {
    ...typography.label,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  roleRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  roleChip: {
    flex: 1,
    minHeight: 44,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  roleChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  roleText: {
    ...typography.label,
    color: colors.textSecondary,
  },
  roleTextActive: {
    color: colors.onPrimary,
  },
  otpHint: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
  },
});
