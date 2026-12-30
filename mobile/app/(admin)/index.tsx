import React from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import {
  Briefcase,
  Building2,
  ClipboardList,
  Receipt,
  Star,
  Users,
} from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { KpiCard } from '../../src/components/common/KpiCard';
import { BrandLogo } from '../../src/components/common/BrandLogo';
import { ErrorPanel } from '../../src/components/common/ErrorPanel';
import { Skeleton } from '../../src/components/common/Skeleton';
import { useAuth } from '../../src/auth/authContext';
import { isAdminRole } from '../../src/auth/roleRouting';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { AdminOverview } from '../../src/api/marketplaceTypes';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function AdminOverviewScreen() {
  const router = useRouter();
  const { user, actualRole } = useAuth();
  const isAuthorizedAdmin = isAdminRole(user?.role || actualRole);

  const {
    data: overview,
    isLoading,
    isError,
    error,
    isRefetching,
    refetch,
  } = useQuery<AdminOverview | null>({
    queryKey: ['admin-dashboard', user?.id, user?.role],
    enabled: Boolean(user?.id && isAuthorizedAdmin),
    queryFn: async () => {
      const res = await apiClient<AdminOverview>(ENDPOINTS.MP_ADMIN_OVERVIEW);
      if (!res.success) {
        const err = new Error(res.error?.message || 'Unable to load admin overview.') as Error & {
          status?: number;
          code?: string;
        };
        err.code = res.error?.code;
        err.status = (res.error as { status?: number } | undefined)?.status;
        throw err;
      }
      return res.data ?? null;
    },
  });

  const typedError = error as (Error & { status?: number; code?: string }) | null;
  const isForbiddenError =
    !isAuthorizedAdmin ||
    typedError?.status === 403 ||
    typedError?.code === 'FORBIDDEN' ||
    /forbidden|permission|admin/i.test(typedError?.message || '');
  const isUnauthorizedError =
    typedError?.status === 401 || typedError?.code === 'UNAUTHORIZED';

  const formatMoney = (val?: number) =>
    typeof val === 'number' ? `₹${val.toLocaleString('en-IN')}` : '—';

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <View>
          <BrandLogo height={26} />
          <Text style={styles.portalLabel}>ADMIN PANEL</Text>
        </View>
        {user?.role && (
          <Badge label={user.role.replace(/_/g, ' ')} tone="neutral" size="sm" />
        )}
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />
        }
      >
        <View>
          <Text style={styles.title}>Platform Overview</Text>
          <Text style={styles.subtitle}>Welcome, {user?.fullName || 'Administrator'}</Text>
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
          </View>
        ) : isForbiddenError ? (
          <ErrorPanel
            title="Access Denied"
            message="Administrator privileges are required to view Platform Overview."
          />
        ) : isUnauthorizedError ? (
          <ErrorPanel
            title="Session Expired"
            message="Please sign in again to access the Admin Panel."
          />
        ) : isError ? (
          <ErrorPanel
            title="Unable to load platform overview"
            message={typedError?.message || 'Please check your connection and pull down to retry.'}
            onRetry={() => void refetch()}
          />
        ) : (
          <>
            <View style={styles.kpiRow}>
              <View style={styles.flex}>
                <KpiCard label="Total Users" value={String(overview?.totalUsers ?? '—')} />
              </View>
              <View style={styles.flex}>
                <KpiCard label="Customers" value={String(overview?.totalCustomers ?? '—')} />
              </View>
            </View>
            <View style={styles.kpiRow}>
              <View style={styles.flex}>
                <KpiCard label="Providers" value={String(overview?.totalProviders ?? '—')} />
              </View>
              <View style={styles.flex}>
                <KpiCard label="Verified Providers" value={String(overview?.verifiedProviders ?? '—')} />
              </View>
            </View>
            <View style={styles.kpiRow}>
              <View style={styles.flex}>
                <KpiCard label="Pending Verify" value={String(overview?.pendingProviders ?? '—')} />
              </View>
              <View style={styles.flex}>
                <KpiCard label="Services" value={String(overview?.totalServices ?? '—')} />
              </View>
            </View>
            <View style={styles.kpiRow}>
              <View style={styles.flex}>
                <KpiCard label="Total Bookings" value={String(overview?.totalBookings ?? '—')} />
              </View>
              <View style={styles.flex}>
                <KpiCard label="Completed" value={String(overview?.completedBookings ?? '—')} />
              </View>
            </View>
            <View style={styles.kpiRow}>
              <View style={styles.flex}>
                <KpiCard label="Total Invoiced" value={formatMoney(overview?.totalInvoiced)} />
              </View>
              <View style={styles.flex}>
                <KpiCard label="Collected" value={formatMoney(overview?.totalCollected)} />
              </View>
            </View>

            <View style={styles.quickGrid}>
              {[
                { label: 'Approvals', icon: ClipboardList, href: '/(admin)/approvals' },
                { label: 'Providers', icon: Building2, href: '/(admin)/providers' },
                { label: 'Users', icon: Users, href: '/(admin)/users' },
                { label: 'Roles', icon: Users, href: '/(admin)/roles' },
                { label: 'Services', icon: Briefcase, href: '/(admin)/services' },
                { label: 'Bookings', icon: ClipboardList, href: '/(admin)/bookings' },
                { label: 'Invoices', icon: Receipt, href: '/(admin)/invoices' },
                { label: 'Payments', icon: Receipt, href: '/(admin)/payments' },
                { label: 'Subscriptions', icon: Receipt, href: '/(admin)/subscriptions' },
                { label: 'Pricing Plans', icon: Receipt, href: '/(admin)/pricing' },
                { label: 'Reviews', icon: Star, href: '/(admin)/reviews' },
                { label: 'Jobs', icon: Briefcase, href: '/(admin)/jobs' },
                { label: 'Consultants', icon: Users, href: '/(admin)/consultants' },
                { label: 'Inquiries', icon: ClipboardList, href: '/(admin)/inquiries' },
                { label: 'Requests', icon: ClipboardList, href: '/(admin)/requests' },
                { label: 'Reports', icon: Star, href: '/(admin)/reports' },
                { label: 'Compliance', icon: Building2, href: '/(admin)/compliance' },
                { label: 'CMS', icon: Briefcase, href: '/(admin)/cms' },
                { label: 'Audit Logs', icon: ClipboardList, href: '/(admin)/logs' },
                { label: 'Notifications', icon: Star, href: '/(admin)/notifications' },
                { label: 'Platform Settings', icon: Building2, href: '/(admin)/settings' },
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
          </>
        )}
      </ScrollView>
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
  portalLabel: {
    fontSize: 10,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 1,
    color: colors.brand.cyanDark,
    marginTop: 2,
  },
  scroll: { padding: spacing.base, gap: spacing.md, paddingBottom: spacing['3xl'] },
  title: { ...typography.h2, color: colors.navy.primary },
  subtitle: { ...typography.bodySmall, color: colors.slate.muted },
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
});
