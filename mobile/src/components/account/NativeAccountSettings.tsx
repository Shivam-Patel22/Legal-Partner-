import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { TextField } from '../common/TextField';
import { useAuth } from '../../auth/authContext';
import { apiClient } from '../../api/client';
import { ENDPOINTS } from '../../api/endpoints';
import { UserSession } from '../../api/types';
import { colors, radii, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';

export function NativeAccountSettings() {
  const { user, updateSession, logout } = useAuth();
  const queryClient = useQueryClient();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [savingName, setSavingName] = useState(false);
  const [nameFeedback, setNameFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);
  const [pwdFeedback, setPwdFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setFullName(user?.fullName || '');
  }, [user?.fullName]);

  const handleSaveName = async () => {
    if (savingName) return;
    const trimmed = fullName.trim();
    if (trimmed.length < 2) {
      setNameFeedback({ type: 'err', text: 'Full name must be at least 2 characters.' });
      return;
    }

    setSavingName(true);
    setNameFeedback(null);
    try {
      const res = await apiClient<{ user: UserSession }>(ENDPOINTS.UPDATE_PROFILE, {
        method: 'PATCH',
        body: JSON.stringify({ fullName: trimmed }),
      });

      if (!res.success || !res.data?.user) {
        setNameFeedback({
          type: 'err',
          text: res.error?.message || 'Unable to update profile name.',
        });
        return;
      }

      await updateSession({
        ...(user || res.data.user),
        fullName: res.data.user.fullName,
      });
      await queryClient.invalidateQueries({ queryKey: ['customer-dashboard'] });
      await queryClient.invalidateQueries({ queryKey: ['provider-dashboard'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      setNameFeedback({ type: 'ok', text: 'Profile updated successfully.' });
    } catch {
      setNameFeedback({ type: 'err', text: 'Unable to connect to server. Please try again.' });
    } finally {
      setSavingName(false);
    }
  };

  const handleChangePassword = async () => {
    if (savingPwd) return;
    setPwdFeedback(null);

    if (!currentPassword) {
      setPwdFeedback({ type: 'err', text: 'Current password is required.' });
      return;
    }
    if (newPassword.length < 10) {
      setPwdFeedback({ type: 'err', text: 'New password must be at least 10 characters.' });
      return;
    }
    if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9])/.test(newPassword)) {
      setPwdFeedback({
        type: 'err',
        text: 'Include uppercase, lowercase, number, and special symbol.',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwdFeedback({ type: 'err', text: 'New passwords do not match.' });
      return;
    }
    if (currentPassword === newPassword) {
      setPwdFeedback({
        type: 'err',
        text: 'New password must be different from your current password.',
      });
      return;
    }

    setSavingPwd(true);
    try {
      const res = await apiClient<{ message?: string }>(ENDPOINTS.CHANGE_PASSWORD, {
        method: 'POST',
        body: JSON.stringify({
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      });

      if (!res.success) {
        setPwdFeedback({
          type: 'err',
          text: res.error?.message || 'Unable to change password.',
        });
        return;
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwdFeedback({ type: 'ok', text: 'Password updated. Please sign in again.' });
      setTimeout(() => {
        void logout();
      }, 900);
    } catch {
      setPwdFeedback({ type: 'err', text: 'Unable to connect to server. Please try again.' });
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <View style={styles.container}>
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Edit Profile</Text>
        <Text style={styles.meta}>{user?.email}</Text>
        {nameFeedback && (
          <Text style={nameFeedback.type === 'ok' ? styles.okText : styles.errText}>
            {nameFeedback.text}
          </Text>
        )}
        <TextField
          label="Full Name"
          value={fullName}
          onChangeText={(val) => {
            setFullName(val);
            if (nameFeedback) setNameFeedback(null);
          }}
          placeholder="Your full name"
        />
        <Button
          label="Save Profile"
          variant="primary"
          loading={savingName}
          disabled={savingName}
          onPress={handleSaveName}
        />
      </Card>

      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Change Password</Text>
        <Text style={styles.meta}>
          Updating your password signs you out of active sessions for security.
        </Text>
        {pwdFeedback && (
          <Text style={pwdFeedback.type === 'ok' ? styles.okText : styles.errText}>
            {pwdFeedback.text}
          </Text>
        )}
        <TextField
          label="Current Password"
          value={currentPassword}
          onChangeText={setCurrentPassword}
          isPassword
          autoCapitalize="none"
          placeholder="Enter current password"
        />
        <TextField
          label="New Password"
          value={newPassword}
          onChangeText={setNewPassword}
          isPassword
          autoCapitalize="none"
          placeholder="Min 10 chars, upper, lower, digit, symbol"
        />
        <TextField
          label="Confirm New Password"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          isPassword
          autoCapitalize="none"
          placeholder="Re-enter new password"
        />
        <Button
          label="Update Password"
          variant="outline"
          loading={savingPwd}
          disabled={savingPwd}
          onPress={handleChangePassword}
        />
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  card: {
    gap: spacing.xs,
    borderColor: colors.brand.cardBorder,
    backgroundColor: colors.white,
    borderRadius: radii.xl,
  },
  cardTitle: { ...typography.bodyMedium, fontWeight: '700', color: colors.navy.primary },
  meta: { ...typography.caption, color: colors.slate.muted },
  okText: { ...typography.caption, fontWeight: '700', color: colors.semantic.successText },
  errText: { ...typography.caption, fontWeight: '700', color: colors.semantic.error },
});
