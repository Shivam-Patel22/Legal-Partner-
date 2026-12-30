import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { Button } from '../../src/components/common/Button';
import { TextField } from '../../src/components/common/TextField';
import { EmptyState } from '../../src/components/common/EmptyState';
import { ErrorPanel } from '../../src/components/common/ErrorPanel';
import { Skeleton } from '../../src/components/common/Skeleton';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { AdminJobRow } from '../../src/api/marketplaceTypes';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function AdminJobsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [newCategory, setNewCategory] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const { data: jobs = [], isLoading, isError, isRefetching, refetch } = useQuery<AdminJobRow[]>({
    queryKey: ['admin-jobs'],
    queryFn: async () => {
      const res = await apiClient<AdminJobRow[]>(ENDPOINTS.JOB_ADMIN_LISTINGS);
      if (!res.success || !Array.isArray(res.data)) {
        throw new Error(res.error?.message || 'Unable to load job postings.');
      }
      return res.data;
    },
  });

  const handleStatus = async (jobId: string, status: string) => {
    const res = await apiClient(ENDPOINTS.JOB_ADMIN_STATUS(jobId), {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (res.success) {
      setNotice(`Updated job status to ${status}.`);
      await queryClient.invalidateQueries({ queryKey: ['admin-jobs'] });
      await queryClient.invalidateQueries({ queryKey: ['public-jobs'] });
    } else {
      setNotice(res.error?.message || 'Unable to update status.');
    }
  };

  const handleAddCategory = async () => {
    if (!newCategory.trim()) return;
    const res = await apiClient(ENDPOINTS.JOB_ADMIN_CATEGORIES, {
      method: 'POST',
      body: JSON.stringify({ name: newCategory.trim() }),
    });
    if (res.success) {
      setNewCategory('');
      setNotice('Job category added.');
    } else {
      setNotice(res.error?.message || 'Unable to add category.');
    }
  };

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn} accessibilityRole="button">
          <ArrowLeft size={20} color={colors.navy.primary} />
        </Pressable>
        <Text style={styles.headerTitle}>Jobs Moderation</Text>
      </View>

      <FlatList
        data={isLoading || isError ? [] : jobs}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />
        }
        ListHeaderComponent={
          <Card style={styles.card}>
            {notice ? <Text style={styles.noticeText}>{notice}</Text> : null}
            <TextField
              label="Add Job Category"
              value={newCategory}
              onChangeText={setNewCategory}
              placeholder="e.g. Taxation"
            />
            <Button label="Add Category" onPress={() => void handleAddCategory()} />
          </Card>
        }
        renderItem={({ item }) => (
          <Card style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.flex}>
                <Text style={styles.title}>{item.jobTitle}</Text>
                <Text style={styles.meta}>
                  {item.companyName} · {item.jobCategory} · {item.applicationCount} Applicants
                </Text>
              </View>
              <Badge
                label={item.status}
                tone={item.status === 'PUBLISHED' ? 'success' : 'neutral'}
                size="sm"
              />
            </View>
            <View style={styles.actionRow}>
              <Button label="Publish" variant="primary" onPress={() => void handleStatus(item._id, 'PUBLISHED')} />
              <Button label="Pause" variant="outline" onPress={() => void handleStatus(item._id, 'PAUSED')} />
              <Button label="Close" variant="danger" onPress={() => void handleStatus(item._id, 'CLOSED')} />
            </View>
          </Card>
        )}
        ListEmptyComponent={
          isLoading ? (
            <View style={styles.gap}>
              <Skeleton height={100} />
              <Skeleton height={100} />
            </View>
          ) : isError ? (
            <ErrorPanel
              title="Unable to load jobs"
              message="Please check your connection and pull down to retry."
              onRetry={() => void refetch()}
            />
          ) : (
            <EmptyState title="No job postings yet" description="Provider vacancies will appear here for moderation." />
          )
        }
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
  headerTitle: { ...typography.h3, color: colors.navy.primary },
  listContent: { padding: spacing.base, gap: spacing.sm, paddingBottom: spacing['3xl'] },
  card: {
    gap: spacing.xs,
    borderColor: colors.brand.cardBorder,
    backgroundColor: colors.white,
    borderRadius: radii.xl,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1, minWidth: 0 },
  title: { ...typography.bodyMedium, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
  meta: { ...typography.caption, color: colors.slate.muted },
  noticeText: { ...typography.caption, fontFamily: 'Inter_700Bold', color: colors.semantic.successText },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: 4 },
  gap: { gap: spacing.sm },
});
