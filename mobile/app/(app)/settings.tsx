import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Switch, Alert, Pressable, BackHandler } from 'react-native';
import { useRouter } from 'expo-router';
import { Fingerprint, Shield, Bell, Lock, ArrowLeft, ShieldAlert, KeyRound, Mail } from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { Button } from '../../src/components/common/Button';
import { TextField } from '../../src/components/common/TextField';
import { Toast } from '../../src/components/common/Toast';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { UserSession } from '../../src/api/types';
import { useAuth } from '../../src/auth/authContext';
import { useBiometrics } from '../../src/auth/useBiometrics';
import { ROLE_DEFINITIONS } from '../../src/shared/roles';
import { colors, spacing, radii } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function SettingsScreen() {
  const router = useRouter();
  const { user, actualRole, activeRole, updateSession } = useAuth();
  const isPermitted = ROLE_DEFINITIONS[activeRole]?.permittedViews.includes('settings');
  const { isEnabled, isEnrolled, hasHardware, biometricType, toggleBiometrics } = useBiometrics();

  const [togglingBiometrics, setTogglingBiometrics] = useState(false);
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [securityAlerts, setSecurityAlerts] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Change Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  // Change Email state
  const [newEmail, setNewEmail] = useState('');
  const [emailPassword, setEmailPassword] = useState('');
  const [emailOtp, setEmailOtp] = useState('');
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [savingEmail, setSavingEmail] = useState(false);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(app)/more');
    }
  };

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      handleBack();
      return true;
    });
    return () => subscription.remove();
  }, []);

  const handleBiometricToggle = async (val: boolean) => {
    setTogglingBiometrics(true);
    const res = await toggleBiometrics(val);
    setTogglingBiometrics(false);
    if (!res.success && res.error) {
      Alert.alert('Biometrics Unavailable', res.error);
    }
  };

  const handleChangePassword = async () => {
    setPasswordError(null);
    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError('All password fields are required.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      const res = await apiClient.post<{ message: string }>(ENDPOINTS.CHANGE_PASSWORD, {
        currentPassword,
        newPassword,
        confirmPassword,
      });
      if (res.success) {
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setToastMessage(res.data?.message || 'Password updated successfully.');
      } else {
        setPasswordError(res.error?.message || 'Failed to update password.');
      }
    } finally {
      setSavingPassword(false);
    }
  };

  const handleRequestEmailChange = async () => {
    setEmailError(null);
    const trimmed = newEmail.trim().toLowerCase();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setEmailError('Please enter a valid email address.');
      return;
    }
    if (!emailPassword) {
      setEmailError('Current password is required to verify your identity.');
      return;
    }

    setSavingEmail(true);
    try {
      const res = await apiClient.post<{
        pendingEmail: string;
        devVerificationCode?: string;
        message?: string;
      }>(ENDPOINTS.REQUEST_EMAIL_CHANGE, {
        newEmail: trimmed,
        currentPassword: emailPassword,
      });
      if (res.success && res.data) {
        setPendingEmail(res.data.pendingEmail);
        setDevOtpHint(res.data.devVerificationCode || null);
        setEmailOtp('');
        setToastMessage('Verification OTP sent to confirm your new email address.');
      } else {
        setEmailError(res.error?.message || 'Failed to initiate email change.');
      }
    } finally {
      setSavingEmail(false);
    }
  };

  const handleConfirmEmailChange = async () => {
    setEmailError(null);
    if (!/^\d{6}$/.test(emailOtp.trim())) {
      setEmailError('Enter the 6-digit verification code.');
      return;
    }

    setSavingEmail(true);
    try {
      const res = await apiClient.post<{ user: UserSession; token?: string }>(
        ENDPOINTS.CONFIRM_EMAIL_CHANGE,
        { code: emailOtp.trim() }
      );
      if (res.success && res.data?.user) {
        await updateSession(res.data.user, res.data.token);
        setNewEmail('');
        setEmailPassword('');
        setEmailOtp('');
        setPendingEmail(null);
        setDevOtpHint(null);
        setToastMessage('Registered email updated successfully.');
      } else {
        setEmailError(res.error?.message || 'Failed to verify email change.');
      }
    } finally {
      setSavingEmail(false);
    }
  };

  if (!isPermitted) {
    return (
      <Screen scrollable contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <Pressable
              style={styles.backBtn}
              onPress={handleBack}
              accessibilityLabel="Go back"
              accessibilityRole="button"
            >
              <ArrowLeft size={20} color={colors.navy.primary} />
            </Pressable>
            <View style={styles.headerTitleArea}>
              <Text style={styles.title}>Settings & Compliance</Text>
              <Text style={styles.subtitle}>Scope restricted view</Text>
            </View>
          </View>
        </View>
        <Card style={styles.restrictedCard}>
          <ShieldAlert size={40} color={colors.coral.primary} style={styles.restrictedIcon} />
          <Text style={styles.restrictedTitle}>Access Restricted</Text>
          <Text style={styles.restrictedText}>
            Your active role scope ({ROLE_DEFINITIONS[activeRole]?.name || activeRole}) does not have permission to view Settings & Compliance.
          </Text>
          <Button
            label="Return to Workspace"
            onPress={handleBack}
            variant="outline"
            style={styles.restrictedButton}
          />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen scrollable contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Pressable
            style={styles.backBtn}
            onPress={handleBack}
            accessibilityLabel="Go back"
            accessibilityRole="button"
          >
            <ArrowLeft size={20} color={colors.navy.primary} />
          </Pressable>
          <View style={styles.headerTitleArea}>
            <Text style={styles.title}>Settings & Security</Text>
            <Text style={styles.subtitle}>Statutory governance and device security preferences</Text>
          </View>
        </View>
      </View>

      {/* Account Info */}
      <Card style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <Shield size={18} color={colors.navy.primary} />
          <Text style={styles.sectionTitle}>Account Identity</Text>
        </View>
        <View style={styles.metaRow}>
          <Text style={styles.metaLabel}>Colleague Name:</Text>
          <Text style={styles.metaValue}>{user?.fullName || 'Search Consultant'}</Text>
        </View>
        <View style={styles.metaRow}>
          <Text style={styles.metaLabel}>Corporate Email:</Text>
          <Text style={styles.metaValue}>{user?.email}</Text>
        </View>
        <View style={styles.metaRow}>
          <Text style={styles.metaLabel}>Assigned Role:</Text>
          <Badge label={actualRole} tone="navy" variant="solid" />
        </View>
        {actualRole !== activeRole && (
          <View style={styles.metaRow}>
            <Text style={styles.metaLabel}>Active Role Scope:</Text>
            <Badge label={activeRole} tone="accent" variant="subtle" />
          </View>
        )}
      </Card>

      {/* Device Biometrics & Security */}
      <Card style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <Lock size={18} color={colors.navy.primary} />
          <Text style={styles.sectionTitle}>Device Security & Privacy</Text>
        </View>

        <View style={styles.preferenceRow}>
          <View style={styles.preferenceMeta}>
            <View style={styles.iconTitleRow}>
              <Fingerprint size={16} color={colors.navy.primary} />
              <Text style={styles.preferenceTitle}>
                {biometricType === 'face' ? 'Face ID Re-unlock' : 'Biometric Re-unlock'}
              </Text>
            </View>
            <Text style={styles.preferenceDescription}>
              Require biometric authentication when resuming the workspace after inactivity. Never replaces password login.
            </Text>
            {!hasHardware ? (
              <Text style={styles.warningNote}>Device does not support biometrics.</Text>
            ) : !isEnrolled ? (
              <Text style={styles.warningNote}>No biometrics enrolled in device settings.</Text>
            ) : null}
          </View>
          <Switch
            value={isEnabled}
            onValueChange={handleBiometricToggle}
            disabled={!hasHardware || !isEnrolled || togglingBiometrics}
            trackColor={{ false: colors.slate.border, true: colors.coral.primary }}
            thumbColor={colors.white}
          />
        </View>
      </Card>

      {/* Change Password */}
      <Card style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <KeyRound size={18} color={colors.navy.primary} />
          <Text style={styles.sectionTitle}>Change Password</Text>
        </View>
        {Boolean(passwordError) && <Text style={styles.errorText}>{passwordError}</Text>}
        <TextField
          label="Current Password"
          value={currentPassword}
          onChangeText={setCurrentPassword}
          secureTextEntry
          placeholder="Enter current password"
        />
        <TextField
          label="New Password"
          value={newPassword}
          onChangeText={setNewPassword}
          secureTextEntry
          placeholder="Min 10 chars, upper, lower, digit & symbol"
        />
        <TextField
          label="Confirm New Password"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
          placeholder="Re-enter new password"
        />
        <Button
          label="Update Password"
          onPress={handleChangePassword}
          loading={savingPassword}
          disabled={savingPassword}
        />
      </Card>

      {/* Change Email Address */}
      <Card style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <Mail size={18} color={colors.navy.primary} />
          <Text style={styles.sectionTitle}>Change Email Address</Text>
        </View>
        <View style={styles.metaRow}>
          <Text style={styles.metaLabel}>Registered Email:</Text>
          <Text style={styles.metaValue}>{user?.email}</Text>
        </View>
        {Boolean(emailError) && <Text style={styles.errorText}>{emailError}</Text>}
        {!pendingEmail ? (
          <>
            <TextField
              label="New Email Address"
              value={newEmail}
              onChangeText={setNewEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="name@firm.com"
            />
            <TextField
              label="Current Password"
              value={emailPassword}
              onChangeText={setEmailPassword}
              secureTextEntry
              placeholder="Verify identity with current password"
            />
            <Button
              label="Send Verification Code"
              onPress={handleRequestEmailChange}
              loading={savingEmail}
              disabled={savingEmail}
            />
          </>
        ) : (
          <>
            <Text style={styles.preferenceDescription}>
              Enter the 6-digit verification code for {pendingEmail}.
              {devOtpHint ? ` (Dev OTP: ${devOtpHint})` : ''}
            </Text>
            <TextField
              label="Verification Code (OTP)"
              value={emailOtp}
              onChangeText={setEmailOtp}
              keyboardType="number-pad"
              placeholder="6-digit OTP"
            />
            <View style={styles.inlineActions}>
              <Button
                label="Verify & Update Email"
                onPress={handleConfirmEmailChange}
                loading={savingEmail}
                disabled={savingEmail}
                style={styles.inlineActionBtn}
              />
              <Button
                label="Cancel"
                variant="outline"
                onPress={() => {
                  setPendingEmail(null);
                  setEmailOtp('');
                  setDevOtpHint(null);
                  setEmailError(null);
                }}
                disabled={savingEmail}
              />
            </View>
          </>
        )}
      </Card>

      {/* Notifications Preferences */}
      <Card style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <Bell size={18} color={colors.navy.primary} />
          <Text style={styles.sectionTitle}>Notifications</Text>
        </View>

        <View style={styles.preferenceRow}>
          <View style={styles.preferenceMeta}>
            <Text style={styles.preferenceTitle}>Urgent Conflict & Mandate Alerts</Text>
            <Text style={styles.preferenceDescription}>
              High-priority alerts for lateral conflicts and stage changes.
            </Text>
          </View>
          <Switch
            value={emailAlerts}
            onValueChange={setEmailAlerts}
            trackColor={{ false: colors.slate.border, true: colors.navy.primary }}
            thumbColor={colors.white}
          />
        </View>

        <View style={[styles.preferenceRow, styles.lastRow]}>
          <View style={styles.preferenceMeta}>
            <Text style={styles.preferenceTitle}>SRA Audit & Security Notifications</Text>
            <Text style={styles.preferenceDescription}>
              Real-time audit chain integrity warnings and access reviews.
            </Text>
          </View>
          <Switch
            value={securityAlerts}
            onValueChange={setSecurityAlerts}
            trackColor={{ false: colors.slate.border, true: colors.navy.primary }}
            thumbColor={colors.white}
          />
        </View>
      </Card>

      {Boolean(toastMessage) && (
        <Toast
          message={toastMessage || ''}
          visible={Boolean(toastMessage)}
          onDismiss={() => setToastMessage(null)}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.base,
  },
  header: {
    marginBottom: spacing.base,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitleArea: {
    flex: 1,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    backgroundColor: colors.canvas.cool,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  restrictedCard: {
    padding: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  restrictedIcon: {
    marginBottom: spacing.md,
  },
  restrictedTitle: {
    ...typography.h3,
    color: colors.navy.primary,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  restrictedText: {
    ...typography.bodyMedium,
    color: colors.slate.muted,
    textAlign: 'center',
    marginBottom: spacing.base,
  },
  restrictedButton: {
    minWidth: 180,
  },
  title: {
    ...typography.h2,
    color: colors.navy.primary,
  },
  subtitle: {
    ...typography.bodySmall,
    color: colors.slate.muted,
  },
  sectionCard: {
    padding: spacing.base,
    marginBottom: spacing.base,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate.border,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.h3,
    fontSize: 16,
    color: colors.navy.primary,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs,
  },
  metaLabel: {
    ...typography.bodySmall,
    color: colors.slate.muted,
  },
  metaValue: {
    ...typography.bodySmall,
    fontFamily: 'Inter_600SemiBold',
    color: colors.slate.body,
  },
  preferenceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate.border,
  },
  lastRow: {
    borderBottomWidth: 0,
    paddingBottom: 0,
  },
  preferenceMeta: {
    flex: 1,
    paddingRight: spacing.base,
  },
  iconTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: 2,
  },
  preferenceTitle: {
    ...typography.bodyMedium,
    fontFamily: 'Inter_600SemiBold',
    color: colors.slate.dark,
  },
  preferenceDescription: {
    ...typography.caption,
    color: colors.slate.muted,
    lineHeight: 16,
    marginTop: 2,
  },
  warningNote: {
    ...typography.caption,
    color: colors.semantic.warning,
    marginTop: 4,
  },
  errorText: {
    ...typography.caption,
    color: colors.semantic.error,
    marginBottom: spacing.xs,
    fontFamily: 'Inter_600SemiBold',
  },
  inlineActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  inlineActionBtn: {
    flex: 1,
  },
});
