import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { Screen } from '../common/Screen';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { EmptyState } from '../common/EmptyState';
import { ErrorPanel } from '../common/ErrorPanel';
import { apiClient } from '../../api/client';
import { ENDPOINTS } from '../../api/endpoints';
import { NotificationRecord } from '../../api/marketplaceTypes';
import {
  formatShortTimestamp,
  getUnreadNotificationsCount,
} from '../../utils/communicationHelpers';
import { colors, radii, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';

export function NativeNotificationsView() {
  const router = useRouter();
  const [items, setItems] = useState<NotificationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    const res = await apiClient<{ items: NotificationRecord[] }>(ENDPOINTS.NOTIFICATIONS);
    if (res.success && Array.isArray(res.data?.items)) {
      setItems(res.data.items);
    } else {
      setError(res.error?.message || 'Unable to load notifications.');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const markAllRead = async () => {
    if (markingAll) return;
    setMarkingAll(true);
    try {
      // Backend contract: POST /api/v1/notifications/read-all
      const res = await apiClient.post(ENDPOINTS.NOTIFICATIONS_READ_ALL, {});
      if (res.success) {
        await load();
      } else {
        setError(res.error?.message || 'Unable to mark notifications as read.');
      }
    } finally {
      setMarkingAll(false);
    }
  };

  const markOneRead = async (item: NotificationRecord) => {
    if (item.isRead) return;
    const res = await apiClient.patch(ENDPOINTS.NOTIFICATION_READ(item._id), {});
    if (res.success) {
      setItems((prev) =>
        prev.map((n) => (n._id === item._id ? { ...n, isRead: true } : n))
      );
    }
  };

  const unreadCount = useMemo(() => getUnreadNotificationsCount(items), [items]);
  const visible = useMemo(
    () => (unreadOnly ? items.filter((n) => !n.isRead) : items),
    [items, unreadOnly]
  );

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn} accessibilityLabel="Go back">
          <ArrowLeft size={20} color={colors.navy.primary} />
        </Pressable>
        <Text style={styles.headerTitle}>
          Notifications{unreadCount > 0 ? ` (${unreadCount})` : ''}
        </Text>
        <Button
          label="Mark Read"
          variant="outline"
          size="sm"
          loading={markingAll}
          disabled={unreadCount === 0}
          onPress={() => void markAllRead()}
        />
      </View>

      <View style={styles.chipRow}>
        <Pressable
          onPress={() => setUnreadOnly(false)}
          style={[styles.chip, !unreadOnly && styles.chipActive]}
        >
          <Text style={[styles.chipText, !unreadOnly && styles.chipTextActive]}>
            All ({items.length})
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setUnreadOnly(true)}
          style={[styles.chip, unreadOnly && styles.chipActive]}
        >
          <Text style={[styles.chipText, unreadOnly && styles.chipTextActive]}>
            Unread ({unreadCount})
          </Text>
        </Pressable>
      </View>

      <FlatList
        data={visible}
        keyExtractor={(n) => n._id}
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
              <ErrorPanel title="Unable to load notifications" message={error} onRetry={() => void load()} />
            ) : (
              <EmptyState
                title="All caught up"
                description={unreadOnly ? 'No unread notifications.' : 'No notifications right now.'}
              />
            )
          ) : undefined
        }
        renderItem={({ item }) => (
          <Card
            onPress={() => void markOneRead(item)}
            style={[styles.card, !item.isRead && styles.unread]}
          >
            <View style={styles.rowBetween}>
              <Text style={styles.title} numberOfLines={2}>{item.title}</Text>
              <Text style={styles.time}>{formatShortTimestamp(item.createdAt)}</Text>
            </View>
            <Text style={styles.body}>{item.message}</Text>
          </Card>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.base,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.brand.cardBorder,
  },
  iconBtn: { padding: 4 },
  headerTitle: { ...typography.h3, color: colors.navy.primary, flex: 1 },
  chipRow: { flexDirection: 'row', gap: spacing.xs, paddingHorizontal: spacing.base, paddingTop: spacing.sm },
  chip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.brand.cardBorder,
    backgroundColor: colors.white,
  },
  chipActive: { backgroundColor: colors.brand.cyanDark, borderColor: colors.brand.cyanDark },
  chipText: { fontSize: 11, fontFamily: 'Inter_600SemiBold', color: colors.slate.muted },
  chipTextActive: { color: colors.white },
  list: { padding: spacing.base, gap: spacing.sm },
  card: { gap: 4, borderColor: colors.brand.cardBorder, borderRadius: radii.xl },
  unread: { borderColor: colors.brand.cyan, backgroundColor: colors.semantic.infoBg },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.xs },
  title: { ...typography.bodySmall, fontFamily: 'Inter_700Bold', color: colors.navy.primary, flex: 1 },
  time: { fontSize: 10, color: colors.slate.muted },
  body: { ...typography.caption, color: colors.slate.body },
});
