import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Screen } from '../../src/components/common/Screen';
import { EmptyState } from '../../src/components/common/EmptyState';
import { Scale } from 'lucide-react-native';
import { colors } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function PortabilityScreen() {
  return (
    <Screen contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Portability Assessment (10D)</Text>
        <Text style={styles.subtitle}>Evidence-weighted client following and portable book modeling</Text>
      </View>
      <EmptyState
        icon={<Scale size={32} color={colors.navy.primary} />}
        title="10-Dimension Model"
        description="Scenario projections and verified matter audits will be connected in Phase 4."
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
