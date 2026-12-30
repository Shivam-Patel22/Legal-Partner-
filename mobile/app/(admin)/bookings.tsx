import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl } from 'react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { EmptyState } from '../../src/components/common/EmptyState';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { BookingRecord } from '../../src/api/marketplaceTypes';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function AdminBookingsScreen() {
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const res = await apiClient<BookingRecord[]>(ENDPOINTS.MP_ADMIN_BOOKINGS);
    if (res.success && Array.isArray(res.data)) setBookings(res.data);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>All Bookings ({bookings.length})</Text>
      </View>
      <FlatList
        data={bookings}
        keyExtractor={(b) => b._id}
        contentContainerStyle={styles.list}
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
        ListEmptyComponent={<EmptyState title="No bookings yet" description="Marketplace bookings appear here." />}
        renderItem={({ item }) => (
          <Card style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.ref}>{item.bookingCode}</Text>
              <Badge label={item.status.replace(/_/g, ' ')} tone={item.status === 'COMPLETED' ? 'success' : 'info'} size="sm" />
            </View>
            <Text style={styles.title}>{item.serviceId?.title || 'Legal Service'}</Text>
            <Text style={styles.meta}>
              {[item.customerId?.fullName, item.companyId?.name].filter(Boolean).join(' → ')}
            </Text>
          </Card>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { padding: spacing.base, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.brand.cardBorder },
  headerTitle: { ...typography.h2, color: colors.navy.primary },
  list: { padding: spacing.base, gap: spacing.sm },
  card: { gap: 4, borderColor: colors.brand.cardBorder, backgroundColor: colors.brand.cardBg, borderRadius: radii.xl },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ref: { ...typography.caption, fontFamily: 'Inter_700Bold', color: colors.slate.muted },
  title: { ...typography.bodyMedium, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
  meta: { ...typography.caption, color: colors.slate.muted },
});
