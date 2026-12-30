import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { AlertTriangle, RefreshCw } from 'lucide-react-native';
import { Button } from './Button';
import { colors, radii, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';

export interface ErrorPanelProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  style?: ViewStyle;
}

export function ErrorPanel({
  title = 'Service Unavailable',
  message,
  onRetry,
  style,
}: ErrorPanelProps) {
  return (
    <View style={[styles.container, style]}>
      <View style={styles.header}>
        <AlertTriangle size={20} color={colors.semantic.error} />
        <Text style={styles.title}>{title}</Text>
      </View>
      <Text style={styles.message}>{message}</Text>
      {Boolean(onRetry) && (
        <Button
          label="Retry"
          onPress={onRetry!}
          variant="outline"
          size="sm"
          icon={<RefreshCw size={14} color={colors.navy.primary} />}
          style={styles.retryButton}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.semantic.errorBg,
    borderWidth: 1,
    borderColor: 'rgba(220, 38, 38, 0.25)',
    borderRadius: radii.md,
    padding: spacing.base,
    marginVertical: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  title: {
    ...typography.bodyMedium,
    fontFamily: 'Inter_700Bold',
    color: colors.semantic.error,
  },
  message: {
    ...typography.bodySmall,
    color: colors.slate.body,
    lineHeight: 18,
    marginBottom: spacing.md,
  },
  retryButton: {
    alignSelf: 'flex-start',
    backgroundColor: colors.white,
    borderColor: colors.slate.border,
  },
});
