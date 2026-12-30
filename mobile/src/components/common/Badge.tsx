import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { colors, radii, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';

export interface BadgeProps {
  label: string;
  tone?: 'neutral' | 'success' | 'warning' | 'alert' | 'error' | 'accent' | 'navy' | 'info';
  style?: ViewStyle;
  variant?: 'solid' | 'subtle' | 'outline' | 'neutral' | 'success' | 'warning' | 'error' | 'accent' | 'navy';
  size?: 'sm' | 'md';
  accessibilityLabel?: string;
}

export function Badge({
  label,
  tone,
  style,
  variant = 'subtle',
  size = 'md',
  accessibilityLabel,
}: BadgeProps) {
  // Allow variant to act as tone when caller specifies e.g. variant="neutral" or variant="success"
  const effectiveTone = tone || (['neutral', 'success', 'warning', 'error', 'alert', 'accent', 'navy', 'info'].includes(variant) ? variant as any : 'neutral');
  const effectiveVariant = ['solid', 'subtle', 'outline'].includes(variant) ? variant : 'subtle';

  const getBadgeColors = () => {
    switch (effectiveTone) {
      case 'success':
        return {
          bg: effectiveVariant === 'solid' ? colors.semantic.success : colors.semantic.successBg,
          text: effectiveVariant === 'solid' ? colors.white : colors.semantic.success,
          border: colors.semantic.success,
        };
      case 'warning':
        return {
          bg: effectiveVariant === 'solid' ? colors.semantic.warning : colors.semantic.warningBg,
          text: effectiveVariant === 'solid' ? colors.white : colors.semantic.warning,
          border: colors.semantic.warning,
        };
      case 'alert':
      case 'error':
        return {
          bg: effectiveVariant === 'solid' ? colors.semantic.error : colors.semantic.errorBg,
          text: effectiveVariant === 'solid' ? colors.white : colors.semantic.error,
          border: colors.semantic.error,
        };
      case 'accent':
        return {
          bg: effectiveVariant === 'solid' ? colors.coral.primary : colors.coral.subtle,
          text: effectiveVariant === 'solid' ? colors.white : colors.coral.primary,
          border: colors.coral.primary,
        };
      case 'navy':
        return {
          bg: effectiveVariant === 'solid' ? colors.navy.primary : colors.canvas.cool,
          text: effectiveVariant === 'solid' ? colors.white : colors.navy.primary,
          border: colors.navy.border,
        };
      case 'info':
        return {
          bg: effectiveVariant === 'solid' ? colors.semantic.info : colors.semantic.infoBg,
          text: effectiveVariant === 'solid' ? colors.white : colors.semantic.info,
          border: colors.semantic.info,
        };
      default:
        return {
          bg: effectiveVariant === 'solid' ? colors.slate.body : colors.canvas.cool,
          text: effectiveVariant === 'solid' ? colors.white : colors.slate.body,
          border: colors.slate.border,
        };
    }
  };

  const scheme = getBadgeColors();
  const isSm = size === 'sm';

  return (
    <View
      style={[
        styles.container,
        isSm && styles.containerSm,
        {
          backgroundColor: effectiveVariant === 'outline' ? colors.transparent : scheme.bg,
          borderColor: scheme.border,
          borderWidth: effectiveVariant === 'outline' || effectiveVariant === 'subtle' ? 1 : 0,
        },
        style,
      ]}
      accessibilityRole="text"
      accessibilityLabel={accessibilityLabel || label}
    >
      <Text style={[styles.text, isSm && styles.textSm, { color: scheme.text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xxs + 1,
    borderRadius: radii.full,
    alignSelf: 'flex-start',
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: '100%',
    flexShrink: 1,
  },
  containerSm: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.full,
  },
  text: {
    ...typography.monoBadge,
    flexShrink: 1,
  },
  textSm: {
    fontSize: 9,
    lineHeight: 11,
  },
});
