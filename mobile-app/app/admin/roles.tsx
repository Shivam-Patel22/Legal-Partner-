import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { AdminModuleMenuButton } from '@/components/admin/AdminModuleMenu';
import { ErrorMessage, LoadingIndicator } from '@/components/common/Feedback';
import { SecondaryButton } from '@/components/common/Buttons';
import { apiClient } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { useAuth } from '@/context/AuthContext';
import { colors, radii, spacing, typography } from '@/theme';

interface RolesResponse {
  matrix?: Record<string, string[]>;
  availablePermissions?: string[];
}

export default function AdminRolesScreen() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const [selectedRole, setSelectedRole] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const query = useQuery({
    queryKey: ['admin-roles'],
    queryFn: () => apiClient<RolesResponse>(ENDPOINTS.ADMIN_ROLES),
  });

  const matrix = query.data?.data?.matrix || {};
  const availablePermissions = query.data?.data?.availablePermissions || [];

  const togglePermission = async (roleName: string, perm: string) => {
    if (!isSuperAdmin || saving) return;
    const current = matrix[roleName] || [];
    const next = current.includes(perm)
      ? current.filter((p) => p !== perm)
      : [...current, perm];
    setSaving(true);
    try {
      await apiClient(ENDPOINTS.ADMIN_ROLE_BY_NAME(roleName), {
        method: 'PUT',
        body: JSON.stringify({ permissions: next }),
      });
      await queryClient.invalidateQueries({ queryKey: ['admin-roles'] });
    } finally {
      setSaving(false);
    }
  };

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
          <ErrorMessage
            message={query.data.error?.message || 'Failed to load roles.'}
            onRetry={() => query.refetch()}
          />
        ) : (
          Object.entries(matrix).map(([roleName, perms]) => {
            const expanded = selectedRole === roleName;
            return (
              <View key={roleName} style={styles.card}>
                <Text style={styles.roleTitle}>{roleName.replace(/_/g, ' ')}</Text>
                <Text style={styles.permCount}>{perms.length} permissions assigned</Text>
                <Text style={styles.permList} numberOfLines={expanded ? undefined : 3}>
                  {perms.join(', ')}
                </Text>
                {isSuperAdmin && roleName !== 'SUPER_ADMIN' ? (
                  <SecondaryButton
                    label={expanded ? 'Hide Editor' : 'Edit Permissions'}
                    onPress={() => setSelectedRole(expanded ? null : roleName)}
                    style={styles.editBtn}
                  />
                ) : null}
                {expanded && isSuperAdmin ? (
                  <View style={styles.permEditor}>
                    {availablePermissions.slice(0, 20).map((perm) => {
                      const has = perms.includes(perm);
                      return (
                        <SecondaryButton
                          key={perm}
                          label={`${has ? '✓ ' : '+ '}${perm}`}
                          disabled={saving}
                          onPress={() => togglePermission(roleName, perm)}
                          style={styles.permChip}
                        />
                      );
                    })}
                  </View>
                ) : null}
              </View>
            );
          })
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  card: {
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  roleTitle: { ...typography.h3, color: colors.primary },
  permCount: { ...typography.caption, color: colors.accentDark, marginTop: 2 },
  permList: { ...typography.bodySm, color: colors.textSecondary, marginTop: spacing.sm },
  editBtn: { marginTop: spacing.md },
  permEditor: { marginTop: spacing.md, gap: spacing.xs },
  permChip: { minHeight: 38 },
});
