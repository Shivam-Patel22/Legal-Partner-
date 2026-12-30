import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  Alert,
  Modal,
  ScrollView,
  Pressable,
} from 'react-native';
import { useRouter } from 'expo-router';
import { X } from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { Button } from '../../src/components/common/Button';
import { EmptyState } from '../../src/components/common/EmptyState';
import { ErrorPanel } from '../../src/components/common/ErrorPanel';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { BookingRecord, QuotationRecord } from '../../src/api/marketplaceTypes';
import { formatBookingStatus, getBookingStatusTone } from '../../src/utils/marketplaceHelpers';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

const STATUS_FILTERS = ['', 'PENDING', 'QUOTATION_SENT', 'ACCEPTED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'] as const;

export default function CustomerBookingsScreen() {
  const router = useRouter();
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const [selected, setSelected] = useState<BookingRecord | null>(null);
  const [quotations, setQuotations] = useState<QuotationRecord[]>([]);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [respondingId, setRespondingId] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    setError(null);
    const res = await apiClient<BookingRecord[]>(ENDPOINTS.BOOKINGS_MY);
    if (res.success && Array.isArray(res.data)) {
      setBookings(res.data);
    } else {
      setError(res.error?.message || 'Unable to load bookings.');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadBookings();
    setRefreshing(false);
  };

  const openDetails = async (booking: BookingRecord) => {
    setSelected(booking);
    setQuotations([]);
    setLoadingDetail(true);
    setFeedback(null);
    try {
      const res = await apiClient<{ booking: BookingRecord; quotations?: QuotationRecord[] }>(
        ENDPOINTS.BOOKING_BY_ID(booking._id)
      );
      if (res.success && res.data) {
        if (res.data.booking) setSelected(res.data.booking);
        setQuotations(Array.isArray(res.data.quotations) ? res.data.quotations : []);
      }
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleCancel = (bookingId: string) => {
    Alert.alert('Cancel Booking', 'Are you sure you want to cancel this booking?', [
      { text: 'No', style: 'cancel' },
      {
        text: 'Cancel Booking',
        style: 'destructive',
        onPress: async () => {
          const res = await apiClient.patch(ENDPOINTS.BOOKING_STATUS(bookingId), {
            status: 'CANCELLED',
            note: 'Cancelled by customer via mobile app',
          });
          if (!res.success) {
            setFeedback(res.error?.message || 'Unable to cancel booking.');
            return;
          }
          setFeedback('Booking cancelled.');
          await loadBookings();
        },
      },
    ]);
  };

  const respondQuotation = (quote: QuotationRecord, decision: 'ACCEPT' | 'REJECT') => {
    Alert.alert(
      `${decision === 'ACCEPT' ? 'Accept' : 'Reject'} Quotation`,
      `${decision === 'ACCEPT' ? 'Accept' : 'Reject'} quote for ${quote.currency} ${quote.amount.toLocaleString()}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: decision === 'ACCEPT' ? 'Accept' : 'Reject',
          onPress: async () => {
            if (respondingId) return;
            setRespondingId(quote._id);
            setFeedback(null);
            try {
              const res = await apiClient.post(ENDPOINTS.QUOTATION_RESPOND(quote._id), {
                decision,
              });
              if (res.success) {
                setFeedback(`Quotation ${decision === 'ACCEPT' ? 'accepted' : 'rejected'}.`);
                if (selected) await openDetails(selected);
                await loadBookings();
              } else {
                setFeedback(res.error?.message || 'Unable to respond to quotation.');
              }
            } finally {
              setRespondingId(null);
            }
          },
        },
      ]
    );
  };

  const filtered = useMemo(
    () => (statusFilter ? bookings.filter((b) => b.status === statusFilter) : bookings),
    [bookings, statusFilter]
  );

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Bookings</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
        {STATUS_FILTERS.map((s) => (
          <Pressable
            key={s || 'ALL'}
            onPress={() => setStatusFilter(s)}
            style={[styles.chip, statusFilter === s && styles.chipActive]}
          >
            <Text style={[styles.chipText, statusFilter === s && styles.chipTextActive]}>
              {s ? formatBookingStatus(s) : 'ALL'}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      {feedback ? <Text style={styles.feedback}>{feedback}</Text> : null}

      <FlatList
        data={filtered}
        keyExtractor={(b) => b._id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void onRefresh()} />}
        ListEmptyComponent={
          !loading ? (
            error ? (
              <ErrorPanel title="Unable to load bookings" message={error} onRetry={() => void loadBookings()} />
            ) : (
              <EmptyState
                title="No bookings found"
                description={statusFilter ? 'Try clearing your status filter.' : 'Browse legal services to book your first consultation.'}
                actionLabel="Explore Services"
                onAction={() => router.push('/(public)/services' as never)}
              />
            )
          ) : undefined
        }
        renderItem={({ item }) => (
          <Card onPress={() => void openDetails(item)} style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.ref}>{item.bookingCode}</Text>
              <Badge
                label={formatBookingStatus(item.status)}
                tone={getBookingStatusTone(item.status)}
                size="sm"
              />
            </View>
            <Text style={styles.title}>{item.serviceId?.title || 'Legal Service'}</Text>
            {item.companyId?.name ? <Text style={styles.meta}>Provider: {item.companyId.name}</Text> : null}
            <Text style={styles.amount}>
              {item.agreedPrice !== undefined
                ? `${item.currency} ${item.agreedPrice.toLocaleString()}`
                : 'Pending Quote'}
            </Text>
            <View style={styles.actions}>
              <Button
                label="Quotes & Details"
                variant="outline"
                size="sm"
                onPress={() => void openDetails(item)}
              />
              <Button
                label="Invoices"
                variant="outline"
                size="sm"
                onPress={() => router.push('/(customer)/invoices' as never)}
              />
              {['PENDING', 'UNDER_REVIEW', 'QUOTATION_SENT'].includes(item.status) ? (
                <Button
                  label="Cancel"
                  variant="danger"
                  size="sm"
                  onPress={() => handleCancel(item._id)}
                />
              ) : null}
            </View>
          </Card>
        )}
      />

      <Modal visible={Boolean(selected)} transparent animationType="slide" onRequestClose={() => setSelected(null)}>
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{selected?.bookingCode || 'Booking Details'}</Text>
              <Pressable onPress={() => setSelected(null)}><X size={20} color={colors.slate.muted} /></Pressable>
            </View>
            <ScrollView contentContainerStyle={styles.sheetBody}>
              <Text style={styles.title}>{selected?.serviceId?.title || 'Legal Service'}</Text>
              <Text style={styles.meta}>Status: {formatBookingStatus(selected?.status)}</Text>
              {selected?.requirementsSummary ? (
                <Text style={styles.meta}>Requirements: {selected.requirementsSummary}</Text>
              ) : null}
              <Text style={styles.subHead}>Quotations</Text>
              {loadingDetail ? (
                <Text style={styles.meta}>Loading quotations...</Text>
              ) : quotations.length === 0 ? (
                <Text style={styles.meta}>No quotations received yet.</Text>
              ) : (
                quotations.map((q) => (
                  <Card key={q._id} style={styles.quoteCard}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.amount}>{q.currency} {q.amount.toLocaleString()}</Text>
                      <Badge label={q.status} tone={q.status === 'ACCEPTED' ? 'success' : q.status === 'REJECTED' ? 'error' : 'warning'} size="sm" />
                    </View>
                    <Text style={styles.meta}>{q.scopeNotes}</Text>
                    {q.status === 'SENT' || q.status === 'PENDING' ? (
                      <View style={styles.actions}>
                        <Button
                          label="Accept Quote"
                          size="sm"
                          loading={respondingId === q._id}
                          onPress={() => respondQuotation(q, 'ACCEPT')}
                        />
                        <Button
                          label="Reject"
                          variant="danger"
                          size="sm"
                          loading={respondingId === q._id}
                          onPress={() => respondQuotation(q, 'REJECT')}
                        />
                      </View>
                    ) : null}
                  </Card>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { padding: spacing.base, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.brand.cardBorder },
  headerTitle: { ...typography.h2, color: colors.navy.primary },
  filterRow: { paddingHorizontal: spacing.base, paddingVertical: spacing.sm, gap: spacing.xs },
  chip: { paddingHorizontal: spacing.sm, paddingVertical: 5, borderRadius: radii.full, borderWidth: 1, borderColor: colors.brand.cardBorder, backgroundColor: colors.white },
  chipActive: { backgroundColor: colors.brand.cyanDark, borderColor: colors.brand.cyanDark },
  chipText: { fontSize: 11, fontFamily: 'Inter_600SemiBold', color: colors.slate.muted },
  chipTextActive: { color: colors.white },
  feedback: { paddingHorizontal: spacing.base, paddingBottom: spacing.xs, fontSize: 12, fontFamily: 'Inter_600SemiBold', color: colors.brand.cyanDark },
  list: { padding: spacing.base, gap: spacing.sm, paddingBottom: spacing['3xl'] },
  card: { gap: 6, borderColor: colors.brand.cardBorder, backgroundColor: colors.brand.cardBg, borderRadius: radii.xl },
  quoteCard: { gap: 6, backgroundColor: colors.canvas.background },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.xs },
  ref: { ...typography.caption, fontFamily: 'Inter_700Bold', color: colors.slate.muted },
  title: { ...typography.bodyMedium, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
  meta: { ...typography.caption, color: colors.slate.muted },
  amount: { ...typography.bodySmall, fontFamily: 'Inter_700Bold', color: colors.brand.cyanDark },
  actions: { flexDirection: 'row', gap: spacing.xs, marginTop: spacing.xs, flexWrap: 'wrap' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.white, borderTopLeftRadius: radii['2xl'], borderTopRightRadius: radii['2xl'], maxHeight: '82%', padding: spacing.base },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  sheetTitle: { ...typography.h3, color: colors.navy.primary },
  sheetBody: { gap: spacing.sm, paddingBottom: spacing.xl },
  subHead: { ...typography.bodySmall, fontFamily: 'Inter_700Bold', color: colors.navy.primary, marginTop: spacing.xs },
});
