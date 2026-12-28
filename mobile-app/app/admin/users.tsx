import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { AdminModuleMenuButton } from '@/components/admin/AdminModuleMenu';
import { CustomTextInput } from '@/components/forms/Inputs';
import { SecondaryButton } from '@/components/common/Buttons';
import { EmptyState, ErrorMessage, LoadingIndicator } from '@/components/common/Feedback';
import { apiClient, extractList } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { colors, radii, spacing, typography } from '@/theme';

interface AdminUser {
  _id: string;
  fullName: string;
  email: string;
  role: string;
  isActive: boolean;
  isSuspended?: boolean;
}

export default function AdminUsersScreen() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'CUSTOMER'>('ALL');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ['admin-users-list'],
    queryFn: () => apiClient<unknown>(ENDPOINTS.ADMIN_USERS),
  });

  const users = useMemo(() => {
    const list = extractList<AdminUser>(query.data?.data);
    const q = search.trim().toLowerCase();
    return list.filter((u) => {
      if (roleFilter === 'CUSTOMER' && u.role !== 'CUSTOMER') return false;
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
      );
    });
  }, [query.data, search, roleFilter]);

  const toggleStatus = async (u: AdminUser) => {
    setBusyId(u._id);
    setNotice(null);
    try {
      const res = await apiClient(ENDPOINTS.ADMIN_USER_STATUS(u._id), {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !u.isActive }),
      });
      if (res.success) {
        setNotice(`Updated status for ${u.fullName}`);
        await queryClient.invalidateQueries({ queryKey: ['admin-users-list'] });
      }
    } finally {
      setBusyId(null);
    }
  };

  const revokeSessions = async (u: AdminUser) => {
    setBusyId(u._id);
    setNotice(null);
    try {
      const res = await apiClient(ENDPOINTS.ADMIN_USER_REVOKE_SESSIONS(u._id), { method: 'POST' });
      if (res.success) setNotice(`Revoked active sessions for ${u.fullName}`);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <ScreenContainer edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Users & Clients" showBack rightAction={<AdminModuleMenuButton />} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <CustomTextInput label="Search Users" value={search} onChangeText={setSearch} placeholder="Name, email, role..." />
        <View style={styles.filterRow}>
          <SecondaryButton
            label={roleFilter === 'ALL' ? 'Showing: All Users' : 'Show All Users'}
            onPress={() => setRoleFilter('ALL')}
            style={styles.flexBtn}
          />
          <SecondaryButton
            label={roleFilter === 'CUSTOMER' ? 'Showing: Clients Only' : 'Clients Only'}
            onPress={() => setRoleFilter('CUSTOMER')}
            style={styles.flexBtn}
          />
        </View>

        {notice ? <Text style={styles.notice}>{notice}</Text> : null}
        {query.isLoading ? (
          <LoadingIndicator label="Loading users..." />
        ) : query.data && !query.data.success ? (
          <ErrorMessage message={query.data.error?.message || 'Failed to load users.'} onRetry={() => query.refetch()} />
        ) : users.length === 0 ? (
          <EmptyState title="No users found" description="Adjust your search or filter." />
        ) : (
          users.map((u) => (
            <View key={u._id} style={styles.card}>
              <Text style={styles.name}>{u.fullName}</Text>
              <Text style={styles.meta}>{u.email} • {u.role}</Text>
              <Text style={styles.meta}>{u.isActive ? 'Active' : 'Inactive'}{u.isSuspended ? ' (Suspended)' : ''}</Text>
              <View style={styles.filterRow}>
                <SecondaryButton
                  label={u.isActive ? 'Deactivate' : 'Activate'}
                  disabled={busyId === u._id}
                  onPress={() => toggleStatus(u)}
                  style={styles.flexBtn}
                />
                <SecondaryButton
                  label="Revoke Sessions"
                  disabled={busyId === u._id}
                  onPress={() => revokeSessions(u)}
                  style={styles.flexBtn}
                />
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  filterRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md, marginTop: spacing.xs },
  flexBtn: { flex: 1 },
  notice: { ...typography.bodySm, color: colors.success, marginBottom: spacing.md },
  card: { backgroundColor: colors.card, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.lg, marginBottom: spacing.md },
  name: { ...typography.h3, color: colors.text },
  meta: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
});
