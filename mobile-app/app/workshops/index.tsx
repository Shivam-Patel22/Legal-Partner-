import React from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Calendar } from 'lucide-react-native';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import {
  EmptyState,
  ErrorMessage,
  FeatureCard,
  LoadingIndicator,
} from '@/components/common/Feedback';
import { apiClient } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { colors, spacing } from '@/theme';

interface WorkshopItem {
  _id: string;
  title: string;
  description?: string;
  scheduledAt?: string;
  speaker?: string;
}

export default function WorkshopsScreen() {
  const query = useQuery({
    queryKey: ['workshops-list'],
    queryFn: () => apiClient<WorkshopItem[]>(ENDPOINTS.WORKSHOPS, { skipAuth: true }),
  });

  const workshops = Array.isArray(query.data?.data) ? query.data.data : [];

  return (
    <ScreenContainer edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Legal Workshops" subtitle="Live & recorded briefings" showBack />
      {query.isLoading ? (
        <LoadingIndicator label="Loading workshops..." />
      ) : query.data && !query.data.success ? (
        <View style={styles.pad}>
          <ErrorMessage
            message={query.data.error?.message || 'Unable to load workshops.'}
            onRetry={() => query.refetch()}
          />
        </View>
      ) : workshops.length === 0 ? (
        <EmptyState
          title="No workshops scheduled"
          description="Upcoming legal workshops will appear here."
          actionLabel="Refresh"
          onAction={() => query.refetch()}
        />
      ) : (
        <FlatList
          data={workshops}
          keyExtractor={(w) => w._id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <FeatureCard
              title={item.title}
              subtitle={item.description}
              meta={item.speaker || item.scheduledAt || 'Workshop'}
              icon={<Calendar size={20} color={colors.accent} />}
            />
          )}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.lg },
  pad: { padding: spacing.lg },
});
