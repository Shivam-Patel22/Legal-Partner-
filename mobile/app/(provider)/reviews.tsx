import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Button } from '../../src/components/common/Button';
import { TextField } from '../../src/components/common/TextField';
import { StarRating } from '../../src/components/common/StarRating';
import { EmptyState } from '../../src/components/common/EmptyState';
import { ErrorPanel } from '../../src/components/common/ErrorPanel';
import { validateReviewReply } from '../../src/utils/communicationHelpers';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { ReviewRecord } from '../../src/api/marketplaceTypes';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function ProviderReviewsScreen() {
  const router = useRouter();
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [replyId, setReplyId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replyError, setReplyError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    const res = await apiClient<ReviewRecord[]>(ENDPOINTS.REVIEWS_MY);
    if (res.success && Array.isArray(res.data)) {
      setReviews(res.data);
    } else {
      setError(res.error?.message || 'Unable to load reviews.');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const sendReply = async () => {
    if (!replyId || saving) return;
    const err = validateReviewReply(replyText);
    if (err) {
      setReplyError(err);
      return;
    }
    setSaving(true);
    setReplyError(null);
    try {
      const res = await apiClient.post(ENDPOINTS.REVIEW_RESPOND(replyId), { text: replyText.trim() });
      if (res.success) {
        setReplyId(null);
        setReplyText('');
        await load();
      } else {
        setReplyError(res.error?.message || 'Unable to post response.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <ArrowLeft size={20} color={colors.navy.primary} />
        </Pressable>
        <Text style={styles.headerTitle}>Client Reviews ({reviews.length})</Text>
      </View>
      <FlatList
        data={reviews}
        keyExtractor={(r) => r._id}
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
              <ErrorPanel title="Unable to load reviews" message={error} onRetry={() => void load()} />
            ) : (
              <EmptyState title="No reviews yet" description="Customer reviews for your services appear here." />
            )
          ) : undefined
        }
        renderItem={({ item }) => (
          <Card style={styles.card}>
            <Text style={styles.title}>{item.serviceId?.title || 'Legal Service'}</Text>
            <Text style={styles.meta}>{item.customerId?.fullName || 'Verified Client'}</Text>
            <StarRating value={item.overallRating} readOnly size={16} />
            <Text style={styles.body}>{item.comment}</Text>
            {item.providerResponse?.text ? (
              <Text style={styles.reply}>Response: {item.providerResponse.text}</Text>
            ) : replyId === item._id ? (
              <View style={styles.replyForm}>
                <TextField label="Your Response" value={replyText} onChangeText={setReplyText} multiline numberOfLines={2} placeholder="Thank you for your feedback..." error={replyError} />
                <View style={styles.btnRow}>
                  <Button label="Cancel" variant="outline" size="sm" onPress={() => setReplyId(null)} />
                  <Button label="Post Response" size="sm" loading={saving} onPress={sendReply} />
                </View>
              </View>
            ) : (
              <Button label="Respond" variant="outline" size="sm" onPress={() => { setReplyId(item._id); setReplyText(''); }} />
            )}
          </Card>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.base, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.brand.cardBorder },
  iconBtn: { padding: 4 },
  headerTitle: { ...typography.h3, color: colors.navy.primary },
  list: { padding: spacing.base, gap: spacing.sm },
  card: { gap: 6, borderColor: colors.brand.cardBorder, backgroundColor: colors.brand.cardBg, borderRadius: radii.xl },
  title: { ...typography.bodyMedium, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
  meta: { ...typography.caption, color: colors.slate.muted },
  body: { ...typography.bodySmall, color: colors.slate.body },
  reply: { ...typography.caption, color: colors.brand.cyanDark, fontStyle: 'italic' },
  replyForm: { gap: spacing.xs, paddingTop: spacing.xs, borderTopWidth: 1, borderTopColor: colors.slate.border },
  btnRow: { flexDirection: 'row', justifyContent: 'flex-end', gap: spacing.xs },
});
