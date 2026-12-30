import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, CheckCircle2 } from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Button } from '../../src/components/common/Button';
import { TextField } from '../../src/components/common/TextField';
import { BrandLogo } from '../../src/components/common/BrandLogo';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { colors, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async () => {
    setError(null);
    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !trimmed.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiClient.post<{ message: string }>(ENDPOINTS.FORGOT_PASSWORD, {
        email: trimmed,
      });
      if (res.success) {
        setSuccessMsg(
          res.data?.message || 'If an account matches this email, a password reset link has been sent.'
        );
      } else {
        setError(res.error?.message || 'Unable to process password reset request.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen scrollable contentContainerStyle={styles.container}>
      <Pressable onPress={() => router.back()} style={styles.backRow}>
        <ArrowLeft size={16} color={colors.navy.primary} />
        <Text style={styles.backText}>Back to Sign In</Text>
      </Pressable>

      <View style={styles.brandRow}>
        <BrandLogo height={34} />
      </View>

      <Card style={styles.card}>
        <Text style={styles.title}>Forgot Password</Text>
        <Text style={styles.subtitle}>
          Enter your registered email address to receive a password reset token or link.
        </Text>

        {successMsg ? (
          <View style={styles.successBox}>
            <CheckCircle2 size={20} color={colors.semantic.success} />
            <Text style={styles.successText}>{successMsg}</Text>
            <Button
              label="Enter Reset Token"
              variant="outline"
              onPress={() => router.push('/(auth)/reset-password')}
              style={styles.mt}
            />
          </View>
        ) : (
          <>
            <TextField
              label="Email Address"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="name@company.com"
              error={error}
            />
            <Button
              label="Send Reset Instructions"
              onPress={handleSubmit}
              loading={loading}
              variant="primary"
            />
          </>
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.base, gap: spacing.base },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.xs },
  backText: { ...typography.bodySmall, fontFamily: 'Inter_600SemiBold', color: colors.navy.primary },
  brandRow: { alignItems: 'center', marginVertical: spacing.sm },
  card: { gap: spacing.md, borderColor: colors.brand.cardBorder, backgroundColor: colors.white },
  title: { ...typography.h2, color: colors.navy.primary },
  subtitle: { ...typography.bodySmall, color: colors.slate.muted },
  successBox: { gap: spacing.sm, paddingVertical: spacing.sm },
  successText: { ...typography.bodySmall, color: colors.semantic.successText },
  mt: { marginTop: spacing.xs },
});
