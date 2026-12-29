import React from 'react';
import { Text, View, StyleSheet, Pressable, ScrollView, RefreshControl } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react-native';
import { Screen } from '../../../src/components/common/Screen';
import { Card } from '../../../src/components/common/Card';
import { EmptyState } from '../../../src/components/common/EmptyState';
import { ErrorPanel } from '../../../src/components/common/ErrorPanel';
import { Skeleton } from '../../../src/components/common/Skeleton';
import { apiClient } from '../../../src/api/client';
import { ENDPOINTS } from '../../../src/api/endpoints';
import { sanitizeCmsSlug, stripUntrustedHtml } from '../../../src/utils/secondaryFeaturesHelpers';
import { colors, radii, spacing } from '../../../src/theme/tokens';
import { typography } from '../../../src/theme/typography';

interface CmsPagePayload {
  title?: string;
  description?: string;
  content?: string;
  body?: string;
  updatedAt?: string;
}

export default function DynamicCmsPageScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ slug?: string }>();
  const slug = sanitizeCmsSlug(params.slug);

  const query = useQuery({
    queryKey: ['public-cms-page', slug],
    enabled: Boolean(slug),
    queryFn: () => apiClient<CmsPagePayload>(ENDPOINTS.CMS_PAGE(slug!), { skipAuth: true }),
  });

  const page = query.data?.data;
  const safeContent = stripUntrustedHtml(page?.content || page?.body);

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={query.isRefetching}
            onRefresh={() => void query.refetch()}
            tintColor={colors.brand.cyanDark}
          />
        }
      >
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} accessibilityLabel="Go back">
            <ArrowLeft size={20} color={colors.slate.dark} />
          </Pressable>
          <Text style={styles.title} numberOfLines={1}>
            {page?.title || (slug ? slug.replace(/-/g, ' ').toUpperCase() : 'Page')}
          </Text>
        </View>

        {!slug ? (
          <EmptyState title="Invalid page" description="The requested CMS page link is invalid." />
        ) : query.isLoading ? (
          <Skeleton height={180} />
        ) : query.data && !query.data.success ? (
          <ErrorPanel
            title="Page unavailable"
            message={query.data.error?.message || 'Unable to load this page.'}
            onRetry={() => void query.refetch()}
          />
        ) : !safeContent && !page?.description ? (
          <EmptyState title="No content published" description="This page has no published content yet." />
        ) : (
          <Card style={styles.card}>
            {page?.title ? <Text style={styles.heading}>{page.title}</Text> : null}
            {page?.description ? <Text style={styles.desc}>{stripUntrustedHtml(page.description)}</Text> : null}
            {safeContent ? <Text style={styles.body}>{safeContent}</Text> : null}
          </Card>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing['2xl'] },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.brand.cardBorder,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { ...typography.h3, color: colors.slate.dark, flex: 1 },
  card: { gap: spacing.sm },
  heading: { ...typography.h2, color: colors.navy.primary },
  desc: { ...typography.bodyMedium, color: colors.slate.muted },
  body: { ...typography.bodyMedium, color: colors.slate.body, lineHeight: 22 },
});
