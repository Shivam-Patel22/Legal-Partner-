import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { AdminModuleMenuButton } from '@/components/admin/AdminModuleMenu';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { formatCurrency } from '@/components/admin/dataFormatters';
import { normalizeStatus } from '@/components/admin/statusUtils';
import { PrimaryButton } from '@/components/common/Buttons';
import { EmptyState, ErrorMessage, FeatureCard, LoadingIndicator } from '@/components/common/Feedback';
import { apiClient, extractList } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { colors, radii, spacing, typography } from '@/theme';

type DatePreset = 'today' | '7d' | '30d' | '90d';

interface AnalyticsOverview {
  overview?: {
    totalVisitors?: number;
    totalRegistrations?: number;
    totalCustomers?: number;
    totalServiceProviders?: number;
    totalConversions?: number;
    totalRevenue?: number;
    websiteUptimePercent?: number;
    criticalErrorsCount?: number;
  };
  traffic?: {
    pageViews?: number;
    avgEngagementSeconds?: number;
    sources?: Record<string, number>;
    devices?: Record<string, number>;
  };
  registrations?: {
    newCustomers?: number;
    newServiceProviders?: number;
    completionRatePercent?: number;
    funnel?: Array<{ step: string; count: number }>;
  };
  conversions?: {
    pricingViews?: number;
    buyNowClicks?: number;
    paymentInitiated?: number;
    successfulPayments?: number;
    failedPayments?: number;
    totalBookings?: number;
    paymentSuccessRatePercent?: number;
  };
  monitoring?: {
    uptimePercent?: number;
    avgResponseMs?: number;
    criticalErrorsCount?: number;
    backendErrorsCount?: number;
    frontendErrorsCount?: number;
  };
}

function BarRow({ label, value, max }: { label: string; value: number; max: number }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <View style={styles.barWrap}>
      <View style={styles.barLabelRow}>
        <Text style={styles.barLabel} numberOfLines={1}>
          {label}
        </Text>
        <Text style={styles.barValue}>{value.toLocaleString('en-IN')}</Text>
      </View>
      <View style={styles.barTrack}>
        <View style={[styles.barFill, { width: `${pct}%` }]} />
      </View>
    </View>
  );
}

export default function AdminReportsScreen() {
  const queryClient = useQueryClient();
  const [preset, setPreset] = useState<DatePreset>('7d');
  const [generating, setGenerating] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const analyticsQuery = useQuery({
    queryKey: ['admin-platform-analytics', preset],
    queryFn: () =>
      apiClient<AnalyticsOverview>(`${ENDPOINTS.PLATFORM_ANALYTICS_OVERVIEW}?preset=${preset}`),
  });

  const reportsQuery = useQuery({
    queryKey: ['admin-moderation-reports'],
    queryFn: () => apiClient<unknown>(ENDPOINTS.MP_ADMIN_REPORTS),
  });

  const analytics = analyticsQuery.data?.data;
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

  const funnel = analytics?.registrations?.funnel || [];
  const funnelMax = funnel.reduce((m, f) => Math.max(m, f.count), 0);
  const sources = Object.entries(analytics?.traffic?.sources || {});
  const sourceMax = sources.reduce((m, [, v]) => Math.max(m, v), 0);
  const devices = Object.entries(analytics?.traffic?.devices || {});
  const deviceMax = devices.reduce((m, [, v]) => Math.max(m, v), 0);

  return (
    <ScreenContainer edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Reports & Analytics" showBack rightAction={<AdminModuleMenuButton />} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <PrimaryButton label="Generate Daily Report" onPress={generateDaily} loading={generating} />
        {notice ? <Text style={styles.notice}>{notice}</Text> : null}

        <View style={styles.presetRow}>
          {(['today', '7d', '30d', '90d'] as const).map((p) => {
            const active = preset === p;
            return (
              <Pressable
                key={p}
                onPress={() => setPreset(p)}
                style={[styles.presetChip, active && styles.presetChipActive]}
              >
                <Text style={[styles.presetText, active && styles.presetTextActive]}>
                  {p.toUpperCase()}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {analyticsQuery.isLoading ? (
          <LoadingIndicator label="Loading analytics..." />
        ) : analyticsQuery.data && !analyticsQuery.data.success ? (
          <ErrorMessage
            message={analyticsQuery.data.error?.message || 'Failed to load analytics.'}
            onRetry={() => analyticsQuery.refetch()}
          />
        ) : analytics ? (
          <>
            <Text style={styles.sectionTitle}>Platform Overview</Text>
            <View style={styles.kpiGrid}>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>VISITORS</Text>
                <Text style={styles.kpiVal}>
                  {(analytics.overview?.totalVisitors ?? 0).toLocaleString('en-IN')}
                </Text>
                <Text style={styles.kpiSub}>
                  {(analytics.traffic?.pageViews ?? 0).toLocaleString('en-IN')} page views
                </Text>
              </View>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>REVENUE</Text>
                <Text style={styles.kpiVal}>
                  {formatCurrency(analytics.overview?.totalRevenue ?? 0, 'INR')}
                </Text>
                <Text style={styles.kpiSub}>
                  {analytics.conversions?.successfulPayments ?? 0} paid
                </Text>
              </View>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>REGISTRATIONS</Text>
                <Text style={styles.kpiVal}>
                  {(analytics.overview?.totalRegistrations ?? 0).toLocaleString('en-IN')}
                </Text>
                <Text style={styles.kpiSub}>
                  +{analytics.registrations?.newCustomers ?? 0} clients • +
                  {analytics.registrations?.newServiceProviders ?? 0} providers
                </Text>
              </View>
              <View style={styles.kpiCard}>
                <Text style={styles.kpiLabel}>CONVERSIONS</Text>
                <Text style={styles.kpiVal}>
                  {(analytics.overview?.totalConversions ?? 0).toLocaleString('en-IN')}
                </Text>
                <Text style={styles.kpiSub}>
                  {analytics.conversions?.totalBookings ?? 0} bookings
                </Text>
              </View>
            </View>

            {funnel.length > 0 ? (
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle}>Registration Funnel</Text>
                  <StatusBadge
                    label={`${analytics.registrations?.completionRatePercent ?? 0}% RATE`}
                    tone="info"
                  />
                </View>
                {funnel.map((step) => (
                  <BarRow key={step.step} label={step.step} value={step.count} max={funnelMax} />
                ))}
              </View>
            ) : null}

            {sources.length > 0 ? (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Traffic Sources</Text>
                {sources.map(([src, count]) => (
                  <BarRow key={src} label={src} value={count} max={sourceMax} />
                ))}
              </View>
            ) : null}

            {devices.length > 0 ? (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Device Breakdown</Text>
                {devices.map(([dev, count]) => (
                  <BarRow key={dev} label={dev} value={count} max={deviceMax} />
                ))}
              </View>
            ) : null}

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Payments & System Health</Text>
              <Text style={styles.metricLine}>
                Payment Success Rate: {analytics.conversions?.paymentSuccessRatePercent ?? 0}% (
                {analytics.conversions?.successfulPayments ?? 0} ok /{' '}
                {analytics.conversions?.failedPayments ?? 0} failed)
              </Text>
              <Text style={styles.metricLine}>
                Pricing Views: {analytics.conversions?.pricingViews ?? 0} • Buy Clicks:{' '}
                {analytics.conversions?.buyNowClicks ?? 0}
              </Text>
              <Text style={styles.metricLine}>
                Uptime: {analytics.monitoring?.uptimePercent ?? 100}% • Avg Response:{' '}
                {analytics.monitoring?.avgResponseMs ?? 0} ms
              </Text>
              <Text style={styles.metricLine}>
                Active Errors: Critical {analytics.monitoring?.criticalErrorsCount ?? 0} • Backend{' '}
                {analytics.monitoring?.backendErrorsCount ?? 0} • Frontend{' '}
                {analytics.monitoring?.frontendErrorsCount ?? 0}
              </Text>
            </View>
          </>
        ) : null}

        <Text style={styles.sectionTitle}>Moderation & Incident Reports</Text>
        {reportsQuery.isLoading ? (
          <LoadingIndicator label="Loading reports..." />
        ) : reportsQuery.data && !reportsQuery.data.success ? (
          <ErrorMessage
            message={reportsQuery.data.error?.message || 'Failed to load reports.'}
            onRetry={() => reportsQuery.refetch()}
          />
        ) : reports.length === 0 ? (
          <EmptyState title="No open reports" description="Moderation reports appear here." />
        ) : (
          reports.map((r, idx) => (
            <FeatureCard
              key={String(r._id || idx)}
              title={String(r.reason || r.type || 'Report')}
              subtitle={String(r.details || r.description || '')}
              meta={`Status: ${normalizeStatus(String(r.status || 'OPEN'))}`}
            />
          ))
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  notice: { ...typography.bodySm, color: colors.success, marginTop: spacing.sm, fontWeight: '600' },
  presetRow: { flexDirection: 'row', gap: spacing.xs, marginTop: spacing.md },
  presetChip: {
    flex: 1,
    minHeight: 36,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  presetText: { fontSize: 11, fontWeight: '700', color: colors.textSecondary },
  presetTextActive: { color: colors.onPrimary },
  sectionTitle: { ...typography.h3, color: colors.text, marginTop: spacing.lg, marginBottom: spacing.sm },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  kpiCard: {
    width: '48.5%',
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  kpiLabel: { fontSize: 10, fontWeight: '700', color: colors.textMuted, letterSpacing: 0.6 },
  kpiVal: { fontSize: 20, fontWeight: '700', color: colors.primary, marginTop: 4 },
  kpiSub: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginTop: spacing.md,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  cardTitle: { ...typography.h3, color: colors.text, marginBottom: spacing.sm },
  barWrap: { marginTop: spacing.sm },
  barLabelRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  barLabel: { ...typography.caption, color: colors.text, flex: 1, paddingRight: spacing.sm },
  barValue: { ...typography.caption, fontWeight: '700', color: colors.primary },
  barTrack: { height: 8, backgroundColor: colors.surface, borderRadius: radii.pill, overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: colors.accentDark, borderRadius: radii.pill },
  metricLine: { ...typography.bodySm, color: colors.textSecondary, marginTop: 4 },
});
