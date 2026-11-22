import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Screen } from '../../src/components/common/Screen';
import { EmptyState } from '../../src/components/common/EmptyState';
import { Settings } from 'lucide-react-native';
import { colors } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function SettingsScreen() {
  return (
    <Screen contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Settings & Compliance</Text>
        <Text style={styles.subtitle}>Notification preferences and statutory compliance oversight</Text>
      </View>
      <EmptyState
        icon={<Settings size={32} color={colors.navy.primary} />}
        title="Settings & Oversight"
        description="Statutory retention rules, notification preferences, and access reviews will be connected in Phase 4."
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, flex: 1 },
  header: { marginBottom: 16 },
  title: { ...typography.h2, color: colors.navy.primary },
  subtitle: { ...typography.bodySmall, color: colors.slate.muted },
});
