import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { StatusBadge } from '@/components/admin/StatusBadge';
import {
  formatCurrency,
  formatDateTime,
  normalizeBookingRecord,
} from '@/components/admin/dataFormatters';
import { CustomTextInput } from '@/components/forms/Inputs';
import { PrimaryButton, SecondaryButton } from '@/components/common/Buttons';
import { ErrorMessage, LoadingIndicator } from '@/components/common/Feedback';
import { apiClient } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { useAuth } from '@/context/AuthContext';
import { colors, radii, spacing, typography } from '@/theme';

interface BookingDetailRaw extends Record<string, unknown> {
  _id: string;
  quotations?: Array<{ _id: string; amount: number; notes?: string; status: string }>;
}

export default function BookingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const activeRole = user?.activeRole || user?.role;
  const isProvider = activeRole === 'PROVIDER' || activeRole === 'PROVIDER_ADMIN';
  const isAdmin = activeRole === 'PLATFORM_ADMIN' || activeRole === 'SUPER_ADMIN';

  const [quoteAmount, setQuoteAmount] = useState('');
  const [quoteNotes, setQuoteNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ['booking-detail', id],
    enabled: Boolean(id),
    queryFn: () => apiClient<BookingDetailRaw>(ENDPOINTS.BOOKING_BY_ID(String(id))),
  });

  const rawBooking = query.data?.data;
  const booking = rawBooking ? normalizeBookingRecord(rawBooking) : null;
  const quotations = rawBooking?.quotations || [];

  const updateStatus = async (status: string) => {
    if (!booking || busy) return;
    setActionError(null);
    setBusy(true);
    try {
      const res = await apiClient(ENDPOINTS.BOOKING_STATUS(booking.id), {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      if (!res.success) setActionError(res.error?.message || 'Status update failed.');
      else {
        await queryClient.invalidateQueries({ queryKey: ['booking-detail', id] });
        await queryClient.invalidateQueries({ queryKey: ['activity-bookings'] });
        await queryClient.invalidateQueries({ queryKey: ['admin-bookings'] });
      }
    } finally {
      setBusy(false);
    }
  };

  const sendQuotation = async () => {
    if (!booking || busy) return;
    const amount = Number(quoteAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setActionError('Enter a valid quotation amount.');
      return;
    }
    setActionError(null);
    setBusy(true);
    try {
      const res = await apiClient(ENDPOINTS.BOOKING_QUOTATIONS(booking.id), {
        method: 'POST',
        body: JSON.stringify({ amount, notes: quoteNotes.trim() || undefined }),
      });
      if (!res.success) setActionError(res.error?.message || 'Failed to send quotation.');
      else {
        setQuoteAmount('');
        setQuoteNotes('');
        await queryClient.invalidateQueries({ queryKey: ['booking-detail', id] });
      }
    } finally {
      setBusy(false);
    }
  };

  const respondQuotation = async (quotationId: string, action: 'ACCEPT' | 'REJECT') => {
    if (busy) return;
    setActionError(null);
    setBusy(true);
    try {
      const res = await apiClient(ENDPOINTS.QUOTATION_RESPOND(quotationId), {
        method: 'POST',
        body: JSON.stringify({ action }),
      });
      if (!res.success) setActionError(res.error?.message || 'Failed to respond.');
      else await queryClient.invalidateQueries({ queryKey: ['booking-detail', id] });
    } finally {
      setBusy(false);
    }
  };

  const isTerminal =
    booking?.status === 'COMPLETED' ||
    booking?.status === 'CANCELLED' ||
    booking?.status === 'REJECTED';

  return (
    <ScreenContainer scrollable keyboardAware edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Booking Details" showBack />
      {query.isLoading ? (
        <LoadingIndicator label="Loading booking..." />
      ) : query.data && !query.data.success ? (
        <View style={styles.body}>
          <ErrorMessage
            message={query.data.error?.message || 'Booking not found.'}
            onRetry={() => query.refetch()}
          />
        </View>
      ) : booking ? (
        <View style={styles.body}>
          {actionError ? <ErrorMessage message={actionError} /> : null}

          <View style={styles.card}>
            <View style={styles.headerRow}>
              <Text style={styles.code}>{booking.bookingCode}</Text>
              <StatusBadge status={booking.status} />
            </View>
            <Text style={styles.title}>{booking.serviceTitle}</Text>
            <Text style={styles.meta}>Created: {formatDateTime(booking.createdAt)}</Text>
            {booking.completedAt ? (
              <Text style={styles.meta}>Completed: {formatDateTime(booking.completedAt)}</Text>
            ) : null}
            {booking.cancelledReason ? (
              <Text style={styles.reason}>Reason: {booking.cancelledReason}</Text>
            ) : null}
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Customer & Provider</Text>
            <Text style={styles.detailLabel}>Customer</Text>
            <Text style={styles.detailValue}>{booking.customerName || 'Unavailable'}</Text>
            {booking.customerEmail ? (
              <Text style={styles.detailSub} selectable>
                {booking.customerEmail}
              </Text>
            ) : null}
            {booking.customerPhone ? (
              <Text style={styles.detailSub}>{booking.customerPhone}</Text>
            ) : null}

            <Text style={[styles.detailLabel, styles.topSpace]}>Service Provider</Text>
            <Text style={styles.detailValue}>{booking.companyName || 'Unavailable'}</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Pricing & Requirements</Text>
            <Text style={styles.detailLabel}>Pricing Model</Text>
            <Text style={styles.detailValue}>
              {booking.pricingModel ? booking.pricingModel.replace(/_/g, ' ') : 'Standard'}
            </Text>
            <Text style={[styles.detailLabel, styles.topSpace]}>Agreed / Quoted Amount</Text>
            <Text style={styles.amount}>
              {typeof booking.agreedPrice === 'number'
                ? formatCurrency(booking.agreedPrice, booking.currency)
                : 'Pending quotation'}
            </Text>
            {booking.requirementsSummary ? (
              <>
                <Text style={[styles.detailLabel, styles.topSpace]}>Requirements Summary</Text>
                <Text style={styles.notes}>{booking.requirementsSummary}</Text>
              </>
            ) : null}
          </View>

          {quotations.length > 0 ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Quotations</Text>
              {quotations.map((q) => (
                <View key={q._id} style={styles.card}>
                  <View style={styles.headerRow}>
                    <Text style={styles.quoteAmount}>
                      {formatCurrency(q.amount, booking.currency)}
                    </Text>
                    <StatusBadge status={q.status} />
                  </View>
                  {q.notes ? <Text style={styles.quoteNotes}>{q.notes}</Text> : null}
                  {!isProvider && !isAdmin && q.status === 'PENDING' ? (
                    <View style={styles.actionRow}>
                      <PrimaryButton
                        label="Accept"
                        onPress={() => respondQuotation(q._id, 'ACCEPT')}
                        style={styles.flexBtn}
                      />
                      <SecondaryButton
                        label="Decline"
                        onPress={() => respondQuotation(q._id, 'REJECT')}
                        style={styles.flexBtn}
                      />
                    </View>
                  ) : null}
                </View>
              ))}
            </View>
          ) : null}

          {booking.statusHistory.length > 0 ? (
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Status History</Text>
              {booking.statusHistory.map((h, idx) => (
                <View key={`${h.status}-${idx}`} style={styles.historyRow}>
                  <StatusBadge status={h.status} />
                  <View style={styles.historyBody}>
                    <Text style={styles.detailSub}>
                      {h.changedByRole || 'SYSTEM'} • {formatDateTime(h.changedAt)}
                    </Text>
                    {h.note ? <Text style={styles.detailValue}>{h.note}</Text> : null}
                  </View>
                </View>
              ))}
            </View>
          ) : null}

          {isProvider ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Send Quotation</Text>
              <CustomTextInput
                label="Amount"
                value={quoteAmount}
                onChangeText={setQuoteAmount}
                keyboardType="numeric"
                placeholder="1500"
              />
              <CustomTextInput
                label="Scope Notes (Optional)"
                value={quoteNotes}
                onChangeText={setQuoteNotes}
                placeholder="Deliverables and timeline..."
              />
              <PrimaryButton label="Submit Quotation" onPress={sendQuotation} loading={busy} />
              {!isTerminal ? (
                <SecondaryButton
                  label="Mark In Progress"
                  onPress={() => updateStatus('IN_PROGRESS')}
                  style={styles.secondaryBtn}
                />
              ) : null}
            </View>
          ) : !isAdmin && !isTerminal ? (
            <SecondaryButton
              label="Cancel Booking"
              onPress={() => updateStatus('CANCELLED')}
              style={styles.secondaryBtn}
            />
          ) : null}
        </View>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  body: { paddingTop: spacing.md, paddingBottom: spacing.xxl },
  card: {
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  code: { fontSize: 12, fontWeight: '700', color: colors.accentDark, letterSpacing: 0.4 },
  title: { ...typography.h2, color: colors.text, marginTop: spacing.sm },
  meta: { ...typography.caption, color: colors.textMuted, marginTop: 4 },
  reason: { ...typography.bodySm, color: colors.error, marginTop: spacing.xs },
  section: { marginTop: spacing.sm },
  sectionTitle: { ...typography.h3, color: colors.text, marginBottom: spacing.sm },
  detailLabel: { fontSize: 11, fontWeight: '700', color: colors.textMuted, letterSpacing: 0.5 },
  detailValue: { ...typography.bodySm, fontWeight: '600', color: colors.text, marginTop: 2 },
  detailSub: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  topSpace: { marginTop: spacing.md },
  amount: { ...typography.h2, color: colors.primary, marginTop: 2 },
  notes: { ...typography.bodySm, color: colors.textSecondary, marginTop: 4 },
  quoteAmount: { ...typography.h2, color: colors.primary },
  quoteNotes: { ...typography.bodySm, color: colors.textSecondary, marginTop: spacing.sm },
  actionRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  flexBtn: { flex: 1 },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  historyBody: { flex: 1 },
  secondaryBtn: { marginTop: spacing.md },
});
