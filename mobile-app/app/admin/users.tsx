import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { AdminModuleMenuButton } from '@/components/admin/AdminModuleMenu';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { CustomTextInput } from '@/components/forms/Inputs';
import { SecondaryButton } from '@/components/common/Buttons';
import { ConfirmationDialog } from '@/components/common/Modals';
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

interface PendingUserAction {
  user: AdminUser;
  kind: 'toggleStatus' | 'revokeSessions';
}

function getRoleTone(role: string): 'info' | 'warning' | 'neutral' {
  const r = role.trim().toUpperCase();
  if (r.includes('ADMIN')) return 'info';
  if (r.includes('VENDOR') || r.includes('PROVIDER') || r.includes('CONSULTANT')) return 'warning';
  return 'neutral';
}

export default function AdminUsersScreen() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'CUSTOMER'>('ALL');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<PendingUserAction | null>(null);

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

  const executeConfirmedAction = async () => {
    if (!confirmAction) return;
    const { user, kind } = confirmAction;
    setConfirmAction(null);
    setBusyId(user._id);
    setNotice(null);
    setError(null);

    try {
      if (kind === 'toggleStatus') {
        const res = await apiClient(ENDPOINTS.ADMIN_USER_STATUS(user._id), {
          method: 'PATCH',
          body: JSON.stringify({ isActive: !user.isActive }),
        });
        if (!res.success) {
          setError(res.error?.message || 'Failed to update user status.');
          return;
        }
        setNotice(`Updated status for ${user.fullName}`);
        await queryClient.invalidateQueries({ queryKey: ['admin-users-list'] });
        await queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
      } else {
        const res = await apiClient(ENDPOINTS.ADMIN_USER_REVOKE_SESSIONS(user._id), {
          method: 'POST',
        });
        if (!res.success) {
          setError(res.error?.message || 'Failed to revoke sessions.');
          return;
        }
        setNotice(`Revoked active sessions for ${user.fullName}`);
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <ScreenContainer edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Users & Clients" showBack rightAction={<AdminModuleMenuButton />} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <CustomTextInput
          label="Search Users"
          value={search}
          onChangeText={setSearch}
          placeholder="Name, email, role..."
        />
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
        {error ? <ErrorMessage message={error} /> : null}

        {query.isLoading ? (
          <LoadingIndicator label="Loading users..." />
        ) : query.data && !query.data.success ? (
          <ErrorMessage
            message={query.data.error?.message || 'Failed to load users.'}
            onRetry={() => query.refetch()}
          />
        ) : users.length === 0 ? (
          <EmptyState title="No users found" description="Adjust your search or filter." />
        ) : (
          users.map((u) => {
            const accountStatus = u.isSuspended ? 'SUSPENDED' : u.isActive ? 'ACTIVE' : 'INACTIVE';
            const isBusy = busyId === u._id;

            return (
              <View key={u._id} style={styles.card}>
                {/* SECTION A — USER IDENTITY */}
                <Text style={styles.name}>{u.fullName}</Text>
                <Text style={styles.email} selectable>
                  {u.email}
                </Text>

                {/* SECTION B — ROLE & ACCOUNT STATUS */}
                <View style={styles.badgesRow}>
                  <StatusBadge label={u.role.replace(/_/g, ' ')} tone={getRoleTone(u.role)} />
                  <StatusBadge status={accountStatus} />
                </View>

                {/* SECTION C — DIFFERENTIATED ACTIONS */}
                <View style={styles.actionsRow}>
                  <Pressable
                    disabled={isBusy}
                    onPress={() => setConfirmAction({ user: u, kind: 'toggleStatus' })}
                    style={({ pressed }) => [
                      styles.actionBtn,
                      u.isActive ? styles.destructiveBtn : styles.activateBtn,
                      (pressed || isBusy) && styles.pressed,
                    ]}
                  >
                    <Text style={u.isActive ? styles.destructiveBtnText : styles.activateBtnText}>
                      {u.isActive ? 'Deactivate' : 'Reactivate'}
                    </Text>
                  </Pressable>

                  <Pressable
                    disabled={isBusy}
                    onPress={() => setConfirmAction({ user: u, kind: 'revokeSessions' })}
                    style={({ pressed }) => [
                      styles.actionBtn,
                      styles.cautionBtn,
                      (pressed || isBusy) && styles.pressed,
                    ]}
                  >
                    <Text style={styles.cautionBtnText}>Revoke Sessions</Text>
                  </Pressable>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      <ConfirmationDialog
        visible={!!confirmAction}
        title={
          confirmAction?.kind === 'toggleStatus'
            ? confirmAction.user.isActive
              ? 'Deactivate User'
              : 'Reactivate User'
            : 'Revoke Active Sessions'
        }
        message={
          confirmAction
            ? confirmAction.kind === 'toggleStatus'
              ? `${confirmAction.user.isActive ? 'Deactivate' : 'Reactivate'} account for ${confirmAction.user.fullName} (${confirmAction.user.email})?`
              : `Revoke all active login sessions for ${confirmAction.user.fullName}?`
            : ''
        }
        confirmLabel={
          confirmAction?.kind === 'toggleStatus'
            ? confirmAction.user.isActive
              ? 'Deactivate'
              : 'Reactivate'
            : 'Revoke Sessions'
        }
        loading={!!busyId}
        onConfirm={executeConfirmedAction}
        onCancel={() => setConfirmAction(null)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  filterRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md, marginTop: spacing.xs },
  flexBtn: { flex: 1 },
  notice: { ...typography.bodySm, color: colors.success, marginBottom: spacing.md, fontWeight: '600' },
  card: {
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  name: { ...typography.h3, color: colors.text },
  email: { ...typography.bodySm, color: colors.textSecondary, marginTop: 4 },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  actionBtn: {
    flex: 1,
    minHeight: 42,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
  },
  destructiveBtn: {
    backgroundColor: colors.errorBg,
    borderColor: '#FECACA',
  },
  destructiveBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.error,
  },
  activateBtn: {
    backgroundColor: colors.successBg,
    borderColor: '#A7F3D0',
  },
  activateBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.success,
  },
  cautionBtn: {
    backgroundColor: colors.warningBg,
    borderColor: '#FDE68A',
  },
  cautionBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.warning,
  },
  pressed: { opacity: 0.75 },
});
