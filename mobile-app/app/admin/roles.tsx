import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { AdminModuleMenuButton } from '@/components/admin/AdminModuleMenu';
import { ErrorMessage, LoadingIndicator } from '@/components/common/Feedback';
import { apiClient } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { useAuth } from '@/context/AuthContext';
import { colors, radii, spacing, typography } from '@/theme';

export default function AdminRolesScreen() {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';

  const query = useQuery({
    queryKey: ['admin-roles'],
    queryFn: () => apiClient<Record<string, string[]>>(ENDPOINTS.ADMIN_ROLES),
  });

  const matrix = query.data?.data && typeof query.data.data === 'object' ? query.data.data : {};

  return (
    <ScreenContainer edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader
        title="Roles & Permissions"
        subtitle={isSuperAdmin ? 'Super Admin Governance' : 'Read-Only Matrix'}
        showBack
        rightAction={<AdminModuleMenuButton />}
      />
      <ScrollView contentContainerStyle={styles.scroll}>
        {query.isLoading ? (
          <LoadingIndicator label="Loading role permissions..." />
        ) : query.data && !query.data.success ? (
          <ErrorMessage message={query.data.error?.message || 'Failed to load roles.'} onRetry={() => query.refetch()} />
        ) : (
          Object.entries(matrix).map(([roleName, perms]) => (
            <View key={roleName} style={styles.card}>
              <Text style={styles.roleTitle}>{roleName.replace(/_/g, ' ')}</Text>
              <Text style={styles.permCount}>{Array.isArray(perms) ? perms.length : 0} permissions assigned</Text>
              <Text style={styles.permList} numberOfLines={4}>
                {Array.isArray(perms) ? perms.join(', ') : ''}
              </Text>
            </View>
          ))
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  card: { backgroundColor: colors.card, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.lg, marginBottom: spacing.md },
  roleTitle: { ...typography.h3, color: colors.primary },
  permCount: { ...typography.caption, color: colors.accentDark, marginTop: 2 },
  permList: { ...typography.bodySm, color: colors.textSecondary, marginTop: spacing.sm },
});
