import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Screen } from '../../src/components/common/Screen';
import { EmptyState } from '../../src/components/common/EmptyState';
import { BarChart3 } from 'lucide-react-native';
import { colors } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function AnalyticsScreen() {
  return (
    <Screen contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Market Analytics</Text>
        <Text style={styles.subtitle}>Aggregate lateral benchmark intelligence across UK and US legal markets</Text>
      </View>
      <EmptyState
        icon={<BarChart3 size={32} color={colors.navy.primary} />}
        title="Market Intelligence"
        description="Demand trends, talent supply distributions, and CSV export will be connected in Phase 4."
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
