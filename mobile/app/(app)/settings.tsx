import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Switch, Alert, Pressable, BackHandler } from 'react-native';
import { useRouter } from 'expo-router';
import { Fingerprint, Shield, Bell, Lock, ArrowLeft, ShieldAlert } from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { Button } from '../../src/components/common/Button';
import { useAuth } from '../../src/auth/authContext';
import { useBiometrics } from '../../src/auth/useBiometrics';
import { ROLE_DEFINITIONS } from '../../src/shared/roles';
import { colors, spacing, radii } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function SettingsScreen() {
  const router = useRouter();
  const { user, actualRole, activeRole } = useAuth();
  const isPermitted = ROLE_DEFINITIONS[activeRole]?.permittedViews.includes('settings');
  const { isEnabled, isEnrolled, hasHardware, biometricType, toggleBiometrics } = useBiometrics();

  const [togglingBiometrics, setTogglingBiometrics] = useState(false);
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [securityAlerts, setSecurityAlerts] = useState(true);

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
    fontWeight: '600',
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
    fontWeight: '600',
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
});
