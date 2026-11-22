import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { Inbox } from 'lucide-react-native';
import { Button } from './Button';
import { colors, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';

export interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  style?: ViewStyle;
}

export function EmptyState({
  title,
  description,
  icon,
  actionLabel,
  onAction,
  style,
}: EmptyStateProps) {
  return (
    <View style={[styles.container, style]}>
      <View style={styles.iconContainer}>
        {icon || <Inbox size={32} color={colors.slate.muted} />}
      </View>
      <Text style={styles.title}>{title}</Text>
      {Boolean(description) && (
        <Text style={styles.description}>{description}</Text>
      )}
      {Boolean(actionLabel && onAction) && (
        <Button
          label={actionLabel!}
          onPress={onAction!}
          variant="outline"
          size="sm"
          style={styles.actionButton}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing['3xl'],
    paddingHorizontal: spacing.xl,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.canvas.cool,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.base,
  },
  title: {
    ...typography.h3,
    textAlign: 'center',
    color: colors.navy.primary,
    marginBottom: spacing.xs,
  },
  description: {
    ...typography.bodyMedium,
    textAlign: 'center',
    color: colors.slate.muted,
    maxWidth: 280,
    marginBottom: spacing.base,
  },
  actionButton: {
    marginTop: spacing.sm,
  },
});
