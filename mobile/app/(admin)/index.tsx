import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { Screen } from '../../src/components/common/Screen';
import { KpiCard } from '../../src/components/common/KpiCard';
import { BrandLogo } from '../../src/components/common/BrandLogo';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { AdminOverview } from '../../src/api/marketplaceTypes';
import { colors, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function AdminOverviewScreen() {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const res = await apiClient<AdminOverview>(ENDPOINTS.MP_ADMIN_OVERVIEW);
    if (res.success && res.data) setOverview(res.data);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <View>
          <BrandLogo height={26} />
          <Text style={styles.portalLabel}>ADMIN PANEL</Text>
        </View>
      </View>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
          />
        }
      >
        <Text style={styles.title}>Platform Overview</Text>
        <View style={styles.kpiRow}>
          <View style={styles.flex}><KpiCard label="Total Users" value={String(overview?.totalUsers ?? '—')} /></View>
          <View style={styles.flex}><KpiCard label="Providers" value={String(overview?.totalProviders ?? '—')} /></View>
        </View>
        <View style={styles.kpiRow}>
          <View style={styles.flex}><KpiCard label="Services" value={String(overview?.totalServices ?? '—')} /></View>
          <View style={styles.flex}><KpiCard label="Bookings" value={String(overview?.totalBookings ?? '—')} /></View>
        </View>
        <View style={styles.kpiRow}>
          <View style={styles.flex}><KpiCard label="Pending Verify" value={String(overview?.pendingProviders ?? '—')} /></View>
          <View style={styles.flex}><KpiCard label="Completed" value={String(overview?.completedBookings ?? '—')} /></View>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: spacing.base, paddingVertical: spacing.sm + 2, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.brand.cardBorder },
  portalLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 1, color: colors.brand.cyanDark, marginTop: 2 },
  scroll: { padding: spacing.base, gap: spacing.md },
  title: { ...typography.h2, color: colors.navy.primary },
  kpiRow: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
});
