import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { AdminModuleMenuButton } from '@/components/admin/AdminModuleMenu';
import { PrimaryButton, SecondaryButton } from '@/components/common/Buttons';
import { EmptyState, ErrorMessage, LoadingIndicator } from '@/components/common/Feedback';
import { apiClient, extractList } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { colors, radii, spacing, typography } from '@/theme';

export default function AdminCmsScreen() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'blog' | 'faqs' | 'reviews'>('blog');
  const [busyId, setBusyId] = useState<string | null>(null);

  const blogQuery = useQuery({
    queryKey: ['admin-cms-blog'],
    enabled: tab === 'blog',
    queryFn: () => apiClient<unknown>(ENDPOINTS.CMS_ADMIN_BLOG),
  });
  const faqsQuery = useQuery({
    queryKey: ['admin-cms-faqs'],
    enabled: tab === 'faqs',
    queryFn: () => apiClient<unknown>(ENDPOINTS.CMS_ADMIN_FAQS),
  });
  const reviewsQuery = useQuery({
    queryKey: ['admin-cms-reviews'],
    enabled: tab === 'reviews',
    queryFn: () => apiClient<unknown>(ENDPOINTS.MP_ADMIN_REVIEWS),
  });

  const activeQuery = tab === 'blog' ? blogQuery : tab === 'faqs' ? faqsQuery : reviewsQuery;
  const list = extractList<Record<string, unknown>>(activeQuery.data?.data);

  const togglePublish = async (id: string, nextStatus: string) => {
    setBusyId(id);
    try {
      if (tab === 'blog') {
        await apiClient(ENDPOINTS.CMS_ADMIN_BLOG_BY_ID(id), { method: 'PATCH', body: JSON.stringify({ status: nextStatus }) });
      } else if (tab === 'faqs') {
        await apiClient(ENDPOINTS.CMS_ADMIN_FAQ_BY_ID(id), { method: 'PATCH', body: JSON.stringify({ status: nextStatus }) });
      } else {
        await apiClient(ENDPOINTS.MP_ADMIN_REVIEW_MODERATE(id), { method: 'PATCH', body: JSON.stringify({ status: nextStatus }) });
      }
      await queryClient.invalidateQueries({ queryKey: [`admin-cms-${tab}`] });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <ScreenContainer edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Content & CMS" showBack rightAction={<AdminModuleMenuButton />} />
      <View style={styles.tabs}>
        {(['blog', 'faqs', 'reviews'] as const).map((t) => (
          <Pressable key={t} onPress={() => setTab(t)} style={[styles.tabBtn, tab === t && styles.tabBtnActive]}>
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>{t.toUpperCase()}</Text>
          </Pressable>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {activeQuery.isLoading ? (
          <LoadingIndicator label={`Loading ${tab}...`} />
        ) : activeQuery.data && !activeQuery.data.success ? (
          <ErrorMessage message={activeQuery.data.error?.message || `Failed to load ${tab}.`} onRetry={() => activeQuery.refetch()} />
        ) : list.length === 0 ? (
          <EmptyState title={`No ${tab} items`} description="CMS content appears here." />
        ) : (
          list.map((item) => {
            const id = String(item._id || '');
            const title = String(item.title || item.question || item.comment || id);
            const status = String(item.status || 'DRAFT');
            return (
              <View key={id} style={styles.card}>
                <Text style={styles.title}>{title}</Text>
                <Text style={styles.meta}>Status: {status}</Text>
                <View style={styles.row}>
                  <PrimaryButton
                    label={tab === 'reviews' ? 'Approve' : 'Publish'}
                    loading={busyId === id}
                    onPress={() => togglePublish(id, tab === 'reviews' ? 'APPROVED' : 'PUBLISHED')}
                    style={styles.flexBtn}
                  />
                  <SecondaryButton
                    label={tab === 'reviews' ? 'Hide' : 'Unpublish'}
                    disabled={busyId === id}
                    onPress={() => togglePublish(id, tab === 'reviews' ? 'REJECTED' : 'DRAFT')}
                    style={styles.flexBtn}
                  />
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: spacing.xs, paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  tabBtn: { flex: 1, minHeight: 38, borderRadius: radii.pill, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  tabBtnActive: { backgroundColor: colors.primary },
  tabText: { fontSize: 11, fontWeight: '600', color: colors.textSecondary },
  tabTextActive: { color: colors.onPrimary },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  card: { backgroundColor: colors.card, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.lg, marginBottom: spacing.md },
  title: { ...typography.h3, color: colors.text },
  meta: { ...typography.caption, color: colors.textMuted, marginTop: 4 },
  row: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  flexBtn: { flex: 1 },
});
