import React from 'react';
import { Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Button } from '../../src/components/common/Button';
import { NativeAccountSettings } from '../../src/components/account/NativeAccountSettings';
import { NativeAppSettingsPanel } from '../../src/components/account/NativeAppSettingsPanel';
import { useAuth } from '../../src/auth/authContext';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function AdminProfileScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();

  return (
    <Screen scrollable contentContainerStyle={styles.container}>
      <Text style={styles.headerTitle}>Admin Account</Text>
      <Card style={styles.card}>
        <Text style={styles.name}>{user?.fullName || 'Administrator'}</Text>
        <Text style={styles.meta}>{user?.email}</Text>
        <Text style={styles.role}>Role: {user?.role}</Text>
      </Card>
      <NativeAccountSettings />
      <NativeAppSettingsPanel />
      <Button label="Manage Services" variant="primary" onPress={() => router.push('/(admin)/services' as never)} />
      <Button label="Transactions & Invoices" variant="outline" onPress={() => router.push('/(admin)/invoices' as never)} />
      <Button label="Review Moderation" variant="outline" onPress={() => router.push('/(admin)/reviews' as never)} />
      <Button label="Open Legacy Workspace" variant="outline" onPress={() => router.push('/(app)' as never)} />
      <Button label="View Public Marketplace" variant="outline" onPress={() => router.push('/(public)' as never)} />
      <Button label="Sign Out" variant="danger" onPress={logout} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.base, gap: spacing.sm, paddingBottom: spacing['3xl'] },
  headerTitle: { ...typography.h2, color: colors.navy.primary },
  card: { gap: 4, borderColor: colors.brand.cardBorder, backgroundColor: colors.brand.cardBg, borderRadius: radii.xl },
  name: { ...typography.h3, color: colors.navy.primary },
  meta: { ...typography.bodySmall, color: colors.slate.body },
  role: { ...typography.caption, color: colors.brand.cyanDark, fontFamily: 'Inter_700Bold', marginTop: 4 },
});
