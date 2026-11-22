import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Screen } from '../../src/components/common/Screen';
import { EmptyState } from '../../src/components/common/EmptyState';
import { Calendar } from 'lucide-react-native';
import { colors } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function InterviewsScreen() {
  return (
    <Screen contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Lateral Interviews</Text>
        <Text style={styles.subtitle}>Scheduled partner hearings and committee debriefs</Text>
      </View>
      <EmptyState
        icon={<Calendar size={32} color={colors.navy.primary} />}
        title="Interviews Schedule"
        description="Interview coordination, feedback scoring, and ICS calendar exports will be connected in Phase 4."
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
