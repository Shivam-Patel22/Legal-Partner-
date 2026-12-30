import React from 'react';
import { View, StyleSheet, ViewStyle, Pressable, StyleProp } from 'react-native';
import { colors, radii, shadows, spacing } from '../../theme/tokens';

export interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  variant?: 'elevated' | 'outlined' | 'subtle';
  onPress?: () => void;
  testID?: string;
}

export function Card({
  children,
  style,
  variant = 'outlined',
  onPress,
  testID,
}: CardProps) {
  const containerStyle = [
    styles.base,
    variant === 'elevated' && styles.elevated,
    variant === 'outlined' && styles.outlined,
    variant === 'subtle' && styles.subtle,
    style,
  ];

  if (onPress) {
    return (
      <Pressable
        testID={testID}
        onPress={onPress}
        android_ripple={{ color: 'rgba(20, 33, 61, 0.08)' }}
        style={({ pressed }) => [
          containerStyle,
          pressed && styles.pressed,
        ]}
        accessibilityRole="button"
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View testID={testID} style={containerStyle}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: colors.white,
    borderRadius: radii['2xl'],
    padding: spacing.base,
  },
  outlined: {
    borderWidth: 1,
    borderColor: colors.slate.border,
    ...shadows.subtle,
  },
  elevated: {
    borderWidth: 1,
    borderColor: colors.slate.border,
    ...shadows.card,
  },
  subtle: {
    backgroundColor: colors.canvas.cool,
    borderWidth: 1,
    borderColor: colors.slate.border,
  },
  pressed: {
    opacity: 0.9,
    backgroundColor: colors.editorial.surface,
  },
});
