import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Screen } from '../../src/components/common/Screen';
import { EmptyState } from '../../src/components/common/EmptyState';
import { MessageSquare } from 'lucide-react-native';
import { colors } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function MessagesScreen() {
  return (
    <Screen contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Encrypted Messages</Text>
        <Text style={styles.subtitle}>End-to-end audited communications channels</Text>
      </View>
      <EmptyState
        icon={<MessageSquare size={32} color={colors.navy.primary} />}
        title="Secure Communications"
        description="Encrypted chat channels and matter conversations will be connected in Phase 4."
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
