import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, Pressable, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, FileText } from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { EmptyState } from '../../src/components/common/EmptyState';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { DocRecord } from '../../src/api/marketplaceTypes';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function CustomerDocumentsScreen() {
  const router = useRouter();
  const [docs, setDocs] = useState<DocRecord[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const res = await apiClient<DocRecord[]>(ENDPOINTS.DOCUMENTS_MY);
    if (res.success && Array.isArray(res.data)) setDocs(res.data);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <ArrowLeft size={20} color={colors.navy.primary} />
        </Pressable>
        <Text style={styles.headerTitle}>My Documents ({docs.length})</Text>
      </View>
      <FlatList
        data={docs}
        keyExtractor={(d) => d._id}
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
        ListEmptyComponent={<EmptyState title="No documents uploaded" description="Documents attached to your bookings appear here." />}
        renderItem={({ item }) => (
          <Card style={styles.card}>
            <View style={styles.row}>
              <FileText size={18} color={colors.brand.cyanDark} />
              <View style={styles.flex}>
                <Text style={styles.title}>{item.title || item.fileName}</Text>
                <Text style={styles.meta}>
                  {Math.max(1, Math.round((item.sizeBytes || 0) / 1024))} KB · {new Date(item.createdAt).toLocaleDateString()}
                </Text>
              </View>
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
  card: { borderColor: colors.brand.cardBorder, backgroundColor: colors.brand.cardBg, borderRadius: radii.xl },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
  title: { ...typography.bodySmall, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
  meta: { ...typography.caption, color: colors.slate.muted },
});
