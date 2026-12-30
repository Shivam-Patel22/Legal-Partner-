import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, FlatList } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { Screen } from '../../../src/components/common/Screen';
import { Card } from '../../../src/components/common/Card';
import { Badge } from '../../../src/components/common/Badge';
import { EmptyState } from '../../../src/components/common/EmptyState';
import { apiClient } from '../../../src/api/client';
import { ENDPOINTS } from '../../../src/api/endpoints';
import { BlogPost } from '../../../src/api/marketplaceTypes';
import { colors, radii, spacing } from '../../../src/theme/tokens';
import { typography } from '../../../src/theme/typography';

export default function BlogListScreen() {
  const router = useRouter();
  const [items, setItems] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient<BlogPost[]>(ENDPOINTS.CMS_BLOG)
      .then((res) => {
        if (res.success && Array.isArray(res.data)) setItems(res.data);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <ArrowLeft size={20} color={colors.navy.primary} />
        </Pressable>
        <Text style={styles.headerTitle}>Insights &amp; Blog</Text>
      </View>
      <FlatList
        data={items}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={!loading ? <EmptyState title="No articles yet" description="Legal insights and publications will appear here." /> : undefined}
        renderItem={({ item }) => (
          <Card style={styles.card}>
            {item.category && <Badge label={item.category} tone="info" size="sm" />}
            <Text style={styles.title}>{item.title}</Text>
            {item.excerpt && <Text style={styles.desc} numberOfLines={3}>{item.excerpt}</Text>}
            {item.authorName && <Text style={styles.meta}>By {item.authorName}</Text>}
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
  desc: { ...typography.bodySmall, color: colors.slate.body, lineHeight: 19 },
  meta: { ...typography.caption, color: colors.slate.muted },
});
