import React, { forwardRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TextInputProps,
  StyleSheet,
  Pressable,
  ViewStyle,
} from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import { colors, radii, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';

export interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  error?: string | null;
  helper?: string;
  containerStyle?: ViewStyle;
  isPassword?: boolean;
}

export const TextField = forwardRef<React.ComponentRef<typeof TextInput>, TextFieldProps>(function TextField(
  {
    label,
    error,
    helper,
    containerStyle,
    isPassword = false,
    secureTextEntry,
    ...props
  },
  ref
) {
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const effectiveSecure = isPassword ? !passwordVisible : secureTextEntry;

  return (
    <View style={[styles.container, containerStyle]}>
      {Boolean(label) && <Text style={styles.label}>{label}</Text>}
      <View
        style={[
          styles.inputContainer,
          isFocused && styles.focused,
          Boolean(error) && styles.errorBorder,
        ]}
      >
        <TextInput
          ref={ref}
          style={styles.input}
          placeholderTextColor={colors.slate.muted}
          secureTextEntry={effectiveSecure}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          accessibilityLabel={label || props.placeholder || props.accessibilityLabel}
          {...props}
        />
        {isPassword && (
          <Pressable
            onPress={() => setPasswordVisible((v) => !v)}
            style={styles.eyeButton}
            hitSlop={8}
            accessibilityLabel={passwordVisible ? 'Hide password' : 'Show password'}
            accessibilityRole="button"
          >
            {passwordVisible ? (
              <EyeOff size={18} color={colors.slate.muted} />
            ) : (
              <Eye size={18} color={colors.slate.muted} />
            )}
          </Pressable>
        )}
      </View>
      {Boolean(error) ? (
        <Text style={styles.errorText}>{error}</Text>
      ) : Boolean(helper) ? (
        <Text style={styles.helperText}>{helper}</Text>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.base,
  },
  label: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.slate.body,
    marginBottom: spacing.xs,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate.border,
    borderRadius: radii.md,
    minHeight: 48,
    paddingHorizontal: spacing.md,
  },
  focused: {
    borderColor: colors.navy.primary,
    borderWidth: 1.5,
  },
  errorBorder: {
    borderColor: colors.semantic.error,
  },
  input: {
    flex: 1,
    ...typography.bodyMedium,
    color: colors.slate.dark,
    paddingVertical: spacing.sm,
  },
  eyeButton: {
    padding: spacing.xs,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 44,
    minHeight: 44,
  },
  errorText: {
    ...typography.caption,
    color: colors.semantic.error,
    marginTop: spacing.xxs,
  },
  helperText: {
    ...typography.caption,
    color: colors.slate.muted,
    marginTop: spacing.xxs,
  },
});
