import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radii, spacing } from '@/theme';
import { getStatusTone, normalizeStatus, StatusTone } from './statusUtils';

interface StatusBadgeProps {
  status?: string | null;
  label?: string;
  tone?: StatusTone;
}

const TONE_STYLES: Record<StatusTone, { bg: string; border: string; text: string }> = {
  success: { bg: colors.successBg, border: '#A7F3D0', text: colors.success },
  danger: { bg: colors.errorBg, border: '#FECACA', text: colors.error },
  warning: { bg: colors.warningBg, border: '#FDE68A', text: colors.warning },
  info: { bg: colors.infoBg, border: '#BFDBFE', text: colors.info },
  neutral: { bg: colors.surface, border: colors.border, text: colors.textSecondary },
};

export function StatusBadge({ status, label, tone }: StatusBadgeProps) {
  const display = (label ?? normalizeStatus(status)).replace(/_/g, ' ');
  const resolvedTone = tone ?? getStatusTone(status);
  const palette = TONE_STYLES[resolvedTone];

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: palette.bg, borderColor: palette.border },
      ]}
    >
      <Text style={[styles.text, { color: palette.text }]}>{display}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
});
