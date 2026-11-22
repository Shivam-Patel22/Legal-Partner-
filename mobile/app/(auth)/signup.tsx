import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { CheckCircle2 } from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { TextField } from '../../src/components/common/TextField';
import { Button } from '../../src/components/common/Button';
import { Card } from '../../src/components/common/Card';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { POSITION_LABEL_MAP } from '../../src/shared/schemas';
import { colors, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

const POSITIONS = Object.keys(POSITION_LABEL_MAP);

export default function SignupScreen() {
  const router = useRouter();

  const [fullName, setFullName] = useState('');
  const [position, setPosition] = useState(POSITIONS[0]);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [website, setWebsite] = useState(''); // Honeypot
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async () => {
    setError(null);
    if (fullName.trim().length < 2) {
      setError('Full name must be at least 2 characters long.');
      return;
    }
    if (phone.replace(/[\s-]/g, '').length < 10) {
      setError('Please provide a valid contact number (at least 10 digits).');
      return;
    }
    if (password.length < 10) {
      setError('Password must be at least 10 characters long.');
      return;
    }

    setLoading(true);
    try {
      const res = await apiClient.post(ENDPOINTS.SIGNUP, {
        fullName: fullName.trim(),
        position,
        phone: phone.trim(),
        email: email.trim().toLowerCase(),
        password,
        website,
      }, { skipAuth: true });

      if (!res.success) {
        setError(res.error?.message || 'Failed to submit request. Please verify details.');
        return;
      }

      setSubmitted(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to connect to server.');
    } finally {
      setLoading(false);
    }
  };

  if (submitted) {
    return (
      <Screen scrollable contentContainerStyle={styles.container}>
        <Card style={styles.successCard}>
          <View style={styles.successIconWrapper}>
            <CheckCircle2 size={40} color={colors.semantic.success} />
          </View>
          <Text style={styles.successTitle}>Request Submitted</Text>
          <Text style={styles.successMessage}>
            Your platform access request has been securely registered. An administrator will review your credentials before access is granted.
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
    <Screen scrollable contentContainerStyle={styles.container}>
      <Card style={styles.card}>
        <Text style={styles.cardHeading}>Request Platform Access</Text>
        <Text style={styles.cardSubheading}>
          An administrator reviews every request before access is granted.
        </Text>

        {Boolean(error) && (
          <View style={styles.errorBanner}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        <TextField
          label="Full Legal Name"
          placeholder="e.g. Eleanor Vance"
          value={fullName}
          onChangeText={setFullName}
        />

        <Text style={styles.sectionLabel}>Platform Role / Position</Text>
        <View style={styles.positionGrid}>
          {POSITIONS.slice(0, 4).map((p) => (
            <Pressable
              key={p}
              onPress={() => setPosition(p)}
              style={[
                styles.positionChip,
                position === p && styles.positionChipSelected,
              ]}
            >
              <Text
                style={[
                  styles.positionChipText,
                  position === p && styles.positionChipTextSelected,
                ]}
              >
                {p}
              </Text>
            </Pressable>
          ))}
        </View>

        <TextField
          label="Corporate Phone"
          placeholder="+44 20 7946 0912"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
        />

        <TextField
          label="Corporate Email Address"
          placeholder="e.vance@searchfirm.co.uk"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />

        <TextField
          label="Password (min 10 characters)"
          placeholder="••••••••••••"
          value={password}
          onChangeText={setPassword}
          isPassword
          autoCapitalize="none"
        />

        {/* Honeypot field (hidden offscreen) */}
        <View style={styles.honeypot}>
          <TextField
            value={website}
            onChangeText={setWebsite}
            placeholder="Do not fill"
          />
        </View>

        <Button
          label="Submit Access Request"
          onPress={handleSubmit}
          loading={loading}
          style={styles.submitButton}
        />

        <View style={styles.footerLinkContainer}>
          <Text style={styles.footerPrompt}>Already have access? </Text>
          <Pressable onPress={() => router.back()}>
            <Text style={styles.footerAction}>Sign In</Text>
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
  sectionLabel: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.slate.body,
    marginBottom: spacing.xs,
  },
  positionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.base,
  },
  positionChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 6,
    backgroundColor: colors.canvas.cool,
    borderWidth: 1,
    borderColor: colors.slate.border,
  },
  positionChipSelected: {
    backgroundColor: colors.navy.primary,
    borderColor: colors.navy.primary,
  },
  positionChipText: {
    ...typography.caption,
    color: colors.slate.body,
    fontWeight: '500',
  },
  positionChipTextSelected: {
    color: colors.white,
    fontWeight: '600',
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
    fontWeight: '700',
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
