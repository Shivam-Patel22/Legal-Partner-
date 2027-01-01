import React from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, Linking } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Calendar, Clock, ExternalLink } from 'lucide-react-native';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { EmptyState } from '../common/EmptyState';
import { ErrorPanel } from '../common/ErrorPanel';
import { Skeleton } from '../common/Skeleton';
import { apiClient } from '../../api/client';
import { ENDPOINTS } from '../../api/endpoints';
import { colors, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';

interface ConsultantBookingRow {
  _id: string;
  bookingCode: string;
  date: string;
  startTime: string;
  durationMinutes: number;
  workDetails: string;
  totalAmount: number;
  currency: string;
  status: string;
  meetingLink?: string;
  cancellationReason?: string;
  consultantId?: { name?: string; expertise?: string[] };
}

function statusTone(status: string): 'success' | 'warning' | 'error' | 'neutral' {
  if (status === 'CONFIRMED' || status === 'COMPLETED') return 'success';
  if (status === 'PENDING' || status === 'PENDING_PAYMENT') return 'warning';
  if (status === 'CANCELLED' || status === 'REJECTED') return 'error';
  return 'neutral';
}

export function ConsultationsListPanel() {
  const { data, isLoading, isError, error, isRefetching, refetch } = useQuery<ConsultantBookingRow[]>({
    queryKey: ['consultant-bookings-my'],
    queryFn: async () => {
      const res = await apiClient<ConsultantBookingRow[]>(ENDPOINTS.CONSULTANT_BOOKINGS_MY);
      if (!res.success) {
        throw new Error(res.error?.message || 'Unable to load consultations.');
      }
      return Array.isArray(res.data) ? res.data : [];
    },
  });

  const rows = data ?? [];

  return (
    <ScrollView
      contentContainerStyle={styles.scroll}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
    >
      {isLoading ? (
        <View style={styles.skeletonWrap}>
          <Skeleton height={110} />
          <Skeleton height={110} />
        </View>
      ) : isError ? (
        <ErrorPanel
          title="Unable to load consultations"
          message={(error as Error)?.message || 'Please pull down to retry.'}
          onRetry={() => void refetch()}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          title="No consultations booked"
          description="Scheduled 1-on-1 legal consultations will appear here."
        />
      ) : (
        rows.map((cb) => (
          <Card key={cb._id} style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.code}>{cb.bookingCode}</Text>
              <Badge label={cb.status.replace(/_/g, ' ')} tone={statusTone(cb.status)} size="sm" />
            </View>
            <Text style={styles.title}>{cb.consultantId?.name || 'Legal Consultant'}</Text>
            <View style={styles.metaRow}>
              <Calendar size={14} color={colors.slate.muted} />
              <Text style={styles.meta}>{cb.date}</Text>
              <Clock size={14} color={colors.slate.muted} />
              <Text style={styles.meta}>
                {cb.startTime} ({cb.durationMinutes} min)
              </Text>
            </View>
            {Boolean(cb.workDetails) && <Text style={styles.body}>{cb.workDetails}</Text>}
            <Text style={styles.amount}>
              {cb.currency || 'INR'} {Number(cb.totalAmount || 0).toLocaleString('en-IN')}
            </Text>
            {Boolean(cb.cancellationReason) && (
              <Text style={styles.cancelNote}>Reason: {cb.cancellationReason}</Text>
            )}
            {Boolean(cb.meetingLink) && (
              <Button
                label="Join Meeting"
                variant="outline"
                size="sm"
                icon={<ExternalLink size={14} color={colors.editorial.inverse} />}
                onPress={() => void Linking.openURL(cb.meetingLink!)}
                style={styles.btn}
              />
            )}
          </Card>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.base, gap: spacing.md, paddingBottom: spacing['3xl'] },
  skeletonWrap: { gap: spacing.sm },
  card: { gap: spacing.xs },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  code: { ...typography.mono, color: colors.slate.muted },
  title: { ...typography.h3, fontSize: 16, color: colors.editorial.inverse },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  meta: { ...typography.caption, color: colors.slate.muted, marginRight: spacing.xs },
  body: { ...typography.bodySmall, color: colors.editorial.text, marginTop: 2 },
  amount: { ...typography.bodySmall, fontFamily: 'Inter_700Bold', color: colors.editorial.inverse },
  cancelNote: { ...typography.caption, color: colors.semantic.error },
  btn: { marginTop: spacing.xs, alignSelf: 'flex-start' },
});
