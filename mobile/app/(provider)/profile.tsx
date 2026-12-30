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

export default function ProviderProfileScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();

  return (
    <Screen scrollable contentContainerStyle={styles.container}>
      <Text style={styles.headerTitle}>Provider Account</Text>
      <Card style={styles.card}>
        <Text style={styles.name}>{user?.fullName || 'Provider'}</Text>
        <Text style={styles.meta}>{user?.email}</Text>
        <Text style={styles.role}>Role: {user?.role}</Text>
      </Card>
      <NativeAccountSettings />
      <NativeAppSettingsPanel />
      <Button label="Edit Company Profile" variant="primary" onPress={() => router.push('/(provider)/company' as never)} />
      <Button label="Client Messages" variant="outline" onPress={() => router.push('/(provider)/messages' as never)} />
      <Button label="Client Reviews" variant="outline" onPress={() => router.push('/(provider)/reviews' as never)} />
      <Button label="Notifications" variant="outline" onPress={() => router.push('/(provider)/notifications' as never)} />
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
