import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { Search, MessageSquare, Bell, Star, Briefcase, Receipt } from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { KpiCard } from '../../src/components/common/KpiCard';
import { Button } from '../../src/components/common/Button';
import { BrandLogo } from '../../src/components/common/BrandLogo';
import { useAuth } from '../../src/auth/authContext';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { BookingRecord, InvoiceRecord, NotificationRecord } from '../../src/api/marketplaceTypes';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function CustomerOverviewScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    await Promise.allSettled([
      apiClient<BookingRecord[]>(ENDPOINTS.BOOKINGS_MY).then((res) => {
        if (res.success && Array.isArray(res.data)) setBookings(res.data);
      }),
      apiClient<{ items: InvoiceRecord[] }>(`${ENDPOINTS.INVOICES_MY}?limit=50`).then((res) => {
        if (res.success && res.data?.items) setInvoices(res.data.items);
      }),
      apiClient<{ items: NotificationRecord[]; unreadCount: number }>(ENDPOINTS.NOTIFICATIONS).then((res) => {
        if (res.success && res.data) setUnreadCount(res.data.unreadCount || 0);
      }),
    ]);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const completedCount = bookings.filter((b) => b.status === 'COMPLETED').length;
  const activeCount = bookings.filter((b) => !['COMPLETED', 'CANCELLED', 'REJECTED'].includes(b.status)).length;

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <View>
          <BrandLogo height={26} />
          <Text style={styles.portalLabel}>CUSTOMER PORTAL</Text>
        </View>
        <Pressable onPress={() => router.push('/(customer)/notifications' as never)} style={styles.bellBtn}>
          <Bell size={20} color={colors.navy.primary} />
          {unreadCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{unreadCount > 9 ? '9+' : unreadCount}</Text>
            </View>
          )}
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <Text style={styles.welcome}>Welcome, {user?.fullName || 'Customer'}</Text>
        <Text style={styles.sub}>Track your bookings, quotations, invoices, and reviews.</Text>

        <View style={styles.kpiRow}>
          <View style={styles.kpiItem}>
            <KpiCard label="Total Bookings" value={String(bookings.length)} />
          </View>
          <View style={styles.kpiItem}>
            <KpiCard label="Active" value={String(activeCount)} />
          </View>
        </View>
        <View style={styles.kpiRow}>
          <View style={styles.kpiItem}>
            <KpiCard label="Completed" value={String(completedCount)} />
          </View>
          <View style={styles.kpiItem}>
            <KpiCard label="Invoices" value={String(invoices.length)} />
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
            { label: 'My Reviews', icon: Star, href: '/(customer)/reviews' },
            { label: 'Messages', icon: MessageSquare, href: '/(customer)/messages' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.href} onPress={() => router.push(item.href as never)} style={styles.quickCard}>
                <Icon size={20} color={colors.brand.cyanDark} />
                <Text style={styles.quickLabel}>{item.label}</Text>
              </Card>
            );
          })}
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.base, paddingVertical: spacing.sm + 2, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.brand.cardBorder },
  portalLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 1, color: colors.brand.cyanDark, marginTop: 2 },
  bellBtn: { padding: 6, position: 'relative' },
  badge: { position: 'absolute', top: 2, right: 2, backgroundColor: colors.brand.cyan, borderRadius: 9, minWidth: 16, height: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  badgeText: { fontSize: 9, fontWeight: '700', color: colors.white },
  scroll: { padding: spacing.base, gap: spacing.md, paddingBottom: spacing['3xl'] },
  welcome: { ...typography.h2, color: colors.navy.primary },
  sub: { ...typography.bodySmall, color: colors.slate.muted },
  kpiRow: { flexDirection: 'row', gap: spacing.sm },
  kpiItem: { flex: 1 },
  quickGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  quickCard: { width: '48.5%', gap: spacing.xs, alignItems: 'flex-start', borderColor: colors.brand.cardBorder, backgroundColor: colors.brand.cardBg, borderRadius: radii.xl },
  quickLabel: { ...typography.bodySmall, fontWeight: '700', color: colors.navy.primary },
});
