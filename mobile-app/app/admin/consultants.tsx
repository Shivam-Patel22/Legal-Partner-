import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { AdminModuleMenuButton } from '@/components/admin/AdminModuleMenu';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { canApproveOrReject, normalizeStatus } from '@/components/admin/statusUtils';
import { PrimaryButton, SecondaryButton } from '@/components/common/Buttons';
import { ConfirmationDialog } from '@/components/common/Modals';
import { EmptyState, ErrorMessage, LoadingIndicator } from '@/components/common/Feedback';
import { apiClient, extractList } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { colors, radii, spacing, typography } from '@/theme';

interface ConsultantApp {
  _id: string;
  fullName?: string;
  email?: string;
  specialty?: string;
  status: string;
}

interface PendingConsultantAction {
  id: string;
  label: string;
  status: 'approved' | 'rejected';
}

export default function AdminConsultantsScreen() {
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<PendingConsultantAction | null>(null);

  const query = useQuery({
    queryKey: ['admin-consultants'],
    queryFn: () => apiClient<unknown>(ENDPOINTS.CONSULTANTS_ADMIN_APPS),
  });

  const apps = extractList<ConsultantApp>(query.data?.data);

  const updateStatus = async () => {
    if (!confirmAction) return;
    const { id, status } = confirmAction;
    setConfirmAction(null);
    setBusyId(id);
    setError(null);
    try {
      const res = await apiClient(ENDPOINTS.CONSULTANTS_ADMIN_APP_STATUS(id), {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          rejectionReason: status === 'rejected' ? 'Rejected by admin' : undefined,
        }),
      });
      if (!res.success) {
        setError(res.error?.message || 'Failed to update consultant application.');
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ['admin-consultants'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <ScreenContainer edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Consultants" showBack rightAction={<AdminModuleMenuButton />} />
      <ScrollView contentContainerStyle={styles.scroll}>
        {error ? <ErrorMessage message={error} /> : null}
        {query.isLoading ? (
          <LoadingIndicator label="Loading consultant applications..." />
        ) : query.data && !query.data.success ? (
          <ErrorMessage message={query.data.error?.message || 'Failed to load consultants.'} onRetry={() => query.refetch()} />
        ) : apps.length === 0 ? (
          <EmptyState title="No consultant applications" description="Applications appear here." />
        ) : (
          apps.map((c) => {
            const normalizedStatus = normalizeStatus(c.status);
            const actionable = canApproveOrReject(normalizedStatus);
            const displayName = c.fullName || c.email || c._id;

            return (
              <View key={c._id} style={styles.card}>
                <View style={styles.cardHeader}>
                  <Text style={styles.title}>{displayName}</Text>
                  <StatusBadge status={normalizedStatus} />
                </View>
                <Text style={styles.meta}>{c.specialty || 'Legal Advisory'}</Text>
                {c.fullName && c.email ? <Text style={styles.email}>{c.email}</Text> : null}
                {actionable ? (
                  <View style={styles.row}>
                    <PrimaryButton
                      label="Approve"
                      loading={busyId === c._id}
                      onPress={() =>
                        setConfirmAction({ id: c._id, label: displayName, status: 'approved' })
                      }
                      style={styles.flexBtn}
                    />
                    <SecondaryButton
                      label="Reject"
                      disabled={busyId === c._id}
                      onPress={() =>
                        setConfirmAction({ id: c._id, label: displayName, status: 'rejected' })
                      }
                      style={styles.flexBtn}
                    />
                  </View>
                ) : null}
              </View>
            );
          })
        )}
      </ScrollView>

      <ConfirmationDialog
        visible={!!confirmAction}
        title={confirmAction?.status === 'approved' ? 'Approve Consultant' : 'Reject Consultant'}
        message={
          confirmAction
            ? `${confirmAction.status === 'approved' ? 'Approve' : 'Reject'} consultant application for "${confirmAction.label}"?`
            : ''
        }
        confirmLabel={confirmAction?.status === 'approved' ? 'Approve' : 'Reject'}
        loading={!!busyId}
        onConfirm={updateStatus}
        onCancel={() => setConfirmAction(null)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  card: { backgroundColor: colors.card, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.lg, marginBottom: spacing.md },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.sm },
  title: { ...typography.h3, color: colors.text, flex: 1 },
  meta: { ...typography.bodySm, color: colors.textSecondary, marginTop: spacing.xs },
  email: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  row: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  flexBtn: { flex: 1 },
});
