import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { AdminModuleMenuButton } from '@/components/admin/AdminModuleMenu';
import { PrimaryButton, SecondaryButton } from '@/components/common/Buttons';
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

export default function AdminConsultantsScreen() {
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ['admin-consultants'],
    queryFn: () => apiClient<unknown>(ENDPOINTS.CONSULTANTS_ADMIN_APPS),
  });

  const apps = extractList<ConsultantApp>(query.data?.data);

  const updateStatus = async (id: string, status: 'approved' | 'rejected') => {
    setBusyId(id);
    try {
      await apiClient(ENDPOINTS.CONSULTANTS_ADMIN_APP_STATUS(id), {
        method: 'PATCH',
        body: JSON.stringify({ status, rejectionReason: status === 'rejected' ? 'Rejected by admin' : undefined }),
      });
      await queryClient.invalidateQueries({ queryKey: ['admin-consultants'] });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <ScreenContainer edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Consultants" showBack rightAction={<AdminModuleMenuButton />} />
      <ScrollView contentContainerStyle={styles.scroll}>
        {query.isLoading ? (
          <LoadingIndicator label="Loading consultant applications..." />
        ) : query.data && !query.data.success ? (
          <ErrorMessage message={query.data.error?.message || 'Failed to load consultants.'} onRetry={() => query.refetch()} />
        ) : apps.length === 0 ? (
          <EmptyState title="No consultant applications" description="Applications appear here." />
        ) : (
          apps.map((c) => (
            <View key={c._id} style={styles.card}>
              <Text style={styles.title}>{c.fullName || c.email || c._id}</Text>
              <Text style={styles.meta}>{c.specialty || 'Legal Advisory'} • {c.status}</Text>
              <View style={styles.row}>
                <PrimaryButton label="Approve" loading={busyId === c._id} onPress={() => updateStatus(c._id, 'approved')} style={styles.flexBtn} />
                <SecondaryButton label="Reject" disabled={busyId === c._id} onPress={() => updateStatus(c._id, 'rejected')} style={styles.flexBtn} />
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  card: { backgroundColor: colors.card, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.lg, marginBottom: spacing.md },
  title: { ...typography.h3, color: colors.text },
  meta: { ...typography.caption, color: colors.textMuted, marginTop: 4 },
  row: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  flexBtn: { flex: 1 },
});
