import React from 'react';
import {
  Pressable,
  Text,
  StyleSheet,
  ActivityIndicator,
  ViewStyle,
  TextStyle,
  StyleProp,
  View,
  Insets,
} from 'react-native';
import { colors, radii, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'coral' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  testID?: string;
  hitSlop?: Insets | number;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  style,
  textStyle,
  icon,
  iconPosition = 'left',
  testID,
  hitSlop,
}: ButtonProps) {
  const isInteractive = !disabled && !loading;

  const getVariantStyles = () => {
    switch (variant) {
      case 'secondary':
        return {
          container: styles.secondaryContainer,
          text: styles.secondaryText,
          spinner: colors.navy.primary,
        };
      case 'outline':
        return {
          container: styles.outlineContainer,
          text: styles.outlineText,
          spinner: colors.navy.primary,
        };
      case 'coral':
        return {
          container: styles.coralContainer,
          text: styles.coralText,
          spinner: colors.white,
        };
      case 'danger':
        return {
          container: styles.dangerContainer,
          text: styles.dangerText,
          spinner: colors.white,
        };
      default:
        return {
          container: styles.primaryContainer,
          text: styles.primaryText,
          spinner: colors.white,
        };
    }
  };

  const getSizeStyles = () => {
    switch (size) {
      case 'sm':
        return {
          paddingVertical: spacing.xs,
          paddingHorizontal: spacing.md,
          minHeight: 36,
        };
      case 'lg':
        return {
          paddingVertical: spacing.md,
          paddingHorizontal: spacing.xl,
          minHeight: 52,
        };
      default:
        return {
          paddingVertical: spacing.sm + 2,
          paddingHorizontal: spacing.base,
          minHeight: 48, // 48dp minimum accessible touch target
        };
    }
  };

  const scheme = getVariantStyles();
  const sizeStyle = getSizeStyles();

  return (
    <Pressable
      testID={testID}
      onPress={isInteractive ? onPress : undefined}
      disabled={!isInteractive}
      hitSlop={hitSlop ?? (size === 'sm' ? { top: 6, bottom: 6, left: 6, right: 6 } : undefined)}
      style={({ pressed }) => [
        styles.base,
        sizeStyle,
        scheme.container,
        pressed && isInteractive && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
      accessibilityRole="button"
      accessibilityState={{ disabled: !isInteractive, busy: loading }}
    >
      {loading ? (
        <ActivityIndicator color={scheme.spinner} size="small" />
      ) : (
        <View style={styles.content}>
          {Boolean(icon && iconPosition === 'left') && (
            <View style={styles.iconLeft}>{icon}</View>
          )}
          <Text style={[styles.text, scheme.text, textStyle]}>{label}</Text>
          {Boolean(icon && iconPosition === 'right') && (
            <View style={styles.iconRight}>{icon}</View>
          )}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    ...typography.button,
  },
  iconLeft: {
    marginRight: spacing.xs,
  },
  iconRight: {
    marginLeft: spacing.xs,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },
  disabled: {
    opacity: 0.5,
  },
  primaryContainer: {
    backgroundColor: colors.editorial.inverse,
    borderWidth: 1,
    borderColor: colors.editorial.inverse,
  },
  primaryText: {
    color: colors.white,
  },
  secondaryContainer: {
    backgroundColor: colors.editorial.accent,
    borderWidth: 1,
    borderColor: colors.editorial.accent,
  },
  secondaryText: {
    color: colors.white,
  },
  outlineContainer: {
    backgroundColor: colors.transparent,
    borderWidth: 1,
    borderColor: colors.editorial.inverse,
  },
  outlineText: {
    color: colors.editorial.inverse,
  },
  coralContainer: {
    backgroundColor: colors.editorial.accent,
    borderWidth: 1,
    borderColor: colors.editorial.accent,
  },
  coralText: {
    color: colors.white,
  },
  dangerContainer: {
    backgroundColor: colors.semantic.error,
  },
  dangerText: {
    color: colors.white,
  },
});
