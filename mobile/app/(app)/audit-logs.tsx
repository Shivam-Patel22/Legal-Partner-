import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Screen } from '../../src/components/common/Screen';
import { EmptyState } from '../../src/components/common/EmptyState';
import { FileText } from 'lucide-react-native';
import { colors } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function AuditLogsScreen() {
  return (
    <Screen contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>SRA Compliance Audit Trail</Text>
        <Text style={styles.subtitle}>Cryptographically sealed chronological governance events</Text>
      </View>
      <EmptyState
        icon={<FileText size={32} color={colors.navy.primary} />}
        title="Immutable Audit Ledger"
        description="Merkle tree verification, audit logs, and compliance pack export will be connected in Phase 4."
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
