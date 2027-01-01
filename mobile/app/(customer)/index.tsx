import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import {
  Search,
  MessageSquare,
  Bell,
  Star,
  Briefcase,
  Receipt,
  FileText,
  User,
  Menu,
} from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { KpiCard } from '../../src/components/common/KpiCard';
import { Button } from '../../src/components/common/Button';
import { BrandLogo } from '../../src/components/common/BrandLogo';
import { PortalNavDrawer } from '../../src/components/navigation/PortalNavDrawer';
import { CUSTOMER_NAV_ITEMS } from '../../src/components/navigation/portalNavConfig';
import { EmptyState } from '../../src/components/common/EmptyState';
import { ErrorPanel } from '../../src/components/common/ErrorPanel';
import { Skeleton } from '../../src/components/common/Skeleton';
import { useAuth } from '../../src/auth/authContext';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import {
  BookingRecord,
  ConversationRecord,
  InvoiceRecord,
  NotificationRecord,
} from '../../src/api/marketplaceTypes';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

interface CustomerDashboardPayload {
  bookings: BookingRecord[];
  invoices: InvoiceRecord[];
  unreadNotifications: number;
  unreadMessages: number;
}

export default function CustomerOverviewScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const {
    data,
    isLoading,
    isError,
    isRefetching,
    refetch,
  } = useQuery<CustomerDashboardPayload>({
    queryKey: ['customer-dashboard', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const [bkRes, invRes, notifRes, convRes] = await Promise.allSettled([
        apiClient<BookingRecord[]>(ENDPOINTS.BOOKINGS_MY),
        apiClient<{ items: InvoiceRecord[] }>(`${ENDPOINTS.INVOICES_MY}?limit=50`),
        apiClient<{ items: NotificationRecord[]; unreadCount: number }>(ENDPOINTS.NOTIFICATIONS),
        apiClient<ConversationRecord[]>(ENDPOINTS.CONVERSATIONS),
      ]);

      const bookings =
        bkRes.status === 'fulfilled' && bkRes.value.success && Array.isArray(bkRes.value.data)
          ? bkRes.value.data
          : [];
      const invoices =
        invRes.status === 'fulfilled' && invRes.value.success && Array.isArray(invRes.value.data?.items)
          ? invRes.value.data.items
          : [];
      const unreadNotifications =
        notifRes.status === 'fulfilled' && notifRes.value.success && notifRes.value.data
          ? notifRes.value.data.unreadCount || 0
          : 0;
      const unreadMessages =
        convRes.status === 'fulfilled' && convRes.value.success && Array.isArray(convRes.value.data)
          ? convRes.value.data.reduce((sum, c) => sum + (c.unreadCount || 0), 0)
          : 0;

      return { bookings, invoices, unreadNotifications, unreadMessages };
    },
  });

  const bookings = data?.bookings ?? [];
  const invoices = data?.invoices ?? [];
  const unreadNotifications = data?.unreadNotifications ?? 0;
  const unreadMessages = data?.unreadMessages ?? 0;

  const pendingCount = bookings.filter((b) => ['PENDING', 'UNDER_REVIEW'].includes(b.status)).length;
  const activeCount = bookings.filter((b) => ['ACCEPTED', 'IN_PROGRESS'].includes(b.status)).length;
  const completedCount = bookings.filter((b) => b.status === 'COMPLETED').length;

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Pressable
          onPress={() => setDrawerOpen(true)}
          style={styles.brandTrigger}
          accessibilityRole="button"
          accessibilityLabel="Open Customer Portal menu"
          hitSlop={6}
        >
          <Menu size={20} color={colors.editorial.inverse} />
          <View>
            <BrandLogo height={24} />
            <Text style={styles.portalLabel}>CUSTOMER PORTAL</Text>
          </View>
        </Pressable>
        <Pressable
          onPress={() => router.push('/(customer)/notifications' as never)}
          style={styles.bellBtn}
          accessibilityRole="button"
          accessibilityLabel="Notifications"
        >
          <Bell size={20} color={colors.navy.primary} />
          {unreadNotifications > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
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
        <View>
          <Text style={styles.welcome}>Welcome, {user?.fullName || 'Customer'}</Text>
          <Text style={styles.sub}>Track your bookings, quotations, invoices, and reviews.</Text>
        </View>

        {isLoading ? (
          <View style={styles.skeletonWrap}>
            <View style={styles.kpiRow}>
              <View style={styles.kpiItem}><Skeleton height={84} /></View>
              <View style={styles.kpiItem}><Skeleton height={84} /></View>
            </View>
            <View style={styles.kpiRow}>
              <View style={styles.kpiItem}><Skeleton height={84} /></View>
              <View style={styles.kpiItem}><Skeleton height={84} /></View>
            </View>
            <Skeleton height={120} />
          </View>
        ) : isError ? (
          <ErrorPanel
            title="Unable to load dashboard"
            message="Please check your connection and pull down to retry."
            onRetry={() => void refetch()}
          />
        ) : (
          <>
            <View style={styles.kpiRow}>
              <View style={styles.kpiItem}>
                <KpiCard label="Total Bookings" value={String(bookings.length)} />
              </View>
              <View style={styles.kpiItem}>
                <KpiCard label="Pending" value={String(pendingCount)} />
              </View>
            </View>
            <View style={styles.kpiRow}>
              <View style={styles.kpiItem}>
                <KpiCard label="Active" value={String(activeCount)} />
              </View>
              <View style={styles.kpiItem}>
                <KpiCard label="Completed" value={String(completedCount)} />
              </View>
            </View>
            <View style={styles.kpiRow}>
              <View style={styles.kpiItem}>
                <KpiCard label="Invoices" value={String(invoices.length)} />
              </View>
              <View style={styles.kpiItem}>
                <KpiCard label="Unread Messages" value={String(unreadMessages)} />
              </View>
            </View>

            <Button
              label="Book New Legal Service"
              icon={<Search size={16} color={colors.white} />}
              onPress={() => router.push('/(public)/services' as never)}
            />

            <View style={styles.quickGrid}>
              {[
                { label: 'My Bookings', icon: Briefcase, href: '/(customer)/bookings' },
                { label: 'My Invoices', icon: Receipt, href: '/(customer)/invoices' },
                { label: 'Documents', icon: FileText, href: '/(customer)/documents' },
                { label: 'My Reviews', icon: Star, href: '/(customer)/reviews' },
                { label: 'Messages', icon: MessageSquare, href: '/(customer)/messages' },
                { label: 'Profile', icon: User, href: '/(customer)/profile' },
                { label: 'Browse Jobs', icon: Search, href: '/(public)/jobs' },
                { label: 'My Applications', icon: Briefcase, href: '/(customer)/applications' },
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

            <Card style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Recent Bookings</Text>
                {bookings.length > 0 && (
                  <Pressable
                    onPress={() => router.push('/(customer)/bookings' as never)}
                    accessibilityRole="button"
                  >
                    <Text style={styles.linkText}>View All</Text>
                  </Pressable>
                )}
              </View>
              {bookings.length === 0 ? (
                <EmptyState
                  title="No bookings yet"
                  description="Explore legal services to create your first booking."
                />
              ) : (
                bookings.slice(0, 4).map((bk) => (
                  <View key={bk._id} style={styles.listRow}>
                    <View style={styles.listRowMain}>
                      <Text style={styles.listTitle} numberOfLines={1}>
                        {bk.serviceId?.title || 'Legal Service'}
                      </Text>
                      <Text style={styles.listMeta}>{bk.bookingCode}</Text>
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
        portalLabel="CUSTOMER PORTAL"
        items={CUSTOMER_NAV_ITEMS}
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
  badge: {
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
  badgeText: { fontSize: 9, fontFamily: 'Inter_700Bold', color: colors.white },
  scroll: { padding: spacing.base, gap: spacing.md, paddingBottom: spacing['3xl'] },
  skeletonWrap: { gap: spacing.sm },
  welcome: { ...typography.h2, color: colors.navy.primary },
  sub: { ...typography.bodySmall, color: colors.slate.muted },
  kpiRow: { flexDirection: 'row', gap: spacing.sm },
  kpiItem: { flex: 1 },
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
  sectionCard: {
    gap: spacing.sm,
    borderColor: colors.brand.cardBorder,
    backgroundColor: colors.white,
    borderRadius: radii.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: { ...typography.bodyMedium, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
  linkText: { ...typography.caption, fontFamily: 'Inter_700Bold', color: colors.brand.cyanDark },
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
