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

interface ProviderRow {
  _id: string;
  name: string;
  headquarters?: string;
  verificationStatus?: string;
  isActive?: boolean;
}

export default function AdminProvidersScreen() {
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ['admin-providers-list'],
    queryFn: () => apiClient<unknown>(ENDPOINTS.MP_ADMIN_PROVIDERS),
  });

  const providers = extractList<ProviderRow>(query.data?.data);

  const verifyProvider = async (id: string, verificationStatus: 'VERIFIED' | 'REJECTED') => {
    setBusyId(id);
    try {
      await apiClient(ENDPOINTS.MP_ADMIN_PROVIDER_VERIFY(id), {
        method: 'PATCH',
        body: JSON.stringify({ verificationStatus }),
      });
      await queryClient.invalidateQueries({ queryKey: ['admin-providers-list'] });
      await queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <ScreenContainer edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Service Providers" showBack rightAction={<AdminModuleMenuButton />} />
      <ScrollView contentContainerStyle={styles.scroll}>
        {query.isLoading ? (
          <LoadingIndicator label="Loading providers..." />
        ) : query.data && !query.data.success ? (
          <ErrorMessage message={query.data.error?.message || 'Failed to load providers.'} onRetry={() => query.refetch()} />
        ) : providers.length === 0 ? (
          <EmptyState title="No providers found" description="Registered firms appear here." />
        ) : (
          providers.map((p) => (
            <View key={p._id} style={styles.card}>
              <Text style={styles.title}>{p.name}</Text>
              <Text style={styles.meta}>
                {p.headquarters || 'Location N/A'} • {p.verificationStatus || 'PENDING'}
              </Text>
              <View style={styles.row}>
                <PrimaryButton
                  label="Verify"
                  loading={busyId === p._id}
                  onPress={() => verifyProvider(p._id, 'VERIFIED')}
                  style={styles.flexBtn}
                />
                <SecondaryButton
                  label="Reject"
                  disabled={busyId === p._id}
                  onPress={() => verifyProvider(p._id, 'REJECTED')}
                  style={styles.flexBtn}
                />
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
