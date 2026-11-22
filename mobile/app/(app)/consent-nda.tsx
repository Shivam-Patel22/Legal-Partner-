import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Screen } from '../../src/components/common/Screen';
import { EmptyState } from '../../src/components/common/EmptyState';
import { FileCheck } from 'lucide-react-native';
import { colors } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function ConsentNdaScreen() {
  return (
    <Screen contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Consent & NDA Register</Text>
        <Text style={styles.subtitle}>DPDP statutory consent ledger & bilateral NDAs</Text>
      </View>
      <EmptyState
        icon={<FileCheck size={32} color={colors.navy.primary} />}
        title="Statutory Consent Ledger"
        description="Immutable consent verification and bilateral NDA registers will be connected in Phase 4."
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
