import React, { useState } from 'react';
import { Text, View, StyleSheet } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AdminModuleShell } from '../../src/components/admin/AdminListScreen';
import { AdminStatusBadge } from '../../src/components/admin/AdminStatusBadge';
import { Card } from '../../src/components/common/Card';
import { KpiCard } from '../../src/components/common/KpiCard';
import { Button } from '../../src/components/common/Button';
import { EmptyState } from '../../src/components/common/EmptyState';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { extractAdminList, formatDateShort } from '../../src/utils/adminDataFormatters';
import { colors, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

interface ReportRow { _id: string; reason?: string; targetType?: string; status?: string; createdAt?: string; }
interface AnalyticsOverview { totalEvents?: number; totalErrors?: number; totalFeedback?: number; activeUsers?: number; }

export default function AdminReportsScreen() {
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const q = useQuery({ queryKey: ['admin-reports'], queryFn: () => apiClient(ENDPOINTS.MP_ADMIN_REPORTS) });
  const ovQ = useQuery({ queryKey: ['admin-platform-analytics'], queryFn: () => apiClient<AnalyticsOverview>(ENDPOINTS.PLATFORM_ANALYTICS_OVERVIEW) });
  const reports = extractAdminList<ReportRow>(q.data?.data);
  const ov = ovQ.data?.data;

  const resolveReport = async (id: string) => {
    setBusyId(id);
    try {
      const res = await apiClient.patch(ENDPOINTS.MP_ADMIN_REPORT_BY_ID(id), { status: 'RESOLVED' });
      if (res.success) await queryClient.invalidateQueries({ queryKey: ['admin-reports'] });
    } finally { setBusyId(null); }
  };

  const generateDailyReport = async () => {
    setGenerating(true);
    setNotice(null);
    try {
      const res = await apiClient.post(ENDPOINTS.PLATFORM_ANALYTICS_DAILY_GEN, {});
      setNotice(res.success ? 'Daily platform report generated.' : (res.error?.message || 'Unable to generate report.'));
    } finally { setGenerating(false); }
  };

  return (
    <AdminModuleShell
      title="Reports & Analytics"
      subtitle="Platform analytics overview & moderation flags"
      isLoading={q.isLoading && ovQ.isLoading}
      refreshing={q.isRefetching || ovQ.isRefetching}
      onRefresh={() => { void q.refetch(); void ovQ.refetch(); }}
    >
      <Text style={styles.section}>Platform Analytics</Text>
      <View style={styles.kpiRow}>
        <View style={styles.flex}><KpiCard label="Events" value={String(ov?.totalEvents ?? '—')} /></View>
        <View style={styles.flex}><KpiCard label="Active Users" value={String(ov?.activeUsers ?? '—')} /></View>
      </View>
      <View style={styles.kpiRow}>
        <View style={styles.flex}><KpiCard label="Errors" value={String(ov?.totalErrors ?? '—')} /></View>
        <View style={styles.flex}><KpiCard label="Feedback" value={String(ov?.totalFeedback ?? '—')} /></View>
      </View>
      <Button label="Generate Daily Report" variant="secondary" size="sm" loading={generating} onPress={() => void generateDailyReport()} />
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}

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
  section: { ...typography.h3, color: colors.slate.dark, marginTop: spacing.xs },
  notice: { ...typography.caption, color: colors.brand.cyanDark, fontFamily: 'Inter_600SemiBold' },
  kpiRow: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
  card: { gap: spacing.xs },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6 },
  title: { flex: 1, fontSize: 13, fontFamily: 'Inter_700Bold', color: colors.slate.dark },
  meta: { fontSize: 11, color: colors.slate.muted },
});
