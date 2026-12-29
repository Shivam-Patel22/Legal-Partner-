import React, { useState } from 'react';
import { Text, View, StyleSheet } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AdminModuleShell } from '../../src/components/admin/AdminListScreen';
import { AdminStatusBadge } from '../../src/components/admin/AdminStatusBadge';
import { Card } from '../../src/components/common/Card';
import { Button } from '../../src/components/common/Button';
import { EmptyState } from '../../src/components/common/EmptyState';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { extractAdminList, formatDateShort } from '../../src/utils/adminDataFormatters';
import { colors, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

interface ReportRow { _id: string; reason?: string; targetType?: string; status?: string; createdAt?: string; }

export default function AdminReportsScreen() {
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);

  const q = useQuery({ queryKey: ['admin-reports'], queryFn: () => apiClient(ENDPOINTS.MP_ADMIN_REPORTS) });
  const reports = extractAdminList<ReportRow>(q.data?.data);

  const resolveReport = async (id: string) => {
    setBusyId(id);
    try {
      const res = await apiClient.patch(ENDPOINTS.MP_ADMIN_REPORT_BY_ID(id), { status: 'RESOLVED' });
      if (res.success) await queryClient.invalidateQueries({ queryKey: ['admin-reports'] });
    } finally { setBusyId(null); }
  };

  return (
    <AdminModuleShell
      title="Reports & Moderation"
      subtitle="User-submitted reports & safety flags"
      isLoading={q.isLoading}
      error={q.data && !q.data.success ? q.data.error?.message : null}
      refreshing={q.isRefetching}
      onRefresh={() => void q.refetch()}
    >
      <Text style={styles.section}>Flagged Reports ({reports.length})</Text>
      {reports.length === 0 ? (
        <EmptyState title="No reports found" description="No active moderation reports." />
      ) : reports.map((r) => (
        <Card key={r._id} style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.title}>{r.targetType || 'Content Report'}</Text>
            <AdminStatusBadge status={r.status} />
          </View>
          <Text style={styles.meta}>{r.reason || 'No reason provided'} · {formatDateShort(r.createdAt)}</Text>
          {(r.status || '').toUpperCase() !== 'RESOLVED' ? (
            <Button label="Resolve" variant="outline" size="sm" loading={busyId === r._id} onPress={() => void resolveReport(r._id)} />
          ) : null}
        </Card>
      ))}
    </AdminModuleShell>
  );
}

const styles = StyleSheet.create({
  section: { ...typography.h3, color: colors.slate.dark },
  card: { gap: spacing.xs },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6 },
  title: { flex: 1, fontSize: 13, fontWeight: '700', color: colors.slate.dark },
  meta: { fontSize: 11, color: colors.slate.muted },
});
