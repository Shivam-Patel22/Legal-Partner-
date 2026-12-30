import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, ShieldCheck, MapPin } from 'lucide-react-native';
import { Screen } from '../../../src/components/common/Screen';
import { Card } from '../../../src/components/common/Card';
import { EmptyState } from '../../../src/components/common/EmptyState';
import { apiClient } from '../../../src/api/client';
import { ENDPOINTS } from '../../../src/api/endpoints';
import { CompanySummary } from '../../../src/api/marketplaceTypes';
import { colors, radii, spacing } from '../../../src/theme/tokens';
import { typography } from '../../../src/theme/typography';

export default function CompaniesListScreen() {
  const router = useRouter();
  const [items, setItems] = useState<CompanySummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient<{ items?: CompanySummary[] } | CompanySummary[]>(ENDPOINTS.COMPANIES)
      .then((res) => {
        if (res.success && res.data) {
          setItems(Array.isArray(res.data) ? res.data : res.data.items || []);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <ArrowLeft size={20} color={colors.navy.primary} />
        </Pressable>
        <Text style={styles.headerTitle}>Verified Law Firms</Text>
      </View>
      <FlatList
        data={items}
        keyExtractor={(c) => c._id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={!loading ? <EmptyState title="No providers found" description="Check back soon for verified firms." /> : undefined}
        renderItem={({ item }) => (
          <Card onPress={() => router.push(`/(public)/companies/${item.slug}` as never)} style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.name}>{item.name}</Text>
              {item.verificationStatus === 'VERIFIED' && <ShieldCheck size={16} color={colors.brand.cyan} />}
            </View>
            {item.introduction && <Text style={styles.desc} numberOfLines={2}>{item.introduction}</Text>}
            {item.headquarters && (
              <View style={styles.locRow}>
                <MapPin size={12} color={colors.slate.muted} />
                <Text style={styles.meta}>{item.headquarters}</Text>
              </View>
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
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { ...typography.bodyMedium, fontFamily: 'Inter_700Bold', color: colors.navy.primary, flex: 1 },
  desc: { ...typography.bodySmall, color: colors.slate.body },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  meta: { ...typography.caption, color: colors.slate.muted },
});
