import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  Modal,
  Pressable,
  ScrollView,
  Alert,
} from 'react-native';
import { X } from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { Button } from '../../src/components/common/Button';
import { TextField } from '../../src/components/common/TextField';
import { EmptyState } from '../../src/components/common/EmptyState';
import { ErrorPanel } from '../../src/components/common/ErrorPanel';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { BookingRecord } from '../../src/api/marketplaceTypes';
import {
  formatBookingStatus,
  getBookingStatusTone,
  validateQuotationInput,
} from '../../src/utils/marketplaceHelpers';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

const STATUS_FILTERS = ['', 'PENDING', 'QUOTATION_SENT', 'ACCEPTED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'] as const;

export default function ProviderBookingsScreen() {
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const [quoteTarget, setQuoteTarget] = useState<BookingRecord | null>(null);
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [invoicingId, setInvoicingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const res = await apiClient<BookingRecord[]>(ENDPOINTS.BOOKINGS_COMPANY);
    if (res.success && Array.isArray(res.data)) {
      setBookings(res.data);
    } else {
      setError(res.error?.message || 'Unable to load bookings.');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const updateStatus = async (id: string, status: string) => {
    setFeedback(null);
    const res = await apiClient.patch(ENDPOINTS.BOOKING_STATUS(id), { status });
    if (!res.success) {
      setFeedback(res.error?.message || 'Unable to update booking status.');
      return;
    }
    setFeedback(`Booking updated to ${formatBookingStatus(status)}.`);
    await load();
  };

  const confirmReject = (booking: BookingRecord) => {
    Alert.alert('Reject Booking', `Reject booking ${booking.bookingCode}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reject',
        style: 'destructive',
        onPress: () => void updateStatus(booking._id, 'REJECTED'),
      },
    ]);
  };

  const handleGenerateInvoice = (booking: BookingRecord) => {
    Alert.alert(
      'Generate Invoice',
      `Create an invoice for ${booking.bookingCode} (${booking.serviceId?.title || 'Legal Service'})?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Generate',
          onPress: async () => {
            if (invoicingId) return;
            setInvoicingId(booking._id);
            setFeedback(null);
            try {
              const res = await apiClient(ENDPOINTS.INVOICES, {
                method: 'POST',
                body: JSON.stringify({ bookingId: booking._id }),
              });
              if (res.success) {
                setFeedback(`Invoice generated for ${booking.bookingCode}.`);
              } else {
                setFeedback(res.error?.message || 'Unable to generate invoice.');
              }
            } finally {
              setInvoicingId(null);
            }
          },
        },
      ]
    );
  };

  const sendQuotation = async () => {
    if (!quoteTarget || submitting) return;
    const err = validateQuotationInput({ amount, scopeNotes: notes });
    if (err) {
      setQuoteError(err);
      return;
    }
    setSubmitting(true);
    setQuoteError(null);
    try {
      const res = await apiClient.post(ENDPOINTS.BOOKING_QUOTATIONS(quoteTarget._id), {
        amount: Number(amount),
        currency: quoteTarget.currency || 'INR',
        scopeNotes: notes.trim(),
      });
      if (res.success) {
        setQuoteTarget(null);
        setAmount('');
        setNotes('');
        setFeedback('Quotation sent to customer.');
        await load();
      } else {
        setQuoteError(res.error?.message || 'Unable to send quotation.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = useMemo(
    () => (statusFilter ? bookings.filter((b) => b.status === statusFilter) : bookings),
    [bookings, statusFilter]
  );

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Bookings &amp; Quotes</Text>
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
        ListEmptyComponent={
          !loading ? (
            error ? (
              <ErrorPanel title="Unable to load bookings" message={error} onRetry={() => void load()} />
            ) : (
              <EmptyState title="No bookings found" description="Customer booking requests matching your filter appear here." />
            )
          ) : undefined
        }
        renderItem={({ item }) => (
          <Card style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.ref}>{item.bookingCode}</Text>
              <Badge label={formatBookingStatus(item.status)} tone={getBookingStatusTone(item.status)} size="sm" />
            </View>
            <Text style={styles.title}>{item.serviceId?.title || 'Legal Service'}</Text>
            {item.customerId?.fullName ? <Text style={styles.meta}>Client: {item.customerId.fullName}</Text> : null}
            {item.requirementsSummary ? (
              <Text style={styles.meta} numberOfLines={2}>{item.requirementsSummary}</Text>
            ) : null}
            <View style={styles.actions}>
              {item.status === 'PENDING' ? (
                <>
                  <Button label="Accept" size="sm" onPress={() => void updateStatus(item._id, 'ACCEPTED')} />
                  <Button
                    label="Send Quote"
                    variant="outline"
                    size="sm"
                    onPress={() => {
                      setQuoteError(null);
                      setQuoteTarget(item);
                    }}
                  />
                  <Button label="Reject" variant="danger" size="sm" onPress={() => confirmReject(item)} />
                </>
              ) : null}
              {item.status === 'ACCEPTED' ? (
                <>
                  <Button label="Mark In Progress" size="sm" onPress={() => void updateStatus(item._id, 'IN_PROGRESS')} />
                  <Button
                    label="Generate Invoice"
                    variant="outline"
                    size="sm"
                    loading={invoicingId === item._id}
                    onPress={() => handleGenerateInvoice(item)}
                  />
                </>
              ) : null}
              {item.status === 'IN_PROGRESS' ? (
                <>
                  <Button label="Complete" size="sm" onPress={() => void updateStatus(item._id, 'COMPLETED')} />
                  <Button
                    label="Generate Invoice"
                    variant="outline"
                    size="sm"
                    loading={invoicingId === item._id}
                    onPress={() => handleGenerateInvoice(item)}
                  />
                </>
              ) : null}
              {item.status === 'COMPLETED' ? (
                <Button
                  label="Generate Invoice"
                  variant="outline"
                  size="sm"
                  loading={invoicingId === item._id}
                  onPress={() => handleGenerateInvoice(item)}
                />
              ) : null}
            </View>
          </Card>
        )}
      />

      <Modal visible={Boolean(quoteTarget)} transparent animationType="slide" onRequestClose={() => setQuoteTarget(null)}>
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Send Quotation</Text>
              <Pressable onPress={() => setQuoteTarget(null)}><X size={20} color={colors.slate.muted} /></Pressable>
            </View>
            <TextField label="Amount" value={amount} onChangeText={setAmount} keyboardType="numeric" placeholder="15000" />
            <TextField label="Scope Notes (min 10 chars)" value={notes} onChangeText={setNotes} multiline numberOfLines={3} placeholder="Deliverables and fee breakdown..." />
            {quoteError ? <Text style={styles.errText}>{quoteError}</Text> : null}
            <Button label="Send Quotation" onPress={sendQuotation} loading={submitting} />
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
  list: { padding: spacing.base, gap: spacing.sm },
  card: { gap: 6, borderColor: colors.brand.cardBorder, backgroundColor: colors.brand.cardBg, borderRadius: radii.xl },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ref: { ...typography.caption, fontFamily: 'Inter_700Bold', color: colors.slate.muted },
  title: { ...typography.bodyMedium, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
  meta: { ...typography.caption, color: colors.slate.muted },
  actions: { flexDirection: 'row', gap: spacing.xs, marginTop: spacing.xs, flexWrap: 'wrap' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.white, borderTopLeftRadius: radii['2xl'], borderTopRightRadius: radii['2xl'], padding: spacing.base, gap: spacing.sm },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sheetTitle: { ...typography.h3, color: colors.navy.primary },
  errText: { fontSize: 12, color: colors.semantic.error, fontFamily: 'Inter_600SemiBold' },
});
