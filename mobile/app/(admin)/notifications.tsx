import React, { useState } from 'react';
import { Text, View, StyleSheet } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AdminModuleShell } from '../../src/components/admin/AdminListScreen';
import { Card } from '../../src/components/common/Card';
import { Button } from '../../src/components/common/Button';
import { EmptyState } from '../../src/components/common/EmptyState';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { extractAdminList, formatDateTime } from '../../src/utils/adminDataFormatters';
import { colors, spacing } from '../../src/theme/tokens';

interface AdminNotifRow { _id: string; title: string; message?: string; isRead?: boolean; createdAt?: string; }

export default function AdminNotificationsScreen() {
  const queryClient = useQueryClient();
  const [markingAll, setMarkingAll] = useState(false);

  const q = useQuery({ queryKey: ['admin-notifications'], queryFn: () => apiClient(ENDPOINTS.MP_ADMIN_NOTIFICATIONS) });
  const items = extractAdminList<AdminNotifRow>(q.data?.data);
  const unread = items.filter((i) => !i.isRead).length;

  const markAllRead = async () => {
    setMarkingAll(true);
    try {
      await apiClient.post(ENDPOINTS.MP_ADMIN_NOTIFICATIONS_READ_ALL, {});
      await queryClient.invalidateQueries({ queryKey: ['admin-notifications'] });
    } finally { setMarkingAll(false); }
  };

  const markOne = async (id: string) => {
    await apiClient.patch(ENDPOINTS.MP_ADMIN_NOTIFICATION_READ(id), {});
    await queryClient.invalidateQueries({ queryKey: ['admin-notifications'] });
  };

  return (
    <AdminModuleShell
      title={`Notifications${unread > 0 ? ` (${unread})` : ''}`}
      subtitle="Platform administrator alerts"
      isLoading={q.isLoading}
      error={q.data && !q.data.success ? q.data.error?.message : null}
      refreshing={q.isRefetching}
      onRefresh={() => void q.refetch()}
    >
      {unread > 0 ? (
        <Button label="Mark All Read" variant="outline" size="sm" loading={markingAll} onPress={() => void markAllRead()} />
      ) : null}
      {items.length === 0 ? (
        <EmptyState title="All caught up" description="No admin notifications right now." />
      ) : items.map((n) => (
        <Card key={n._id} onPress={() => { if (!n.isRead) void markOne(n._id); }} style={[styles.card, !n.isRead && styles.unread]}>
          <View style={styles.row}>
            <Text style={styles.title}>{n.title}</Text>
            <Text style={styles.meta}>{formatDateTime(n.createdAt)}</Text>
          </View>
          {n.message ? <Text style={styles.body}>{n.message}</Text> : null}
        </Card>
      ))}
    </AdminModuleShell>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.xs },
  unread: { borderColor: colors.brand.cyan, backgroundColor: colors.semantic.infoBg },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6 },
  title: { flex: 1, fontSize: 13, fontFamily: 'Inter_700Bold', color: colors.slate.dark },
  meta: { fontSize: 10, color: colors.slate.muted },
  body: { fontSize: 12, color: colors.slate.body },
});
