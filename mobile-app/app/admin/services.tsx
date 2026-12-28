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

export default function AdminServicesScreen() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'services' | 'categories' | 'jobs'>('services');
  const [busyId, setBusyId] = useState<string | null>(null);

  const servicesQuery = useQuery({
    queryKey: ['admin-services'],
    enabled: tab === 'services',
    queryFn: () => apiClient<unknown>(ENDPOINTS.MP_ADMIN_SERVICES),
  });
  const categoriesQuery = useQuery({
    queryKey: ['admin-categories'],
    enabled: tab === 'categories',
    queryFn: () => apiClient<unknown>(ENDPOINTS.MP_ADMIN_CATEGORIES),
  });
  const jobsQuery = useQuery({
    queryKey: ['admin-jobs'],
    enabled: tab === 'jobs',
    queryFn: () => apiClient<unknown>(ENDPOINTS.JOBS_ADMIN_LISTINGS),
  });

  const activeQuery = tab === 'services' ? servicesQuery : tab === 'categories' ? categoriesQuery : jobsQuery;
  const list = extractList<Record<string, unknown>>(activeQuery.data?.data);

  const moderate = async (id: string, approve: boolean) => {
    setBusyId(id);
    try {
      if (tab === 'services') {
        await apiClient(ENDPOINTS.MP_ADMIN_SERVICE_MODERATE(id), {
          method: 'PATCH',
          body: JSON.stringify({ status: approve ? 'ACTIVE' : 'REJECTED' }),
        });
      } else if (tab === 'categories') {
        await apiClient(ENDPOINTS.MP_ADMIN_CATEGORY_REVIEW(id), {
          method: 'PATCH',
          body: JSON.stringify({
            action: approve ? 'APPROVE' : 'REJECT',
            rejectionReason: approve ? undefined : 'Rejected by admin',
          }),
        });
      } else {
        await apiClient(ENDPOINTS.JOBS_ADMIN_STATUS(id), {
          method: 'PATCH',
          body: JSON.stringify({ status: approve ? 'PUBLISHED' : 'REJECTED' }),
        });
      }
      await queryClient.invalidateQueries({ queryKey: [`admin-${tab}`] });
      await queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <ScreenContainer edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Service & Category Mgmt" showBack rightAction={<AdminModuleMenuButton />} />
      <View style={styles.tabs}>
        {(['services', 'categories', 'jobs'] as const).map((t) => (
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
          <EmptyState title={`No ${tab} found`} description="Records appear here." />
        ) : (
          list.map((item) => {
            const id = String(item._id || '');
            const title = String(item.title || item.name || id);
            const status = String(item.status || item.approvalStatus || 'PENDING');
            return (
              <View key={id} style={styles.card}>
                <Text style={styles.title}>{title}</Text>
                <Text style={styles.meta}>Status: {status}</Text>
                <View style={styles.row}>
                  <PrimaryButton label="Approve / Publish" loading={busyId === id} onPress={() => moderate(id, true)} style={styles.flexBtn} />
                  <SecondaryButton label="Reject" disabled={busyId === id} onPress={() => moderate(id, false)} style={styles.flexBtn} />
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
