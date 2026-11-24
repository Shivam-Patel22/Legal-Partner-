import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import { CheckCircle2, ChevronDown, Check, ArrowLeft } from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { TextField } from '../../src/components/common/TextField';
import { Button } from '../../src/components/common/Button';
import { Card } from '../../src/components/common/Card';
import { BottomSheet } from '../../src/components/common/BottomSheet';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { POSITION_LABEL_MAP, signupSchema } from '../../src/shared/schemas';
import { colors, spacing, radii } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

const POSITIONS = Object.keys(POSITION_LABEL_MAP);

export default function SignupScreen() {
  const router = useRouter();

  const [fullName, setFullName] = useState('');
  const [position, setPosition] = useState(POSITIONS[0]);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [website, setWebsite] = useState(''); // Honeypot trap
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [positionSheetVisible, setPositionSheetVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const phoneRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const emailRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const validate = (): boolean => {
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
  };

  const handleSubmit = async () => {
    setServerError(null);
    if (!validate()) return;

    setLoading(true);
    try {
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
    } catch (err: unknown) {
      setServerError(err instanceof Error ? err.message : 'Unable to connect to server.');
    } finally {
      setLoading(false);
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
            Your platform access request has been registered. An administrator will review your legal practice credentials before access is granted.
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

      <Card style={styles.card}>
        <Text style={styles.cardHeading}>Request Platform Access</Text>
        <Text style={styles.cardSubheading}>
          An administrator reviews every request before access is granted.
        </Text>

        {Boolean(serverError) && (
          <View style={styles.errorBanner} accessibilityRole="alert">
            <Text style={styles.errorText}>{serverError}</Text>
          </View>
        )}

        <TextField
          label="Full Legal Name"
          placeholder="e.g. Eleanor Vance"
          value={fullName}
          onChangeText={(val) => {
            setFullName(val);
            if (fieldErrors.fullName) setFieldErrors((prev) => ({ ...prev, fullName: '' }));
          }}
          error={fieldErrors.fullName}
          returnKeyType="next"
          onSubmitEditing={() => phoneRef.current?.focus()}
        />

        {/* Position Selector */}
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

        <TextField
          ref={phoneRef}
          label="Corporate Phone Number"
          placeholder="+44 20 7946 0912"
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
          label="Corporate Email Address"
          placeholder="colleague@firm.com"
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
          returnKeyType="go"
          onSubmitEditing={handleSubmit}
          helper="Must contain uppercase, lowercase, digit, and special symbol."
        />

        {/* Honeypot field (hidden offscreen) */}
        <View style={styles.honeypot} aria-hidden={true} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden={true}>
          <TextField
            value={website}
            onChangeText={setWebsite}
            placeholder="Do not fill"
            editable={false}
          />
        </View>

        <Button
          label="Submit Access Request"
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
                style={[
                  styles.positionRow,
                  isSelected && styles.positionRowSelected,
                ]}
                accessibilityRole="radio"
                accessibilityState={{ selected: isSelected }}
              >
                <Text
                  style={[
                    styles.positionRowText,
                    isSelected && styles.positionRowTextSelected,
                  ]}
                >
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
    fontWeight: '600',
    color: colors.slate.body,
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
    fontWeight: '600',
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
    fontWeight: '500',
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
    fontWeight: '700',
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
