import React, { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as DocumentPicker from 'expo-document-picker';
import * as LocalAuthentication from 'expo-local-authentication';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { CustomTextInput } from '@/components/forms/Inputs';
import { PrimaryButton, SecondaryButton } from '@/components/common/Buttons';
import { ConfirmationDialog } from '@/components/common/Modals';
import { ErrorMessage, ProfileAvatar } from '@/components/common/Feedback';
import { useAuth } from '@/context/AuthContext';
import { authService } from '@/services/auth/authService';
import { colors, radii, spacing, typography } from '@/theme';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, refreshUser, logout } = useAuth();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [location, setLocation] = useState(user?.location || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [selectedDocName, setSelectedDocName] = useState<string | null>(null);
  const [logoutDialogVisible, setLogoutDialogVisible] = useState(false);

  const handleSaveProfile = async () => {
    if (saving) return;
    setError(null);
    setStatusMsg(null);
    if (fullName.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    setSaving(true);
    try {
      const res = await authService.updateProfile({
        fullName: fullName.trim(),
        phone: phone.trim() || undefined,
        location: location.trim() || undefined,
      });
      if (!res.success) {
        setError(res.error?.message || 'Could not update profile.');
        return;
      }
      await refreshUser();
      setStatusMsg('Profile updated.');
    } finally {
      setSaving(false);
    }
  };

  const handlePickDocument = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf', 'image/*'],
      copyToCacheDirectory: true,
    });
    if (!result.canceled && result.assets[0]) {
      const file = result.assets[0];
      if (file.size && file.size > 10 * 1024 * 1024) {
        Alert.alert('File Too Large', 'Please choose a document smaller than 10 MB.');
        return;
      }
      setSelectedDocName(file.name);
      setStatusMsg(`Selected document: ${file.name}`);
    }
  };

  const handleTestBiometrics = async () => {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const enrolled = await LocalAuthentication.isEnrolledAsync();
    if (!hasHardware || !enrolled) {
      Alert.alert(
        'Biometrics Unavailable',
        'Biometric authentication is not configured on this device.'
      );
      return;
    }
    const authResult = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Verify identity to unlock confidential legal workspace',
    });
    if (authResult.success) {
      setStatusMsg('Biometric verification succeeded.');
    }
  };

  const confirmLogout = async () => {
    setLogoutDialogVisible(false);
    await logout();
    router.replace('/(auth)/login');
  };

  return (
    <ScreenContainer scrollable keyboardAware edges={['top', 'left', 'right']}>
      <AppHeader title="Profile & Settings" subtitle={user?.email} />

      <View style={styles.body}>
        <View style={styles.identityCard}>
          <ProfileAvatar name={user?.fullName || 'My Legal Team'} size={56} />
          <View style={styles.identityText}>
            <Text style={styles.name}>{user?.fullName}</Text>
            <Text style={styles.role}>{(user?.activeRole || user?.role || '').replace(/_/g, ' ')}</Text>
          </View>
        </View>

        {error ? <ErrorMessage message={error} /> : null}
        {statusMsg ? (
          <View style={styles.successBox}>
            <Text style={styles.successText}>{statusMsg}</Text>
          </View>
        ) : null}

        <CustomTextInput label="Full Name" value={fullName} onChangeText={setFullName} />
        <CustomTextInput
          label="Phone"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          placeholder="+1 555 010 2020"
        />
        <CustomTextInput
          label="Location"
          value={location}
          onChangeText={setLocation}
          placeholder="London / New York / Mumbai"
        />

        <PrimaryButton label="Save Profile" onPress={handleSaveProfile} loading={saving} />

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Workspace & Account Tools</Text>
          <SecondaryButton
            label="Security, Password & Preferences"
            onPress={() => router.push('/settings/security')}
            style={styles.toolBtn}
          />
          {(user?.role === 'PROVIDER' || user?.role === 'PROVIDER_ADMIN') ? (
            <>
              <SecondaryButton
                label="Manage Firm Services"
                onPress={() => router.push('/provider/services')}
                style={styles.toolBtn}
              />
              <SecondaryButton
                label="Practice Tasks & Follow-Ups"
                onPress={() => router.push('/practice' as never)}
                style={styles.toolBtn}
              />
            </>
          ) : null}
          {(user?.role === 'SUPER_ADMIN' || user?.role === 'PLATFORM_ADMIN') ? (
            <SecondaryButton
              label="Admin Control Center"
              onPress={() => router.push('/admin' as never)}
              style={styles.toolBtn}
            />
          ) : null}
          <SecondaryButton
            label="Workshops & Audit Verification"
            onPress={() => router.push('/workshops' as never)}
            style={styles.toolBtn}
          />
          <SecondaryButton
            label="Verify Audit Certificate"
            onPress={() => router.push('/verify' as never)}
            style={styles.toolBtn}
          />
          <SecondaryButton
            label="Interviews & Placement Governance"
            onPress={() => router.push('/placement/governance' as never)}
            style={styles.toolBtn}
          />
          <SecondaryButton
            label="Lateral Interviews"
            onPress={() => router.push('/placement/interviews' as never)}
            style={styles.toolBtn}
          />
          <SecondaryButton
            label="Consultant Portal"
            onPress={() => router.push('/consultant' as never)}
            style={styles.toolBtn}
          />
          <SecondaryButton
            label="Plans & Billing"
            onPress={() => router.push('/payments/pricing' as never)}
            style={styles.toolBtn}
          />
          <SecondaryButton
            label={selectedDocName ? `Document: ${selectedDocName}` : 'Attach Verification Document'}
            onPress={handlePickDocument}
            style={styles.toolBtn}
          />
          <SecondaryButton
            label="Verify Biometric Lock"
            onPress={handleTestBiometrics}
            style={styles.toolBtn}
          />
        </View>

        <SecondaryButton
          label="Sign Out"
          onPress={() => setLogoutDialogVisible(true)}
          style={styles.logoutBtn}
        />
      </View>

      <ConfirmationDialog
        visible={logoutDialogVisible}
        title="Sign Out"
        message="Are you sure you want to sign out? Your secure session token will be cleared."
        confirmLabel="Sign Out"
        onConfirm={confirmLogout}
        onCancel={() => setLogoutDialogVisible(false)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingTop: spacing.lg,
  },
  identityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.xl,
  },
  identityText: {
    flex: 1,
  },
  name: {
    ...typography.h3,
    color: colors.text,
  },
  role: {
    ...typography.caption,
    color: colors.accentDark,
    marginTop: 2,
  },
  successBox: {
    backgroundColor: colors.successBg,
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  successText: {
    ...typography.bodySm,
    color: colors.success,
  },
  section: {
    marginTop: spacing.xxl,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.text,
    marginBottom: spacing.md,
  },
  toolBtn: {
    marginBottom: spacing.md,
  },
  logoutBtn: {
    marginTop: spacing.lg,
    borderColor: colors.error,
  },
});
