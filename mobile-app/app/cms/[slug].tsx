import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { ErrorMessage, LoadingIndicator } from '@/components/common/Feedback';
import { apiClient } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { colors, spacing, typography } from '@/theme';

export default function CmsPageScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();

  const query = useQuery({
    queryKey: ['cms-page', slug],
    enabled: Boolean(slug),
    queryFn: () =>
      apiClient<{ title?: string; content?: string; body?: string }>(
        ENDPOINTS.CMS_PAGE(String(slug)),
        { skipAuth: true }
      ),
  });

  const page = query.data?.data;

  return (
    <ScreenContainer scrollable edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title={page?.title || String(slug || 'Information').toUpperCase()} showBack />
      {query.isLoading ? (
        <LoadingIndicator label="Loading page..." />
      ) : query.data && !query.data.success ? (
        <View style={styles.body}>
          <ErrorMessage
            message={query.data.error?.message || 'Content unavailable.'}
            onRetry={() => query.refetch()}
          />
        </View>
      ) : (
        <View style={styles.body}>
          <Text style={styles.title}>{page?.title || String(slug)}</Text>
          <Text style={styles.content}>{page?.content || page?.body || 'No content available.'}</Text>
        </View>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  body: { paddingTop: spacing.lg },
  title: { ...typography.h1, color: colors.text, marginBottom: spacing.md },
  content: { ...typography.bodyLg, color: colors.textSecondary, lineHeight: 26 },
});
