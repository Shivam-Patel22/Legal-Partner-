import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { Clock, XCircle, AlertTriangle, ShieldAlert, ArrowLeft } from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { TextField } from '../../src/components/common/TextField';
import { Button } from '../../src/components/common/Button';
import { Card } from '../../src/components/common/Card';
import { useAuth } from '../../src/auth/authContext';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { AuthLoginResponse, ApiError } from '../../src/api/types';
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

  const passwordInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const validate = (): boolean => {
    const errs: { email?: string; password?: string } = {};
    const trimmed = email.trim();

    if (!trimmed) {
      errs.email = 'Corporate email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      errs.email = 'Please enter a valid corporate email format';
    }

    if (!password) {
      errs.password = 'Password is required';
    }

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleLogin = async () => {
    setServerError(null);
    if (!validate()) return;

    setLoading(true);
    try {
      const res = await apiClient.post<AuthLoginResponse>(
        ENDPOINTS.LOGIN,
        {
          email: email.trim().toLowerCase(),
          password,
        },
        { skipAuth: true }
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

      await login(res.data.user, res.data.token);
    } catch (err: unknown) {
      setServerError({
        code: 'NETWORK_ERROR',
        message: err instanceof Error ? err.message : 'Unable to connect to server.',
      });
    } finally {
      setLoading(false);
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
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(auth)'))}
          style={styles.backButton}
          accessibilityRole="button"
          accessibilityLabel="Back to Welcome Screen"
          hitSlop={8}
        >
          <ArrowLeft size={16} color={colors.slate.body} />
          <Text style={styles.backButtonText}>Welcome</Text>
        </Pressable>
      </View>

      <View style={styles.brandHeader}>
        <View style={styles.logoBadge}>
          <Text style={styles.logoText}>LP</Text>
        </View>
        <Text style={styles.platformTitle}>Legal Partner</Text>
        <Text style={styles.platformSubtitle}>
          Confidential Lateral Partner Placement Platform
        </Text>
      </View>

      <Card style={styles.authCard}>
        <Text style={styles.cardHeading}>Sign In to Workspace</Text>
        <Text style={styles.cardSubheading}>
          Restricted access for authorized search consultants and partner committees.
        </Text>

        {renderServerErrorBanner()}

        <TextField
          label="Corporate Email Address"
          placeholder="colleague@firm.com"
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

        <Button
          label="Sign In"
          onPress={handleLogin}
          loading={loading}
          style={styles.signInButton}
        />

        <View style={styles.footerLinkContainer}>
          <Text style={styles.footerPrompt}>Need platform access? </Text>
          <Pressable
            onPress={() => router.push('/(auth)/signup')}
            accessibilityRole="button"
          >
            <Text style={styles.footerAction}>Request Access</Text>
          </Pressable>
        </View>
      </Card>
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
    fontWeight: '600',
    color: colors.slate.body,
  },
  brandHeader: {
    alignItems: 'center',
    marginBottom: spacing['2xl'],
    marginTop: spacing.xl,
  },
  logoBadge: {
    width: 52,
    height: 52,
    borderRadius: radii.md,
    backgroundColor: colors.navy.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  logoText: {
    fontFamily: typography.h1.fontFamily,
    fontSize: 24,
    fontWeight: '700',
    color: colors.white,
  },
  platformTitle: {
    ...typography.h1,
    color: colors.navy.primary,
    textAlign: 'center',
  },
  platformSubtitle: {
    ...typography.caption,
    color: colors.slate.muted,
    textAlign: 'center',
    marginTop: spacing.xxs,
  },
  authCard: {
    padding: spacing.xl,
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
    fontWeight: '700',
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
    fontWeight: '700',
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
    fontWeight: '700',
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
    fontWeight: '600',
    flex: 1,
  },
  bannerIcon: {
    marginTop: 2,
  },
  bannerContent: {
    flex: 1,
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
    fontWeight: '700',
  },
});
