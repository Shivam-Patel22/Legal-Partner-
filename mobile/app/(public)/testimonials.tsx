import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, FlatList } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { StarRating } from '../../src/components/common/StarRating';
import { EmptyState } from '../../src/components/common/EmptyState';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { TestimonialItem } from '../../src/api/marketplaceTypes';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function TestimonialsScreen() {
  const router = useRouter();
  const [items, setItems] = useState<TestimonialItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient<TestimonialItem[]>(ENDPOINTS.CMS_TESTIMONIALS)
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
        <Text style={styles.headerTitle}>Testimonials</Text>
      </View>
      <FlatList
        data={items}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={!loading ? <EmptyState title="No testimonials yet" description="Client stories will appear here." /> : undefined}
        renderItem={({ item }) => (
          <Card style={styles.card}>
            {typeof item.rating === 'number' && (
              <StarRating value={item.rating} readOnly size={16} />
            )}
            <Text style={styles.quote}>&ldquo;{item.quote}&rdquo;</Text>
            <Text style={styles.author}>
              {item.authorName}
              {item.companyName ? ` · ${item.companyName}` : ''}
            </Text>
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
  quote: { ...typography.bodySmall, color: colors.slate.body, fontStyle: 'italic', lineHeight: 20 },
  author: { ...typography.caption, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
});
