import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Pressable,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  CreditCard,
  Download,
  FileText,
  Lock,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { Button } from '../../src/components/common/Button';
import { EmptyState } from '../../src/components/common/EmptyState';
import { ErrorPanel } from '../../src/components/common/ErrorPanel';
import { Skeleton } from '../../src/components/common/Skeleton';
import { useAuth } from '../../src/auth/authContext';
import { useProviderEntitlements } from '../../src/hooks/useProviderEntitlements';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { SubscriptionTransaction, UserSubscriptionMe } from '../../src/api/marketplaceTypes';
import { downloadAuthenticatedFile } from '../../src/utils/fileDownload';
import {
  formatShortDate,
  getPlanDisplayName,
  getRemainingDaysLabel,
  getRequiredPlanLabel,
  getSubscriptionSourceLabel,
  getSubscriptionStatusInfo,
} from '../../src/utils/subscriptionHelpers';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

interface SuiteModuleItem {
  key: string;
  label: string;
  description: string;
  featureKey: string;
  routeTab: string;
}

const SUITE_MODULES: SuiteModuleItem[] = [
  { key: 'tasks', label: 'Tasks & Deadlines', description: 'Personal and assigned legal tasks.', featureKey: 'basicTaskManagement', routeTab: 'tasks' },
  { key: 'appointments', label: 'Appointments', description: 'Client schedules and meetings.', featureKey: 'appointmentManagement', routeTab: 'appointments' },
  { key: 'calendar', label: 'Calendar View', description: 'Combined tasks and appointments.', featureKey: 'calendar', routeTab: 'calendar' },
  { key: 'followUps', label: 'Follow-ups & Reminders', description: 'Client follow-ups & deadline checks.', featureKey: 'followUpManagement', routeTab: 'follow-ups' },
  { key: 'templates', label: 'Document Templates', description: 'Fill and download legal PDF drafts.', featureKey: 'documentTemplates', routeTab: 'templates' },
  { key: 'billingDocs', label: 'Invoice & Quotation Generator', description: 'Generate numbered PDF billing docs.', featureKey: 'invoiceGenerator', routeTab: 'billing' },
  { key: 'reports', label: 'PDF & CSV Reports', description: 'Export task and appointment reports.', featureKey: 'reportExport', routeTab: 'reports' },
  { key: 'team', label: 'Team Workload & Audit Logs', description: 'Workload distribution and activity log.', featureKey: 'teamWorkload', routeTab: 'team' },
  { key: 'enterprise', label: 'Departments & Custom Roles', description: 'Organisation structure and roles.', featureKey: 'departmentManagement', routeTab: 'enterprise' },
];

export default function ProviderSubscriptionScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const {
    subscription,
    catalog,
    hasFeature,
    isLoading: entLoading,
    isError: entError,
    isRefetching: entRefetching,
    refetch: refetchEnt,
  } = useProviderEntitlements();

  const [notice, setNotice] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const subMeQuery = useQuery<UserSubscriptionMe | null>({
    queryKey: ['provider-subscription-me', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const res = await apiClient<UserSubscriptionMe | null>(ENDPOINTS.PAYMENTS_SUBSCRIPTION_ME);
      return res.success ? res.data ?? null : null;
    },
  });

  const historyQuery = useQuery<SubscriptionTransaction[]>({
    queryKey: ['provider-payment-history', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const res = await apiClient<SubscriptionTransaction[]>(ENDPOINTS.PAYMENTS_HISTORY);
      return res.success && Array.isArray(res.data) ? res.data : [];
    },
  });

  const handleRefresh = async () => {
    setNotice(null);
    await Promise.all([refetchEnt(), subMeQuery.refetch(), historyQuery.refetch()]);
  };

  const handleDownloadInvoice = async (tx: SubscriptionTransaction) => {
    if (downloadingId) return;
    setDownloadingId(tx.transactionId);
    setNotice(null);
    try {
      const result = await downloadAuthenticatedFile({
        path: ENDPOINTS.PAYMENTS_INVOICE_PDF(tx.transactionId),
        filename: `${tx.invoiceNumber || tx.transactionId}.pdf`,
        mimeType: 'application/pdf',
        dialogTitle: 'Subscription Invoice PDF',
        forbiddenMessage: 'You are not authorized to download this invoice.',
      });
      if (!result.ok) {
        setNotice(result.error);
      }
    } finally {
      setDownloadingId(null);
    }
  };

  const statusInfo = getSubscriptionStatusInfo(subscription);
  const planDisplay = getPlanDisplayName(subscription?.planKey || subscription?.rawPlanKey, subscription?.planName);
  const sourceLabel = getSubscriptionSourceLabel(subscription?.source || subMeQuery.data?.source);
  const billingCycle = subMeQuery.data?.billingCycle
    ? subMeQuery.data.billingCycle.charAt(0).toUpperCase() + subMeQuery.data.billingCycle.slice(1)
    : '—';
  const limits = subscription?.limits || {};
  const isAdminGrant = (subscription?.source || subMeQuery.data?.source) === 'ADMIN_GRANT';
  const transactions = historyQuery.data ?? [];
  const refreshing = entRefetching || subMeQuery.isRefetching || historyQuery.isRefetching;

  const badgeTone =
    statusInfo.tone === 'success'
      ? 'success'
      : statusInfo.tone === 'danger'
        ? 'error'
        : statusInfo.tone === 'warning'
          ? 'warning'
          : 'neutral';

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void handleRefresh()}
            tintColor={colors.brand.cyanDark}
          />
        }
      >
        <View style={styles.headerRow}>
          <Pressable
            onPress={() => router.back()}
            style={styles.backBtn}
            accessibilityLabel="Go back"
          >
            <ArrowLeft size={20} color={colors.slate.dark} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>My Subscription</Text>
            <Text style={styles.subtitle}>Plan details, limits, payment history & Practice Suite.</Text>
          </View>
        </View>

        {notice ? (
          <Card style={styles.noticeCard}>
            <Text style={styles.noticeText}>{notice}</Text>
          </Card>
        ) : null}

        {entLoading ? (
          <View style={{ gap: spacing.sm }}>
            <Skeleton height={140} />
            <Skeleton height={110} />
          </View>
        ) : entError ? (
          <ErrorPanel
            title="Could not load subscription"
            message="Please pull down to retry loading your plan entitlements."
            onRetry={handleRefresh}
          />
        ) : (
          <>
            {/* Active Plan Summary */}
            <Card style={styles.planCard}>
              <View style={styles.planTopRow}>
                <View style={styles.planIconWrap}>
                  <CreditCard size={20} color={colors.brand.cyanDark} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.eyebrow}>CURRENT SUBSCRIPTION</Text>
                  <Text style={styles.planName}>{planDisplay} Plan</Text>
                </View>
                <Badge label={statusInfo.label} tone={badgeTone} />
              </View>

              <View style={styles.metaRow}>
                <Badge label={sourceLabel} tone={isAdminGrant ? 'info' : 'neutral'} />
                {billingCycle !== '—' ? (
                  <Badge label={`${billingCycle} Billing`} tone="neutral" />
                ) : null}
              </View>

              <View style={styles.detailsGrid}>
                <View style={styles.detailCell}>
                  <Text style={styles.detailLabel}>Start Date</Text>
                  <Text style={styles.detailValue}>
                    {formatShortDate(subscription?.startDate || subMeQuery.data?.startDate)}
                  </Text>
                </View>
                <View style={styles.detailCell}>
                  <Text style={styles.detailLabel}>Expiry Date</Text>
                  <Text style={styles.detailValue}>
                    {formatShortDate(subscription?.endDate || subMeQuery.data?.endDate)}
                  </Text>
                </View>
                <View style={styles.detailCell}>
                  <Text style={styles.detailLabel}>Remaining</Text>
                  <Text style={styles.detailValue}>
                    {getRemainingDaysLabel(subscription?.endDate || subMeQuery.data?.endDate)}
                  </Text>
                </View>
              </View>

              {isAdminGrant ? (
                <View style={styles.adminGrantBox}>
                  <ShieldCheck size={16} color={colors.brand.cyanDark} />
                  <Text style={styles.adminGrantText}>
                    Active access granted by platform administrator. No payment transaction is required.
                  </Text>
                </View>
              ) : null}

              {subMeQuery.data?.grantNotes ? (
                <Text style={styles.notesText}>Note: {subMeQuery.data.grantNotes}</Text>
              ) : null}

              <View style={styles.limitsRow}>
                <View style={styles.limitPill}>
                  <Text style={styles.limitNum}>
                    {limits.maxActiveJobs === null || limits.maxActiveJobs === undefined
                      ? 'Custom'
                      : limits.maxActiveJobs}
                  </Text>
                  <Text style={styles.limitLabel}>Active Jobs</Text>
                </View>
                <View style={styles.limitPill}>
                  <Text style={styles.limitNum}>
                    {limits.maxTeamMembers === null || limits.maxTeamMembers === undefined
                      ? 'Custom'
                      : limits.maxTeamMembers}
                  </Text>
                  <Text style={styles.limitLabel}>Team Members</Text>
                </View>
                <View style={styles.limitPill}>
                  <Text style={styles.limitNum}>
                    {limits.maxDepartments === null || limits.maxDepartments === undefined
                      ? 'Custom'
                      : limits.maxDepartments}
                  </Text>
                  <Text style={styles.limitLabel}>Departments</Text>
                </View>
              </View>

              <Button
                label="View Plans & Pricing"
                variant="secondary"
                onPress={() => router.push('/(provider)/pricing' as never)}
              />
              <Text style={styles.phaseHint}>
                In-app digital subscription checkout is gated pending app store billing compliance.
              </Text>
            </Card>

            {/* Practice Management Suite Launcher */}
            <Card style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <Sparkles size={18} color={colors.brand.cyanDark} />
                <Text style={styles.sectionTitle}>Practice Management Suite</Text>
              </View>
              <Text style={styles.sectionSubtitle}>
                Modules unlocked by your active {planDisplay} plan entitlements.
              </Text>

              <View style={styles.moduleList}>
                {SUITE_MODULES.map((mod) => {
                  const unlocked = hasFeature(mod.featureKey);
                  const reqPlan = getRequiredPlanLabel(mod.featureKey);
                  return (
                    <Pressable
                      key={mod.key}
                      style={[styles.moduleRow, !unlocked && styles.moduleRowLocked]}
                      onPress={() => {
                        if (!unlocked) {
                          setNotice(`${mod.label} requires the ${reqPlan} plan or higher.`);
                          return;
                        }
                        router.push(`/(provider)/practice?tab=${mod.routeTab}` as never);
                      }}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={styles.moduleLabel}>{mod.label}</Text>
                        <Text style={styles.moduleDesc}>{mod.description}</Text>
                      </View>
                      {unlocked ? (
                        <Badge label="OPEN" tone="success" />
                      ) : (
                        <View style={styles.lockPill}>
                          <Lock size={12} color={colors.slate.muted} />
                          <Text style={styles.lockText}>{reqPlan}</Text>
                        </View>
                      )}
                    </Pressable>
                  );
                })}
              </View>

              <Button
                label="Open Practice Suite"
                variant="secondary"
                onPress={() => router.push('/(provider)/practice')}
              />
            </Card>

            {/* Enabled Features Breakdown */}
            <Card style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <CheckCircle2 size={18} color={colors.brand.cyanDark} />
                <Text style={styles.sectionTitle}>Included Plan Features</Text>
              </View>
              <Text style={styles.sectionSubtitle}>
                {subscription?.enabledFeatures?.length || 0} active entitlement keys resolved from the server.
              </Text>
              <View style={styles.featureList}>
                {(catalog.length > 0 ? catalog : []).map((item) => {
                  const enabled = hasFeature(item.key);
                  return (
                    <View key={item.key} style={styles.featureItem}>
                      {enabled ? (
                        <CheckCircle2 size={15} color={colors.semantic.success} />
                      ) : (
                        <Lock size={15} color={colors.slate.muted} />
                      )}
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.featureLabel, !enabled && styles.featureDisabled]}>
                          {item.label}
                        </Text>
                        {!enabled ? (
                          <Text style={styles.featureReq}>
                            Requires {getRequiredPlanLabel(item.key)} plan
                          </Text>
                        ) : null}
                      </View>
                    </View>
                  );
                })}
              </View>
            </Card>

            {/* Subscription & Payment History */}
            <Card style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <Calendar size={18} color={colors.brand.cyanDark} />
                <Text style={styles.sectionTitle}>Subscription & Payment History</Text>
              </View>

              {historyQuery.isLoading ? (
                <Skeleton height={80} />
              ) : transactions.length === 0 ? (
                <EmptyState
                  title={
                    isAdminGrant
                      ? 'No payment transactions (Admin Granted)'
                      : 'No subscription payments yet'
                  }
                  description={
                    isAdminGrant
                      ? 'Your active plan was granted by a platform administrator and does not require a payment record.'
                      : 'Verified subscription payments and downloadable PDF invoices will appear here.'
                  }
                />
              ) : (
                <View style={styles.txList}>
                  {transactions.map((tx) => {
                    const isSuccess = tx.status === 'SUCCESS';
                    return (
                      <View key={tx.transactionId} style={styles.txCard}>
                        <View style={styles.txTopRow}>
                          <Text style={styles.txPlan}>
                            {getPlanDisplayName(tx.planKey, tx.planName)}
                          </Text>
                          <Badge
                            label={tx.status}
                            tone={
                              isSuccess
                                ? 'success'
                                : tx.status === 'PENDING' || tx.status === 'CREATED'
                                  ? 'warning'
                                  : 'error'
                            }
                          />
                        </View>
                        <Text style={styles.txAmount}>
                          {tx.currency} {Number(tx.amount || 0).toLocaleString('en-IN')}
                          {tx.billingCycle ? ` · ${tx.billingCycle}` : ''}
                        </Text>
                        <Text style={styles.txMeta}>
                          Ref: {tx.transactionId} · {formatShortDate(tx.paidAt || tx.createdAt)}
                        </Text>
                        {isSuccess ? (
                          <Pressable
                            style={styles.downloadBtn}
                            onPress={() => handleDownloadInvoice(tx)}
                            disabled={downloadingId === tx.transactionId}
                          >
                            <Download size={14} color={colors.brand.cyanDark} />
                            <Text style={styles.downloadText}>
                              {downloadingId === tx.transactionId
                                ? 'Preparing PDF...'
                                : 'Download Invoice PDF'}
                            </Text>
                          </Pressable>
                        ) : null}
                      </View>
                    );
                  })}
                </View>
              )}
            </Card>

            {/* Quick links */}
            <View style={styles.quickRow}>
              <Pressable
                style={styles.quickCard}
                onPress={() => router.push('/(provider)/jobs')}
              >
                <Users size={18} color={colors.brand.cyanDark} />
                <Text style={styles.quickLabel}>Jobs & Hiring</Text>
              </Pressable>
              <Pressable
                style={styles.quickCard}
                onPress={() => router.push('/(provider)/invoices')}
              >
                <FileText size={18} color={colors.brand.cyanDark} />
                <Text style={styles.quickLabel}>Client Invoices</Text>
              </Pressable>
            </View>
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing['2xl'] },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.brand.cardBorder,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { ...typography.h2, color: colors.slate.dark },
  subtitle: { ...typography.caption, color: colors.slate.muted },
  noticeCard: { backgroundColor: colors.brand.cardBg, borderColor: colors.brand.cyan },
  noticeText: { ...typography.caption, color: colors.brand.cyanDark, fontFamily: 'Inter_600SemiBold' },
  planCard: { gap: spacing.sm },
  planTopRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  planIconWrap: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    backgroundColor: colors.brand.cardBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyebrow: { fontSize: 10, fontFamily: 'Inter_700Bold', letterSpacing: 0.7, color: colors.slate.muted },
  planName: { ...typography.h3, color: colors.slate.dark },
  metaRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  detailsGrid: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  detailCell: {
    flex: 1,
    backgroundColor: colors.brand.cardBg,
    borderRadius: radii.md,
    padding: spacing.sm,
  },
  detailLabel: { fontSize: 11, color: colors.slate.muted, marginBottom: 2 },
  detailValue: { fontSize: 12, fontFamily: 'Inter_600SemiBold', color: colors.slate.dark },
  adminGrantBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.brand.cardBg,
    borderRadius: radii.md,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.brand.cardBorder,
  },
  adminGrantText: { flex: 1, fontSize: 12, color: colors.brand.cyanDark, fontFamily: 'Inter_500Medium' },
  notesText: { ...typography.caption, color: colors.slate.muted },
  limitsRow: { flexDirection: 'row', gap: spacing.sm },
  limitPill: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.brand.cardBorder,
    borderRadius: radii.md,
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  limitNum: { fontSize: 16, fontFamily: 'Inter_700Bold', color: colors.slate.dark },
  limitLabel: { fontSize: 11, color: colors.slate.muted },
  phaseHint: { fontSize: 11, color: colors.slate.muted, fontStyle: 'italic' },
  sectionCard: { gap: spacing.sm },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  sectionTitle: { ...typography.h3, color: colors.slate.dark },
  sectionSubtitle: { ...typography.caption, color: colors.slate.muted },
  moduleList: { gap: spacing.xs },
  moduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.brand.cardBorder,
    borderRadius: radii.md,
    padding: spacing.sm,
    backgroundColor: colors.white,
  },
  moduleRowLocked: { opacity: 0.72, backgroundColor: colors.brand.cardBg },
  moduleLabel: { fontSize: 13, fontFamily: 'Inter_600SemiBold', color: colors.slate.dark },
  moduleDesc: { fontSize: 11, color: colors.slate.muted, marginTop: 1 },
  lockPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.xs,
    paddingVertical: 4,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.brand.cardBorder,
    backgroundColor: colors.white,
  },
  lockText: { fontSize: 10, fontFamily: 'Inter_600SemiBold', color: colors.slate.muted },
  featureList: { gap: spacing.xs },
  featureItem: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs },
  featureLabel: { fontSize: 12, color: colors.slate.dark, fontFamily: 'Inter_500Medium' },
  featureDisabled: { color: colors.slate.muted },
  featureReq: { fontSize: 10, color: colors.slate.muted },
  txList: { gap: spacing.sm },
  txCard: {
    borderWidth: 1,
    borderColor: colors.brand.cardBorder,
    borderRadius: radii.md,
    padding: spacing.sm,
    gap: 4,
  },
  txTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  txPlan: { fontSize: 13, fontFamily: 'Inter_700Bold', color: colors.slate.dark },
  txAmount: { fontSize: 13, fontFamily: 'Inter_600SemiBold', color: colors.brand.cyanDark },
  txMeta: { fontSize: 11, color: colors.slate.muted },
  downloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: spacing.xs,
    alignSelf: 'flex-start',
    paddingVertical: 4,
  },
  downloadText: { fontSize: 12, fontFamily: 'Inter_600SemiBold', color: colors.brand.cyanDark },
  quickRow: { flexDirection: 'row', gap: spacing.sm },
  quickCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.brand.cardBorder,
    backgroundColor: colors.white,
  },
  quickLabel: { fontSize: 13, fontFamily: 'Inter_600SemiBold', color: colors.slate.dark },
});
