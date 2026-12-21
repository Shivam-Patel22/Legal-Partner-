import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { KpiCard } from '../../src/components/common/KpiCard';
import { BrandLogo } from '../../src/components/common/BrandLogo';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { CompanySummary, ServiceListing, BookingRecord } from '../../src/api/marketplaceTypes';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function ProviderOverviewScreen() {
  const [company, setCompany] = useState<CompanySummary | null>(null);
  const [services, setServices] = useState<ServiceListing[]>([]);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    await Promise.allSettled([
      apiClient<CompanySummary | null>(ENDPOINTS.COMPANIES_ME).then((res) => {
        if (res.success && res.data) setCompany(res.data);
      }),
      apiClient<ServiceListing[]>(ENDPOINTS.SERVICES_MY).then((res) => {
        if (res.success && Array.isArray(res.data)) setServices(res.data);
      }),
      apiClient<BookingRecord[]>(ENDPOINTS.BOOKINGS_COMPANY).then((res) => {
        if (res.success && Array.isArray(res.data)) setBookings(res.data);
      }),
    ]);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const pending = bookings.filter((b) => b.status === 'PENDING').length;
  const active = bookings.filter((b) => ['ACCEPTED', 'IN_PROGRESS'].includes(b.status)).length;
  const completed = bookings.filter((b) => b.status === 'COMPLETED').length;

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <View>
          <BrandLogo height={26} />
          <Text style={styles.portalLabel}>PROVIDER CONSOLE</Text>
        </View>
        {company?.verificationStatus && (
          <Badge
            label={company.verificationStatus}
            tone={company.verificationStatus === 'VERIFIED' ? 'success' : 'warning'}
            size="sm"
          />
        )}
      </View>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await loadData();
              setRefreshing(false);
            }}
          />
        }
      >
        <Text style={styles.title}>{company?.name || 'Provider Dashboard'}</Text>
        <View style={styles.kpiRow}>
          <View style={styles.flex}><KpiCard label="Published Services" value={String(services.length)} /></View>
          <View style={styles.flex}><KpiCard label="Pending Bookings" value={String(pending)} /></View>
        </View>
        <View style={styles.kpiRow}>
          <View style={styles.flex}><KpiCard label="Active Bookings" value={String(active)} /></View>
          <View style={styles.flex}><KpiCard label="Completed" value={String(completed)} /></View>
        </View>
        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Company Summary</Text>
          <Text style={styles.body}>
            {company?.description || company?.introduction || 'Complete your company profile in the Company tab to start receiving bookings.'}
          </Text>
        </Card>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: spacing.base, paddingVertical: spacing.sm + 2, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.brand.cardBorder },
  portalLabel: { fontSize: 10, fontWeight: '700', letterSpacing: 1, color: colors.brand.cyanDark, marginTop: 2 },
  scroll: { padding: spacing.base, gap: spacing.md },
  title: { ...typography.h2, color: colors.navy.primary },
  kpiRow: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
  card: { gap: spacing.xs, borderColor: colors.brand.cardBorder, backgroundColor: colors.brand.cardBg, borderRadius: radii.xl },
  cardTitle: { ...typography.bodyMedium, fontWeight: '700', color: colors.navy.primary },
  body: { ...typography.bodySmall, color: colors.slate.body, lineHeight: 20 },
});
