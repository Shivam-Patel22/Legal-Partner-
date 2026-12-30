import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Eye, X } from 'lucide-react-native';
import { useAuth } from '../../auth/authContext';
import { ROLE_DEFINITIONS } from '../../shared/roles';
import { colors, radii, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';

export function ActiveRoleBanner() {
  const { actualRole, activeRole, switchActiveRole } = useAuth();

  const isAdmin = actualRole === 'SUPER_ADMIN' || actualRole === 'PLATFORM_ADMIN';
  const isPreview = isAdmin && actualRole !== activeRole;

  if (!isPreview) return null;

  const roleName = ROLE_DEFINITIONS[activeRole]?.name || activeRole;

  return (
    <View style={styles.banner}>
      <View style={styles.content}>
        <Eye size={14} color={colors.navy.dark} />
        <Text style={styles.text} numberOfLines={1}>
          Scope:{' '}
          <Text style={styles.roleHighlight}>{roleName}</Text>
        </Text>
      </View>
      <Pressable
        onPress={() => switchActiveRole(actualRole)}
        style={styles.resetButton}
        accessibilityLabel="Reset to Administrator View"
        accessibilityRole="button"
      >
        <Text style={styles.resetText}>Exit Scope</Text>
        <X size={12} color={colors.navy.dark} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: '#FEF3C7', // Amber highlight
    borderBottomWidth: 1,
    borderBottomColor: '#F59E0B',
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.base,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flex: 1,
  },
  text: {
    ...typography.caption,
    color: colors.navy.dark,
    fontFamily: 'Inter_500Medium',
  },
  roleHighlight: {
    fontFamily: 'Inter_700Bold',
  },
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: '#FDE68A',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radii.sm,
  },
  resetText: {
    ...typography.caption,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.dark,
    fontSize: 10,
  },
});
