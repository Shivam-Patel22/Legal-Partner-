import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Shield, Users } from 'lucide-react-native';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { PrimaryButton, SecondaryButton } from '@/components/common/Buttons';
import {
  EmptyState,
  ErrorMessage,
  FeatureCard,
  LoadingIndicator,
} from '@/components/common/Feedback';
import { apiClient } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { colors, radii, spacing, typography } from '@/theme';

interface AccessRequestItem {
  _id: string;
  fullName?: string;
  email: string;
  requestedRole?: string;
  status: string;
}

interface AdminUserItem {
  _id: string;
  fullName: string;
  email: string;
  role: string;
  isActive: boolean;
}

export default function AdminControlCenterScreen() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'requests' | 'users'>('requests');
  const [busyId, setBusyId] = useState<string | null>(null);

  const requestsQuery = useQuery({
    queryKey: ['admin-access-requests'],
    enabled: tab === 'requests',
    queryFn: () => apiClient<AccessRequestItem[]>(ENDPOINTS.ADMIN_ACCESS_REQUESTS),
  });

  const usersQuery = useQuery({
    queryKey: ['admin-users'],
    enabled: tab === 'users',
    queryFn: () => apiClient<AdminUserItem[]>(ENDPOINTS.ADMIN_USERS),
  });

  const handleRequestAction = async (id: string, action: 'approve' | 'reject') => {
    if (busyId) return;
    setBusyId(id);
    try {
      const endpoint =
        action === 'approve'
          ? ENDPOINTS.ADMIN_ACCESS_REQUEST_APPROVE(id)
          : ENDPOINTS.ADMIN_ACCESS_REQUEST_REJECT(id);
      await apiClient(endpoint, { method: 'POST', body: JSON.stringify({}) });
      await queryClient.invalidateQueries({ queryKey: ['admin-access-requests'] });
    } finally {
      setBusyId(null);
    }
  };

  const toggleUserStatus = async (u: AdminUserItem) => {
    if (busyId) return;
    setBusyId(u._id);
    try {
      await apiClient(ENDPOINTS.ADMIN_USER_STATUS(u._id), {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !u.isActive }),
      });
      await queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    } finally {
      setBusyId(null);
    }
  };

  const requests = Array.isArray(requestsQuery.data?.data) ? requestsQuery.data.data : [];
  const users = Array.isArray(usersQuery.data?.data) ? usersQuery.data.data : [];

  return (
    <ScreenContainer scrollable edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Admin Control Center" subtitle="Governance & user administration" showBack />

      <View style={styles.tabs}>
        {(['requests', 'users'] as const).map((t) => {
          const active = tab === t;
          return (
            <Pressable
              key={t}
              onPress={() => setTab(t)}
              style={[styles.tabBtn, active && styles.tabBtnActive]}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>
                {t === 'requests' ? 'Access Requests' : 'Users'}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.body}>
        {tab === 'requests' ? (
          requestsQuery.isLoading ? (
            <LoadingIndicator label="Loading access requests..." />
          ) : requestsQuery.data && !requestsQuery.data.success ? (
            <ErrorMessage
              message={requestsQuery.data.error?.message || 'Admin access required.'}
              onRetry={() => requestsQuery.refetch()}
            />
          ) : requests.length === 0 ? (
            <EmptyState
              title="No pending access requests"
              description="Submitted platform access requests will appear here."
            />
          ) : (
            requests.map((r) => (
              <View key={r._id} style={styles.card}>
                <Text style={styles.title}>{r.fullName || r.email}</Text>
                <Text style={styles.meta}>
                  {r.email} • {r.requestedRole || 'USER'} • {r.status}
                </Text>
                {r.status === 'PENDING' ? (
                  <View style={styles.row}>
                    <PrimaryButton
                      label="Approve"
                      onPress={() => handleRequestAction(r._id, 'approve')}
                      loading={busyId === r._id}
                      style={styles.flexBtn}
                    />
                    <SecondaryButton
                      label="Reject"
                      onPress={() => handleRequestAction(r._id, 'reject')}
                      disabled={busyId === r._id}
                      style={styles.flexBtn}
                    />
                  </View>
                ) : null}
              </View>
            ))
          )
        ) : usersQuery.isLoading ? (
          <LoadingIndicator label="Loading users..." />
        ) : usersQuery.data && !usersQuery.data.success ? (
          <ErrorMessage
            message={usersQuery.data.error?.message || 'Admin access required.'}
            onRetry={() => usersQuery.refetch()}
          />
        ) : users.length === 0 ? (
          <EmptyState title="No users found" description="Platform users will appear here." />
        ) : (
          users.map((u) => (
            <FeatureCard
              key={u._id}
              title={u.fullName}
              subtitle={`${u.email} • ${u.role}`}
              meta={u.isActive ? 'Active (Tap to suspend)' : 'Inactive (Tap to activate)'}
              icon={
                u.role.includes('ADMIN') ? (
                  <Shield size={20} color={colors.accent} />
                ) : (
                  <Users size={20} color={colors.accent} />
                )
              }
              onPress={() => toggleUserStatus(u)}
            />
          ))
        )}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: spacing.sm, paddingTop: spacing.md },
  tabBtn: {
    flex: 1,
    minHeight: 42,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBtnActive: { backgroundColor: colors.primary },
  tabText: { ...typography.label, color: colors.textSecondary },
  tabTextActive: { color: colors.onPrimary },
  body: { paddingTop: spacing.lg },
  card: {
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  title: { ...typography.h3, color: colors.text },
  meta: { ...typography.caption, color: colors.textMuted, marginTop: 4 },
  row: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  flexBtn: { flex: 1 },
});
