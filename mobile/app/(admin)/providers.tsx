import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl } from 'react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { Button } from '../../src/components/common/Button';
import { EmptyState } from '../../src/components/common/EmptyState';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { CompanySummary } from '../../src/api/marketplaceTypes';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function AdminProvidersScreen() {
  const [providers, setProviders] = useState<CompanySummary[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const res = await apiClient<CompanySummary[]>(ENDPOINTS.MP_ADMIN_PROVIDERS);
    if (res.success && Array.isArray(res.data)) setProviders(res.data);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const setVerification = async (id: string, status: 'VERIFIED' | 'REJECTED') => {
    await apiClient.patch(ENDPOINTS.MP_ADMIN_PROVIDER_VERIFY(id), { status });
    await load();
  };

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Service Providers</Text>
      </View>
      <FlatList
        data={providers}
        keyExtractor={(p) => p._id}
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
        ListEmptyComponent={<EmptyState title="No providers found" description="Registered companies appear here." />}
        renderItem={({ item }) => (
          <Card style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.name}>{item.name}</Text>
              <Badge
                label={item.verificationStatus || 'PENDING'}
                tone={item.verificationStatus === 'VERIFIED' ? 'success' : item.verificationStatus === 'REJECTED' ? 'error' : 'warning'}
                size="sm"
              />
            </View>
            {item.headquarters && <Text style={styles.meta}>{item.headquarters}</Text>}
            {item.verificationStatus !== 'VERIFIED' && (
              <View style={styles.actions}>
                <Button label="Verify" size="sm" onPress={() => setVerification(item._id, 'VERIFIED')} />
                <Button label="Reject" variant="danger" size="sm" onPress={() => setVerification(item._id, 'REJECTED')} />
              </View>
            )}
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
  name: { ...typography.bodyMedium, fontFamily: 'Inter_700Bold', color: colors.navy.primary, flex: 1 },
  meta: { ...typography.caption, color: colors.slate.muted },
  actions: { flexDirection: 'row', gap: spacing.xs, marginTop: spacing.xs },
});
