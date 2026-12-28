import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { AdminModuleMenuButton } from '@/components/admin/AdminModuleMenu';
import { SecondaryButton } from '@/components/common/Buttons';
import { EmptyState, ErrorMessage, FeatureCard, LoadingIndicator } from '@/components/common/Feedback';
import { apiClient, extractList } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { spacing } from '@/theme';
import type { NotificationItem } from '@/types';

export default function AdminNotificationsScreen() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['admin-notifications'],
    queryFn: () => apiClient<unknown>(ENDPOINTS.MP_ADMIN_NOTIFICATIONS),
  });

  const list = extractList<NotificationItem>(query.data?.data);

  const markAllRead = async () => {
    await apiClient(ENDPOINTS.MP_ADMIN_NOTIFICATIONS_READ_ALL, { method: 'POST' });
    await queryClient.invalidateQueries({ queryKey: ['admin-notifications'] });
  };

  const markRead = async (id: string) => {
    await apiClient(ENDPOINTS.MP_ADMIN_NOTIFICATION_READ(id), { method: 'PATCH' });
    await queryClient.invalidateQueries({ queryKey: ['admin-notifications'] });
  };

  return (
    <ScreenContainer edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Admin Notifications" showBack rightAction={<AdminModuleMenuButton />} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <SecondaryButton label="Mark All Read" onPress={markAllRead} style={styles.btn} />
        {query.isLoading ? (
          <LoadingIndicator label="Loading notifications..." />
        ) : query.data && !query.data.success ? (
          <ErrorMessage message={query.data.error?.message || 'Failed to load notifications.'} onRetry={() => query.refetch()} />
        ) : list.length === 0 ? (
          <EmptyState title="No admin notifications" description="Alerts appear here." />
        ) : (
          list.map((n) => (
            <FeatureCard
              key={n._id}
              title={n.title}
              subtitle={n.message}
              meta={n.isRead ? 'Read' : 'Unread • Tap to mark read'}
              onPress={!n.isRead ? () => markRead(n._id) : undefined}
            />
          ))
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  btn: { marginBottom: spacing.md },
});
