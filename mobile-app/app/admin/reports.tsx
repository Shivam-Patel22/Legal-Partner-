import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { AdminModuleMenuButton } from '@/components/admin/AdminModuleMenu';
import { PrimaryButton } from '@/components/common/Buttons';
import { EmptyState, ErrorMessage, FeatureCard, LoadingIndicator } from '@/components/common/Feedback';
import { apiClient, extractList } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { colors, radii, spacing, typography } from '@/theme';

export default function AdminReportsScreen() {
  const queryClient = useQueryClient();
  const [generating, setGenerating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const analyticsQuery = useQuery({
    queryKey: ['admin-platform-analytics'],
    queryFn: () => apiClient<Record<string, unknown>>(ENDPOINTS.PLATFORM_ANALYTICS_OVERVIEW),
  });

  const reportsQuery = useQuery({
    queryKey: ['admin-moderation-reports'],
    queryFn: () => apiClient<unknown>(ENDPOINTS.MP_ADMIN_REPORTS),
  });

  const reports = extractList<Record<string, unknown>>(reportsQuery.data?.data);

  const generateDaily = async () => {
    setGenerating(true);
    setNotice(null);
    try {
      const res = await apiClient(ENDPOINTS.PLATFORM_ANALYTICS_DAILY_GEN, { method: 'POST' });
      if (res.success) {
        setNotice('Daily acquisition report generated.');
        await queryClient.invalidateQueries({ queryKey: ['admin-platform-analytics'] });
      }
    } finally {
      setGenerating(false);
    }
  };

  return (
    <ScreenContainer edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Reports & Analytics" showBack rightAction={<AdminModuleMenuButton />} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <PrimaryButton label="Generate Daily Report" onPress={generateDaily} loading={generating} />
        {notice ? <Text style={styles.notice}>{notice}</Text> : null}

        {analyticsQuery.isLoading ? (
          <LoadingIndicator label="Loading analytics..." />
        ) : analyticsQuery.data?.success && analyticsQuery.data.data ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Platform Analytics Summary</Text>
            <Text style={styles.jsonText}>{JSON.stringify(analyticsQuery.data.data, null, 2).slice(0, 600)}</Text>
          </View>
        ) : null}

        <Text style={styles.sectionTitle}>Moderation & Incident Reports</Text>
        {reportsQuery.isLoading ? (
          <LoadingIndicator label="Loading reports..." />
        ) : reportsQuery.data && !reportsQuery.data.success ? (
          <ErrorMessage message={reportsQuery.data.error?.message || 'Failed to load reports.'} onRetry={() => reportsQuery.refetch()} />
        ) : reports.length === 0 ? (
          <EmptyState title="No open reports" description="Moderation reports appear here." />
        ) : (
          reports.map((r, idx) => (
            <FeatureCard
              key={String(r._id || idx)}
              title={String(r.reason || r.type || 'Report')}
              subtitle={String(r.details || r.description || '')}
              meta={`Status: ${String(r.status || 'OPEN')}`}
            />
          ))
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  notice: { ...typography.bodySm, color: colors.success, marginTop: spacing.sm },
  card: { backgroundColor: colors.card, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.lg, marginTop: spacing.md, marginBottom: spacing.lg },
  sectionTitle: { ...typography.h3, color: colors.text, marginTop: spacing.md, marginBottom: spacing.sm },
  jsonText: { ...typography.caption, color: colors.textSecondary },
});
