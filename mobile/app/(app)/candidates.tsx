import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Screen } from '../../src/components/common/Screen';
import { EmptyState } from '../../src/components/common/EmptyState';
import { Users } from 'lucide-react-native';
import { colors } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function CandidatesScreen() {
  return (
    <Screen contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Candidate Discovery</Text>
        <Text style={styles.subtitle}>Stage 1 Anonymised Legal Talent Pool</Text>
      </View>
      <EmptyState
        icon={<Users size={32} color={colors.navy.primary} />}
        title="Candidate Pool Active"
        description="Candidate discovery and anonymised dossier evaluations will be connected in Phase 4."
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
