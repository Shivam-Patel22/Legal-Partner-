import React, { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { CustomTextInput, PasswordInput } from '@/components/forms/Inputs';
import { PrimaryButton, SecondaryButton } from '@/components/common/Buttons';
import { ErrorMessage } from '@/components/common/Feedback';
import { apiClient } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { useAuth } from '@/context/AuthContext';
import { colors, radii, spacing, typography } from '@/theme';

export default function SecuritySettingsScreen() {
  const router = useRouter();
  const { logout } = useAuth();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [emailToken, setEmailToken] = useState('');
  const [emailStep, setEmailStep] = useState<'request' | 'confirm'>('request');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const prefsQuery = useQuery({
    queryKey: ['auth-preferences'],
    queryFn: () =>
      apiClient<{ emailAlerts?: boolean; securityAlerts?: boolean }>(ENDPOINTS.PREFERENCES),
  });

  const [emailAlerts, setEmailAlerts] = useState(true);
  const [securityAlerts, setSecurityAlerts] = useState(true);

  const handleChangePassword = async () => {
    if (saving) return;
    setError(null);
    setMessage(null);
    if (!currentPassword || newPassword.length < 8) {
      setError('Enter current password and a new password (min 8 characters).');
      return;
    }
    setSaving(true);
    try {
      const res = await apiClient(ENDPOINTS.CHANGE_PASSWORD, {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      if (!res.success) {
        setError(res.error?.message || 'Could not change password.');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setMessage('Password updated successfully.');
    } finally {
      setSaving(false);
    }
  };

  const handleEmailChange = async () => {
    if (saving) return;
    setError(null);
    setMessage(null);
    setSaving(true);
    try {
      if (emailStep === 'request') {
        const res = await apiClient(ENDPOINTS.REQUEST_EMAIL_CHANGE, {
          method: 'POST',
          body: JSON.stringify({ newEmail: newEmail.trim().toLowerCase() }),
        });
        if (!res.success) {
          setError(res.error?.message || 'Could not request email change.');
          return;
        }
        setEmailStep('confirm');
        setMessage('Confirmation code sent to your new email.');
      } else {
        const res = await apiClient(ENDPOINTS.CONFIRM_EMAIL_CHANGE, {
          method: 'POST',
          body: JSON.stringify({ token: emailToken.trim() }),
        });
        if (!res.success) {
          setError(res.error?.message || 'Invalid confirmation code.');
          return;
        }
        setEmailStep('request');
        setNewEmail('');
        setEmailToken('');
        setMessage('Email address updated.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSavePrefs = async (nextEmail: boolean, nextSecurity: boolean) => {
    setEmailAlerts(nextEmail);
    setSecurityAlerts(nextSecurity);
    await apiClient(ENDPOINTS.PREFERENCES, {
      method: 'PUT',
      body: JSON.stringify({ emailAlerts: nextEmail, securityAlerts: nextSecurity }),
    });
    prefsQuery.refetch();
  };

  const handleLogoutAll = async () => {
    setSaving(true);
    try {
      await apiClient(ENDPOINTS.LOGOUT_ALL, { method: 'POST' });
      await logout();
      router.replace('/(auth)/login');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer scrollable keyboardAware edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Security & Preferences" showBack />
      <View style={styles.body}>
        {error ? <ErrorMessage message={error} /> : null}
        {message ? (
          <View style={styles.successBox}>
            <Text style={styles.successText}>{message}</Text>
          </View>
        ) : null}

        <Text style={styles.sectionTitle}>Change Password</Text>
        <PasswordInput
          label="Current Password"
          value={currentPassword}
          onChangeText={setCurrentPassword}
        />
        <PasswordInput
          label="New Password"
          value={newPassword}
          onChangeText={setNewPassword}
          placeholder="Minimum 8 characters"
        />
        <PrimaryButton label="Update Password" onPress={handleChangePassword} loading={saving} />

        <Text style={[styles.sectionTitle, styles.sectionGap]}>Update Email Address</Text>
        {emailStep === 'request' ? (
          <CustomTextInput
            label="New Email"
            value={newEmail}
            onChangeText={setNewEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />
        ) : (
          <CustomTextInput
            label="Email Confirmation Token"
            value={emailToken}
            onChangeText={setEmailToken}
            autoCapitalize="none"
          />
        )}
        <SecondaryButton
          label={emailStep === 'request' ? 'Request Email Change' : 'Confirm Email Change'}
          onPress={handleEmailChange}
          loading={saving}
        />

        <Text style={[styles.sectionTitle, styles.sectionGap]}>Notification Preferences</Text>
        <View style={styles.prefRow}>
          <Text style={styles.prefLabel}>Email Alerts</Text>
          <Switch
            value={prefsQuery.data?.data?.emailAlerts ?? emailAlerts}
            onValueChange={(v) => handleSavePrefs(v, securityAlerts)}
          />
        </View>
        <View style={styles.prefRow}>
          <Text style={styles.prefLabel}>Security & Login Alerts</Text>
          <Switch
            value={prefsQuery.data?.data?.securityAlerts ?? securityAlerts}
            onValueChange={(v) => handleSavePrefs(emailAlerts, v)}
          />
        </View>

        <SecondaryButton
          label="Revoke All Active Sessions"
          onPress={handleLogoutAll}
          style={styles.revokeBtn}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  body: { paddingTop: spacing.lg },
  sectionTitle: { ...typography.h3, color: colors.text, marginBottom: spacing.md },
  sectionGap: { marginTop: spacing.xxl },
  successBox: {
    backgroundColor: colors.successBg,
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  successText: { ...typography.bodySm, color: colors.success },
  prefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.card,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  prefLabel: { ...typography.body, color: colors.text },
  revokeBtn: { marginTop: spacing.xl, borderColor: colors.error },
});
