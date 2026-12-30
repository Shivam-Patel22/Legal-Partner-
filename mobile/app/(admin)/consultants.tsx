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

interface ConsultantApp { _id: string; fullName?: string; email?: string; specialty?: string; status?: string; createdAt?: string; }

export default function AdminConsultantsScreen() {
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const q = useQuery({ queryKey: ['admin-consultants'], queryFn: () => apiClient(ENDPOINTS.CONSULTANTS_ADMIN_APPS) });
  const apps = extractAdminList<ConsultantApp>(q.data?.data);

  const updateStatus = (app: ConsultantApp, status: 'APPROVED' | 'REJECTED') => {
    Alert.alert(`${status === 'APPROVED' ? 'Approve' : 'Reject'} Consultant`, app.fullName || app.email || 'Applicant', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Confirm',
        onPress: async () => {
          setBusyId(app._id);
          setNotice(null);
          try {
            const res = await apiClient.patch(ENDPOINTS.CONSULTANTS_ADMIN_APP_STATUS(app._id), { status });
            if (res.success) {
              setNotice(`Consultant application ${status.toLowerCase()}.`);
              await queryClient.invalidateQueries({ queryKey: ['admin-consultants'] });
            } else {
              setNotice(res.error?.message || 'Unable to update application.');
            }
          } finally { setBusyId(null); }
        },
      },
    ]);
  };

  return (
    <AdminModuleShell
      title="Consultants"
      subtitle="Consultant applications & approvals"
      isLoading={q.isLoading}
      error={q.data && !q.data.success ? q.data.error?.message : null}
      refreshing={q.isRefetching}
      onRefresh={() => void q.refetch()}
    >
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}
      {apps.length === 0 ? (
        <EmptyState title="No consultant applications" description="Submitted consultant applications appear here." />
      ) : apps.map((a) => (
        <Card key={a._id} style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.title}>{a.fullName || a.email || 'Consultant'}</Text>
            <AdminStatusBadge status={a.status} />
          </View>
          <Text style={styles.meta}>{a.specialty || 'Legal Advisory'} · {formatDateShort(a.createdAt)}</Text>
          {canApproveOrReject(a.status) ? (
            <View style={styles.actions}>
              <Button label="Approve" size="sm" loading={busyId === a._id} onPress={() => updateStatus(a, 'APPROVED')} />
              <Button label="Reject" size="sm" variant="danger" loading={busyId === a._id} onPress={() => updateStatus(a, 'REJECTED')} />
            </View>
          ) : null}
        </Card>
      ))}
    </AdminModuleShell>
  );
}

const styles = StyleSheet.create({
  notice: { ...typography.caption, color: colors.brand.cyanDark, fontFamily: 'Inter_600SemiBold' },
  card: { gap: spacing.xs },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.xs },
  title: { flex: 1, fontSize: 14, fontFamily: 'Inter_700Bold', color: colors.slate.dark },
  meta: { fontSize: 12, color: colors.slate.muted },
  actions: { flexDirection: 'row', gap: spacing.xs, marginTop: 2 },
});
