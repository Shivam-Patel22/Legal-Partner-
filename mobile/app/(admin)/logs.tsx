import React from 'react';
import { Text, View, StyleSheet } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { AdminModuleShell } from '../../src/components/admin/AdminListScreen';
import { AdminStatusBadge } from '../../src/components/admin/AdminStatusBadge';
import { Card } from '../../src/components/common/Card';
import { EmptyState } from '../../src/components/common/EmptyState';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { extractAdminList, formatDateTime } from '../../src/utils/adminDataFormatters';
import { colors } from '../../src/theme/tokens';

interface AuditRow { _id: string; action: string; resource?: string; actorEmail?: string; userEmail?: string; status?: string; timestamp?: string; createdAt?: string; }

export default function AdminLogsScreen() {
  const q = useQuery({ queryKey: ['admin-audit-logs'], queryFn: () => apiClient(ENDPOINTS.ADMIN_AUDIT_LOGS) });
  const logs = extractAdminList<AuditRow>(q.data?.data);

  return (
    <AdminModuleShell
      title="Audit Logs"
      subtitle="Read-only platform activity trail"
      isLoading={q.isLoading}
      error={q.data && !q.data.success ? q.data.error?.message : null}
      refreshing={q.isRefetching}
      onRefresh={() => void q.refetch()}
    >
      {logs.length === 0 ? (
        <EmptyState title="No audit logs" description="Platform audit entries appear here." />
      ) : logs.map((l) => (
        <Card key={l._id} style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.title}>{l.action}</Text>
            {l.status ? <AdminStatusBadge status={l.status} /> : null}
          </View>
          <Text style={styles.meta}>
            {l.resource || 'SYSTEM'} · {l.actorEmail || l.userEmail || 'System'} · {formatDateTime(l.timestamp || l.createdAt)}
          </Text>
        </Card>
      ))}
    </AdminModuleShell>
  );
}

const styles = StyleSheet.create({
  card: { gap: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6 },
  title: { flex: 1, fontSize: 12, fontWeight: '700', color: colors.slate.dark },
  meta: { fontSize: 11, color: colors.slate.muted },
});
