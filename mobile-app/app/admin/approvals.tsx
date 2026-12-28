import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { AdminModuleMenuButton } from '@/components/admin/AdminModuleMenu';
import { CustomTextInput } from '@/components/forms/Inputs';
import { PrimaryButton, SecondaryButton } from '@/components/common/Buttons';
import { EmptyState, ErrorMessage, LoadingIndicator } from '@/components/common/Feedback';
import { apiClient, extractList } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { colors, radii, spacing, typography } from '@/theme';

type ApprovalTab = 'access' | 'providers' | 'categories' | 'services';

export default function AdminApprovalsScreen() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<ApprovalTab>('access');
  const [remarks, setRemarks] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const accessQuery = useQuery({
    queryKey: ['admin-approvals-access'],
    enabled: tab === 'access',
    queryFn: () => apiClient<unknown>(ENDPOINTS.ADMIN_ACCESS_REQUESTS),
  });
  const providersQuery = useQuery({
    queryKey: ['admin-approvals-providers'],
    enabled: tab === 'providers',
    queryFn: () => apiClient<unknown>(ENDPOINTS.MP_ADMIN_PROVIDERS),
  });
  const categoriesQuery = useQuery({
    queryKey: ['admin-approvals-categories'],
    enabled: tab === 'categories',
    queryFn: () => apiClient<unknown>(ENDPOINTS.MP_ADMIN_CATEGORIES),
  });
  const servicesQuery = useQuery({
    queryKey: ['admin-approvals-services'],
    enabled: tab === 'services',
    queryFn: () => apiClient<unknown>(ENDPOINTS.MP_ADMIN_SERVICES),
  });

  const act = async (id: string, fn: () => Promise<{ success: boolean; error?: { message: string } }>) => {
    if (busyId) return;
    setError(null);
    setBusyId(id);
    try {
      const res = await fn();
      if (!res.success) setError(res.error?.message || 'Action failed.');
      else {
        setRemarks('');
        await queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
        await queryClient.invalidateQueries({ queryKey: [`admin-approvals-${tab}`] });
      }
    } finally {
      setBusyId(null);
    }
  };

  const activeQuery =
    tab === 'access'
      ? accessQuery
      : tab === 'providers'
        ? providersQuery
        : tab === 'categories'
          ? categoriesQuery
          : servicesQuery;

  const list = extractList<Record<string, unknown>>(activeQuery.data?.data);

  return (
    <ScreenContainer edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Approvals Queue" showBack rightAction={<AdminModuleMenuButton />} />
      <View style={styles.tabs}>
        {(['access', 'providers', 'categories', 'services'] as const).map((t) => (
          <Pressable
            key={t}
            onPress={() => setTab(t)}
            style={[styles.tabBtn, tab === t && styles.tabBtnActive]}
          >
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
              {t.toUpperCase()}
            </Text>
          </Pressable>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {error ? <ErrorMessage message={error} /> : null}
        <CustomTextInput
          label="Review Remarks / Rejection Reason (Optional)"
          value={remarks}
          onChangeText={setRemarks}
          placeholder="Notes for audit log..."
        />

        {activeQuery.isLoading ? (
          <LoadingIndicator label="Loading queue..." />
        ) : list.length === 0 ? (
          <EmptyState title="No records in queue" description="All items reviewed." />
        ) : (
          list.map((item) => {
            const id = String(item._id || '');
            const title = String(item.fullName || item.name || item.title || id);
            const status = String(
              item.status || item.verificationStatus || item.approvalStatus || 'PENDING'
            );
            return (
              <View key={id} style={styles.card}>
                <Text style={styles.title}>{title}</Text>
                <Text style={styles.meta}>Status: {status}</Text>
                <View style={styles.row}>
                  <PrimaryButton
                    label="Approve"
                    loading={busyId === id}
                    style={styles.flexBtn}
                    onPress={() => {
                      if (tab === 'access') {
                        return act(id, () =>
                          apiClient(ENDPOINTS.ADMIN_ACCESS_REQUEST_APPROVE(id), {
                            method: 'POST',
                            body: JSON.stringify({ notes: remarks || undefined }),
                          })
                        );
                      }
                      if (tab === 'providers') {
                        return act(id, () =>
                          apiClient(ENDPOINTS.MP_ADMIN_PROVIDER_VERIFY(id), {
                            method: 'PATCH',
                            body: JSON.stringify({ verificationStatus: 'VERIFIED', notes: remarks || undefined }),
                          })
                        );
                      }
                      if (tab === 'categories') {
                        return act(id, () =>
                          apiClient(ENDPOINTS.MP_ADMIN_CATEGORY_REVIEW(id), {
                            method: 'PATCH',
                            body: JSON.stringify({ approvalStatus: 'APPROVED', notes: remarks || undefined }),
                          })
                        );
                      }
                      return act(id, () =>
                        apiClient(ENDPOINTS.MP_ADMIN_SERVICE_MODERATE(id), {
                          method: 'PATCH',
                          body: JSON.stringify({ status: 'ACTIVE', notes: remarks || undefined }),
                        })
                      );
                    }}
                  />
                  <SecondaryButton
                    label="Reject"
                    disabled={busyId === id}
                    style={styles.flexBtn}
                    onPress={() => {
                      if (tab === 'access') {
                        return act(id, () =>
                          apiClient(ENDPOINTS.ADMIN_ACCESS_REQUEST_REJECT(id), {
                            method: 'POST',
                            body: JSON.stringify({ reason: remarks || 'Rejected by admin' }),
                          })
                        );
                      }
                      if (tab === 'providers') {
                        return act(id, () =>
                          apiClient(ENDPOINTS.MP_ADMIN_PROVIDER_VERIFY(id), {
                            method: 'PATCH',
                            body: JSON.stringify({ verificationStatus: 'REJECTED', reason: remarks || 'Rejected by admin' }),
                          })
                        );
                      }
                      if (tab === 'categories') {
                        return act(id, () =>
                          apiClient(ENDPOINTS.MP_ADMIN_CATEGORY_REVIEW(id), {
                            method: 'PATCH',
                            body: JSON.stringify({ approvalStatus: 'REJECTED', reason: remarks || 'Rejected' }),
                          })
                        );
                      }
                      return act(id, () =>
                        apiClient(ENDPOINTS.MP_ADMIN_SERVICE_MODERATE(id), {
                          method: 'PATCH',
                          body: JSON.stringify({ status: 'REJECTED', reason: remarks || 'Rejected' }),
                        })
                      );
                    }}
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
