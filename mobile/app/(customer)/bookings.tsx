import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { Button } from '../../src/components/common/Button';
import { EmptyState } from '../../src/components/common/EmptyState';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { BookingRecord } from '../../src/api/marketplaceTypes';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function CustomerBookingsScreen() {
  const router = useRouter();
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadBookings = useCallback(async () => {
    const res = await apiClient<BookingRecord[]>(ENDPOINTS.BOOKINGS_MY);
    if (res.success && Array.isArray(res.data)) setBookings(res.data);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadBookings();
    setRefreshing(false);
  };

  const handleCancel = (bookingId: string) => {
    Alert.alert('Cancel Booking', 'Are you sure you want to cancel this booking?', [
      { text: 'No', style: 'cancel' },
      {
        text: 'Cancel Booking',
        style: 'destructive',
        onPress: async () => {
          await apiClient.patch(ENDPOINTS.BOOKING_STATUS(bookingId), {
            status: 'CANCELLED',
            note: 'Cancelled by customer via mobile app',
          });
          await loadBookings();
        },
      },
    ]);
  };

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Bookings</Text>
      </View>
      <FlatList
        data={bookings}
        keyExtractor={(b) => b._id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          !loading ? (
            <EmptyState
              title="No bookings yet"
              description="Browse legal services to book your first consultation."
              actionLabel="Explore Services"
              onAction={() => router.push('/(public)/services' as never)}
            />
          ) : undefined
        }
        renderItem={({ item }) => (
          <Card style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.ref}>{item.bookingCode}</Text>
              <Badge
                label={item.status.replace(/_/g, ' ')}
                tone={item.status === 'COMPLETED' ? 'success' : item.status === 'CANCELLED' ? 'error' : 'info'}
                size="sm"
              />
            </View>
            <Text style={styles.title}>{item.serviceId?.title || 'Legal Service'}</Text>
            {item.companyId?.name && <Text style={styles.meta}>Provider: {item.companyId.name}</Text>}
            <Text style={styles.amount}>
              {item.agreedPrice !== undefined ? `${item.currency} ${item.agreedPrice.toLocaleString()}` : 'Pending Quote'}
            </Text>
            <View style={styles.actions}>
              <Button
                label="Invoices"
                variant="outline"
                size="sm"
                onPress={() => router.push('/(customer)/invoices' as never)}
              />
              {['PENDING', 'UNDER_REVIEW', 'QUOTATION_SENT'].includes(item.status) && (
                <Button
                  label="Cancel"
                  variant="danger"
                  size="sm"
                  onPress={() => handleCancel(item._id)}
                />
              )}
            </View>
          </Card>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { padding: spacing.base, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.brand.cardBorder },
  headerTitle: { ...typography.h2, color: colors.navy.primary },
  list: { padding: spacing.base, gap: spacing.sm, paddingBottom: spacing['3xl'] },
  card: { gap: 6, borderColor: colors.brand.cardBorder, backgroundColor: colors.brand.cardBg, borderRadius: radii.xl },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.xs },
  ref: { ...typography.caption, fontWeight: '700', color: colors.slate.muted },
  title: { ...typography.bodyMedium, fontWeight: '700', color: colors.navy.primary },
  meta: { ...typography.caption, color: colors.slate.muted },
  amount: { ...typography.bodySmall, fontWeight: '700', color: colors.brand.cyanDark },
  actions: { flexDirection: 'row', gap: spacing.xs, marginTop: spacing.xs },
});
