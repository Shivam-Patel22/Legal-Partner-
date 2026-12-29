import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { AdminModuleMenuButton } from '@/components/admin/AdminModuleMenu';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { SecondaryButton } from '@/components/common/Buttons';
import { CustomModal } from '@/components/common/Modals';
import { ErrorMessage, LoadingIndicator } from '@/components/common/Feedback';
import { apiClient, extractList } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { useAuth } from '@/context/AuthContext';
import { colors, radii, spacing, typography } from '@/theme';

interface RolesResponse {
  matrix?: Record<string, string[]>;
  availablePermissions?: string[];
}

interface AdminUserRow {
  _id: string;
  fullName: string;
  email: string;
  role: string;
  isActive: boolean;
}

function groupPermissionsByModule(perms: string[]): Record<string, string[]> {
  const grouped: Record<string, string[]> = {};
  for (const p of perms) {
    const [mod] = p.split('.');
    const key = mod || 'general';
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push(p);
  }
  return grouped;
}

export default function AdminRolesScreen() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';
  const [detailRole, setDetailRole] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const query = useQuery({
    queryKey: ['admin-roles'],
    queryFn: () => apiClient<RolesResponse>(ENDPOINTS.ADMIN_ROLES),
  });

  const usersQuery = useQuery({
    queryKey: ['admin-users-list'],
    queryFn: () => apiClient<unknown>(ENDPOINTS.ADMIN_USERS),
  });

  const matrix = useMemo(() => query.data?.data?.matrix || {}, [query.data]);
  const availablePermissions = useMemo(
    () => query.data?.data?.availablePermissions || [],
    [query.data]
  );

  const usersByRole = useMemo(() => {
    const map: Record<string, AdminUserRow[]> = {};
    const list = extractList<AdminUserRow>(usersQuery.data?.data);
    for (const u of list) {
      if (!map[u.role]) map[u.role] = [];
      map[u.role].push(u);
    }
    return map;
  }, [usersQuery.data]);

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

  const detailPerms = detailRole ? matrix[detailRole] || [] : [];
  const allPermsForDetail =
    availablePermissions.length > 0
      ? Array.from(new Set([...availablePermissions, ...detailPerms]))
      : detailPerms;
  const groupedDetailPerms = groupPermissionsByModule(allPermsForDetail);
  const detailUsers = detailRole ? usersByRole[detailRole] || [] : [];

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
            const assignedUsers = usersByRole[roleName] || [];
            const moduleCount = Object.keys(groupPermissionsByModule(perms)).length;

            return (
              <Pressable
                key={roleName}
                onPress={() => setDetailRole(roleName)}
                style={({ pressed }) => [styles.card, pressed && styles.pressed]}
              >
                <View style={styles.headerRow}>
                  <Text style={styles.roleTitle}>{roleName.replace(/_/g, ' ')}</Text>
                  <StatusBadge label="SYSTEM ROLE" tone="info" />
                </View>

                <View style={styles.statsRow}>
                  <View style={styles.statPill}>
                    <Text style={styles.statText}>{perms.length} Permissions</Text>
                  </View>
                  <View style={styles.statPill}>
                    <Text style={styles.statText}>{moduleCount} Modules</Text>
                  </View>
                  {usersQuery.data?.success ? (
                    <View style={styles.statPill}>
                      <Text style={styles.statText}>{assignedUsers.length} Users</Text>
                    </View>
                  ) : null}
                </View>

                <Text style={styles.permList} numberOfLines={2}>
                  {perms.length > 0 ? perms.join(', ') : 'No explicit permissions assigned.'}
                </Text>

                <SecondaryButton
                  label={
                    isSuperAdmin && roleName !== 'SUPER_ADMIN'
                      ? 'View & Manage Permissions'
                      : 'View Role Details'
                  }
                  onPress={() => setDetailRole(roleName)}
                  style={styles.editBtn}
                />
              </Pressable>
            );
          })
        )}
      </ScrollView>

      <CustomModal
        visible={Boolean(detailRole)}
        title={detailRole ? detailRole.replace(/_/g, ' ') : 'Role Details'}
        onClose={() => setDetailRole(null)}
      >
        {detailRole ? (
          <ScrollView style={styles.modalScroll}>
            <View style={styles.statsRow}>
              <StatusBadge label={`${detailPerms.length} PERMISSIONS`} tone="success" />
              {usersQuery.data?.success ? (
                <StatusBadge label={`${detailUsers.length} ASSIGNED USERS`} tone="info" />
              ) : null}
            </View>

            {detailUsers.length > 0 ? (
              <View style={styles.section}>
                <Text style={styles.sectionLabel}>ASSIGNED USERS</Text>
                {detailUsers.slice(0, 10).map((u) => (
                  <View key={u._id} style={styles.userRow}>
                    <View style={styles.flex1}>
                      <Text style={styles.userName}>{u.fullName}</Text>
                      <Text style={styles.userEmail}>{u.email}</Text>
                    </View>
                    <StatusBadge status={u.isActive ? 'ACTIVE' : 'INACTIVE'} />
                  </View>
                ))}
              </View>
            ) : null}

            <View style={styles.section}>
              <Text style={styles.sectionLabel}>
                MODULE & ACTION PERMISSIONS
                {isSuperAdmin && detailRole !== 'SUPER_ADMIN' ? ' (TAP TO TOGGLE)' : ''}
              </Text>
              {Object.entries(groupedDetailPerms).map(([mod, modPerms]) => (
                <View key={mod} style={styles.moduleGroup}>
                  <Text style={styles.moduleHeading}>{mod.toUpperCase()}</Text>
                  <View style={styles.chipsWrap}>
                    {modPerms.map((perm) => {
                      const enabled = detailPerms.includes(perm);
                      const editable = isSuperAdmin && detailRole !== 'SUPER_ADMIN';
                      return (
                        <Pressable
                          key={perm}
                          disabled={!editable || saving}
                          onPress={() => togglePermission(detailRole, perm)}
                          style={[
                            styles.permBadge,
                            enabled ? styles.permEnabled : styles.permDisabled,
                          ]}
                        >
                          <Text
                            style={[
                              styles.permBadgeText,
                              enabled ? styles.permEnabledText : styles.permDisabledText,
                            ]}
                          >
                            {enabled ? '✓ ' : '○ '}
                            {perm}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ))}
            </View>

            <SecondaryButton
              label="Close"
              onPress={() => setDetailRole(null)}
              style={styles.editBtn}
            />
          </ScrollView>
        ) : null}
      </CustomModal>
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
  pressed: { opacity: 0.85 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  roleTitle: { ...typography.h3, color: colors.primary, flex: 1 },
  statsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: spacing.sm },
  statPill: {
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  statText: { fontSize: 11, fontWeight: '600', color: colors.textSecondary },
  permList: { ...typography.bodySm, color: colors.textSecondary, marginTop: spacing.sm },
  editBtn: { marginTop: spacing.md },
  modalScroll: { maxHeight: 480 },
  section: { marginTop: spacing.md },
  sectionLabel: { fontSize: 10, fontWeight: '700', color: colors.textMuted, letterSpacing: 0.6, marginBottom: spacing.xs },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  flex1: { flex: 1 },
  userName: { ...typography.bodySm, fontWeight: '600', color: colors.text },
  userEmail: { ...typography.caption, color: colors.textSecondary },
  moduleGroup: { marginTop: spacing.sm },
  moduleHeading: { fontSize: 11, fontWeight: '700', color: colors.accentDark, marginBottom: 6 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  permBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: radii.sm,
    borderWidth: 1,
  },
  permEnabled: { backgroundColor: colors.successBg, borderColor: '#A7F3D0' },
  permDisabled: { backgroundColor: colors.surface, borderColor: colors.border },
  permBadgeText: { fontSize: 11, fontWeight: '600' },
  permEnabledText: { color: colors.success },
  permDisabledText: { color: colors.textMuted },
});
