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

export default function ResetPasswordScreen() {
  const router = useRouter();
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async () => {
    setError(null);
    if (!token.trim()) {
      setError('Reset token is required.');
      return;
    }
    if (newPassword.length < 10) {
      setError('Password must be at least 10 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiClient.post<{ message: string }>(ENDPOINTS.RESET_PASSWORD, {
        token: token.trim(),
        newPassword,
        confirmPassword,
      });
      if (res.success) {
        setSuccessMsg(res.data?.message || 'Password updated successfully.');
      } else {
        setError(res.error?.message || 'Unable to reset password.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen scrollable contentContainerStyle={styles.container}>
      <Pressable onPress={() => router.back()} style={styles.backRow}>
        <ArrowLeft size={16} color={colors.navy.primary} />
        <Text style={styles.backText}>Back</Text>
      </Pressable>

      <View style={styles.brandRow}>
        <BrandLogo height={34} />
      </View>

      <Card style={styles.card}>
        <Text style={styles.title}>Reset Password</Text>
        {successMsg ? (
          <View style={styles.successBox}>
            <CheckCircle2 size={20} color={colors.semantic.success} />
            <Text style={styles.successText}>{successMsg}</Text>
            <Button
              label="Go to Sign In"
              onPress={() => router.replace('/(auth)/login')}
              variant="primary"
            />
          </View>
        ) : (
          <>
            <TextField
              label="Reset Token"
              value={token}
              onChangeText={setToken}
              autoCapitalize="none"
              placeholder="Paste token from email"
            />
            <TextField
              label="New Password"
              value={newPassword}
              onChangeText={setNewPassword}
              isPassword
              placeholder="Minimum 10 characters"
            />
            <TextField
              label="Confirm Password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              isPassword
              placeholder="Re-enter password"
              error={error}
            />
            <Button label="Reset Password" onPress={handleSubmit} loading={loading} variant="primary" />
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
  successBox: { gap: spacing.md, paddingVertical: spacing.sm },
  successText: { ...typography.bodySmall, color: colors.semantic.successText },
});
