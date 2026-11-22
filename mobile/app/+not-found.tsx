import React from 'react';
import { Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '../src/components/common/Screen';
import { Button } from '../src/components/common/Button';
import { colors } from '../src/theme/tokens';
import { typography } from '../src/theme/typography';

export default function NotFoundScreen() {
  const router = useRouter();

  return (
    <Screen contentContainerStyle={styles.container}>
      <Text style={styles.code}>404</Text>
      <Text style={styles.title}>Screen Not Found</Text>
      <Text style={styles.message}>The requested lateral placement workspace view does not exist.</Text>
      <Button
        label="Return to Workspace"
        onPress={() => router.replace('/(app)')}
        style={styles.button}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  code: {
    ...typography.mono,
    fontSize: 32,
    color: colors.coral.primary,
    marginBottom: 8,
  },
  title: {
    ...typography.h2,
    color: colors.navy.primary,
    marginBottom: 8,
  },
  message: {
    ...typography.bodyMedium,
    color: colors.slate.muted,
    textAlign: 'center',
    marginBottom: 24,
  },
  button: {
    minWidth: 200,
  },
});
