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

interface EnquiryItem {
  _id: string;
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
  status: string;
}

export default function AdminInquiriesScreen() {
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ['admin-enquiries'],
    queryFn: () => apiClient<unknown>(ENDPOINTS.CMS_ADMIN_ENQUIRIES),
  });

  const list = extractList<EnquiryItem>(query.data?.data);

  const setStatus = async (id: string, status: string) => {
    setBusyId(id);
    try {
      await apiClient(ENDPOINTS.CMS_ADMIN_ENQUIRY_BY_ID(id), {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await queryClient.invalidateQueries({ queryKey: ['admin-enquiries'] });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <ScreenContainer edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Contact Inquiries" showBack rightAction={<AdminModuleMenuButton />} />
      <ScrollView contentContainerStyle={styles.scroll}>
        {query.isLoading ? (
          <LoadingIndicator label="Loading inquiries..." />
        ) : query.data && !query.data.success ? (
          <ErrorMessage message={query.data.error?.message || 'Failed to load inquiries.'} onRetry={() => query.refetch()} />
        ) : list.length === 0 ? (
          <EmptyState title="No contact inquiries" description="Website enquiries appear here." />
        ) : (
          list.map((e) => (
            <View key={e._id} style={styles.card}>
              <Text style={styles.title}>{e.subject || e.name || e.email || 'Inquiry'}</Text>
              <Text style={styles.meta}>{e.email} • {e.status}</Text>
              {e.message ? <Text style={styles.msg}>{e.message}</Text> : null}
              <View style={styles.row}>
                <SecondaryButton label="Mark Reviewed" disabled={busyId === e._id} onPress={() => setStatus(e._id, 'REVIEWED')} style={styles.flexBtn} />
                <PrimaryButton label="Resolve" loading={busyId === e._id} onPress={() => setStatus(e._id, 'RESOLVED')} style={styles.flexBtn} />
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
  meta: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  msg: { ...typography.bodySm, color: colors.textSecondary, marginTop: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  flexBtn: { flex: 1 },
});
