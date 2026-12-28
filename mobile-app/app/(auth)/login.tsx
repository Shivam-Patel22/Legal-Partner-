import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { CustomTextInput, PasswordInput } from '@/components/forms/Inputs';
import { PrimaryButton, SecondaryButton } from '@/components/common/Buttons';
import { ErrorMessage } from '@/components/common/Feedback';
import { authService, type DemoAccount } from '@/services/auth/authService';
import { useAuth } from '@/context/AuthContext';
import { ENV } from '@/config/env';
import { colors, radii, spacing, typography } from '@/theme';

function mapLoginError(code?: string, status?: number, fallback?: string): string {
  switch (code) {
    case 'ACCESS_REQUEST_PENDING':
      return 'Your account request is still waiting for administrator approval.';
    case 'ACCESS_REQUEST_REJECTED':
      return fallback || 'Your access request was not approved.';
    case 'ACCOUNT_INACTIVE':
      return 'Your account is currently inactive. Please contact platform administration.';
    case 'ACCOUNT_SUSPENDED':
      return fallback || 'Your account has been temporarily restricted.';
    case 'RATE_LIMIT_EXCEEDED':
      return 'Too many sign-in attempts. Please wait a few minutes before trying again.';
    case 'SESSION_EXPIRED':
      return 'Your session has expired. Please sign in again.';
    case 'NETWORK_ERROR':
      return 'Unable to reach the server. Check your Wi-Fi connection and API URL.';
    case 'TIMEOUT':
      return 'The request timed out. Please try again.';
    case 'INVALID_CREDENTIALS':
      return 'Invalid email or password. Verify your credentials and that you are connected to the same environment as your website account.';
    default:
      if (status === 404) return 'Login endpoint not found. Check EXPO_PUBLIC_API_URL.';
      if (status && status >= 500) return 'Server error during sign-in. Please try again shortly.';
      return fallback || 'Unable to sign in. Please check your details and try again.';
  }
}

export default function LoginScreen() {
  const router = useRouter();
  const { setSession, sessionExpired, clearSessionExpiredFlag } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpChallenge, setOtpChallenge] = useState<{
    challengeId: string;
    maskedEmail: string;
  } | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(() =>
    sessionExpired ? 'Your session has expired. Please sign in again.' : null
  );
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [demoAccounts, setDemoAccounts] = useState<DemoAccount[]>([]);

  useEffect(() => {
    if (sessionExpired) {
      clearSessionExpiredFlag();
    }
  }, [sessionExpired, clearSessionExpiredFlag]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setTimeout(() => setResendCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  useEffect(() => {
    let mounted = true;
    authService
      .getDemoAccounts()
      .then((res) => {
        if (mounted && res.success && Array.isArray(res.data)) {
          setDemoAccounts(res.data.slice(0, 4));
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  const handleLogin = async () => {
    if (loading) return;
    setError(null);
    setInfoMessage(null);

    const trimmedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setLoading(true);
    try {
      const res = await authService.login(trimmedEmail, password);
      if (!res.success || !res.data) {
        setError(mapLoginError(res.error?.code, res.error?.status, res.error?.message));
        return;
      }

      if (res.data.otpRequired && res.data.challengeId) {
        setOtpChallenge({
          challengeId: res.data.challengeId,
          maskedEmail: res.data.maskedEmail || trimmedEmail,
        });
        setResendCooldown(30);
        setInfoMessage(`Verification code sent to ${res.data.maskedEmail || trimmedEmail}`);
        return;
      }

      if (res.data.token && res.data.user) {
        await setSession(res.data.token, res.data.user);
        router.replace('/(tabs)');
      } else {
        setError('Unexpected response from authentication server.');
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

  const handleResendOtp = async () => {
    if (!otpChallenge || resendCooldown > 0 || loading) return;
    setError(null);
    const res = await authService.resendOtp(otpChallenge.challengeId);
    if (res.success) {
      setResendCooldown(30);
      setInfoMessage('A new 6-digit verification code has been sent.');
    } else {
      setError(res.error?.message || 'Could not resend OTP.');
    }
  };

  return (
    <ScreenContainer scrollable keyboardAware edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.header}>
        <Image
          source={require('@/assets/images/logo.png')}
          style={styles.logo}
          resizeMode="contain"
          accessibilityLabel="My Legal Team"
        />
        <Text style={styles.title}>{otpChallenge ? 'Verify Your Email' : 'Welcome Back'}</Text>
        <Text style={styles.subtitle}>
          {otpChallenge
            ? `Enter the 6-digit code sent to ${otpChallenge.maskedEmail}`
            : 'Sign in to access your confidential legal workspace'}
        </Text>
      </View>

      {error ? <ErrorMessage message={error} /> : null}
      {infoMessage ? (
        <View style={styles.infoBox}>
          <Text style={styles.infoText}>{infoMessage}</Text>
        </View>
      ) : null}

      {!otpChallenge ? (
        <View style={styles.form}>
          <CustomTextInput
            label="Email Address"
            value={email}
            onChangeText={setEmail}
            placeholder="name@firm.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            textContentType="emailAddress"
            autoComplete="email"
          />
          <PasswordInput
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="Enter your password"
            textContentType="password"
            autoComplete="password"
          />

          <Pressable
            onPress={() => router.push('/(auth)/forgot-password')}
            style={styles.forgotLink}
            accessibilityRole="button"
          >
            <Text style={styles.forgotText}>Forgot password?</Text>
          </Pressable>

          <PrimaryButton label="Sign In" onPress={handleLogin} loading={loading} />

          <View style={styles.footerRow}>
            <Text style={styles.footerText}>Don&apos;t have an account?</Text>
            <Pressable onPress={() => router.push('/(auth)/signup')} hitSlop={8}>
              <Text style={styles.footerLink}> Sign Up</Text>
            </Pressable>
          </View>

          {demoAccounts.length > 0 ? (
            <View style={styles.demoBox}>
              <Text style={styles.demoHeading}>Quick Demo Accounts (Dev)</Text>
              <View style={styles.demoGrid}>
                {demoAccounts.map((acc) => (
                  <Pressable
                    key={acc.email}
                    onPress={() => {
                      setEmail(acc.email);
                      setPassword(acc.password);
                    }}
                    style={styles.demoChip}
                  >
                    <Text style={styles.demoChipText}>{acc.label || acc.role}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}

          {typeof __DEV__ !== 'undefined' && __DEV__ ? (
            <Text style={styles.envHint}>
              Env: {ENV.environmentLabel} • {ENV.apiBaseUrl}
            </Text>
          ) : null}
        </View>
      ) : (
        <View style={styles.form}>
          <CustomTextInput
            label="6-Digit Verification Code"
            value={otpCode}
            onChangeText={setOtpCode}
            placeholder="123456"
            keyboardType="number-pad"
            maxLength={6}
          />
          <PrimaryButton label="Verify & Continue" onPress={handleVerifyOtp} loading={loading} />
          <SecondaryButton
            label={resendCooldown > 0 ? `Resend Code (${resendCooldown}s)` : 'Resend Code'}
            onPress={handleResendOtp}
            disabled={resendCooldown > 0}
            style={styles.secondaryBtn}
          />
          <Pressable
            onPress={() => {
              setOtpChallenge(null);
              setOtpCode('');
            }}
            style={styles.backToLogin}
          >
            <Text style={styles.forgotText}>Use a different account</Text>
          </Pressable>
        </View>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    marginTop: spacing.xl,
    marginBottom: spacing.xl,
    alignItems: 'center',
  },
  logo: {
    width: 170,
    height: 44,
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.h1,
    color: colors.text,
    textAlign: 'center',
  },
  subtitle: {
    ...typography.body,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  form: {
    marginTop: spacing.sm,
  },
  forgotLink: {
    alignSelf: 'flex-end',
    minHeight: 36,
    justifyContent: 'center',
    marginBottom: spacing.lg,
    marginTop: -spacing.xs,
  },
  forgotText: {
    ...typography.label,
    color: colors.accentDark,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.xl,
    minHeight: 44,
  },
  footerText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  footerLink: {
    ...typography.label,
    color: colors.accentDark,
  },
  infoBox: {
    backgroundColor: colors.infoBg,
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  infoText: {
    ...typography.bodySm,
    color: colors.info,
  },
  secondaryBtn: {
    marginTop: spacing.md,
  },
  backToLogin: {
    marginTop: spacing.lg,
    alignItems: 'center',
    minHeight: 44,
    justifyContent: 'center',
  },
  demoBox: {
    marginTop: spacing.xxl,
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  demoHeading: {
    ...typography.caption,
    color: colors.textMuted,
    marginBottom: spacing.sm,
  },
  demoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  demoChip: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  demoChipText: {
    ...typography.caption,
    color: colors.text,
  },
  envHint: {
    ...typography.caption,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.lg,
  },
});
