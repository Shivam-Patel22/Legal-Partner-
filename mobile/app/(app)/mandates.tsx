import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Screen } from '../../src/components/common/Screen';
import { EmptyState } from '../../src/components/common/EmptyState';
import { Briefcase } from 'lucide-react-native';
import { colors } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function MandatesScreen() {
  return (
    <Screen contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Retained Mandates</Text>
        <Text style={styles.subtitle}>Executive partner search briefs from retained law firms</Text>
      </View>
      <EmptyState
        icon={<Briefcase size={32} color={colors.navy.primary} />}
        title="Retained Mandates Pipeline"
        description="Mandate list, filters, and pipeline details will be connected in Phase 4."
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    flex: 1,
  },
  header: {
    marginBottom: 16,
  },
  title: {
    ...typography.h2,
    color: colors.navy.primary,
  },
  subtitle: {
    ...typography.bodySmall,
    color: colors.slate.muted,
  },
});
