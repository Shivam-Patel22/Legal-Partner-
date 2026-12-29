import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { AdminModuleMenuButton } from '@/components/admin/AdminModuleMenu';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { formatCurrency, getServiceModerationActions } from '@/components/admin/dataFormatters';
import { normalizeStatus } from '@/components/admin/statusUtils';
import { PrimaryButton, SecondaryButton } from '@/components/common/Buttons';
import { ConfirmationDialog } from '@/components/common/Modals';
import { EmptyState, ErrorMessage, LoadingIndicator } from '@/components/common/Feedback';
import { apiClient, extractList } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { colors, radii, spacing, typography } from '@/theme';

interface PendingModeration {
  id: string;
  title: string;
  action: 'approve' | 'reject' | 'pause' | 'reactivate';
}

export default function AdminServicesScreen() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'services' | 'categories' | 'jobs'>('services');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<PendingModeration | null>(null);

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

  const executeModeration = async () => {
    if (!confirmAction) return;
    const { id, action } = confirmAction;
    setConfirmAction(null);
    setBusyId(id);
    setError(null);
    try {
      let res: { success: boolean; error?: { message: string } };
      if (tab === 'services') {
        const nextStatus =
          action === 'approve' || action === 'reactivate'
            ? 'ACTIVE'
            : action === 'pause'
              ? 'PAUSED'
              : 'REJECTED';
        res = await apiClient(ENDPOINTS.MP_ADMIN_SERVICE_MODERATE(id), {
          method: 'PATCH',
          body: JSON.stringify({
            status: nextStatus,
            rejectionReason: action === 'reject' ? 'Rejected by admin' : undefined,
          }),
        });
      } else if (tab === 'categories') {
        res = await apiClient(ENDPOINTS.MP_ADMIN_CATEGORY_REVIEW(id), {
          method: 'PATCH',
          body: JSON.stringify({
            action: action === 'approve' ? 'APPROVE' : 'REJECT',
            rejectionReason: action === 'reject' ? 'Rejected by admin' : undefined,
          }),
        });
      } else {
        res = await apiClient(ENDPOINTS.JOBS_ADMIN_STATUS(id), {
          method: 'PATCH',
          body: JSON.stringify({ status: action === 'approve' ? 'PUBLISHED' : 'REJECTED' }),
        });
      }

      if (!res.success) {
        setError(res.error?.message || 'Action failed.');
        return;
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
        {error ? <ErrorMessage message={error} /> : null}
        {activeQuery.isLoading ? (
          <LoadingIndicator label={`Loading ${tab}...`} />
        ) : activeQuery.data && !activeQuery.data.success ? (
          <ErrorMessage
            message={activeQuery.data.error?.message || `Failed to load ${tab}.`}
            onRetry={() => activeQuery.refetch()}
          />
        ) : list.length === 0 ? (
          <EmptyState title={`No ${tab} found`} description="Records appear here." />
        ) : (
          list.map((item) => {
            const id = String(item._id || '');
            const title = String(item.title || item.name || id);
            const rawStatus =
              tab === 'categories'
                ? String(item.approvalStatus || item.status || 'PENDING')
                : String(item.status || item.approvalStatus || 'PENDING');
            const normalizedStatus = normalizeStatus(rawStatus);
            const actions = getServiceModerationActions(tab, normalizedStatus);

            const company =
              item.companyId && typeof item.companyId === 'object'
                ? (item.companyId as Record<string, unknown>)
                : null;
            const category =
              item.categoryId && typeof item.categoryId === 'object'
                ? (item.categoryId as Record<string, unknown>)
                : null;

            return (
              <View key={id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <Text style={styles.title}>{title}</Text>
                  <View style={styles.badges}>
                    <StatusBadge status={normalizedStatus} />
                    {item.approvedAt && normalizedStatus === 'ACTIVE' ? (
                      <StatusBadge status="APPROVED" />
                    ) : null}
                    {item.isFeatured ? <StatusBadge label="FEATURED" tone="info" /> : null}
                  </View>
                </View>

                {company?.name ? (
                  <Text style={styles.meta}>Provider: {String(company.name)}</Text>
                ) : null}
                {category?.name ? (
                  <Text style={styles.meta}>Category: {String(category.name)}</Text>
                ) : null}
                {typeof item.price === 'number' ? (
                  <Text style={styles.price}>
                    {formatCurrency(item.price, String(item.currency || 'INR'))}
                    {item.pricingModel ? ` • ${String(item.pricingModel).replace(/_/g, ' ')}` : ''}
                  </Text>
                ) : null}
                {item.shortDescription ? (
                  <Text style={styles.desc} numberOfLines={2}>
                    {String(item.shortDescription)}
                  </Text>
                ) : null}
                {item.rejectionReason && normalizedStatus === 'REJECTED' ? (
                  <Text style={styles.rejection}>Reason: {String(item.rejectionReason)}</Text>
                ) : null}

                {actions.canApprove || actions.canReject || actions.canPause || actions.canReactivate ? (
                  <View style={styles.row}>
                    {actions.canApprove ? (
                      <PrimaryButton
                        label={tab === 'jobs' ? 'Publish' : 'Approve & Activate'}
                        loading={busyId === id}
                        onPress={() => setConfirmAction({ id, title, action: 'approve' })}
                        style={styles.flexBtn}
                      />
                    ) : null}
                    {actions.canReactivate ? (
                      <PrimaryButton
                        label="Reactivate"
                        loading={busyId === id}
                        onPress={() => setConfirmAction({ id, title, action: 'reactivate' })}
                        style={styles.flexBtn}
                      />
                    ) : null}
                    {actions.canPause ? (
                      <SecondaryButton
                        label="Pause Listing"
                        disabled={busyId === id}
                        onPress={() => setConfirmAction({ id, title, action: 'pause' })}
                        style={styles.flexBtn}
                      />
                    ) : null}
                    {actions.canReject ? (
                      <SecondaryButton
                        label="Reject"
                        disabled={busyId === id}
                        onPress={() => setConfirmAction({ id, title, action: 'reject' })}
                        style={styles.flexBtn}
                      />
                    ) : null}
                  </View>
                ) : null}
              </View>
            );
          })
        )}
      </ScrollView>

      <ConfirmationDialog
        visible={!!confirmAction}
        title="Confirm Service Action"
        message={
          confirmAction
            ? `${confirmAction.action.toUpperCase()} "${confirmAction.title}"?`
            : ''
        }
        confirmLabel={confirmAction ? confirmAction.action.toUpperCase() : 'Confirm'}
        loading={!!busyId}
        onConfirm={executeModeration}
        onCancel={() => setConfirmAction(null)}
      />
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
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.sm },
  badges: { flexDirection: 'row', gap: spacing.xs, flexWrap: 'wrap', justifyContent: 'flex-end' },
  title: { ...typography.h3, color: colors.text, flex: 1 },
  meta: { ...typography.caption, color: colors.textSecondary, marginTop: 4 },
  price: { ...typography.bodySm, fontWeight: '700', color: colors.primary, marginTop: 4 },
  desc: { ...typography.bodySm, color: colors.textSecondary, marginTop: spacing.xs },
  rejection: { ...typography.caption, color: colors.error, marginTop: spacing.xs },
  row: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  flexBtn: { flex: 1 },
});
