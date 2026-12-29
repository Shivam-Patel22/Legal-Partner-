import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { AdminModuleMenuButton } from '@/components/admin/AdminModuleMenu';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { getProviderActions, normalizeStatus } from '@/components/admin/statusUtils';
import { PrimaryButton, SecondaryButton } from '@/components/common/Buttons';
import { ConfirmationDialog } from '@/components/common/Modals';
import { EmptyState, ErrorMessage, LoadingIndicator } from '@/components/common/Feedback';
import { apiClient, extractList } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { colors, radii, spacing, typography } from '@/theme';

interface ProviderRow {
  _id: string;
  name: string;
  headquarters?: string;
  verificationStatus?: string;
  isActive?: boolean;
}

interface PendingProviderAction {
  id: string;
  name: string;
  status: 'VERIFIED' | 'REJECTED';
}

export default function AdminProvidersScreen() {
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<PendingProviderAction | null>(null);

  const query = useQuery({
    queryKey: ['admin-providers-list'],
    queryFn: () => apiClient<unknown>(ENDPOINTS.MP_ADMIN_PROVIDERS),
  });

  const providers = extractList<ProviderRow>(query.data?.data);

  const verifyProvider = async () => {
    if (!confirmAction) return;
    const { id, status } = confirmAction;
    setConfirmAction(null);
    setBusyId(id);
    setError(null);
    try {
      const res = await apiClient(ENDPOINTS.MP_ADMIN_PROVIDER_VERIFY(id), {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      if (!res.success) {
        setError(res.error?.message || 'Failed to update provider status.');
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ['admin-providers-list'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-approvals-providers'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <ScreenContainer edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Service Providers" showBack rightAction={<AdminModuleMenuButton />} />
      <ScrollView contentContainerStyle={styles.scroll}>
        {error ? <ErrorMessage message={error} /> : null}
        {query.isLoading ? (
          <LoadingIndicator label="Loading providers..." />
        ) : query.data && !query.data.success ? (
          <ErrorMessage message={query.data.error?.message || 'Failed to load providers.'} onRetry={() => query.refetch()} />
        ) : providers.length === 0 ? (
          <EmptyState title="No providers found" description="Registered firms appear here." />
        ) : (
          providers.map((p) => {
            const verificationStatus = normalizeStatus(p.verificationStatus);
            const { canVerify, canReject } = getProviderActions(verificationStatus);

            return (
              <View key={p._id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <Text style={styles.title}>{p.name}</Text>
                  <View style={styles.badgeGroup}>
                    <StatusBadge status={verificationStatus} />
                    {p.isActive === false ? <StatusBadge status="INACTIVE" /> : null}
                  </View>
                </View>
                <Text style={styles.meta}>
                  Location: {p.headquarters || 'Not specified'}
                </Text>
                {canVerify || canReject ? (
                  <View style={styles.row}>
                    {canVerify ? (
                      <PrimaryButton
                        label="Verify"
                        loading={busyId === p._id}
                        onPress={() =>
                          setConfirmAction({ id: p._id, name: p.name, status: 'VERIFIED' })
                        }
                        style={styles.flexBtn}
                      />
                    ) : null}
                    {canReject ? (
                      <SecondaryButton
                        label="Reject"
                        disabled={busyId === p._id}
                        onPress={() =>
                          setConfirmAction({ id: p._id, name: p.name, status: 'REJECTED' })
                        }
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
        title={confirmAction?.status === 'VERIFIED' ? 'Verify Service Provider' : 'Reject Service Provider'}
        message={
          confirmAction
            ? `${confirmAction.status === 'VERIFIED' ? 'Verify' : 'Reject'} "${confirmAction.name}"?`
            : ''
        }
        confirmLabel={confirmAction?.status === 'VERIFIED' ? 'Verify' : 'Reject'}
        loading={!!busyId}
        onConfirm={verifyProvider}
        onCancel={() => setConfirmAction(null)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  card: { backgroundColor: colors.card, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.lg, marginBottom: spacing.md },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.sm },
  badgeGroup: { flexDirection: 'row', gap: spacing.xs, flexWrap: 'wrap', justifyContent: 'flex-end' },
  title: { ...typography.h3, color: colors.text, flex: 1 },
  meta: { ...typography.bodySm, color: colors.textSecondary, marginTop: spacing.xs },
  row: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  flexBtn: { flex: 1 },
});
