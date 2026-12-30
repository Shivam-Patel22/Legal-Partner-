import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, Switch, Pressable, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import * as FileSystem from 'expo-file-system/legacy';
import {
  Bell,
  ChevronRight,
  Fingerprint,
  HelpCircle,
  Info,
  LogOut,
  ShieldAlert,
  Trash2,
} from 'lucide-react-native';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { TextField } from '../common/TextField';
import { useAuth } from '../../auth/authContext';
import { useBiometrics } from '../../auth/useBiometrics';
import { secureAuthStorage } from '../../auth/secureStore';
import { apiClient } from '../../api/client';
import { ENDPOINTS } from '../../api/endpoints';
import { clearQueryCache } from '../../api/queryClient';
import {
  DEFAULT_NOTIFICATION_PREFS,
  NOTIFICATION_PREF_ITEMS,
  UserNotificationPrefs,
  getAccountDeletionDisclosure,
  getBiometricStatusLabel,
  getDeleteAccountErrorMessage,
  getTrustedDeviceDisclosure,
  isSelfDeleteAllowed,
  validateDeleteAccountInput,
} from '../../utils/settingsHelpers';
import { colors, radii, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';

export function NativeAppSettingsPanel() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const biometrics = useBiometrics();

  const [prefs, setPrefs] = useState<UserNotificationPrefs>(DEFAULT_NOTIFICATION_PREFS);
  const [prefsLoading, setPrefsLoading] = useState(true);
  const [prefsSaving, setPrefsSaving] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [signingOutAll, setSigningOutAll] = useState(false);
  const [clearingCache, setClearingCache] = useState(false);
  const [showDeleteForm, setShowDeleteForm] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const canDeleteSelf = isSelfDeleteAllowed(user?.role);

  const appVersion = Constants.expoConfig?.version || '1.0.0';

  const loadPrefs = useCallback(async () => {
    if (!user?.id) return;
    setPrefsLoading(true);
    try {
      const res = await apiClient<{ preferences?: Partial<UserNotificationPrefs> }>(
        ENDPOINTS.PREFERENCES
      );
      if (res.success && res.data?.preferences) {
        setPrefs({ ...DEFAULT_NOTIFICATION_PREFS, ...res.data.preferences });
      }
    } finally {
      setPrefsLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    void loadPrefs();
  }, [loadPrefs]);

  const handleTogglePref = async (key: keyof UserNotificationPrefs, value: boolean) => {
    if (prefsSaving) return;
    const prev = prefs;
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    setPrefsSaving(key);
    setNotice(null);
    try {
      const res = await apiClient(ENDPOINTS.PREFERENCES, {
        method: 'PUT',
        body: JSON.stringify({ preferences: next }),
      });
      if (!res.success) {
        setPrefs(prev);
        setNotice(res.error?.message || 'Unable to save preference.');
      }
    } catch {
      setPrefs(prev);
      setNotice('Network error while saving preference.');
    } finally {
      setPrefsSaving(null);
    }
  };

  const handleToggleBiometric = async (enable: boolean) => {
    setNotice(null);
    const result = await biometrics.toggleBiometrics(enable);
    if (!result.success && result.error) {
      setNotice(result.error);
    } else {
      setNotice(enable ? 'Biometric app lock enabled.' : 'Biometric app lock disabled.');
    }
  };

  const handleSignOutAll = () => {
    Alert.alert(
      'Sign Out of All Devices',
      'This revokes all active sessions and trusted browsers for your account. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out Everywhere',
          style: 'destructive',
          onPress: async () => {
            if (signingOutAll) return;
            setSigningOutAll(true);
            setNotice(null);
            try {
              await apiClient.post(ENDPOINTS.LOGOUT_ALL, {});
              await secureAuthStorage.removeAllTrustedDevices();
              clearQueryCache();
              await logout();
            } catch {
              setNotice('Unable to revoke all sessions right now.');
            } finally {
              setSigningOutAll(false);
            }
          },
        },
      ]
    );
  };

  const handleClearCache = () => {
    Alert.alert(
      'Clear Temporary Cache',
      'Removes cached PDFs and CSV exports from this device. Your account and server records will not be affected.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear Cache',
          onPress: async () => {
            if (clearingCache) return;
            setClearingCache(true);
            setNotice(null);
            try {
              const dir = FileSystem.cacheDirectory;
              if (dir) {
                const entries = await FileSystem.readDirectoryAsync(dir);
                const targets = entries.filter(
                  (name) => name.endsWith('.pdf') || name.endsWith('.csv')
                );
                await Promise.allSettled(
                  targets.map((name) =>
                    FileSystem.deleteAsync(`${dir}${name}`, { idempotent: true })
                  )
                );
              }
              clearQueryCache();
              setNotice('Temporary exported files and local query cache cleared.');
            } catch {
              setNotice('Unable to clear temporary cache.');
            } finally {
              setClearingCache(false);
            }
          },
        },
      ]
    );
  };

  const handleDeleteAccount = async () => {
    if (deletingAccount || !canDeleteSelf) return;
    const err = validateDeleteAccountInput({
      password: deletePassword,
      confirmation: deleteConfirm,
    });
    if (err) {
      setDeleteError(err);
      return;
    }
    setDeletingAccount(true);
    setDeleteError(null);
    try {
      const res = await apiClient(ENDPOINTS.DELETE_ACCOUNT, {
        method: 'POST',
        body: JSON.stringify({
          password: deletePassword,
          confirmation: deleteConfirm.trim(),
        }),
      });
      if (res.success) {
        setDeletePassword('');
        setDeleteConfirm('');
        setShowDeleteForm(false);
        await biometrics.toggleBiometrics(false);
        await secureAuthStorage.removeAllTrustedDevices();
        clearQueryCache();
        await logout();
      } else {
        setDeleteError(getDeleteAccountErrorMessage(res.error?.code, res.error?.message));
      }
    } catch {
      setDeleteError('Network error. Please verify your account status before retrying.');
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <View style={styles.wrap}>
      {notice ? (
        <Card style={styles.noticeCard}>
          <Text style={styles.noticeText}>{notice}</Text>
        </Card>
      ) : null}

      {/* Security & Biometrics */}
      <Card style={styles.sectionCard}>
        <View style={styles.headerRow}>
          <Fingerprint size={17} color={colors.brand.cyanDark} />
          <Text style={styles.sectionTitle}>Security &amp; Sessions</Text>
        </View>
        <View style={styles.settingRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Biometric App Lock</Text>
            <Text style={styles.desc}>{getBiometricStatusLabel(biometrics)}</Text>
          </View>
          <Switch
            value={biometrics.isEnabled}
            disabled={!biometrics.hasHardware || !biometrics.isEnrolled}
            onValueChange={(val) => void handleToggleBiometric(val)}
          />
        </View>
        <Text style={styles.hint}>{getTrustedDeviceDisclosure()}</Text>
        <Button
          label="Sign Out of All Devices"
          variant="outline"
          size="sm"
          loading={signingOutAll}
          icon={<LogOut size={14} color={colors.navy.primary} />}
          onPress={handleSignOutAll}
        />
      </Card>

      {/* Notification Preferences */}
      <Card style={styles.sectionCard}>
        <View style={styles.headerRow}>
          <Bell size={17} color={colors.brand.cyanDark} />
          <Text style={styles.sectionTitle}>Notification Preferences</Text>
        </View>
        {NOTIFICATION_PREF_ITEMS.map((item) => (
          <View key={item.key} style={styles.settingRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>{item.label}</Text>
              <Text style={styles.desc}>{item.description}</Text>
            </View>
            <Switch
              value={prefs[item.key]}
              disabled={prefsLoading || prefsSaving === item.key}
              onValueChange={(val) => void handleTogglePref(item.key, val)}
            />
          </View>
        ))}
        <Text style={styles.hint}>
          Remote push notifications are not yet enabled on the backend; in-app and email alerts remain active.
        </Text>
      </Card>

      {/* Help & Legal */}
      <Card style={styles.sectionCard}>
        <View style={styles.headerRow}>
          <HelpCircle size={17} color={colors.brand.cyanDark} />
          <Text style={styles.sectionTitle}>Help &amp; Information</Text>
        </View>
        {[
          { label: 'FAQs & Help Center', route: '/(public)/faqs' },
          { label: 'Contact Support', route: '/(public)/contact' },
          { label: 'About My Legal Team', route: '/(public)/about' },
          { label: 'Privacy Policy', route: '/(public)/legal/privacy' },
          { label: 'Terms & Conditions', route: '/(public)/legal/terms' },
        ].map((link) => (
          <Pressable
            key={link.route}
            style={styles.linkRow}
            onPress={() => router.push(link.route as never)}
          >
            <Text style={styles.linkLabel}>{link.label}</Text>
            <ChevronRight size={16} color={colors.slate.muted} />
          </Pressable>
        ))}
        <View style={styles.versionRow}>
          <Info size={13} color={colors.slate.muted} />
          <Text style={styles.desc}>My Legal Team Mobile · Version {appVersion}</Text>
        </View>
      </Card>

      {/* Storage & Account Deletion Disclosure */}
      <Card style={styles.sectionCard}>
        <View style={styles.headerRow}>
          <Trash2 size={17} color={colors.brand.cyanDark} />
          <Text style={styles.sectionTitle}>Storage &amp; Account Data</Text>
        </View>
        <Button
          label="Clear Temporary Cache"
          variant="outline"
          size="sm"
          loading={clearingCache}
          onPress={handleClearCache}
        />
        <View style={styles.disclosureBox}>
          <ShieldAlert size={15} color={colors.semantic.warning} />
          <Text style={styles.disclosureText}>{getAccountDeletionDisclosure()}</Text>
        </View>
        {canDeleteSelf ? (
          showDeleteForm ? (
            <View style={{ gap: spacing.xs, paddingTop: spacing.xs }}>
              <TextField
                label="Current Password *"
                value={deletePassword}
                onChangeText={setDeletePassword}
                secureTextEntry
                placeholder="Enter current password"
              />
              <TextField
                label='Type "DELETE" to Confirm *'
                value={deleteConfirm}
                onChangeText={setDeleteConfirm}
                autoCapitalize="characters"
                placeholder="DELETE"
                error={deleteError}
              />
              <View style={{ flexDirection: 'row', gap: spacing.xs }}>
                <Button
                  label="Cancel"
                  variant="outline"
                  size="sm"
                  onPress={() => {
                    setShowDeleteForm(false);
                    setDeletePassword('');
                    setDeleteConfirm('');
                    setDeleteError(null);
                  }}
                />
                <Button
                  label={deletingAccount ? 'Deleting...' : 'Confirm Delete'}
                  variant="danger"
                  size="sm"
                  loading={deletingAccount}
                  onPress={() => void handleDeleteAccount()}
                />
              </View>
            </View>
          ) : (
            <Button
              label="Delete Account"
              variant="danger"
              size="sm"
              onPress={() => setShowDeleteForm(true)}
            />
          )
        ) : (
          <Text style={styles.hint}>
            Protected administrator accounts cannot be deleted via self-service.
          </Text>
        )}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  noticeCard: { backgroundColor: colors.brand.cardBg, borderColor: colors.brand.cyan },
  noticeText: { ...typography.caption, color: colors.brand.cyanDark, fontFamily: 'Inter_600SemiBold' },
  sectionCard: { gap: spacing.sm, borderColor: colors.brand.cardBorder, backgroundColor: colors.white, borderRadius: radii.xl },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  sectionTitle: { ...typography.bodyMedium, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
  settingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 2 },
  label: { fontSize: 13, fontFamily: 'Inter_600SemiBold', color: colors.slate.dark },
  desc: { fontSize: 11, color: colors.slate.muted, marginTop: 1 },
  hint: { fontSize: 11, color: colors.slate.muted, fontStyle: 'italic', lineHeight: 15 },
  linkRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.xs + 2,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate.border,
  },
  linkLabel: { fontSize: 13, fontFamily: 'Inter_500Medium', color: colors.slate.dark },
  versionRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 2 },
  disclosureBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.xs,
    backgroundColor: colors.semantic.warningBg,
    borderColor: colors.semantic.warningBorder,
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing.sm,
  },
  disclosureText: { flex: 1, fontSize: 11, color: colors.semantic.warningText, lineHeight: 15 },
});
