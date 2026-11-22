import React, { useEffect, useRef } from 'react';
import { Animated, Text, StyleSheet, ViewStyle } from 'react-native';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react-native';
import { colors, radii, spacing, shadows } from '../../theme/tokens';
import { typography } from '../../theme/typography';

export interface ToastProps {
  visible: boolean;
  message: string;
  type?: 'success' | 'error' | 'info';
  onDismiss?: () => void;
  durationMs?: number;
  style?: ViewStyle;
}

export function Toast({
  visible,
  message,
  type = 'info',
  onDismiss,
  durationMs = 3500,
  style,
}: ToastProps) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(-20)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();

      const timer = setTimeout(() => {
        Animated.parallel([
          Animated.timing(opacity, {
            toValue: 0,
            duration: 250,
            useNativeDriver: true,
          }),
          Animated.timing(translateY, {
            toValue: -20,
            duration: 250,
            useNativeDriver: true,
          }),
        ]).start(() => {
          if (onDismiss) onDismiss();
        });
      }, durationMs);

      return () => clearTimeout(timer);
    }
  }, [visible, durationMs, onDismiss, opacity, translateY]);

  if (!visible) return null;

  const getIcon = () => {
    switch (type) {
      case 'success':
        return <CheckCircle2 size={18} color={colors.semantic.success} />;
      case 'error':
        return <AlertCircle size={18} color={colors.semantic.error} />;
      default:
        return <Info size={18} color={colors.semantic.info} />;
    }
  };

  const getBorderColor = () => {
    switch (type) {
      case 'success':
        return colors.semantic.success;
      case 'error':
        return colors.semantic.error;
      default:
        return colors.navy.primary;
    }
  };

  return (
    <Animated.View
      style={[
        styles.toast,
        {
          opacity,
          transform: [{ translateY }],
          borderLeftColor: getBorderColor(),
        },
        style,
      ]}
      accessibilityRole="alert"
    >
      {getIcon()}
      <Text style={styles.text}>{message}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    top: 50,
    left: spacing.base,
    right: spacing.base,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate.border,
    borderLeftWidth: 4,
    borderRadius: radii.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.base,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    zIndex: 9999,
    ...shadows.elevated,
  },
  text: {
    ...typography.bodyMedium,
    color: colors.slate.dark,
    flex: 1,
  },
});
