import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { Button } from '../../src/components/common/Button';
import { EmptyState } from '../../src/components/common/EmptyState';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { ServiceListing } from '../../src/api/marketplaceTypes';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function AdminServicesScreen() {
  const router = useRouter();
  const [services, setServices] = useState<ServiceListing[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const res = await apiClient<ServiceListing[]>(ENDPOINTS.MP_ADMIN_SERVICES);
    if (res.success && Array.isArray(res.data)) setServices(res.data);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const setStatus = async (id: string, status: 'ACTIVE' | 'PAUSED') => {
    await apiClient.patch(ENDPOINTS.MP_ADMIN_SERVICE_STATUS(id), { status });
    await load();
  };

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <ArrowLeft size={20} color={colors.navy.primary} />
        </Pressable>
        <Text style={styles.headerTitle}>Services ({services.length})</Text>
      </View>
      <FlatList
        data={services}
        keyExtractor={(s) => s._id}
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
        ListEmptyComponent={<EmptyState title="No services found" description="Published services appear here." />}
        renderItem={({ item }) => (
          <Card style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.title}>{item.title}</Text>
              <Badge label={item.status || 'ACTIVE'} tone={item.status === 'ACTIVE' ? 'success' : 'warning'} size="sm" />
            </View>
            {item.companyId?.name && <Text style={styles.meta}>{item.companyId.name}</Text>}
            <View style={styles.actions}>
              {item.status !== 'ACTIVE' ? (
                <Button label="Approve" size="sm" onPress={() => setStatus(item._id, 'ACTIVE')} />
              ) : (
                <Button label="Pause" variant="outline" size="sm" onPress={() => setStatus(item._id, 'PAUSED')} />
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
  meta: { ...typography.caption, color: colors.slate.muted },
  actions: { flexDirection: 'row', gap: spacing.xs, marginTop: 2 },
});
