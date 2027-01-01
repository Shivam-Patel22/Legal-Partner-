import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Pressable,
  Switch,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import {
  Bell,
  Briefcase,
  Building2,
  ClipboardList,
  CreditCard,
  Lock,
  Menu,
  MessageSquare,
  Receipt,
  Settings2,
  Sparkles,
  Star,
} from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { Button } from '../../src/components/common/Button';
import { KpiCard } from '../../src/components/common/KpiCard';
import { BrandLogo } from '../../src/components/common/BrandLogo';
import { PortalNavDrawer } from '../../src/components/navigation/PortalNavDrawer';
import { PROVIDER_NAV_ITEMS } from '../../src/components/navigation/portalNavConfig';
import { EmptyState } from '../../src/components/common/EmptyState';
import { ErrorPanel } from '../../src/components/common/ErrorPanel';
import { Skeleton } from '../../src/components/common/Skeleton';
import { NativePerformanceChart } from '../../src/components/dashboards/NativePerformanceChart';
import { useAuth } from '../../src/auth/authContext';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import {
  BookingRecord,
  CompanySummary,
  DashboardConfigData,
  InvoiceRecord,
  NotificationRecord,
  PaymentRecord,
  PracticeAnalyticsData,
  ProviderSubscriptionEntitlements,
  ServiceListing,
  TeamWorkloadRow,
} from '../../src/api/marketplaceTypes';
import { getPlanDisplayName } from '../../src/utils/subscriptionHelpers';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

const DEFAULT_WIDGETS = [
  'overview',
  'tasks',
  'appointments',
  'followUps',
  'analytics',
  'teamWorkload',
];

const WIDGET_LABELS: Record<string, string> = {
  overview: 'Overview KPIs',
  tasks: 'Tasks & Deadlines',
  appointments: 'Appointments',
  followUps: 'Follow-ups',
  analytics: 'Advanced Analytics',
  teamWorkload: 'Team Workload',
};

interface ProviderDashboardPayload {
  company: CompanySummary | null;
  services: ServiceListing[];
  bookings: BookingRecord[];
  invoices: InvoiceRecord[];
  payments: PaymentRecord[];
  unreadNotifications: number;
  subscription: ProviderSubscriptionEntitlements | null;
  analytics: PracticeAnalyticsData | null;
  workload: TeamWorkloadRow[];
  dashboardConfig: DashboardConfigData;
}

export default function ProviderOverviewScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [configOpen, setConfigOpen] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [configNotice, setConfigNotice] = useState<string | null>(null);
  const [localVisible, setLocalVisible] = useState<string[] | null>(null);

  const { data, isLoading, isError, isRefetching, refetch } = useQuery<ProviderDashboardPayload>({
    queryKey: ['provider-dashboard', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const [compRes, svcRes, bkRes, invRes, notifRes, entRes] = await Promise.allSettled([
        apiClient<CompanySummary | null>(ENDPOINTS.COMPANIES_ME),
        apiClient<ServiceListing[]>(ENDPOINTS.SERVICES_MY),
        apiClient<BookingRecord[]>(ENDPOINTS.BOOKINGS_COMPANY),
        apiClient<{ items: InvoiceRecord[]; payments: PaymentRecord[] }>(ENDPOINTS.INVOICES_COMPANY),
        apiClient<{ items: NotificationRecord[]; unreadCount: number }>(ENDPOINTS.NOTIFICATIONS),
        apiClient<{ subscription: ProviderSubscriptionEntitlements }>(ENDPOINTS.PRACTICE_ENTITLEMENTS),
      ]);

      const company =
        compRes.status === 'fulfilled' && compRes.value.success && compRes.value.data
          ? compRes.value.data
          : null;
      const services =
        svcRes.status === 'fulfilled' && svcRes.value.success && Array.isArray(svcRes.value.data)
          ? svcRes.value.data
          : [];
      const bookings =
        bkRes.status === 'fulfilled' && bkRes.value.success && Array.isArray(bkRes.value.data)
          ? bkRes.value.data
          : [];
      const invoices =
        invRes.status === 'fulfilled' && invRes.value.success && Array.isArray(invRes.value.data?.items)
          ? invRes.value.data.items
          : [];
      const payments =
        invRes.status === 'fulfilled' && invRes.value.success && Array.isArray(invRes.value.data?.payments)
          ? invRes.value.data.payments
          : [];
      const unreadNotifications =
        notifRes.status === 'fulfilled' && notifRes.value.success && notifRes.value.data
          ? notifRes.value.data.unreadCount || 0
          : 0;
      const subscription =
        entRes.status === 'fulfilled' && entRes.value.success && entRes.value.data?.subscription
          ? entRes.value.data.subscription
          : null;

      const features = Array.isArray(subscription?.enabledFeatures)
        ? subscription.enabledFeatures
        : [];

      let analytics: PracticeAnalyticsData | null = null;
      let workload: TeamWorkloadRow[] = [];
      let dashboardConfig: DashboardConfigData = {
        visibleWidgets: [...DEFAULT_WIDGETS],
        widgetOrder: [...DEFAULT_WIDGETS],
      };

      const gatedCalls: Array<Promise<void>> = [];
      if (features.includes('advancedAnalytics')) {
        gatedCalls.push(
          apiClient<PracticeAnalyticsData>(ENDPOINTS.PRACTICE_ANALYTICS).then((res) => {
            if (res.success && res.data) analytics = res.data;
          })
        );
      }
      if (features.includes('teamWorkload')) {
        gatedCalls.push(
          apiClient<TeamWorkloadRow[]>(ENDPOINTS.PRACTICE_TEAM_WORKLOAD).then((res) => {
            if (res.success && Array.isArray(res.data)) workload = res.data;
          })
        );
      }
      if (features.includes('customDashboard')) {
        gatedCalls.push(
          apiClient<DashboardConfigData>(ENDPOINTS.PRACTICE_DASHBOARD_CONFIG).then((res) => {
            if (res.success && res.data) {
              dashboardConfig = {
                visibleWidgets:
                  Array.isArray(res.data.visibleWidgets) && res.data.visibleWidgets.length > 0
                    ? res.data.visibleWidgets
                    : [...DEFAULT_WIDGETS],
                widgetOrder:
                  Array.isArray(res.data.widgetOrder) && res.data.widgetOrder.length > 0
                    ? res.data.widgetOrder
                    : [...DEFAULT_WIDGETS],
              };
            }
          })
        );
      }
      if (gatedCalls.length > 0) {
        await Promise.allSettled(gatedCalls);
      }

      return {
        company,
        services,
        bookings,
        invoices,
        payments,
        unreadNotifications,
        subscription,
        analytics,
        workload,
        dashboardConfig,
      };
    },
  });

  const company = data?.company ?? null;
  const services = data?.services ?? [];
  const bookings = data?.bookings ?? [];
  const invoices = data?.invoices ?? [];
  const payments = data?.payments ?? [];
  const unreadNotifications = data?.unreadNotifications ?? 0;
  const subscription = data?.subscription ?? null;
  const analytics = data?.analytics ?? null;
  const workload = data?.workload ?? [];
  const savedConfig = data?.dashboardConfig ?? {
    visibleWidgets: [...DEFAULT_WIDGETS],
    widgetOrder: [...DEFAULT_WIDGETS],
  };

  const hasFeature = (key: string) => Boolean(subscription?.enabledFeatures?.includes(key));
  const visibleWidgets = localVisible ?? savedConfig.visibleWidgets;
  const showWidget = (key: string) =>
    !hasFeature('customDashboard') || visibleWidgets.includes(key);

  const publishedCount = services.filter((s) => s.status === 'ACTIVE').length;
  const pending = bookings.filter((b) => ['PENDING', 'UNDER_REVIEW'].includes(b.status)).length;
  const active = bookings.filter((b) => ['ACCEPTED', 'IN_PROGRESS'].includes(b.status)).length;
  const completed = bookings.filter((b) => b.status === 'COMPLETED').length;

  const workloadTotals = workload.reduce(
    (acc, row) => ({
      members: acc.members + 1,
      total: acc.total + (row.total || 0),
      completed: acc.completed + (row.completed || 0),
      pending: acc.pending + (row.pending || 0),
    }),
    { members: 0, total: 0, completed: 0, pending: 0 }
  );

  const handleSaveConfig = async () => {
    if (savingConfig) return;
    setSavingConfig(true);
    setConfigNotice(null);
    try {
      const res = await apiClient<DashboardConfigData>(ENDPOINTS.PRACTICE_DASHBOARD_CONFIG, {
        method: 'PUT',
        body: JSON.stringify({
          visibleWidgets,
          widgetOrder: savedConfig.widgetOrder,
        }),
      });
      if (res.success) {
        setConfigNotice('Dashboard preferences saved.');
        setLocalVisible(null);
        await refetch();
      } else {
        setConfigNotice(res.error?.message || 'Unable to save dashboard preferences.');
      }
    } finally {
      setSavingConfig(false);
    }
  };

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Pressable
          onPress={() => setDrawerOpen(true)}
          style={styles.brandTrigger}
          accessibilityRole="button"
          accessibilityLabel="Open Provider Console menu"
          hitSlop={6}
        >
          <Menu size={20} color={colors.editorial.inverse} />
          <View>
            <BrandLogo height={24} />
            <Text style={styles.portalLabel}>PROVIDER CONSOLE</Text>
          </View>
        </Pressable>
        <Pressable
          onPress={() => router.push('/(provider)/notifications' as never)}
          style={styles.bellBtn}
          accessibilityRole="button"
          accessibilityLabel="Notifications"
        >
          <Bell size={20} color={colors.navy.primary} />
          {unreadNotifications > 0 && (
            <View style={styles.bellBadge}>
              <Text style={styles.bellBadgeText}>
                {unreadNotifications > 9 ? '9+' : unreadNotifications}
              </Text>
            </View>
          )}
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />
        }
      >
        <View style={styles.titleBlock}>
          <Text style={styles.title}>{company?.name || 'Provider Dashboard'}</Text>
          <View style={styles.badgeRow}>
            {subscription && (
              <Badge
                label={`${getPlanDisplayName(subscription.planKey || subscription.rawPlanKey, subscription.planName)} Plan`}
                tone={subscription.isActive ? 'success' : 'warning'}
                size="sm"
              />
            )}
            {subscription?.status &&
              subscription.status !== 'ACTIVE' &&
              subscription.status !== 'NONE' && (
                <Badge label={subscription.status} tone="warning" size="sm" />
              )}
            {subscription?.source === 'ADMIN_GRANT' && (
              <Badge label="Admin Granted" tone="neutral" size="sm" />
            )}
            {company?.verificationStatus && (
              <Badge
                label={company.verificationStatus}
                tone={company.verificationStatus === 'VERIFIED' ? 'success' : 'warning'}
                size="sm"
              />
            )}
          </View>
          {subscription?.endDate && (
            <Text style={styles.expiryText}>
              Valid until {new Date(subscription.endDate).toLocaleDateString()}
            </Text>
          )}
        </View>

        {isLoading ? (
          <View style={styles.skeletonWrap}>
            <View style={styles.kpiRow}>
              <View style={styles.flex}><Skeleton height={84} /></View>
              <View style={styles.flex}><Skeleton height={84} /></View>
            </View>
            <View style={styles.kpiRow}>
              <View style={styles.flex}><Skeleton height={84} /></View>
              <View style={styles.flex}><Skeleton height={84} /></View>
            </View>
            <Skeleton height={160} />
          </View>
        ) : isError ? (
          <ErrorPanel
            title="Unable to load provider dashboard"
            message="Please check your connection and pull down to retry."
            onRetry={() => void refetch()}
          />
        ) : (
          <>
            {showWidget('overview') && (
              <>
                <View style={styles.kpiRow}>
                  <View style={styles.flex}>
                    <KpiCard label="Published Services" value={String(publishedCount)} />
                  </View>
                  <View style={styles.flex}>
                    <KpiCard label="Pending Bookings" value={String(pending)} />
                  </View>
                </View>
                <View style={styles.kpiRow}>
                  <View style={styles.flex}>
                    <KpiCard label="Active Bookings" value={String(active)} />
                  </View>
                  <View style={styles.flex}>
                    <KpiCard label="Completed" value={String(completed)} />
                  </View>
                </View>
              </>
            )}

            <View style={styles.quickGrid}>
              {[
                { label: 'My Services', icon: Briefcase, href: '/(provider)/services' },
                { label: 'Bookings', icon: ClipboardList, href: '/(provider)/bookings' },
                { label: 'Company', icon: Building2, href: '/(provider)/company' },
                { label: 'Invoices', icon: Receipt, href: '/(provider)/invoices' },
                { label: 'Messages', icon: MessageSquare, href: '/(provider)/messages' },
                { label: 'Reviews', icon: Star, href: '/(provider)/reviews' },
                { label: 'My Subscription', icon: CreditCard, href: '/(provider)/subscription' },
                { label: 'Plans & Pricing', icon: Receipt, href: '/(provider)/pricing' },
                { label: 'Practice Suite', icon: Sparkles, href: '/(provider)/practice' },
                { label: 'Jobs & Hiring', icon: Briefcase, href: '/(provider)/jobs' },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <Card
                    key={item.href}
                    onPress={() => router.push(item.href as never)}
                    style={styles.quickCard}
                  >
                    <Icon size={20} color={colors.brand.cyanDark} />
                    <Text style={styles.quickLabel}>{item.label}</Text>
                  </Card>
                );
              })}
            </View>

            {/* Enterprise Custom Dashboard Configuration */}
            {hasFeature('customDashboard') && (
              <Card style={styles.card}>
                <View style={styles.rowBetween}>
                  <View style={styles.rowGap}>
                    <Settings2 size={16} color={colors.brand.cyanDark} />
                    <Text style={styles.cardTitle}>Custom Dashboard</Text>
                    <Badge label="ENTERPRISE" tone="success" size="sm" />
                  </View>
                  <Pressable onPress={() => setConfigOpen((p) => !p)} accessibilityRole="button">
                    <Text style={styles.linkText}>{configOpen ? 'Hide' : 'Customize'}</Text>
                  </Pressable>
                </View>
                {configOpen && (
                  <View style={styles.configBody}>
                    {savedConfig.widgetOrder.map((key) => (
                      <View key={key} style={styles.toggleRow}>
                        <Text style={styles.body}>{WIDGET_LABELS[key] || key}</Text>
                        <Switch
                          value={visibleWidgets.includes(key)}
                          onValueChange={(checked) => {
                            setLocalVisible((prev) => {
                              const current = prev ?? savedConfig.visibleWidgets;
                              if (checked) return Array.from(new Set([...current, key]));
                              if (current.length <= 1) return current;
                              return current.filter((k) => k !== key);
                            });
                          }}
                        />
                      </View>
                    ))}
                    <Button
                      label="Save Configuration"
                      loading={savingConfig}
                      onPress={handleSaveConfig}
                    />
                    {Boolean(configNotice) && (
                      <Text style={styles.noticeText}>{configNotice}</Text>
                    )}
                  </View>
                )}
              </Card>
            )}

            {/* Advanced Analytics (Professional+) */}
            {hasFeature('advancedAnalytics') ? (
              showWidget('analytics') && (
                <>
                  <NativePerformanceChart
                    bookings={bookings}
                    payments={payments}
                    invoices={invoices}
                  />
                  {analytics && (
                    <Card style={styles.card}>
                      <View style={styles.rowBetween}>
                        <Text style={styles.cardTitle}>Practice Analytics</Text>
                        <Badge label="ADVANCED" tone="success" size="sm" />
                      </View>
                      <View style={styles.analyticsRow}>
                        <Text style={styles.body}>Total Follow-ups</Text>
                        <Text style={styles.analyticsVal}>{analytics.followUpsCount}</Text>
                      </View>
                      {analytics.tasksByStatus.map((row) => (
                        <View key={row._id || 'UNKNOWN'} style={styles.analyticsRow}>
                          <Text style={styles.body}>
                            Task Status: {(row._id || 'Unknown').replace(/_/g, ' ')}
                          </Text>
                          <Text style={styles.analyticsVal}>{row.count}</Text>
                        </View>
                      ))}
                    </Card>
                  )}
                </>
              )
            ) : subscription ? (
              <Card style={styles.lockedCard}>
                <View style={styles.rowGap}>
                  <Lock size={16} color={colors.slate.muted} />
                  <Text style={styles.cardTitle}>Advanced Dashboard Analytics</Text>
                </View>
                <Text style={styles.body}>
                  Performance trends, task breakdowns, and follow-up analytics are available on the Professional plan and above.
                </Text>
              </Card>
            ) : null}

            {/* Team Workload (Business/Firm & Enterprise) */}
            {hasFeature('teamWorkload') && showWidget('teamWorkload') && (
              <Card style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle}>Team Workload Overview</Text>
                  <Badge label="BUSINESS" tone="warning" size="sm" />
                </View>
                <View style={styles.kpiRow}>
                  <View style={styles.flex}>
                    <KpiCard label="Assignees" value={String(workloadTotals.members)} />
                  </View>
                  <View style={styles.flex}>
                    <KpiCard label="Total Tasks" value={String(workloadTotals.total)} />
                  </View>
                </View>
                <View style={styles.kpiRow}>
                  <View style={styles.flex}>
                    <KpiCard label="Completed" value={String(workloadTotals.completed)} />
                  </View>
                  <View style={styles.flex}>
                    <KpiCard label="Pending" value={String(workloadTotals.pending)} />
                  </View>
                </View>
              </Card>
            )}

            <Card style={styles.card}>
              <Text style={styles.cardTitle}>Company Summary</Text>
              <Text style={styles.body}>
                {company?.description ||
                  company?.introduction ||
                  'Complete your company profile in the Company tab to start receiving bookings.'}
              </Text>
            </Card>

            <Card style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.cardTitle}>Recent Service Requests</Text>
                {bookings.length > 0 && (
                  <Pressable
                    onPress={() => router.push('/(provider)/bookings' as never)}
                    accessibilityRole="button"
                  >
                    <Text style={styles.linkText}>Manage All</Text>
                  </Pressable>
                )}
              </View>
              {bookings.length === 0 ? (
                <EmptyState
                  title="No bookings yet"
                  description="New customer bookings will appear here."
                />
              ) : (
                bookings.slice(0, 4).map((bk) => (
                  <View key={bk._id} style={styles.listRow}>
                    <View style={styles.listRowMain}>
                      <Text style={styles.listTitle} numberOfLines={1}>
                        {bk.serviceId?.title || 'Legal Service'}
                      </Text>
                      <Text style={styles.listMeta}>
                        {bk.bookingCode} · {bk.customerId?.fullName || 'Customer'}
                      </Text>
                    </View>
                    <Badge
                      label={bk.status.replace(/_/g, ' ')}
                      tone={bk.status === 'COMPLETED' ? 'success' : 'neutral'}
                      size="sm"
                    />
                  </View>
                ))
              )}
            </Card>
          </>
        )}
      </ScrollView>
      <PortalNavDrawer
        visible={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        portalLabel="PROVIDER CONSOLE"
        items={PROVIDER_NAV_ITEMS}
        activeId="overview"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm + 2,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.brand.cardBorder,
  },
  brandTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  portalLabel: {
    fontSize: 10,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 1,
    color: colors.brand.cyanDark,
    marginTop: 2,
  },
  bellBtn: { padding: 6, position: 'relative' },
  bellBadge: {
    position: 'absolute',
    top: 2,
    right: 2,
    backgroundColor: colors.brand.cyan,
    borderRadius: 9,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  bellBadgeText: { fontSize: 9, fontFamily: 'Inter_700Bold', color: colors.white },
  scroll: { padding: spacing.base, gap: spacing.md, paddingBottom: spacing['3xl'] },
  titleBlock: { gap: spacing.xs },
  title: { ...typography.h2, color: colors.navy.primary },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  expiryText: { ...typography.caption, color: colors.slate.muted },
  skeletonWrap: { gap: spacing.sm },
  kpiRow: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  quickCard: {
    width: '48.2%',
    gap: spacing.xs,
    alignItems: 'flex-start',
    borderColor: colors.brand.cardBorder,
    backgroundColor: colors.brand.cardBg,
    borderRadius: radii.xl,
  },
  quickLabel: { ...typography.bodySmall, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
  card: {
    gap: spacing.sm,
    borderColor: colors.brand.cardBorder,
    backgroundColor: colors.brand.cardBg,
    borderRadius: radii.xl,
  },
  lockedCard: {
    gap: spacing.xs,
    borderColor: colors.slate.border,
    backgroundColor: colors.canvas.cool,
    borderRadius: radii.xl,
  },
  cardTitle: { ...typography.bodyMedium, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
  body: { ...typography.bodySmall, color: colors.slate.body, lineHeight: 20 },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  linkText: { ...typography.caption, fontFamily: 'Inter_700Bold', color: colors.brand.cyanDark },
  configBody: { gap: spacing.xs, paddingTop: spacing.xs },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  noticeText: { ...typography.caption, color: colors.semantic.successText, fontFamily: 'Inter_600SemiBold' },
  analyticsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
    borderTopWidth: 1,
    borderTopColor: colors.slate.border,
  },
  analyticsVal: { ...typography.bodySmall, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingVertical: spacing.xs + 2,
    borderTopWidth: 1,
    borderTopColor: colors.slate.border,
  },
  listRowMain: { flex: 1, minWidth: 0 },
  listTitle: { ...typography.bodySmall, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
  listMeta: { ...typography.caption, color: colors.slate.muted },
});
