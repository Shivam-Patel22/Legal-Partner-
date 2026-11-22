import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '../../src/components/common/Screen';
import { TextField } from '../../src/components/common/TextField';
import { Button } from '../../src/components/common/Button';
import { Card } from '../../src/components/common/Card';
import { useAuth } from '../../src/auth/authContext';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { AuthLoginResponse } from '../../src/api/types';
import { colors, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function LoginScreen() {
  const router = useRouter();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setError(null);
    if (!email.trim() || !password) {
      setError('Please provide your corporate email and password.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiClient.post<AuthLoginResponse>(ENDPOINTS.LOGIN, {
        email: email.trim().toLowerCase(),
        password,
      });

      if (!res.success || !res.data) {
        setError(res.error?.message || 'Authentication failed. Please verify credentials.');
        return;
      }

      await login(res.data.user, res.data.token);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to connect to server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen scrollable contentContainerStyle={styles.container}>
      <View style={styles.brandHeader}>
        <View style={styles.logoBadge}>
          <Text style={styles.logoText}>LP</Text>
        </View>
        <Text style={styles.platformTitle}>Legal Partner</Text>
        <Text style={styles.platformSubtitle}>Confidential Lateral Placement Platform</Text>
      </View>

      <Card style={styles.authCard}>
        <Text style={styles.cardHeading}>Sign In to Workspace</Text>
        <Text style={styles.cardSubheading}>
          Restricted access for authorized search consultants and partner committees.
        </Text>

        {Boolean(error) && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <TextField
          label="Corporate Email Address"
          placeholder="colleague@firm.com"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
          textContentType="emailAddress"
        />

        <TextField
          label="Password"
          placeholder="••••••••••••"
          value={password}
          onChangeText={setPassword}
          isPassword
          autoCapitalize="none"
          textContentType="password"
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
  brandHeader: {
    alignItems: 'center',
    marginBottom: spacing['2xl'],
    marginTop: spacing.xl,
  },
  logoBadge: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: colors.navy.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  logoText: {
    fontFamily: typography.h1.fontFamily,
    fontSize: 22,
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
  errorBanner: {
    backgroundColor: colors.semantic.errorBg,
    borderWidth: 1,
    borderColor: 'rgba(220, 38, 38, 0.25)',
    borderRadius: 6,
    padding: spacing.sm,
    marginBottom: spacing.base,
  },
  errorText: {
    ...typography.caption,
    color: colors.semantic.error,
    fontWeight: '600',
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
