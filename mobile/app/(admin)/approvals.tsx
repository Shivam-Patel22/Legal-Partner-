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

interface PendingProvider { _id: string; name: string; verificationStatus?: string; contactEmail?: string; createdAt?: string; }
interface AccessRequest { _id: string; fullName?: string; email?: string; status?: string; requestedRole?: string; createdAt?: string; }

export default function AdminApprovalsScreen() {
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const providersQ = useQuery({
    queryKey: ['admin-approvals-providers'],
    queryFn: () => apiClient(ENDPOINTS.MP_ADMIN_PROVIDERS),
  });
  const requestsQ = useQuery({
    queryKey: ['admin-approvals-requests'],
    queryFn: () => apiClient(ENDPOINTS.ADMIN_ACCESS_REQUESTS),
  });

  const providers = extractAdminList<PendingProvider>(providersQ.data?.data).filter((p) =>
    canApproveOrReject(p.verificationStatus)
  );
  const requests = extractAdminList<AccessRequest>(requestsQ.data?.data).filter((r) =>
    canApproveOrReject(r.status)
  );

  const handleProvider = (p: PendingProvider, status: 'VERIFIED' | 'REJECTED') => {
    Alert.alert(`${status === 'VERIFIED' ? 'Approve' : 'Reject'} Provider`, `${p.name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Confirm',
        onPress: async () => {
          setBusyId(p._id);
          setNotice(null);
          try {
            const res = await apiClient.patch(ENDPOINTS.MP_ADMIN_PROVIDER_VERIFY(p._id), { status });
            if (res.success) {
              setNotice(`Provider ${status.toLowerCase()}.`);
              await queryClient.invalidateQueries({ queryKey: ['admin-approvals-providers'] });
            } else {
              setNotice(res.error?.message || 'Action failed.');
            }
          } finally { setBusyId(null); }
        },
      },
    ]);
  };

  const handleRequest = (r: AccessRequest, action: 'approve' | 'reject') => {
    Alert.alert(`${action === 'approve' ? 'Approve' : 'Reject'} Request`, `${r.fullName || r.email}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Confirm',
        onPress: async () => {
          setBusyId(r._id);
          setNotice(null);
          try {
            const ep = action === 'approve' ? ENDPOINTS.ADMIN_ACCESS_REQUEST_APPROVE(r._id) : ENDPOINTS.ADMIN_ACCESS_REQUEST_REJECT(r._id);
            const res = await apiClient.post(ep, {});
            if (res.success) {
              setNotice(`Request ${action}d.`);
              await queryClient.invalidateQueries({ queryKey: ['admin-approvals-requests'] });
            } else {
              setNotice(res.error?.message || 'Action failed.');
            }
          } finally { setBusyId(null); }
        },
      },
    ]);
  };

  return (
    <AdminModuleShell
      title="Approvals"
      subtitle="Pending provider verifications & access requests"
      isLoading={providersQ.isLoading || requestsQ.isLoading}
      refreshing={providersQ.isRefetching || requestsQ.isRefetching}
      onRefresh={() => { void providersQ.refetch(); void requestsQ.refetch(); }}
    >
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}
      <Text style={styles.section}>Provider Verifications ({providers.length})</Text>
      {providers.length === 0 ? (
        <EmptyState title="No pending providers" description="All provider verifications are reviewed." />
      ) : providers.map((p) => (
        <Card key={p._id} style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.itemTitle}>{p.name}</Text>
            <AdminStatusBadge status={p.verificationStatus} />
          </View>
          <Text style={styles.meta}>{p.contactEmail || '—'} · {formatDateShort(p.createdAt)}</Text>
          <View style={styles.actions}>
            <Button label="Approve" size="sm" loading={busyId === p._id} onPress={() => handleProvider(p, 'VERIFIED')} />
            <Button label="Reject" size="sm" variant="danger" loading={busyId === p._id} onPress={() => handleProvider(p, 'REJECTED')} />
          </View>
        </Card>
      ))}

      <Text style={styles.section}>Access Requests ({requests.length})</Text>
      {requests.length === 0 ? (
        <EmptyState title="No pending requests" description="No access requests awaiting review." />
      ) : requests.map((r) => (
        <Card key={r._id} style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.itemTitle}>{r.fullName || r.email || 'Applicant'}</Text>
            <AdminStatusBadge status={r.status} />
          </View>
          <Text style={styles.meta}>{r.requestedRole || 'Member'} · {formatDateShort(r.createdAt)}</Text>
          <View style={styles.actions}>
            <Button label="Approve" size="sm" loading={busyId === r._id} onPress={() => handleRequest(r, 'approve')} />
            <Button label="Reject" size="sm" variant="danger" loading={busyId === r._id} onPress={() => handleRequest(r, 'reject')} />
          </View>
        </Card>
      ))}
    </AdminModuleShell>
  );
}

const styles = StyleSheet.create({
  section: { ...typography.h3, color: colors.slate.dark, marginTop: spacing.xs },
  notice: { ...typography.caption, color: colors.brand.cyanDark, fontFamily: 'Inter_600SemiBold' },
  card: { gap: spacing.xs },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.xs },
  itemTitle: { flex: 1, fontSize: 14, fontFamily: 'Inter_700Bold', color: colors.slate.dark },
  meta: { fontSize: 12, color: colors.slate.muted },
  actions: { flexDirection: 'row', gap: spacing.xs, marginTop: 2 },
});
