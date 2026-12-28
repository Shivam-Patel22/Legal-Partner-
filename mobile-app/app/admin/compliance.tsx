import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { AdminModuleMenuButton } from '@/components/admin/AdminModuleMenu';
import { PrimaryButton, SecondaryButton } from '@/components/common/Buttons';
import { ErrorMessage, LoadingIndicator } from '@/components/common/Feedback';
import { apiClient, extractList } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { colors, radii, spacing, typography } from '@/theme';

interface RegulatoryGate {
  featureKey: string;
  label?: string;
  status: string;
}

export default function AdminComplianceScreen() {
  const queryClient = useQueryClient();
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const gatesQuery = useQuery({
    queryKey: ['admin-rule36-gates'],
    queryFn: () => apiClient<unknown>(ENDPOINTS.REGULATORY_APPROVALS),
  });

  const workshopsQuery = useQuery({
    queryKey: ['admin-workshops-review'],
    queryFn: () => apiClient<unknown>(ENDPOINTS.WORKSHOPS_ADMIN_LIST),
  });

  const gates = extractList<RegulatoryGate>(gatesQuery.data?.data);
  const workshops = extractList<{ _id: string; title: string; status: string }>(workshopsQuery.data?.data);

  const updateGate = async (featureKey: string, status: 'APPROVED' | 'LOCKED') => {
    setBusyKey(featureKey);
    try {
      await apiClient(ENDPOINTS.REGULATORY_APPROVAL_BY_KEY(featureKey), {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await queryClient.invalidateQueries({ queryKey: ['admin-rule36-gates'] });
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <ScreenContainer edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Compliance & BCI Rule 36" showBack rightAction={<AdminModuleMenuButton />} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.sectionTitle}>Bar Council of India Rule 36 — Regulatory Gates</Text>
        {gatesQuery.isLoading ? (
          <LoadingIndicator label="Loading regulatory gates..." />
        ) : gatesQuery.data && !gatesQuery.data.success ? (
          <ErrorMessage message={gatesQuery.data.error?.message || 'Failed to load gates.'} onRetry={() => gatesQuery.refetch()} />
        ) : (
          gates.map((g) => (
            <View key={g.featureKey} style={styles.card}>
              <Text style={styles.title}>{g.label || g.featureKey}</Text>
              <Text style={styles.meta}>Status: {g.status}</Text>
              <View style={styles.row}>
                <PrimaryButton label="Approve" loading={busyKey === g.featureKey} onPress={() => updateGate(g.featureKey, 'APPROVED')} style={styles.flexBtn} />
                <SecondaryButton label="Lock" disabled={busyKey === g.featureKey} onPress={() => updateGate(g.featureKey, 'LOCKED')} style={styles.flexBtn} />
              </View>
            </View>
          ))
        )}

        <Text style={styles.sectionTitle}>Workshops Compliance Review ({workshops.length})</Text>
        {workshops.map((w) => (
          <View key={w._id} style={styles.card}>
            <Text style={styles.title}>{w.title}</Text>
            <Text style={styles.meta}>Status: {w.status}</Text>
          </View>
        ))}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  sectionTitle: { ...typography.h3, color: colors.text, marginBottom: spacing.md, marginTop: spacing.sm },
  card: { backgroundColor: colors.card, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.lg, marginBottom: spacing.md },
  title: { ...typography.h3, color: colors.text },
  meta: { ...typography.caption, color: colors.textMuted, marginTop: 4 },
  row: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  flexBtn: { flex: 1 },
});
