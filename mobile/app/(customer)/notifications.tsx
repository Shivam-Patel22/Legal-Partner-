import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Button } from '../../src/components/common/Button';
import { EmptyState } from '../../src/components/common/EmptyState';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { NotificationRecord } from '../../src/api/marketplaceTypes';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function CustomerNotificationsScreen() {
  const router = useRouter();
  const [items, setItems] = useState<NotificationRecord[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const res = await apiClient<{ items: NotificationRecord[] }>(ENDPOINTS.NOTIFICATIONS);
    if (res.success && res.data?.items) setItems(res.data.items);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const markAllRead = async () => {
    await apiClient.patch(ENDPOINTS.NOTIFICATIONS_READ_ALL, {});
    await load();
  };

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <ArrowLeft size={20} color={colors.navy.primary} />
        </Pressable>
        <Text style={styles.headerTitle}>Notifications</Text>
        <Button label="Mark Read" variant="outline" size="sm" onPress={markAllRead} />
      </View>
      <FlatList
        data={items}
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
        ListEmptyComponent={<EmptyState title="All caught up" description="No notifications right now." />}
        renderItem={({ item }) => (
          <Card style={[styles.card, !item.isRead && styles.unread]}>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.body}>{item.message}</Text>
          </Card>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.base, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.brand.cardBorder },
  iconBtn: { padding: 4 },
  headerTitle: { ...typography.h3, color: colors.navy.primary, flex: 1 },
  list: { padding: spacing.base, gap: spacing.sm },
  card: { gap: 4, borderColor: colors.brand.cardBorder, borderRadius: radii.xl },
  unread: { borderColor: colors.brand.cyan, backgroundColor: '#F0F9FF' },
  title: { ...typography.bodySmall, fontWeight: '700', color: colors.navy.primary },
  body: { ...typography.caption, color: colors.slate.body },
});
