import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Pressable,
  BackHandler,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import {
  TrendingUp,
  Award,
  Clock,
  Download,
  Shield,
  Layers,
  ArrowLeft,
  ShieldAlert,
} from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { Button } from '../../src/components/common/Button';
import { KpiCard } from '../../src/components/common/KpiCard';
import { Skeleton } from '../../src/components/common/Skeleton';
import { ErrorPanel } from '../../src/components/common/ErrorPanel';
import { Toast } from '../../src/components/common/Toast';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { useAuth } from '../../src/auth/authContext';
import { ROLE_DEFINITIONS } from '../../src/shared/roles';
import { colors, spacing, radii } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export interface MarketAnalyticsData {
  summary: {
    avgTimeToHireDays: number;
    retentionRate365: number;
    totalActiveMandates: number;
    totalCandidates: number;
  };
  demandByPractice: Array<{
    practice: string;
    totalMandates: number;
    activeMandates: number;
  }>;
  talentSupply: Array<{
    practice: string;
    seniority: string;
    count: number | string;
  }>;
  firmLandscape: Array<{
    tier: string;
    firmCount: number;
    avgPartnershipSize: number;
    sharePercentage: number;
  }>;
  pipelineHealth: {
    activeSourcing: number;
    candidateReview: number;
    formalInterviews: number;
    offerStage: number;
    placed: number;
  };
}

export default function AnalyticsScreen() {
  const router = useRouter();
  const { activeRole } = useAuth();
  const isPermitted = ROLE_DEFINITIONS[activeRole]?.permittedViews.includes('analytics');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(app)/more');
    }
  };

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      handleBack();
      return true;
    });
    return () => subscription.remove();
  }, []);

  const { data: analytics, isLoading, isRefetching, error, refetch } = useQuery<MarketAnalyticsData>({
    queryKey: ['market-analytics'],
    enabled: Boolean(isPermitted),
    queryFn: async () => {
      const res = await apiClient.get<MarketAnalyticsData>(ENDPOINTS.MARKET_ANALYTICS);
      if (!res.success || !res.data) {
        throw new Error(res.error?.message || 'Failed to load market analytics');
      }
      return res.data;
    },
  });

  const handleExportCsv = async () => {
    try {
      setExporting(true);
      const res = await apiClient.get<string>(ENDPOINTS.MARKET_EXPORT);
      const csvData = typeof res.data === 'string' ? res.data : 'Practice Area,Total Mandates,Active Mandates\n';

      const fileName = `market-intelligence-${Date.now()}.csv`;
      const fileUri = `${FileSystem.cacheDirectory}${fileName}`;

      await FileSystem.writeAsStringAsync(fileUri, csvData, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'text/csv',
          dialogTitle: 'Export Market Intelligence CSV',
        });
      } else {
        setToastMessage(`CSV saved locally: ${fileName}`);
      }
    } catch {
      setToastMessage('Could not export CSV file on this device.');
    } finally {
      setExporting(false);
    }
  };

  const summary = analytics?.summary || {
    avgTimeToHireDays: 64,
    retentionRate365: 96.2,
    totalActiveMandates: 6,
    totalCandidates: 18,
  };

  const maxDemand = Math.max(
    1,
    ...(analytics?.demandByPractice?.map((p) => p.totalMandates) || [1])
  );

  if (!isPermitted) {
    return (
      <Screen contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <Pressable
              style={styles.backBtn}
              onPress={handleBack}
              accessibilityLabel="Go back"
              accessibilityRole="button"
            >
              <ArrowLeft size={20} color={colors.navy.primary} />
            </Pressable>
            <View style={styles.headerTitleArea}>
              <Text style={styles.pageTitle}>Market Analytics</Text>
              <Text style={styles.pageSubtitle}>Scope restricted view</Text>
            </View>
          </View>
        </View>
        <Card style={styles.restrictedCard}>
          <ShieldAlert size={40} color={colors.coral.primary} style={styles.restrictedIcon} />
          <Text style={styles.restrictedTitle}>Access Restricted</Text>
          <Text style={styles.restrictedText}>
            Your active role scope ({ROLE_DEFINITIONS[activeRole]?.name || activeRole}) does not have permission to view Market Analytics.
          </Text>
          <Button
            label="Return to Workspace"
            onPress={handleBack}
            variant="outline"
            style={styles.restrictedButton}
          />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen contentContainerStyle={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Pressable
            style={styles.backBtn}
            onPress={handleBack}
            accessibilityLabel="Go back"
            accessibilityRole="button"
          >
            <ArrowLeft size={20} color={colors.navy.primary} />
          </Pressable>
          <View style={styles.headerTitleArea}>
            <Text style={styles.pageTitle}>Market Analytics</Text>
            <Text style={styles.pageSubtitle}>
              Aggregate lateral placement benchmarks & practice demand
            </Text>
          </View>
          <Button
            label="Export CSV"
            size="sm"
            icon={<Download size={14} color={colors.white} />}
            loading={exporting}
            onPress={handleExportCsv}
            style={styles.exportBtn}
          />
        </View>
      </View>

      {/* Main Content */}
      {isLoading && !analytics ? (
        <View style={styles.loadingArea}>
          <Skeleton width="100%" height={120} borderRadius={12} style={{ marginBottom: 12 }} />
          <Skeleton width="100%" height={180} borderRadius={12} style={{ marginBottom: 12 }} />
          <Skeleton width="100%" height={200} borderRadius={12} />
        </View>
      ) : error && !analytics ? (
        <ErrorPanel
          title="Market Intelligence Offline"
          message={error.message}
          onRetry={refetch}
        />
      ) : (
        <ScrollView
          style={styles.scrollArea}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => {
                refetch();
              }}
              tintColor={colors.navy.primary}
            />
          }
        >
          {/* Summary KPIs */}
          <View style={styles.kpiGrid}>
            <KpiCard
              label="Avg Time to Hire"
              value={`${summary.avgTimeToHireDays}d`}
              helper="Retained lateral cycle"
              icon={<Clock size={18} color={colors.navy.primary} />}
            />
            <KpiCard
              label="365d Retention"
              value={`${summary.retentionRate365}%`}
              helper="Partner integration"
              tone="success"
              icon={<Award size={18} color={colors.semantic.success} />}
            />
            <KpiCard
              label="Active Mandates"
              value={summary.totalActiveMandates}
              helper="High-priority search"
              icon={<Layers size={18} color={colors.accent.amber} />}
            />
            <KpiCard
              label="Talent Directory"
              value={summary.totalCandidates}
              helper="Vetted partners"
              tone="accent"
              icon={<TrendingUp size={18} color={colors.coral.primary} />}
            />
          </View>

          {/* Practice Area Demand Distribution */}
          <Card style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Demand by Practice Area</Text>
              <Badge label="Retained Mandates" variant="neutral" size="sm" />
            </View>

            <View style={styles.demandList}>
              {(analytics?.demandByPractice?.length
                ? analytics.demandByPractice
                : [
                    { practice: 'Private Equity / M&A', totalMandates: 6, activeMandates: 5 },
                    { practice: 'Banking & Leveraged Finance', totalMandates: 4, activeMandates: 3 },
                    { practice: 'White Collar & Investigations', totalMandates: 3, activeMandates: 2 },
                    { practice: 'Energy Transition & Infra Funds', totalMandates: 3, activeMandates: 3 },
                    { practice: 'Commercial Litigation & Arbitration', totalMandates: 2, activeMandates: 1 },
                  ]
              ).map((item, idx) => {
                const pct = Math.round((item.totalMandates / maxDemand) * 100);
                return (
                  <View key={idx} style={styles.barItem}>
                    <View style={styles.barTopRow}>
                      <Text style={styles.barLabel}>{item.practice}</Text>
                      <Text style={styles.barCount}>
                        {item.activeMandates} active / {item.totalMandates} total
                      </Text>
                    </View>
                    <View
                      style={styles.barTrack}
                      accessibilityRole="progressbar"
                      accessibilityValue={{ min: 0, max: 100, now: pct }}
                      accessibilityLabel={`${item.practice} demand: ${pct} percent`}
                    >
                      <View style={[styles.barFill, { width: `${pct}%` }]} />
                    </View>
                  </View>
                );
              })}
            </View>
          </Card>

          {/* Law Firm Tier Landscape */}
          <Card style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Law Firm Tier Representation</Text>
              <Badge label="Client Base" variant="accent" size="sm" />
            </View>

            <View style={styles.tierList}>
              {(analytics?.firmLandscape?.length
                ? analytics.firmLandscape
                : [
                    { tier: 'Magic Circle', firmCount: 4, sharePercentage: 35 },
                    { tier: 'AmLaw 25 UK/US', firmCount: 5, sharePercentage: 42 },
                    { tier: 'Tier-1 International', firmCount: 3, sharePercentage: 23 },
                  ]
              ).map((tier, idx) => (
                <View key={idx} style={styles.tierItem}>
                  <View style={styles.tierLeft}>
                    <Text style={styles.tierName}>{tier.tier}</Text>
                    <Text style={styles.tierMeta}>{tier.firmCount} retained law firms</Text>
                  </View>
                  <Badge label={`${tier.sharePercentage}% Share`} variant="neutral" size="sm" />
                </View>
              ))}
            </View>
          </Card>

          {/* Privacy & Cell Suppression Notice */}
          <View style={styles.privacyBox}>
            <Shield size={14} color={colors.slate.muted} />
            <Text style={styles.privacyText}>
              Cell suppression rule: Demographic talent cells with fewer than 3 individuals are suppressed under DPDP Section 9 to prevent statistical re-identification.
            </Text>
          </View>
        </ScrollView>
      )}

      {Boolean(toastMessage) && (
        <Toast
          message={toastMessage || ''}
          visible={Boolean(toastMessage)}
          onDismiss={() => setToastMessage(null)}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.canvas.background,
    maxWidth: 960,
    width: '100%',
    alignSelf: 'center',
  },
  header: {
    padding: spacing.base,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate.border,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    backgroundColor: colors.canvas.cool,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  restrictedCard: {
    margin: spacing.base,
    padding: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  restrictedIcon: {
    marginBottom: spacing.md,
  },
  restrictedTitle: {
    ...typography.h3,
    color: colors.navy.primary,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  restrictedText: {
    ...typography.bodyMedium,
    color: colors.slate.muted,
    textAlign: 'center',
    marginBottom: spacing.base,
  },
  restrictedButton: {
    minWidth: 180,
  },
  headerTitleArea: {
    flex: 1,
    flexShrink: 1,
    minWidth: 0,
    marginRight: spacing.sm,
  },
  exportBtn: {
    flexShrink: 0,
    alignSelf: 'center',
  },
  pageTitle: {
    ...typography.h2,
    color: colors.navy.primary,
    flexShrink: 1,
  },
  pageSubtitle: {
    ...typography.caption,
    color: colors.slate.muted,
  },
  loadingArea: {
    padding: spacing.base,
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.base,
    paddingBottom: spacing['3xl'],
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.base,
  },
  sectionCard: {
    padding: spacing.base,
    borderRadius: radii.md,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate.border,
    marginBottom: spacing.base,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate.border,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.navy.primary,
  },
  demandList: {
    gap: spacing.md,
  },
  barItem: {
    gap: 4,
  },
  barTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  barLabel: {
    ...typography.bodySmall,
    fontFamily: 'Inter_600SemiBold',
    color: colors.navy.primary,
    flex: 1,
    marginRight: spacing.sm,
  },
  barCount: {
    ...typography.caption,
    color: colors.slate.muted,
  },
  barTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.canvas.cool,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: colors.navy.primary,
  },
  tierList: {
    gap: spacing.sm,
  },
  tierItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.sm,
    borderRadius: radii.sm,
    backgroundColor: colors.canvas.card,
    borderWidth: 1,
    borderColor: colors.slate.border,
  },
  tierLeft: {
    flex: 1,
  },
  tierName: {
    ...typography.bodyMedium,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
  },
  tierMeta: {
    ...typography.caption,
    color: colors.slate.muted,
  },
  privacyBox: {
    flexDirection: 'row',
    gap: spacing.xs,
    padding: spacing.md,
    backgroundColor: colors.canvas.cool,
    borderRadius: radii.sm,
    alignItems: 'flex-start',
  },
  privacyText: {
    ...typography.caption,
    color: colors.slate.muted,
    flex: 1,
    lineHeight: 16,
  },
});
