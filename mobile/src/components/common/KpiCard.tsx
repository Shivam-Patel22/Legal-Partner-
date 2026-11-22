import React from 'react';
import { Text, StyleSheet, ViewStyle, StyleProp } from 'react-native';
import { Card } from './Card';
import { colors, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';

export interface KpiCardProps {
  label: string;
  value: string | number;
  helper?: string;
  tone?: 'neutral' | 'success' | 'warning' | 'alert' | 'accent';
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}

export function KpiCard({
  label,
  value,
  helper,
  tone = 'neutral',
  style,
  onPress,
}: KpiCardProps) {
  const getToneColor = () => {
    switch (tone) {
      case 'success':
        return colors.semantic.success;
      case 'warning':
        return colors.semantic.warning;
      case 'alert':
        return colors.semantic.error;
      case 'accent':
        return colors.coral.primary;
      default:
        return colors.navy.primary;
    }
  };

  return (
    <Card style={[styles.card, style]} onPress={onPress}>
      <Text style={styles.label} numberOfLines={1}>
        {label}
      </Text>
      <Text style={[styles.value, { color: getToneColor() }]} numberOfLines={1}>
        {value}
      </Text>
      {Boolean(helper) && (
        <Text style={styles.helper} numberOfLines={2}>
          {helper}
        </Text>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 140,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
  },
  label: {
    ...typography.caption,
    color: colors.slate.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.xs,
  },
  value: {
    ...typography.h2,
    fontFamily: typography.mono.fontFamily,
    fontSize: 24,
    lineHeight: 30,
    marginBottom: spacing.xxs,
  },
  helper: {
    ...typography.caption,
    color: colors.slate.muted,
    marginTop: spacing.xxs,
  },
});
