import React, { useState } from 'react';
import { Text, View, StyleSheet } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { AdminModuleShell } from '../../src/components/admin/AdminListScreen';
import { AdminStatusBadge } from '../../src/components/admin/AdminStatusBadge';
import { Card } from '../../src/components/common/Card';
import { Button } from '../../src/components/common/Button';
import { EmptyState } from '../../src/components/common/EmptyState';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { extractAdminList, formatDateTime } from '../../src/utils/adminDataFormatters';
import { colors, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

interface AuditRow { _id: string; action: string; resource?: string; actorEmail?: string; userEmail?: string; status?: string; timestamp?: string; createdAt?: string; }

export default function AdminLogsScreen() {
  const [verifying, setVerifying] = useState(false);
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);

  const q = useQuery({ queryKey: ['admin-audit-logs'], queryFn: () => apiClient(ENDPOINTS.ADMIN_AUDIT_LOGS) });
  const logs = extractAdminList<AuditRow>(q.data?.data);

  const verifyChain = async () => {
    if (verifying) return;
    setVerifying(true);
    setVerifyMsg(null);
    try {
      const res = await apiClient<{ valid?: boolean; message?: string }>(ENDPOINTS.ADMIN_AUDIT_LOGS_VERIFY, { method: 'POST' });
      if (res.success) {
        setVerifyMsg(res.data?.valid === false ? 'Audit chain integrity warning detected.' : (res.data?.message || 'Audit log hash chain verified.'));
      } else {
        setVerifyMsg(res.error?.message || 'Unable to verify audit log integrity.');
      }
    } finally { setVerifying(false); }
  };

  return (
    <AdminModuleShell
      title="Audit Logs"
      subtitle="Immutable platform activity trail"
      isLoading={q.isLoading}
      error={q.data && !q.data.success ? q.data.error?.message : null}
      refreshing={q.isRefetching}
      onRefresh={() => void q.refetch()}
    >
      <Button label="Verify Hash Chain Integrity" variant="outline" size="sm" loading={verifying} onPress={() => void verifyChain()} />
      {verifyMsg ? <Text style={styles.notice}>{verifyMsg}</Text> : null}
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
  notice: { ...typography.caption, color: colors.brand.cyanDark, fontFamily: 'Inter_600SemiBold' },
  card: { gap: spacing.xs },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6 },
  title: { flex: 1, fontSize: 12, fontFamily: 'Inter_700Bold', color: colors.slate.dark },
  meta: { fontSize: 11, color: colors.slate.muted },
});
