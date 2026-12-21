import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl } from 'react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { EmptyState } from '../../src/components/common/EmptyState';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { ServiceListing } from '../../src/api/marketplaceTypes';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function ProviderServicesScreen() {
  const [services, setServices] = useState<ServiceListing[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const res = await apiClient<ServiceListing[]>(ENDPOINTS.SERVICES_MY);
    if (res.success && Array.isArray(res.data)) setServices(res.data);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Services</Text>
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
        ListEmptyComponent={<EmptyState title="No services published" description="Published services from your firm appear here." />}
        renderItem={({ item }) => (
          <Card style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.title}>{item.title}</Text>
              <Badge label={item.status || 'ACTIVE'} tone={item.status === 'ACTIVE' ? 'success' : 'neutral'} size="sm" />
            </View>
            <Text style={styles.desc} numberOfLines={2}>{item.shortDescription}</Text>
            <Text style={styles.price}>
              {item.pricingModel === 'QUOTATION' || item.price === undefined
                ? 'Custom Quote'
                : `${item.currency} ${item.price.toLocaleString()}`}
            </Text>
          </Card>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { padding: spacing.base, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.brand.cardBorder },
  headerTitle: { ...typography.h2, color: colors.navy.primary },
  list: { padding: spacing.base, gap: spacing.sm },
  card: { gap: 6, borderColor: colors.brand.cardBorder, backgroundColor: colors.brand.cardBg, borderRadius: radii.xl },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.xs },
  title: { ...typography.bodyMedium, fontWeight: '700', color: colors.navy.primary, flex: 1 },
  desc: { ...typography.bodySmall, color: colors.slate.body },
  price: { ...typography.bodySmall, fontWeight: '700', color: colors.brand.cyanDark },
});
