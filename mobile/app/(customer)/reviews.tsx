import React, { useEffect, useState, useCallback, useRef } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { Button } from '../../src/components/common/Button';
import { TextField } from '../../src/components/common/TextField';
import { StarRating } from '../../src/components/common/StarRating';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { BookingRecord, ReviewRecord } from '../../src/api/marketplaceTypes';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function CustomerReviewsScreen() {
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const [activeBookingId, setActiveBookingId] = useState<string | null>(null);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const submitLockRef = useRef(false);

  const loadData = useCallback(async () => {
    await Promise.allSettled([
      apiClient<BookingRecord[]>(ENDPOINTS.BOOKINGS_MY).then((res) => {
        if (res.success && Array.isArray(res.data)) setBookings(res.data);
      }),
      apiClient<ReviewRecord[]>(ENDPOINTS.REVIEWS_MY).then((res) => {
        if (res.success && Array.isArray(res.data)) setReviews(res.data);
      }),
    ]);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const reviewedIds = new Set(reviews.map((r) => String(r.bookingId || '')));
  const pending = bookings.filter((b) => b.status === 'COMPLETED' && !reviewedIds.has(String(b._id)));

  const handleSubmit = async () => {
    if (!activeBookingId || submitting || submitLockRef.current) return;
    if (rating < 1 || rating > 5) {
      setError('Please select a star rating from 1 to 5.');
      return;
    }
    if (comment.trim().length < 10) {
      setError('Please enter at least 10 characters.');
      return;
    }
    submitLockRef.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiClient.post(ENDPOINTS.REVIEWS, {
        bookingId: activeBookingId,
        overallRating: rating,
        serviceRating: rating,
        comment: comment.trim(),
      });
      if (res.success) {
        setActiveBookingId(null);
        setRating(0);
        setComment('');
        await loadData();
      } else {
        setError(res.error?.message || 'Unable to submit review.');
      }
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Reviews</Text>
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
        {/* Pending Reviews */}
        <Text style={styles.sectionTitle}>Pending Reviews ({pending.length})</Text>
        {pending.length === 0 ? (
          <Card style={styles.card}>
            <Text style={styles.emptyText}>No completed services are available for review.</Text>
          </Card>
        ) : (
          pending.map((bk) => {
            const isOpen = activeBookingId === bk._id;
            return (
              <Card key={bk._id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.title}>{bk.serviceId?.title || 'Legal Service'}</Text>
                  <Badge label="COMPLETED" tone="success" size="sm" />
                </View>
                <Text style={styles.meta}>
                  {[bk.companyId?.name, bk.bookingCode].filter(Boolean).join(' · ')}
                </Text>
                {!isOpen ? (
                  <Button
                    label="Leave Review"
                    size="sm"
                    onPress={() => {
                      setActiveBookingId(bk._id);
                      setRating(0);
                      setComment('');
                      setError(null);
                    }}
                  />
                ) : (
                  <View style={styles.form}>
                    <StarRating value={rating} onChange={setRating} size={28} />
                    <TextField
                      label="Review Description *"
                      value={comment}
                      onChangeText={setComment}
                      multiline
                      numberOfLines={3}
                      placeholder="Share your experience with this legal service..."
                      error={error}
                    />
                    <View style={styles.btnRow}>
                      <Button label="Cancel" variant="outline" size="sm" onPress={() => setActiveBookingId(null)} />
                      <Button label="Submit Review" size="sm" loading={submitting} onPress={handleSubmit} />
                    </View>
                  </View>
                )}
              </Card>
            );
          })
        )}

        {/* Submitted Reviews */}
        <Text style={styles.sectionTitle}>Submitted Reviews ({reviews.length})</Text>
        {reviews.length === 0 ? (
          <Card style={styles.card}>
            <Text style={styles.emptyText}>You haven&apos;t submitted any reviews yet.</Text>
          </Card>
        ) : (
          reviews.map((rev) => (
            <Card key={rev._id} style={styles.card}>
              <Text style={styles.title}>{rev.serviceId?.title || 'Legal Service'}</Text>
              {rev.companyId?.name && <Text style={styles.meta}>Provider: {rev.companyId.name}</Text>}
              <StarRating value={rev.overallRating} readOnly size={18} />
              <Text style={styles.body}>{rev.comment}</Text>
            </Card>
          ))
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { padding: spacing.base, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.brand.cardBorder },
  headerTitle: { ...typography.h2, color: colors.navy.primary },
  scroll: { padding: spacing.base, gap: spacing.sm, paddingBottom: spacing['3xl'] },
  sectionTitle: { ...typography.bodySmall, fontFamily: 'Inter_700Bold', color: colors.navy.primary, textTransform: 'uppercase', letterSpacing: 0.6, marginTop: spacing.xs },
  card: { gap: spacing.xs, borderColor: colors.brand.cardBorder, backgroundColor: colors.brand.cardBg, borderRadius: radii.xl },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.xs },
  title: { ...typography.bodyMedium, fontFamily: 'Inter_700Bold', color: colors.navy.primary, flex: 1 },
  meta: { ...typography.caption, color: colors.slate.muted },
  body: { ...typography.bodySmall, color: colors.slate.body },
  emptyText: { ...typography.bodySmall, color: colors.slate.muted },
  form: { gap: spacing.sm, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.slate.border },
  btnRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.xs },
});
