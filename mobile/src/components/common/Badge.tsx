import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { colors, radii, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';

export interface BadgeProps {
  label: string;
  tone?: 'neutral' | 'success' | 'warning' | 'alert' | 'accent' | 'navy' | 'info';
  style?: ViewStyle;
  variant?: 'solid' | 'subtle' | 'outline';
}

export function Badge({
  label,
  tone = 'neutral',
  style,
  variant = 'subtle',
}: BadgeProps) {
  const getBadgeColors = () => {
    switch (tone) {
      case 'success':
        return {
          bg: variant === 'solid' ? colors.semantic.success : colors.semantic.successBg,
          text: variant === 'solid' ? colors.white : colors.semantic.success,
          border: colors.semantic.success,
        };
      case 'warning':
        return {
          bg: variant === 'solid' ? colors.semantic.warning : colors.semantic.warningBg,
          text: variant === 'solid' ? colors.white : colors.semantic.warning,
          border: colors.semantic.warning,
        };
      case 'alert':
        return {
          bg: variant === 'solid' ? colors.semantic.error : colors.semantic.errorBg,
          text: variant === 'solid' ? colors.white : colors.semantic.error,
          border: colors.semantic.error,
        };
      case 'accent':
        return {
          bg: variant === 'solid' ? colors.coral.primary : colors.coral.subtle,
          text: variant === 'solid' ? colors.white : colors.coral.primary,
          border: colors.coral.primary,
        };
      case 'navy':
        return {
          bg: variant === 'solid' ? colors.navy.primary : colors.canvas.cool,
          text: variant === 'solid' ? colors.white : colors.navy.primary,
          border: colors.navy.border,
        };
      case 'info':
        return {
          bg: variant === 'solid' ? colors.semantic.info : colors.semantic.infoBg,
          text: variant === 'solid' ? colors.white : colors.semantic.info,
          border: colors.semantic.info,
        };
      default:
        return {
          bg: variant === 'solid' ? colors.slate.body : colors.canvas.cool,
          text: variant === 'solid' ? colors.white : colors.slate.body,
          border: colors.slate.border,
        };
    }
  };

  const scheme = getBadgeColors();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: variant === 'outline' ? colors.transparent : scheme.bg,
          borderColor: scheme.border,
          borderWidth: variant === 'outline' || variant === 'subtle' ? 1 : 0,
        },
        style,
      ]}
    >
      <Text style={[styles.text, { color: scheme.text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: radii.sm,
    alignSelf: 'flex-start',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    ...typography.monoBadge,
  },
});
