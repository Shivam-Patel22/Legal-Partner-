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
import type { CompanyItem } from '@/types';

export default function CompanyDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();

  const query = useQuery({
    queryKey: ['company-detail', slug],
    enabled: Boolean(slug),
    queryFn: () => apiClient<CompanyItem>(ENDPOINTS.COMPANY_BY_SLUG(String(slug))),
  });

  const company = query.data?.data;

  return (
    <ScreenContainer scrollable edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Firm Profile" showBack />
      {query.isLoading ? (
        <LoadingIndicator label="Loading firm profile..." />
      ) : query.data && !query.data.success ? (
        <View style={styles.body}>
          <ErrorMessage
            message={query.data.error?.message || 'Firm not found.'}
            onRetry={() => query.refetch()}
          />
        </View>
      ) : company ? (
        <View style={styles.body}>
          <Text style={styles.badge}>
            {company.verificationStatus === 'VERIFIED' || company.isVerified
              ? 'VERIFIED FIRM'
              : 'LAW FIRM'}
          </Text>
          <Text style={styles.title}>{company.name}</Text>
          {company.headquarters || company.location ? (
            <Text style={styles.location}>{company.headquarters || company.location}</Text>
          ) : null}
          <Text style={styles.desc}>
            {company.introduction || company.description || company.tagline}
          </Text>

          {company.practiceAreas && company.practiceAreas.length > 0 ? (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Practice Areas</Text>
              <View style={styles.chips}>
                {company.practiceAreas.map((area) => (
                  <View key={area} style={styles.chip}>
                    <Text style={styles.chipText}>{area}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}
        </View>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingTop: spacing.lg,
  },
  badge: {
    ...typography.caption,
    color: colors.accentDark,
    marginBottom: spacing.xs,
  },
  title: {
    ...typography.h1,
    color: colors.text,
  },
  location: {
    ...typography.body,
    color: colors.textMuted,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  desc: {
    ...typography.bodyLg,
    color: colors.textSecondary,
    marginBottom: spacing.xl,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  cardTitle: {
    ...typography.h3,
    color: colors.text,
    marginBottom: spacing.md,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    backgroundColor: colors.surfaceTint,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
  },
  chipText: {
    ...typography.caption,
    color: colors.text,
  },
});
