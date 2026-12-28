import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { CustomTextInput } from '@/components/forms/Inputs';
import { PrimaryButton, SecondaryButton } from '@/components/common/Buttons';
import { ErrorMessage, LoadingIndicator } from '@/components/common/Feedback';
import { apiClient } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { useAuth } from '@/context/AuthContext';
import { colors, radii, spacing, typography } from '@/theme';
import type { BookingItem } from '@/types';

interface BookingDetail extends BookingItem {
  quotations?: Array<{ _id: string; amount: number; notes?: string; status: string }>;
}

export default function BookingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const isProvider = (user?.activeRole || user?.role) === 'PROVIDER';

  const [quoteAmount, setQuoteAmount] = useState('');
  const [quoteNotes, setQuoteNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ['booking-detail', id],
    enabled: Boolean(id),
    queryFn: () => apiClient<BookingDetail>(ENDPOINTS.BOOKING_BY_ID(String(id))),
  });

  const booking = query.data?.data;

  const updateStatus = async (status: string) => {
    if (!booking || busy) return;
    setActionError(null);
    setBusy(true);
    try {
      const res = await apiClient(ENDPOINTS.BOOKING_STATUS(booking._id), {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      if (!res.success) setActionError(res.error?.message || 'Status update failed.');
      else {
        await queryClient.invalidateQueries({ queryKey: ['booking-detail', id] });
        await queryClient.invalidateQueries({ queryKey: ['activity-bookings'] });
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
      const res = await apiClient(ENDPOINTS.BOOKING_QUOTATIONS(booking._id), {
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
          <Text style={styles.status}>STATUS: {booking.status}</Text>
          <Text style={styles.title}>
            {booking.service?.title || booking.serviceTitle || 'Legal Service Booking'}
          </Text>
          {booking.notes ? <Text style={styles.notes}>{booking.notes}</Text> : null}

          {booking.quotations && booking.quotations.length > 0 ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Quotations</Text>
              {booking.quotations.map((q) => (
                <View key={q._id} style={styles.quoteCard}>
                  <Text style={styles.quoteAmount}>${q.amount}</Text>
                  <Text style={styles.quoteStatus}>Status: {q.status}</Text>
                  {q.notes ? <Text style={styles.quoteNotes}>{q.notes}</Text> : null}
                  {!isProvider && q.status === 'PENDING' ? (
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
              <SecondaryButton
                label="Mark In Progress"
                onPress={() => updateStatus('IN_PROGRESS')}
                style={styles.secondaryBtn}
              />
            </View>
          ) : (
            <SecondaryButton
              label="Cancel Booking"
              onPress={() => updateStatus('CANCELLED')}
              style={styles.secondaryBtn}
            />
          )}
        </View>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  body: { paddingTop: spacing.lg },
  status: { ...typography.caption, color: colors.accentDark, marginBottom: spacing.xs },
  title: { ...typography.h1, color: colors.text, marginBottom: spacing.sm },
  notes: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.xl },
  section: { marginTop: spacing.lg },
  sectionTitle: { ...typography.h3, color: colors.text, marginBottom: spacing.md },
  quoteCard: {
    backgroundColor: colors.card,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  quoteAmount: { ...typography.h2, color: colors.primary },
  quoteStatus: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  quoteNotes: { ...typography.bodySm, color: colors.textSecondary, marginTop: spacing.sm },
  actionRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  flexBtn: { flex: 1 },
  secondaryBtn: { marginTop: spacing.md },
});
