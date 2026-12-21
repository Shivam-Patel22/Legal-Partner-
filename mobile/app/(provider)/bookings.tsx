import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, Modal, Pressable } from 'react-native';
import { X } from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { Button } from '../../src/components/common/Button';
import { TextField } from '../../src/components/common/TextField';
import { EmptyState } from '../../src/components/common/EmptyState';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { BookingRecord } from '../../src/api/marketplaceTypes';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function ProviderBookingsScreen() {
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [quoteTarget, setQuoteTarget] = useState<BookingRecord | null>(null);
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    const res = await apiClient<BookingRecord[]>(ENDPOINTS.BOOKINGS_COMPANY);
    if (res.success && Array.isArray(res.data)) setBookings(res.data);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const updateStatus = async (id: string, status: string) => {
    await apiClient.patch(ENDPOINTS.BOOKING_STATUS(id), { status });
    await load();
  };

  const sendQuotation = async () => {
    if (!quoteTarget || submitting) return;
    if (!Number(amount) || notes.trim().length < 10) return;
    setSubmitting(true);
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
        await load();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Bookings &amp; Quotes</Text>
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
        ListEmptyComponent={<EmptyState title="No bookings received" description="Customer booking requests appear here." />}
        renderItem={({ item }) => (
          <Card style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.ref}>{item.bookingCode}</Text>
              <Badge label={item.status.replace(/_/g, ' ')} tone={item.status === 'COMPLETED' ? 'success' : 'info'} size="sm" />
            </View>
            <Text style={styles.title}>{item.serviceId?.title || 'Legal Service'}</Text>
            {item.customerId?.fullName && <Text style={styles.meta}>Client: {item.customerId.fullName}</Text>}
            <View style={styles.actions}>
              {item.status === 'PENDING' && (
                <>
                  <Button label="Accept" size="sm" onPress={() => updateStatus(item._id, 'ACCEPTED')} />
                  <Button label="Send Quote" variant="outline" size="sm" onPress={() => setQuoteTarget(item)} />
                </>
              )}
              {item.status === 'ACCEPTED' && (
                <Button label="Mark In Progress" size="sm" onPress={() => updateStatus(item._id, 'IN_PROGRESS')} />
              )}
              {item.status === 'IN_PROGRESS' && (
                <Button label="Complete" size="sm" onPress={() => updateStatus(item._id, 'COMPLETED')} />
              )}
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
  list: { padding: spacing.base, gap: spacing.sm },
  card: { gap: 6, borderColor: colors.brand.cardBorder, backgroundColor: colors.brand.cardBg, borderRadius: radii.xl },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  ref: { ...typography.caption, fontWeight: '700', color: colors.slate.muted },
  title: { ...typography.bodyMedium, fontWeight: '700', color: colors.navy.primary },
  meta: { ...typography.caption, color: colors.slate.muted },
  actions: { flexDirection: 'row', gap: spacing.xs, marginTop: spacing.xs, flexWrap: 'wrap' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.white, borderTopLeftRadius: radii['2xl'], borderTopRightRadius: radii['2xl'], padding: spacing.base, gap: spacing.sm },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sheetTitle: { ...typography.h3, color: colors.navy.primary },
});
