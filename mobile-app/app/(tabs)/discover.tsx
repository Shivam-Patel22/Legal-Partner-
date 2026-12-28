import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Briefcase, Building2, Scale, Search } from 'lucide-react-native';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import {
  EmptyState,
  ErrorMessage,
  FeatureCard,
  LoadingIndicator,
} from '@/components/common/Feedback';
import { apiClient, extractList } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { colors, radii, spacing, typography } from '@/theme';
import type { CompanyItem, JobItem, LegalServiceItem } from '@/types';

type Segment = 'services' | 'companies' | 'jobs';

export default function DiscoverScreen() {
  const router = useRouter();
  const [segment, setSegment] = useState<Segment>('services');
  const [search, setSearch] = useState('');

  const servicesQuery = useQuery({
    queryKey: ['discover-services'],
    enabled: segment === 'services',
    queryFn: () => apiClient<LegalServiceItem[]>(ENDPOINTS.SERVICES, { skipAuth: true }),
  });

  const companiesQuery = useQuery({
    queryKey: ['discover-companies'],
    enabled: segment === 'companies',
    queryFn: () => apiClient<CompanyItem[]>(ENDPOINTS.COMPANIES, { skipAuth: true }),
  });

  const jobsQuery = useQuery({
    queryKey: ['discover-jobs'],
    enabled: segment === 'jobs',
    queryFn: () => apiClient<JobItem[]>(ENDPOINTS.JOBS, { skipAuth: true }),
  });

  const q = search.trim().toLowerCase();

  const items = useMemo(() => {
    if (segment === 'services') {
      const list = extractList<LegalServiceItem>(servicesQuery.data?.data);
      return q
        ? list.filter(
            (s) =>
              s.title.toLowerCase().includes(q) ||
              (s.shortDescription || '').toLowerCase().includes(q)
          )
        : list;
    }
    if (segment === 'companies') {
      const list = extractList<CompanyItem>(companiesQuery.data?.data);
      return q
        ? list.filter(
            (c) =>
              c.name.toLowerCase().includes(q) ||
              (c.headquarters || c.location || '').toLowerCase().includes(q)
          )
        : list;
    }
    const list = extractList<JobItem>(jobsQuery.data?.data);
    return q
      ? list.filter(
          (j) =>
            j.title.toLowerCase().includes(q) || (j.practiceArea || '').toLowerCase().includes(q)
        )
      : list;
  }, [segment, q, servicesQuery.data, companiesQuery.data, jobsQuery.data]);

  const activeQuery =
    segment === 'services' ? servicesQuery : segment === 'companies' ? companiesQuery : jobsQuery;

  return (
    <ScreenContainer edges={['top', 'left', 'right']}>
      <AppHeader title="Discover" subtitle="Verified services, law firms & legal roles" />

      <View style={styles.controls}>
        <View style={styles.searchBar}>
          <Search size={18} color={colors.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={`Search ${segment}...`}
            placeholderTextColor={colors.textMuted}
            style={styles.searchInput}
          />
        </View>

        <View style={styles.segmentRow}>
          {(['services', 'companies', 'jobs'] as const).map((tab) => {
            const active = segment === tab;
            return (
              <Pressable
                key={tab}
                onPress={() => setSegment(tab)}
                style={[styles.segmentBtn, active && styles.segmentBtnActive]}
              >
                <Text style={[styles.segmentText, active && styles.segmentTextActive]}>
                  {tab === 'services' ? 'Services' : tab === 'companies' ? 'Firms' : 'Jobs'}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {activeQuery.isLoading ? (
        <LoadingIndicator label={`Loading ${segment}...`} />
      ) : activeQuery.data && !activeQuery.data.success ? (
        <View style={styles.pad}>
          <ErrorMessage
            message={activeQuery.data.error?.message || `Failed to load ${segment}.`}
            onRetry={() => activeQuery.refetch()}
          />
        </View>
      ) : items.length === 0 ? (
        <EmptyState
          title={`No ${segment} found`}
          description="Try adjusting your search query or refreshing."
          actionLabel="Refresh"
          onAction={() => activeQuery.refetch()}
        />
      ) : (
        <FlatList
          data={items as Array<LegalServiceItem | CompanyItem | JobItem>}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => {
            if (segment === 'services') {
              const s = item as LegalServiceItem;
              const providerName =
                typeof s.companyId === 'object' && s.companyId?.name
                  ? s.companyId.name
                  : s.company?.name || 'Verified Provider';
              const priceLabel =
                s.price !== undefined
                  ? `${s.currency || 'INR'} ${s.price}`
                  : s.pricingModel || 'Custom Quotation';
              return (
                <FeatureCard
                  title={s.title}
                  subtitle={s.shortDescription || s.description}
                  meta={`${providerName} • ${priceLabel}`}
                  icon={<Scale size={20} color={colors.accent} />}
                  onPress={() => router.push(`/services/${s.slug}`)}
                />
              );
            }
            if (segment === 'companies') {
              const c = item as CompanyItem;
              return (
                <FeatureCard
                  title={c.name}
                  subtitle={c.introduction || c.tagline || c.description}
                  meta={
                    c.headquarters ||
                    c.location ||
                    (c.verificationStatus === 'VERIFIED' || c.isVerified
                      ? 'Verified Law Firm'
                      : 'Legal Provider')
                  }
                  icon={<Building2 size={20} color={colors.accent} />}
                  onPress={() => router.push(`/companies/${c.slug}`)}
                />
              );
            }
            const j = item as JobItem;
            return (
              <FeatureCard
                title={j.title}
                subtitle={j.company?.name || j.companyName || j.practiceArea}
                meta={j.location || j.employmentType || 'Open Role'}
                icon={<Briefcase size={20} color={colors.accent} />}
                onPress={() => router.push(`/jobs/${j._id}`)}
              />
            );
          }}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  controls: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    minHeight: 46,
    gap: spacing.sm,
  },
  searchInput: {
    flex: 1,
    ...typography.body,
    color: colors.text,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBtnActive: {
    backgroundColor: colors.primary,
  },
  segmentText: {
    ...typography.label,
    color: colors.textSecondary,
  },
  segmentTextActive: {
    color: colors.onPrimary,
  },
  list: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  pad: {
    padding: spacing.lg,
  },
});
