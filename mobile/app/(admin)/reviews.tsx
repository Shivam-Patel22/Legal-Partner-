import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { Button } from '../../src/components/common/Button';
import { StarRating } from '../../src/components/common/StarRating';
import { EmptyState } from '../../src/components/common/EmptyState';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { ReviewRecord } from '../../src/api/marketplaceTypes';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function AdminReviewsScreen() {
  const router = useRouter();
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const res = await apiClient<ReviewRecord[]>(ENDPOINTS.MP_ADMIN_REVIEWS);
    if (res.success && Array.isArray(res.data)) setReviews(res.data);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const setStatus = async (id: string, status: 'PUBLISHED' | 'HIDDEN') => {
    await apiClient.patch(ENDPOINTS.MP_ADMIN_REVIEW_STATUS(id), { status });
    await load();
  };

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <ArrowLeft size={20} color={colors.navy.primary} />
        </Pressable>
        <Text style={styles.headerTitle}>Review Moderation</Text>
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
        ListEmptyComponent={<EmptyState title="No reviews found" description="Submitted platform reviews appear here." />}
        renderItem={({ item }) => (
          <Card style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.title}>{item.serviceId?.title || 'Legal Service'}</Text>
              <Badge label={item.status || 'PUBLISHED'} tone={item.status === 'HIDDEN' ? 'error' : 'success'} size="sm" />
            </View>
            <StarRating value={item.overallRating} readOnly size={15} />
            <Text style={styles.body}>{item.comment}</Text>
            <View style={styles.actions}>
              {item.status !== 'HIDDEN' ? (
                <Button label="Hide" variant="danger" size="sm" onPress={() => setStatus(item._id, 'HIDDEN')} />
              ) : (
                <Button label="Publish" size="sm" onPress={() => setStatus(item._id, 'PUBLISHED')} />
              )}
            </View>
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
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.xs },
  title: { ...typography.bodyMedium, fontFamily: 'Inter_700Bold', color: colors.navy.primary, flex: 1 },
  body: { ...typography.bodySmall, color: colors.slate.body },
  actions: { flexDirection: 'row', gap: spacing.xs, marginTop: 2 },
});
