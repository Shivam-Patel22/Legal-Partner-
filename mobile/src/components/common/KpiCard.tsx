import React from 'react';
import { View, Text, StyleSheet, ViewStyle, StyleProp } from 'react-native';
import { Card } from './Card';
import { colors, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';

export interface KpiCardProps {
  label: string;
  value: string | number;
  helper?: string;
  tone?: 'neutral' | 'success' | 'warning' | 'alert' | 'accent';
  style?: StyleProp<ViewStyle>;
  icon?: React.ReactNode;
  onPress?: () => void;
}

export function KpiCard({
  label,
  value,
  helper,
  tone = 'neutral',
  style,
  icon,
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
      <View style={styles.headerRow}>
        <Text style={styles.label} numberOfLines={1}>
          {label}
        </Text>
        {icon && <View style={styles.iconContainer}>{icon}</View>}
      </View>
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  label: {
    ...typography.caption,
    color: colors.slate.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    flex: 1,
  },
  iconContainer: {
    marginLeft: spacing.xs,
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
