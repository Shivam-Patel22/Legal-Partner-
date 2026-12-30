import React, { useState } from 'react';
import { Text, View, StyleSheet, Alert } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AdminModuleShell } from '../../src/components/admin/AdminListScreen';
import { AdminStatusBadge } from '../../src/components/admin/AdminStatusBadge';
import { Card } from '../../src/components/common/Card';
import { Button } from '../../src/components/common/Button';
import { EmptyState } from '../../src/components/common/EmptyState';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { extractAdminList, formatDateShort } from '../../src/utils/adminDataFormatters';
import { canApproveOrReject } from '../../src/utils/adminStatusUtils';
import { colors, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

interface RequestRow { _id: string; fullName?: string; email?: string; requestedRole?: string; status?: string; createdAt?: string; }
interface WorkshopRow { _id: string; title?: string; status?: string; createdAt?: string; }

export default function AdminRequestsScreen() {
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);

  const reqQ = useQuery({ queryKey: ['admin-requests-list'], queryFn: () => apiClient(ENDPOINTS.ADMIN_ACCESS_REQUESTS) });
  const wsQ = useQuery({ queryKey: ['admin-workshops-list'], queryFn: () => apiClient(ENDPOINTS.WORKSHOPS_ADMIN_LIST) });

  const requests = extractAdminList<RequestRow>(reqQ.data?.data);
  const workshops = extractAdminList<WorkshopRow>(wsQ.data?.data);

  const handleAction = (r: RequestRow, action: 'approve' | 'reject') => {
    Alert.alert(`${action === 'approve' ? 'Approve' : 'Reject'} Request`, r.fullName || r.email || 'User', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Confirm',
        onPress: async () => {
          setBusyId(r._id);
          try {
            const ep = action === 'approve' ? ENDPOINTS.ADMIN_ACCESS_REQUEST_APPROVE(r._id) : ENDPOINTS.ADMIN_ACCESS_REQUEST_REJECT(r._id);
            const res = await apiClient.post(ep, {});
            if (res.success) await queryClient.invalidateQueries({ queryKey: ['admin-requests-list'] });
          } finally { setBusyId(null); }
        },
      },
    ]);
  };

  return (
    <AdminModuleShell
      title="Requests"
      subtitle="Access requests & workshop submissions"
      isLoading={reqQ.isLoading || wsQ.isLoading}
      refreshing={reqQ.isRefetching || wsQ.isRefetching}
      onRefresh={() => { void reqQ.refetch(); void wsQ.refetch(); }}
    >
      <Text style={styles.section}>Access Requests ({requests.length})</Text>
      {requests.length === 0 ? (
        <EmptyState title="No access requests" description="Submitted access requests appear here." />
      ) : requests.map((r) => (
        <Card key={r._id} style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.title}>{r.fullName || r.email || 'Request'}</Text>
            <AdminStatusBadge status={r.status} />
          </View>
          <Text style={styles.meta}>{r.requestedRole || 'Member'} · {formatDateShort(r.createdAt)}</Text>
          {canApproveOrReject(r.status) ? (
            <View style={styles.actions}>
              <Button label="Approve" size="sm" loading={busyId === r._id} onPress={() => handleAction(r, 'approve')} />
              <Button label="Reject" size="sm" variant="danger" loading={busyId === r._id} onPress={() => handleAction(r, 'reject')} />
            </View>
          ) : null}
        </Card>
      ))}

      <Text style={styles.section}>Workshop Reviews ({workshops.length})</Text>
      {workshops.length === 0 ? (
        <EmptyState title="No workshops" description="Workshop submissions appear here." />
      ) : workshops.map((w) => (
        <Card key={w._id} style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.title}>{w.title || 'Workshop'}</Text>
            <AdminStatusBadge status={w.status} />
          </View>
          <Text style={styles.meta}>{formatDateShort(w.createdAt)}</Text>
        </Card>
      ))}
    </AdminModuleShell>
  );
}

const styles = StyleSheet.create({
  section: { ...typography.h3, color: colors.slate.dark, marginTop: spacing.xs },
  card: { gap: spacing.xs },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6 },
  title: { flex: 1, fontSize: 13, fontFamily: 'Inter_700Bold', color: colors.slate.dark },
  meta: { fontSize: 11, color: colors.slate.muted },
  actions: { flexDirection: 'row', gap: spacing.xs },
});
