import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useQueryClient } from '@tanstack/react-query';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { TextField } from '../common/TextField';
import { AcceptTeamInvitationCard } from '../practice/PracticeCrmPanels';
import { useAuth } from '../../auth/authContext';
import { apiClient } from '../../api/client';
import { ENDPOINTS } from '../../api/endpoints';
import { UserSession } from '../../api/types';
import {
  MAX_PROFILE_PHOTO_DATA_URL_LENGTH,
  normalizeImageMime,
  validateImageDataUrl,
} from '../../utils/uploadHelpers';
import { colors, radii, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';

export function NativeAccountSettings() {
  const { user, updateSession, logout } = useAuth();
  const queryClient = useQueryClient();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [savingName, setSavingName] = useState(false);
  const [savingPhoto, setSavingPhoto] = useState(false);
  const [nameFeedback, setNameFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);
  const [pwdFeedback, setPwdFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setFullName(user?.fullName || '');
  }, [user?.fullName]);

  const handlePickProfilePhoto = async () => {
    if (savingPhoto) return;
    setNameFeedback(null);
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setNameFeedback({ type: 'err', text: 'Photo library permission is required to select a profile photo.' });
      return;
    }
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.55,
      base64: true,
      exif: false,
    });
    if (picked.canceled || !picked.assets?.[0]) return;
    const asset = picked.assets[0];
    if (!asset.base64) {
      setNameFeedback({ type: 'err', text: 'Unable to read selected image. Please try another photo.' });
      return;
    }
    const mime = normalizeImageMime(asset.mimeType, asset.fileName);
    const dataUrl = `data:${mime};base64,${asset.base64}`;
    const valid = validateImageDataUrl({
      mimeType: mime,
      dataUrl,
      maxLength: MAX_PROFILE_PHOTO_DATA_URL_LENGTH,
      label: 'Profile photo',
    });
    if (!valid.ok) {
      setNameFeedback({ type: 'err', text: valid.error });
      return;
    }
    setSavingPhoto(true);
    try {
      const res = await apiClient<{ user: UserSession }>(ENDPOINTS.UPDATE_PROFILE, {
        method: 'PATCH',
        body: JSON.stringify({ avatarUrl: dataUrl }),
      });
      if (!res.success || !res.data?.user) {
        setNameFeedback({ type: 'err', text: res.error?.message || 'Unable to upload profile photo.' });
        return;
      }
      await updateSession({
        ...(user || res.data.user),
        avatarUrl: res.data.user.avatarUrl,
      });
      setNameFeedback({ type: 'ok', text: 'Profile photo updated.' });
    } catch {
      setNameFeedback({ type: 'err', text: 'Network error while uploading profile photo.' });
    } finally {
      setSavingPhoto(false);
    }
  };

  const handleRemoveProfilePhoto = async () => {
    if (savingPhoto || !user?.avatarUrl) return;
    setSavingPhoto(true);
    setNameFeedback(null);
    try {
      const res = await apiClient<{ user: UserSession }>(ENDPOINTS.UPDATE_PROFILE, {
        method: 'PATCH',
        body: JSON.stringify({ avatarUrl: null }),
      });
      if (!res.success || !res.data?.user) {
        setNameFeedback({ type: 'err', text: res.error?.message || 'Unable to remove profile photo.' });
        return;
      }
      await updateSession({
        ...user,
        avatarUrl: undefined,
      });
      setNameFeedback({ type: 'ok', text: 'Profile photo removed.' });
    } catch {
      setNameFeedback({ type: 'err', text: 'Network error while removing profile photo.' });
    } finally {
      setSavingPhoto(false);
    }
  };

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
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginVertical: spacing.xs }}>
          {user?.avatarUrl ? (
            <Image
              source={{ uri: user.avatarUrl }}
              style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: colors.slate.border }}
            />
          ) : (
            <View
              style={{
                width: 52,
                height: 52,
                borderRadius: 26,
                backgroundColor: colors.navy.primary,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Text style={{ color: colors.white, fontFamily: 'Inter_700Bold', fontSize: 18 }}>
                {(user?.fullName || 'U').slice(0, 1).toUpperCase()}
              </Text>
            </View>
          )}
          <View style={{ flex: 1, gap: 6 }}>
            <Button
              label={user?.avatarUrl ? 'Replace Photo' : 'Upload Photo'}
              variant="outline"
              size="sm"
              loading={savingPhoto}
              onPress={() => void handlePickProfilePhoto()}
            />
            {user?.avatarUrl ? (
              <Button
                label="Remove Photo"
                variant="outline"
                size="sm"
                disabled={savingPhoto}
                onPress={() => void handleRemoveProfilePhoto()}
              />
            ) : null}
          </View>
        </View>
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
      <AcceptTeamInvitationCard />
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
  cardTitle: { ...typography.bodyMedium, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
  meta: { ...typography.caption, color: colors.slate.muted },
  okText: { ...typography.caption, fontFamily: 'Inter_700Bold', color: colors.semantic.successText },
  errText: { ...typography.caption, fontFamily: 'Inter_700Bold', color: colors.semantic.error },
});
