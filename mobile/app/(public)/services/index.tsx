import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, TextInput, FlatList, Pressable, RefreshControl } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Search, ArrowRight } from 'lucide-react-native';
import { Screen } from '../../../src/components/common/Screen';
import { Card } from '../../../src/components/common/Card';
import { Badge } from '../../../src/components/common/Badge';
import { EmptyState } from '../../../src/components/common/EmptyState';
import { ErrorPanel } from '../../../src/components/common/ErrorPanel';
import { apiClient } from '../../../src/api/client';
import { ENDPOINTS } from '../../../src/api/endpoints';
import { CatalogueService } from '../../../src/api/marketplaceTypes';
import { colors, radii, spacing } from '../../../src/theme/tokens';
import { typography } from '../../../src/theme/typography';

export default function ServicesListScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ search?: string; category?: string }>();
  const [search, setSearch] = useState(params.search || '');
  const [items, setItems] = useState<CatalogueService[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadServices = useCallback(async (query?: string) => {
    setLoading(true);
    setError(null);
    const qs = new URLSearchParams();
    if (query?.trim()) qs.set('search', query.trim());
    if (params.category) qs.set('category', String(params.category));
    const url = qs.toString() ? `${ENDPOINTS.CATALOGUE}?${qs.toString()}` : ENDPOINTS.CATALOGUE;
    const res = await apiClient<CatalogueService[]>(url);
    if (res.success && Array.isArray(res.data)) {
      setItems(res.data);
    } else {
      setError(res.error?.message || 'Unable to load legal services right now.');
    }
    setLoading(false);
  }, [params.category]);

  useEffect(() => {
    loadServices(search);
  }, [loadServices]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadServices(search);
    setRefreshing(false);
  };

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <ArrowLeft size={20} color={colors.navy.primary} />
        </Pressable>
        <Text style={styles.headerTitle}>
          {params.category ? String(params.category) : 'Standard Legal Services'}
        </Text>
      </View>

      <View style={styles.searchWrap}>
        <View style={styles.searchBar}>
          <Search size={16} color={colors.slate.muted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            onSubmitEditing={() => loadServices(search)}
            placeholder="Filter legal services..."
            placeholderTextColor={colors.slate.muted}
            style={styles.searchInput}
          />
          <Pressable onPress={() => loadServices(search)} style={styles.goBtn}>
            <Text style={styles.goText}>Filter</Text>
          </Pressable>
        </View>
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          !loading ? (
            error ? (
              <ErrorPanel
                title="Unable to load services"
                message={error}
                onRetry={() => void loadServices(search)}
              />
            ) : (
              <EmptyState
                title="No services found"
                description="Try adjusting your search or browse all practice categories."
              />
            )
          ) : undefined
        }
        renderItem={({ item }) => (
          <Card
            onPress={() => router.push(`/(public)/services/${item.slug}` as never)}
            style={styles.card}
          >
            <View style={styles.rowBetween}>
              <Text style={styles.catLabel}>{item.categoryName}</Text>
              <Badge
                label={
                  (item.providerCount || 0) > 0
                    ? `${item.providerCount} Provider${item.providerCount === 1 ? '' : 's'}`
                    : 'Enquiry Open'
                }
                tone={(item.providerCount || 0) > 0 ? 'info' : 'neutral'}
                size="sm"
              />
            </View>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.desc} numberOfLines={2}>
              {item.shortDescription}
            </Text>
            <View style={styles.footer}>
              <Text style={styles.exploreText}>Explore Service</Text>
              <ArrowRight size={14} color={colors.brand.cyanDark} />
            </View>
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
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm + 2,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.brand.cardBorder,
  },
  iconBtn: { padding: 4 },
  headerTitle: { ...typography.h3, color: colors.navy.primary, flex: 1 },
  searchWrap: { padding: spacing.base, paddingBottom: spacing.xs },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.brand.cardBorder,
    borderRadius: radii.lg,
    paddingHorizontal: spacing.sm + 2,
    minHeight: 44,
    gap: spacing.xs,
  },
  searchInput: { flex: 1, ...typography.bodySmall, color: colors.slate.dark },
  goBtn: { backgroundColor: colors.brand.cyan, paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radii.md },
  goText: { ...typography.caption, color: colors.white, fontFamily: 'Inter_700Bold' },
  list: { padding: spacing.base, gap: spacing.sm, paddingBottom: spacing['3xl'] },
  card: {
    backgroundColor: colors.brand.cardBg,
    borderColor: colors.brand.cardBorder,
    borderRadius: radii.xl,
    padding: spacing.md,
    gap: 6,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.xs },
  catLabel: { fontSize: 10, fontFamily: 'Inter_700Bold', letterSpacing: 0.6, color: colors.brand.cyanDark, textTransform: 'uppercase', flex: 1 },
  title: { ...typography.bodyMedium, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
  desc: { ...typography.bodySmall, color: colors.slate.body },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: spacing.xs, borderTopWidth: 1, borderTopColor: colors.slate.border, marginTop: 4 },
  exploreText: { ...typography.bodySmall, fontFamily: 'Inter_700Bold', color: colors.brand.cyanDark },
});
