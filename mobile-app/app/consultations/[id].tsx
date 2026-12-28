import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { ErrorMessage, LoadingIndicator } from '@/components/common/Feedback';
import { apiClient } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { colors, radii, spacing, typography } from '@/theme';

export default function ConsultationDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const query = useQuery({
    queryKey: ['consultation-detail', id],
    enabled: Boolean(id),
    queryFn: () =>
      apiClient<{ _id: string; topic?: string; status?: string; scheduledAt?: string; notes?: string }>(
        ENDPOINTS.CONSULTATION_BY_ID(String(id))
      ),
  });

  const c = query.data?.data;

  return (
    <ScreenContainer scrollable edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Consultation" showBack />
      {query.isLoading ? (
        <LoadingIndicator label="Loading consultation..." />
      ) : query.data && !query.data.success ? (
        <View style={styles.body}>
          <ErrorMessage
            message={query.data.error?.message || 'Consultation unavailable.'}
            onRetry={() => query.refetch()}
          />
        </View>
      ) : c ? (
        <View style={styles.body}>
          <View style={styles.card}>
            <Text style={styles.status}>STATUS: {c.status || 'SCHEDULED'}</Text>
            <Text style={styles.title}>{c.topic || 'Legal Consultation'}</Text>
            {c.scheduledAt ? <Text style={styles.meta}>Scheduled: {c.scheduledAt}</Text> : null}
            {c.notes ? <Text style={styles.notes}>{c.notes}</Text> : null}
          </View>
        </View>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  body: { paddingTop: spacing.lg },
  card: {
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  status: { ...typography.caption, color: colors.accentDark, marginBottom: spacing.xs },
  title: { ...typography.h2, color: colors.text },
  meta: { ...typography.caption, color: colors.textMuted, marginTop: spacing.xs },
  notes: { ...typography.body, color: colors.textSecondary, marginTop: spacing.md },
});
