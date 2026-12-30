import React from 'react';
import { Text, View, StyleSheet } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { AdminModuleShell } from '../../src/components/admin/AdminListScreen';
import { AdminStatusBadge } from '../../src/components/admin/AdminStatusBadge';
import { Card } from '../../src/components/common/Card';
import { EmptyState } from '../../src/components/common/EmptyState';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { extractAdminList, formatDateShort } from '../../src/utils/adminDataFormatters';
import { colors, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

interface ConflictRow { _id: string; title?: string; description?: string; status?: string; createdAt?: string; }
interface ComplianceRuleRow { _id: string; title?: string; name?: string; category?: string; status?: string; isActive?: boolean; }

export default function AdminComplianceScreen() {
  const conflictsQ = useQuery({ queryKey: ['admin-conflicts'], queryFn: () => apiClient(ENDPOINTS.ADMIN_CONFLICTS) });
  const rulesQ = useQuery({ queryKey: ['admin-compliance-rules'], queryFn: () => apiClient(ENDPOINTS.BUSINESS_COMPLIANCE_RULES) });

  const conflicts = extractAdminList<ConflictRow>(conflictsQ.data?.data);
  const rules = extractAdminList<ComplianceRuleRow>(rulesQ.data?.data);

  return (
    <AdminModuleShell
      title="Compliance"
      subtitle="Conflict checks & business compliance rules"
      isLoading={conflictsQ.isLoading || rulesQ.isLoading}
      refreshing={conflictsQ.isRefetching || rulesQ.isRefetching}
      onRefresh={() => { void conflictsQ.refetch(); void rulesQ.refetch(); }}
    >
      <Text style={styles.section}>Conflict Flags ({conflicts.length})</Text>
      {conflicts.length === 0 ? (
        <EmptyState title="No conflicts flagged" description="All conflict checks are clear." />
      ) : conflicts.map((c) => (
        <Card key={c._id} style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.title}>{c.title || 'Conflict Check'}</Text>
            <AdminStatusBadge status={c.status} />
          </View>
          {c.description ? <Text style={styles.meta}>{c.description}</Text> : null}
          <Text style={styles.meta}>{formatDateShort(c.createdAt)}</Text>
        </Card>
      ))}

      <Text style={styles.section}>Compliance Rules ({rules.length})</Text>
      {rules.length === 0 ? (
        <EmptyState title="No rules configured" description="Business compliance rules will appear here." />
      ) : rules.map((r) => (
        <Card key={r._id} style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.title}>{r.title || r.name || 'Compliance Rule'}</Text>
            <AdminStatusBadge status={r.status || (r.isActive === false ? 'INACTIVE' : 'ACTIVE')} />
          </View>
          <Text style={styles.meta}>{r.category || 'Regulatory'}</Text>
        </Card>
      ))}
    </AdminModuleShell>
  );
}

const styles = StyleSheet.create({
  section: { ...typography.h3, color: colors.slate.dark, marginTop: spacing.xs },
  card: { gap: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.xs },
  title: { flex: 1, fontSize: 13, fontFamily: 'Inter_700Bold', color: colors.slate.dark },
  meta: { fontSize: 11, color: colors.slate.muted },
});
