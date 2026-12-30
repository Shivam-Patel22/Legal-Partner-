import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { Clock, XCircle, AlertTriangle, ShieldAlert, ArrowLeft, MailCheck } from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { TextField } from '../../src/components/common/TextField';
import { Button } from '../../src/components/common/Button';
import { Card } from '../../src/components/common/Card';
import { BrandLogo } from '../../src/components/common/BrandLogo';
import { useAuth } from '../../src/auth/authContext';
import { secureAuthStorage } from '../../src/auth/secureStore';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import {
  AuthLoginResponse,
  AuthSessionResponse,
  OtpChallengeResponse,
  ApiError,
} from '../../src/api/types';
import { colors, spacing, radii } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [serverError, setServerError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(false);

  // Email OTP verification step state
  const [otpChallenge, setOtpChallenge] = useState<OtpChallengeResponse | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [otpError, setOtpError] = useState<string | null>(null);
  const [otpNotice, setOtpNotice] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resending, setResending] = useState(false);

  const passwordInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => {
      setResendCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const validate = (): boolean => {
    const errs: { email?: string; password?: string } = {};
    const trimmed = email.trim();

    if (!trimmed) {
      errs.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      errs.email = 'Please enter a valid email address';
    }

    if (!password) {
      errs.password = 'Password is required';
    }

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleLogin = async () => {
    if (loading) return;
    setServerError(null);
    if (!validate()) return;

    setLoading(true);
    try {
      const normalizedEmail = email.trim().toLowerCase();
      const trustedDeviceToken = await secureAuthStorage.getTrustedDevice(normalizedEmail);
      const authHeaders: Record<string, string> = {
        'X-Client-Platform': 'mobile',
      };
      if (trustedDeviceToken) {
        authHeaders['X-Trusted-Device'] = trustedDeviceToken;
      }

      const res = await apiClient.post<AuthLoginResponse>(
        ENDPOINTS.LOGIN,
        {
          email: normalizedEmail,
          password,
        },
        { skipAuth: true, headers: authHeaders }
      );

      if (!res.success || !res.data) {
        setServerError(
          res.error || {
            code: 'AUTH_FAILED',
            message: 'Authentication failed. Please verify credentials.',
          }
        );
        return;
      }

      if ('otpRequired' in res.data && res.data.otpRequired) {
        if (trustedDeviceToken) {
          void secureAuthStorage.removeTrustedDevice(normalizedEmail);
        }
        setOtpChallenge(res.data);
        setOtpCode('');
        setOtpError(null);
        setOtpNotice(`Verification code sent to ${res.data.maskedEmail}`);
        setResendCooldown(res.data.resendAfterSeconds ?? 30);
        return;
      }

      if ('user' in res.data && res.data.user) {
        await login(res.data.user, res.data.token);
      } else {
        setServerError({
          code: 'AUTH_FAILED',
          message: 'Unexpected response from server. Please try again.',
        });
      }
    } catch (err: unknown) {
      setServerError({
        code: 'NETWORK_ERROR',
        message: err instanceof Error ? err.message : 'Unable to connect to server.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (loading || !otpChallenge) return;
    setOtpError(null);
    setOtpNotice(null);
    const cleaned = otpCode.replace(/\D/g, '').slice(0, 6);
    if (cleaned.length !== 6) {
      setOtpError('Enter the 6-digit verification code sent to your email.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiClient.post<AuthSessionResponse>(
        ENDPOINTS.VERIFY_OTP,
        {
          challengeId: otpChallenge.challengeId,
          otp: cleaned,
        },
        { skipAuth: true, headers: { 'X-Client-Platform': 'mobile' } }
      );

      if (!res.success || !res.data?.user) {
        setOtpError(
          res.error?.message || 'Invalid or expired verification code. Please try again.'
        );
        return;
      }

      if (res.data.trustedDeviceToken) {
        await secureAuthStorage.saveTrustedDevice(res.data.user.email, res.data.trustedDeviceToken);
      }

      await login(res.data.user, res.data.token);
    } catch (err: unknown) {
      setOtpError(err instanceof Error ? err.message : 'Unable to verify code right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resending || resendCooldown > 0 || !otpChallenge) return;
    setOtpError(null);
    setOtpNotice(null);
    setResending(true);
    try {
      const res = await apiClient.post<OtpChallengeResponse>(
        ENDPOINTS.RESEND_OTP,
        { challengeId: otpChallenge.challengeId },
        { skipAuth: true }
      );

      if (!res.success || !res.data) {
        setOtpError(res.error?.message || 'Unable to resend verification code.');
        return;
      }

      setOtpChallenge(res.data);
      setOtpCode('');
      setOtpNotice(`A new verification code was sent to ${res.data.maskedEmail}`);
      setResendCooldown(res.data.resendAfterSeconds ?? 30);
    } catch (err: unknown) {
      setOtpError(err instanceof Error ? err.message : 'Unable to resend code right now.');
    } finally {
      setResending(false);
    }
  };

  const renderServerErrorBanner = () => {
    if (!serverError) return null;

    const { code, message } = serverError;

    if (code === 'ACCESS_REQUEST_PENDING') {
      return (
        <View style={styles.pendingBanner} accessibilityRole="alert">
          <Clock size={18} color="#D97706" style={styles.bannerIcon} />
          <View style={styles.bannerContent}>
            <Text style={styles.pendingTitle}>Access Request Pending</Text>
            <Text style={styles.pendingText}>{message}</Text>
          </View>
        </View>
      );
    }

    if (code === 'ACCESS_REQUEST_REJECTED') {
      return (
        <View style={styles.rejectedBanner} accessibilityRole="alert">
          <XCircle size={18} color={colors.semantic.error} style={styles.bannerIcon} />
          <View style={styles.bannerContent}>
            <Text style={styles.rejectedTitle}>Request Not Approved</Text>
            <Text style={styles.rejectedText}>{message}</Text>
          </View>
        </View>
      );
    }

    if (code === 'ACCOUNT_SUSPENDED' || code === 'ACCOUNT_INACTIVE') {
      return (
        <View style={styles.suspendedBanner} accessibilityRole="alert">
          <ShieldAlert size={18} color="#DC2626" style={styles.bannerIcon} />
          <View style={styles.bannerContent}>
            <Text style={styles.suspendedTitle}>Account Restricted</Text>
            <Text style={styles.suspendedText}>{message}</Text>
          </View>
        </View>
      );
    }

    return (
      <View style={styles.genericErrorBanner} accessibilityRole="alert">
        <AlertTriangle size={18} color={colors.semantic.error} style={styles.bannerIcon} />
        <Text style={styles.genericErrorText}>{message}</Text>
      </View>
    );
  };

  return (
    <Screen scrollable edges={['top', 'bottom', 'left', 'right']} contentContainerStyle={styles.container}>
      <View style={styles.topNavRow}>
        <Pressable
          onPress={() => {
            if (otpChallenge) {
              setOtpChallenge(null);
              setOtpCode('');
              setOtpError(null);
              setOtpNotice(null);
              return;
            }
            if (router.canGoBack()) router.back();
            else router.replace('/(auth)');
          }}
          style={styles.backButton}
          accessibilityRole="button"
          accessibilityLabel={otpChallenge ? 'Back to Sign In' : 'Back to Welcome Screen'}
          hitSlop={8}
        >
          <ArrowLeft size={16} color={colors.slate.body} />
          <Text style={styles.backButtonText}>{otpChallenge ? 'Back' : 'Welcome'}</Text>
        </Pressable>
      </View>

      <View style={styles.brandHeader}>
        <BrandLogo height={38} />
        <Text style={styles.platformSubtitle}>
          Legal Services &amp; Professional Workspace
        </Text>
      </View>

      {otpChallenge ? (
        <Card style={styles.authCard}>
          <View style={styles.otpIconRow}>
            <MailCheck size={28} color={colors.navy.primary} />
          </View>
          <Text style={styles.cardHeading}>Verify Your Email</Text>
          <Text style={styles.cardSubheading}>
            Enter the 6-digit verification code sent to {otpChallenge.maskedEmail}.
          </Text>

          {Boolean(otpNotice) && (
            <View style={styles.noticeBanner}>
              <Text style={styles.noticeText}>{otpNotice}</Text>
            </View>
          )}

          {Boolean(otpError) && (
            <View style={styles.genericErrorBanner} accessibilityRole="alert">
              <AlertTriangle size={18} color={colors.semantic.error} style={styles.bannerIcon} />
              <Text style={styles.genericErrorText}>{otpError}</Text>
            </View>
          )}

          <TextField
            label="6-Digit Verification Code"
            placeholder="000000"
            value={otpCode}
            onChangeText={(val) => {
              setOtpCode(val.replace(/\D/g, '').slice(0, 6));
              if (otpError) setOtpError(null);
            }}
            keyboardType="number-pad"
            textContentType="oneTimeCode"
            autoComplete="one-time-code"
            maxLength={6}
            returnKeyType="go"
            onSubmitEditing={handleVerifyOtp}
          />

          <Button
            label="Verify & Sign In"
            onPress={handleVerifyOtp}
            loading={loading}
            disabled={loading}
            style={styles.signInButton}
          />

          <View style={styles.otpFooterRow}>
            <Pressable
              disabled={resending || resendCooldown > 0}
              onPress={handleResendOtp}
              accessibilityRole="button"
            >
              <Text
                style={[
                  styles.footerAction,
                  (resending || resendCooldown > 0) && styles.disabledAction,
                ]}
              >
                {resending
                  ? 'Resending...'
                  : resendCooldown > 0
                    ? `Resend code in ${resendCooldown}s`
                    : 'Resend code'}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setOtpChallenge(null);
                setOtpCode('');
                setOtpError(null);
                setOtpNotice(null);
              }}
              accessibilityRole="button"
            >
              <Text style={styles.forgotLink}>Use different account</Text>
            </Pressable>
          </View>
        </Card>
      ) : (
        <Card style={styles.authCard}>
          <Text style={styles.cardHeading}>Sign in to My Legal Team</Text>
          <Text style={styles.cardSubheading}>
            Enter your email and password to access your workspace.
          </Text>

          {renderServerErrorBanner()}

          <TextField
            label="Email Address"
            placeholder="name@company.com"
            value={email}
            onChangeText={(val) => {
              setEmail(val);
              if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
              if (serverError) setServerError(null);
            }}
            error={fieldErrors.email}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="next"
            onSubmitEditing={() => passwordInputRef.current?.focus()}
          />

          <TextField
            ref={passwordInputRef}
            label="Password"
            placeholder="••••••••••••"
            value={password}
            onChangeText={(val) => {
              setPassword(val);
              if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: undefined }));
              if (serverError) setServerError(null);
            }}
            error={fieldErrors.password}
            isPassword
            autoCapitalize="none"
            autoComplete="password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={handleLogin}
          />

          <View style={styles.forgotRow}>
            <Pressable
              onPress={() => router.push('/(auth)/forgot-password')}
              accessibilityRole="button"
            >
              <Text style={styles.forgotLink}>Forgot password?</Text>
            </Pressable>
          </View>

          <Button
            label="Sign In"
            onPress={handleLogin}
            loading={loading}
            disabled={loading}
            style={styles.signInButton}
          />

          <View style={styles.footerLinkContainer}>
            <Text style={styles.footerPrompt}>Don&apos;t have an account? </Text>
            <Pressable
              onPress={() => router.push('/(auth)/signup')}
              accessibilityRole="button"
            >
              <Text style={styles.footerAction}>Create Account</Text>
            </Pressable>
          </View>
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.base,
    justifyContent: 'center',
    flexGrow: 1,
  },
  topNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.sm,
    backgroundColor: colors.canvas.cool,
    borderWidth: 1,
    borderColor: colors.slate.border,
  },
  backButtonText: {
    ...typography.caption,
    fontFamily: 'Inter_600SemiBold',
    color: colors.slate.body,
  },
  brandHeader: {
    alignItems: 'center',
    marginBottom: spacing['2xl'],
    marginTop: spacing.xl,
  },
  platformSubtitle: {
    ...typography.caption,
    color: colors.slate.muted,
    textAlign: 'center',
    marginTop: spacing.xs,
  },
  authCard: {
    padding: spacing.xl,
  },
  otpIconRow: {
    marginBottom: spacing.sm,
  },
  cardHeading: {
    ...typography.h2,
    fontSize: 20,
    lineHeight: 26,
    color: colors.navy.primary,
    marginBottom: spacing.xxs,
  },
  cardSubheading: {
    ...typography.bodySmall,
    color: colors.slate.muted,
    marginBottom: spacing.lg,
  },
  noticeBanner: {
    backgroundColor: colors.semantic.successBg,
    borderWidth: 1,
    borderColor: 'rgba(22, 163, 74, 0.25)',
    borderRadius: radii.sm,
    padding: spacing.sm + 2,
    marginBottom: spacing.base,
  },
  noticeText: {
    ...typography.caption,
    color: colors.semantic.successText,
    fontFamily: 'Inter_600SemiBold',
  },
  pendingBanner: {
    flexDirection: 'row',
    backgroundColor: colors.semantic.warningBg,
    borderWidth: 1,
    borderColor: colors.semantic.warningBorder,
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.base,
    gap: spacing.sm,
  },
  pendingTitle: {
    ...typography.bodySmall,
    fontFamily: 'Inter_700Bold',
    color: colors.semantic.warning,
  },
  pendingText: {
    ...typography.caption,
    color: colors.semantic.warningText,
    marginTop: 2,
    lineHeight: 16,
  },
  rejectedBanner: {
    flexDirection: 'row',
    backgroundColor: colors.semantic.errorBg,
    borderWidth: 1,
    borderColor: colors.semantic.error,
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.base,
    gap: spacing.sm,
  },
  rejectedTitle: {
    ...typography.bodySmall,
    fontFamily: 'Inter_700Bold',
    color: colors.semantic.error,
  },
  rejectedText: {
    ...typography.caption,
    color: colors.slate.body,
    marginTop: 2,
    lineHeight: 16,
  },
  suspendedBanner: {
    flexDirection: 'row',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#DC2626',
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.base,
    gap: spacing.sm,
  },
  suspendedTitle: {
    ...typography.bodySmall,
    fontFamily: 'Inter_700Bold',
    color: '#DC2626',
  },
  suspendedText: {
    ...typography.caption,
    color: '#7F1D1D',
    marginTop: 2,
    lineHeight: 16,
  },
  genericErrorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.semantic.errorBg,
    borderWidth: 1,
    borderColor: 'rgba(220, 38, 38, 0.25)',
    borderRadius: radii.sm,
    padding: spacing.sm + 2,
    marginBottom: spacing.base,
    gap: spacing.sm,
  },
  genericErrorText: {
    ...typography.caption,
    color: colors.semantic.error,
    fontFamily: 'Inter_600SemiBold',
    flex: 1,
  },
  bannerIcon: {
    marginTop: 2,
  },
  bannerContent: {
    flex: 1,
  },
  forgotRow: {
    alignItems: 'flex-end',
    marginBottom: spacing.xs,
    marginTop: -spacing.xs,
  },
  forgotLink: {
    ...typography.caption,
    color: colors.navy.primary,
    fontFamily: 'Inter_600SemiBold',
  },
  signInButton: {
    marginTop: spacing.sm,
  },
  footerLinkContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  footerPrompt: {
    ...typography.bodySmall,
    color: colors.slate.muted,
  },
  footerAction: {
    ...typography.bodySmall,
    color: colors.navy.primary,
    fontFamily: 'Inter_700Bold',
  },
  disabledAction: {
    color: colors.slate.muted,
  },
  otpFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.lg,
  },
});
