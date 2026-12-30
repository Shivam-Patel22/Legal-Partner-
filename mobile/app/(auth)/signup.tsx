import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { CheckCircle2, ChevronDown, Check, ArrowLeft, MailCheck } from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { TextField } from '../../src/components/common/TextField';
import { Button } from '../../src/components/common/Button';
import { Card } from '../../src/components/common/Card';
import { BottomSheet } from '../../src/components/common/BottomSheet';
import { BrandLogo } from '../../src/components/common/BrandLogo';
import { useAuth } from '../../src/auth/authContext';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import {
  AuthLoginResponse,
  AuthSessionResponse,
  OtpChallengeResponse,
} from '../../src/api/types';
import { POSITION_LABEL_MAP, signupSchema } from '../../src/shared/schemas';
import { colors, spacing, radii } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

const POSITIONS = Object.keys(POSITION_LABEL_MAP);

type SignupMode = 'CUSTOMER' | 'PROVIDER' | 'ACCESS_REQUEST';

export default function SignupScreen() {
  const router = useRouter();
  const { login } = useAuth();

  const [mode, setMode] = useState<SignupMode>('CUSTOMER');
  const [fullName, setFullName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [position, setPosition] = useState(POSITIONS[0]);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [website, setWebsite] = useState(''); // Honeypot trap
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [positionSheetVisible, setPositionSheetVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // OTP state when /auth/register requires email verification
  const [otpChallenge, setOtpChallenge] = useState<OtpChallengeResponse | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [otpError, setOtpError] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resending, setResending] = useState(false);

  const phoneRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const emailRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const confirmRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => {
      setResendCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  const validate = (): boolean => {
    if (mode === 'ACCESS_REQUEST') {
      const parse = signupSchema.safeParse({
        fullName,
        position,
        phone,
        email,
        password,
        website,
      });

      if (parse.success) {
        setFieldErrors({});
        return true;
      }

      const errors: Record<string, string> = {};
      const flat = parse.error.flatten();
      for (const [key, msgs] of Object.entries(flat.fieldErrors)) {
        if (msgs && msgs.length > 0) {
          errors[key] = msgs[0];
        }
      }
      setFieldErrors(errors);
      return false;
    }

    const errors: Record<string, string> = {};
    if (fullName.trim().length < 2) errors.fullName = 'Full name must be at least 2 characters';
    if (mode === 'PROVIDER' && companyName.trim().length > 0 && companyName.trim().length < 2) {
      errors.companyName = 'Company name must be at least 2 characters';
    }
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'Please enter a valid email address';
    }
    if (phone.trim().length > 0 && phone.trim().length < 8) {
      errors.phone = 'Enter a valid phone number (at least 8 digits)';
    }
    if (password.length < 10) {
      errors.password = 'Password must be at least 10 characters';
    } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9])/.test(password)) {
      errors.password = 'Include uppercase, lowercase, number, and symbol';
    }
    if (password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async () => {
    if (loading) return;
    setServerError(null);
    if (!validate()) return;

    setLoading(true);
    try {
      if (mode === 'ACCESS_REQUEST') {
        const res = await apiClient.post<{ message: string }>(
          ENDPOINTS.SIGNUP,
          {
            fullName: fullName.trim(),
            position,
            phone: phone.trim(),
            email: email.trim().toLowerCase(),
            password,
            website,
          },
          { skipAuth: true }
        );

        if (!res.success) {
          setServerError(res.error?.message || 'Failed to submit request. Please verify details.');
          return;
        }

        setSubmitted(true);
        return;
      }

      const res = await apiClient.post<AuthLoginResponse>(
        ENDPOINTS.REGISTER,
        {
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          password,
          role: mode,
          ...(phone.trim() ? { phone: phone.trim() } : {}),
          ...(mode === 'PROVIDER' && companyName.trim() ? { companyName: companyName.trim() } : {}),
        },
        { skipAuth: true }
      );

      if (!res.success || !res.data) {
        setServerError(res.error?.message || 'Unable to create account. Please verify details.');
        return;
      }

      if ('otpRequired' in res.data && res.data.otpRequired) {
        setOtpChallenge(res.data);
        setOtpCode('');
        setOtpError(null);
        setResendCooldown(res.data.resendAfterSeconds ?? 30);
        return;
      }

      if ('user' in res.data && res.data.user) {
        await login(res.data.user, res.data.token);
      }
    } catch (err: unknown) {
      setServerError(err instanceof Error ? err.message : 'Unable to connect to server.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (loading || !otpChallenge) return;
    setOtpError(null);
    const cleaned = otpCode.replace(/\D/g, '').slice(0, 6);
    if (cleaned.length !== 6) {
      setOtpError('Enter the 6-digit verification code sent to your email.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiClient.post<AuthSessionResponse>(
        ENDPOINTS.VERIFY_OTP,
        { challengeId: otpChallenge.challengeId, otp: cleaned },
        { skipAuth: true }
      );
      if (!res.success || !res.data?.user) {
        setOtpError(res.error?.message || 'Invalid or expired verification code.');
        return;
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
      setResendCooldown(res.data.resendAfterSeconds ?? 30);
    } finally {
      setResending(false);
    }
  };

  if (submitted) {
    return (
      <Screen scrollable edges={['top', 'bottom', 'left', 'right']} contentContainerStyle={styles.container}>
        <Card style={styles.successCard}>
          <View style={styles.successIconWrapper}>
            <CheckCircle2 size={44} color={colors.semantic.success} />
          </View>
          <Text style={styles.successTitle}>Request Submitted</Text>
          <Text style={styles.successMessage}>
            Your platform access request has been registered. An administrator will review your credentials before access is granted.
          </Text>
          <Button
            label="Return to Sign In"
            onPress={() => router.replace('/(auth)/login')}
            style={styles.returnButton}
          />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen scrollable edges={['top', 'bottom', 'left', 'right']} contentContainerStyle={styles.container}>
      <View style={styles.topNavRow}>
        <Pressable
          onPress={() => {
            if (otpChallenge) {
              setOtpChallenge(null);
              return;
            }
            if (router.canGoBack()) router.back();
            else router.replace('/(auth)');
          }}
          style={styles.backButton}
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={8}
        >
          <ArrowLeft size={16} color={colors.slate.body} />
          <Text style={styles.backButtonText}>Back</Text>
        </Pressable>
      </View>

      <View style={styles.brandHeader}>
        <BrandLogo height={34} />
      </View>

      {otpChallenge ? (
        <Card style={styles.card}>
          <MailCheck size={28} color={colors.navy.primary} style={styles.otpIcon} />
          <Text style={styles.cardHeading}>Verify Your Email</Text>
          <Text style={styles.cardSubheading}>
            Enter the 6-digit verification code sent to {otpChallenge.maskedEmail} to activate your account.
          </Text>
          {Boolean(otpError) && (
            <View style={styles.errorBanner} accessibilityRole="alert">
              <Text style={styles.errorText}>{otpError}</Text>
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
            label="Verify & Continue"
            onPress={handleVerifyOtp}
            loading={loading}
            disabled={loading}
            style={styles.submitButton}
          />
          <View style={styles.footerLinkContainer}>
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
          </View>
        </Card>
      ) : (
        <Card style={styles.card}>
          <Text style={styles.cardHeading}>
            {mode === 'ACCESS_REQUEST' ? 'Request Platform Access' : 'Create My Legal Team Account'}
          </Text>
          <Text style={styles.cardSubheading}>
            {mode === 'ACCESS_REQUEST'
              ? 'An administrator reviews every access request before approval.'
              : 'Choose your account type to get started.'}
          </Text>

          <View style={styles.modeRow}>
            {([
              { id: 'CUSTOMER', label: 'Customer' },
              { id: 'PROVIDER', label: 'Provider' },
              { id: 'ACCESS_REQUEST', label: 'Team Request' },
            ] as const).map((item) => (
              <Pressable
                key={item.id}
                onPress={() => {
                  setMode(item.id);
                  setFieldErrors({});
                  setServerError(null);
                }}
                style={[styles.modePill, mode === item.id && styles.modePillActive]}
                accessibilityRole="tab"
                accessibilityState={{ selected: mode === item.id }}
              >
                <Text style={[styles.modeText, mode === item.id && styles.modeTextActive]}>
                  {item.label}
                </Text>
              </Pressable>
            ))}
          </View>

          {Boolean(serverError) && (
            <View style={styles.errorBanner} accessibilityRole="alert">
              <Text style={styles.errorText}>{serverError}</Text>
            </View>
          )}

          <TextField
            label="Full Name"
            placeholder="e.g. Aarav Patel"
            value={fullName}
            onChangeText={(val) => {
              setFullName(val);
              if (fieldErrors.fullName) setFieldErrors((prev) => ({ ...prev, fullName: '' }));
            }}
            error={fieldErrors.fullName}
            returnKeyType="next"
            onSubmitEditing={() => phoneRef.current?.focus()}
          />

          {mode === 'PROVIDER' && (
            <TextField
              label="Firm / Company Name (optional)"
              placeholder="e.g. Mehta & Associates"
              value={companyName}
              onChangeText={(val) => {
                setCompanyName(val);
                if (fieldErrors.companyName) setFieldErrors((prev) => ({ ...prev, companyName: '' }));
              }}
              error={fieldErrors.companyName}
              returnKeyType="next"
            />
          )}

          {mode === 'ACCESS_REQUEST' && (
            <View style={styles.positionWrapper}>
              <Text style={styles.fieldLabel}>Platform Role / Position</Text>
              <Pressable
                onPress={() => setPositionSheetVisible(true)}
                style={styles.positionPicker}
                accessibilityRole="combobox"
                accessibilityLabel="Select position"
              >
                <Text style={styles.positionPickerText}>{position}</Text>
                <ChevronDown size={18} color={colors.slate.muted} />
              </Pressable>
            </View>
          )}

          <TextField
            ref={phoneRef}
            label={mode === 'ACCESS_REQUEST' ? 'Phone Number' : 'Phone Number (optional)'}
            placeholder="+91 98765 43210"
            value={phone}
            onChangeText={(val) => {
              setPhone(val);
              if (fieldErrors.phone) setFieldErrors((prev) => ({ ...prev, phone: '' }));
            }}
            error={fieldErrors.phone}
            keyboardType="phone-pad"
            textContentType="telephoneNumber"
            autoComplete="tel"
            returnKeyType="next"
            onSubmitEditing={() => emailRef.current?.focus()}
          />

          <TextField
            ref={emailRef}
            label="Email Address"
            placeholder="name@company.com"
            value={email}
            onChangeText={(val) => {
              setEmail(val);
              if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: '' }));
            }}
            error={fieldErrors.email}
            autoCapitalize="none"
            keyboardType="email-address"
            textContentType="emailAddress"
            autoComplete="email"
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
          />

          <TextField
            ref={passwordRef}
            label="Password (min 10 characters)"
            placeholder="••••••••••••"
            value={password}
            onChangeText={(val) => {
              setPassword(val);
              if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: '' }));
            }}
            error={fieldErrors.password}
            isPassword
            autoCapitalize="none"
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType={mode === 'ACCESS_REQUEST' ? 'go' : 'next'}
            onSubmitEditing={() => {
              if (mode === 'ACCESS_REQUEST') void handleSubmit();
              else confirmRef.current?.focus();
            }}
            helper="Must contain uppercase, lowercase, digit, and special symbol."
          />

          {mode !== 'ACCESS_REQUEST' && (
            <TextField
              ref={confirmRef}
              label="Confirm Password"
              placeholder="Re-enter password"
              value={confirmPassword}
              onChangeText={(val) => {
                setConfirmPassword(val);
                if (fieldErrors.confirmPassword) {
                  setFieldErrors((prev) => ({ ...prev, confirmPassword: '' }));
                }
              }}
              error={fieldErrors.confirmPassword}
              isPassword
              autoCapitalize="none"
              autoComplete="new-password"
              textContentType="newPassword"
              returnKeyType="go"
              onSubmitEditing={handleSubmit}
            />
          )}

          {/* Honeypot field (hidden offscreen) */}
          <View
            style={styles.honeypot}
            aria-hidden={true}
            importantForAccessibility="no-hide-descendants"
            accessibilityElementsHidden={true}
          >
            <TextField
              value={website}
              onChangeText={setWebsite}
              placeholder="Do not fill"
              editable={false}
            />
          </View>

          <Button
            label={mode === 'ACCESS_REQUEST' ? 'Submit Access Request' : 'Create Account'}
            onPress={handleSubmit}
            loading={loading}
            disabled={loading}
            style={styles.submitButton}
          />

          <View style={styles.footerLinkContainer}>
            <Text style={styles.footerPrompt}>Already have an account? </Text>
            <Pressable onPress={() => router.back()} accessibilityRole="button">
              <Text style={styles.footerAction}>Sign In</Text>
            </Pressable>
          </View>
        </Card>
      )}

      {/* Position Selection Bottom Sheet */}
      <BottomSheet
        visible={positionSheetVisible}
        onClose={() => setPositionSheetVisible(false)}
        title="Select Platform Position"
      >
        <View style={styles.positionList}>
          {POSITIONS.map((pos) => {
            const isSelected = position === pos;
            return (
              <Pressable
                key={pos}
                onPress={() => {
                  setPosition(pos);
                  setPositionSheetVisible(false);
                }}
                style={[styles.positionRow, isSelected && styles.positionRowSelected]}
                accessibilityRole="radio"
                accessibilityState={{ selected: isSelected }}
              >
                <Text style={[styles.positionRowText, isSelected && styles.positionRowTextSelected]}>
                  {pos}
                </Text>
                {isSelected && <Check size={18} color={colors.navy.primary} />}
              </Pressable>
            );
          })}
        </View>
      </BottomSheet>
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
    marginBottom: spacing.md,
  },
  otpIcon: {
    marginBottom: spacing.sm,
  },
  modeRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginBottom: spacing.base,
  },
  modePill: {
    flex: 1,
    paddingVertical: spacing.xs + 2,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.slate.border,
    backgroundColor: colors.canvas.cool,
    alignItems: 'center',
  },
  modePillActive: {
    backgroundColor: colors.navy.primary,
    borderColor: colors.navy.primary,
  },
  modeText: {
    ...typography.caption,
    fontFamily: 'Inter_600SemiBold',
    color: colors.slate.body,
  },
  modeTextActive: {
    color: colors.white,
  },
  card: {
    padding: spacing.xl,
  },
  cardHeading: {
    ...typography.h2,
    fontSize: 20,
    color: colors.navy.primary,
    marginBottom: spacing.xxs,
  },
  cardSubheading: {
    ...typography.bodySmall,
    color: colors.slate.muted,
    marginBottom: spacing.lg,
  },
  fieldLabel: {
    ...typography.bodySmall,
    fontFamily: 'Inter_600SemiBold',
    color: colors.slate.body,
    marginBottom: spacing.xs,
  },
  positionWrapper: {
    marginBottom: spacing.base,
  },
  positionPicker: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate.border,
    borderRadius: radii.md,
    minHeight: 48,
    paddingHorizontal: spacing.md,
  },
  positionPickerText: {
    ...typography.bodyMedium,
    color: colors.slate.dark,
    fontFamily: 'Inter_500Medium',
  },
  positionList: {
    paddingBottom: spacing.base,
  },
  positionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate.border,
  },
  positionRowSelected: {
    backgroundColor: colors.canvas.cool,
  },
  positionRowText: {
    ...typography.bodyMedium,
    color: colors.slate.body,
  },
  positionRowTextSelected: {
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
  },
  errorBanner: {
    backgroundColor: colors.semantic.errorBg,
    borderWidth: 1,
    borderColor: 'rgba(220, 38, 38, 0.25)',
    borderRadius: radii.sm,
    padding: spacing.sm + 2,
    marginBottom: spacing.base,
  },
  errorText: {
    ...typography.caption,
    color: colors.semantic.error,
    fontFamily: 'Inter_600SemiBold',
  },
  submitButton: {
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
  honeypot: {
    display: 'none',
  },
  successCard: {
    padding: spacing['2xl'],
    alignItems: 'center',
  },
  successIconWrapper: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.semantic.successBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.base,
  },
  successTitle: {
    ...typography.h2,
    color: colors.navy.primary,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  successMessage: {
    ...typography.bodyMedium,
    color: colors.slate.muted,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: spacing.xl,
  },
  returnButton: {
    width: '100%',
  },
});
