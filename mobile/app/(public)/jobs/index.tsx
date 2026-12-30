import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  Pressable,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Briefcase, Clock, MapPin, Search } from 'lucide-react-native';
import { Screen } from '../../../src/components/common/Screen';
import { Card } from '../../../src/components/common/Card';
import { Badge } from '../../../src/components/common/Badge';
import { Button } from '../../../src/components/common/Button';
import { TextField } from '../../../src/components/common/TextField';
import { EmptyState } from '../../../src/components/common/EmptyState';
import { ErrorPanel } from '../../../src/components/common/ErrorPanel';
import { Skeleton } from '../../../src/components/common/Skeleton';
import { apiClient } from '../../../src/api/client';
import { ENDPOINTS } from '../../../src/api/endpoints';
import { PublicJob } from '../../../src/api/marketplaceTypes';
import { formatJobEnumLabel, formatSalaryRange } from '../../../src/utils/jobsHelpers';
import { colors, radii, spacing } from '../../../src/theme/tokens';
import { typography } from '../../../src/theme/typography';

interface JobsListResponse {
  jobs: PublicJob[];
  total: number;
  totalPages: number;
}

const WORK_MODES = [
  { key: '', label: 'All' },
  { key: 'ON_SITE', label: 'On-site' },
  { key: 'REMOTE', label: 'Remote' },
  { key: 'HYBRID', label: 'Hybrid' },
] as const;

export default function PublicJobsScreen() {
  const router = useRouter();
  const [searchInput, setSearchInput] = useState('');
  const [q, setQ] = useState('');
  const [locationInput, setLocationInput] = useState('');
  const [location, setLocation] = useState('');
  const [workMode, setWorkMode] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, error, isRefetching, refetch } = useQuery<JobsListResponse>({
    queryKey: ['public-jobs', q, location, workMode, page],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '12');
      params.set('sort', 'newest');
      if (q.trim()) params.set('q', q.trim());
      if (location.trim()) params.set('location', location.trim());
      if (workMode) params.set('workMode', workMode);

      const res = await apiClient<PublicJob[]>(`${ENDPOINTS.JOBS}?${params.toString()}`, {
        skipAuth: true,
      });
      if (!res.success || !Array.isArray(res.data)) {
        throw new Error(res.error?.message || 'Unable to load job listings right now.');
      }
      const pag = (res as unknown as { pagination?: { total: number; totalPages: number } }).pagination;
      return {
        jobs: res.data,
        total: pag?.total ?? res.data.length,
        totalPages: pag?.totalPages ?? 1,
      };
    },
  });

  const applySearch = () => {
    setPage(1);
    setQ(searchInput.trim());
    setLocation(locationInput.trim());
  };

  const clearFilters = () => {
    setSearchInput('');
    setLocationInput('');
    setQ('');
    setLocation('');
    setWorkMode('');
    setPage(1);
  };

  const jobs = data?.jobs ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/(public)' as never))}
          style={styles.iconBtn}
          accessibilityRole="button"
        >
          <ArrowLeft size={20} color={colors.navy.primary} />
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>Jobs &amp; Recruitment</Text>
          <Text style={styles.headerSub}>
            {isLoading ? 'Loading vacancies...' : `${total} active opportunit${total === 1 ? 'y' : 'ies'}`}
          </Text>
        </View>
      </View>

      <FlatList
        data={isLoading || isError ? [] : jobs}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />
        }
        ListHeaderComponent={
          <Card style={styles.filterCard}>
            <TextField
              label="Search"
              value={searchInput}
              onChangeText={setSearchInput}
              placeholder="Job title, company, or skill..."
              returnKeyType="search"
              onSubmitEditing={applySearch}
            />
            <TextField
              label="Location"
              value={locationInput}
              onChangeText={setLocationInput}
              placeholder="City or Remote"
              returnKeyType="search"
              onSubmitEditing={applySearch}
            />
            <View style={styles.pillRow}>
              {WORK_MODES.map((mode) => (
                <Pressable
                  key={mode.label}
                  onPress={() => {
                    setWorkMode(mode.key);
                    setPage(1);
                  }}
                  style={[styles.pill, workMode === mode.key && styles.pillActive]}
                  accessibilityRole="button"
                >
                  <Text style={[styles.pillText, workMode === mode.key && styles.pillTextActive]}>
                    {mode.label}
                  </Text>
                </Pressable>
              ))}
            </View>
            <View style={styles.actionRow}>
              <View style={styles.flex}>
                <Button
                  label="Search Jobs"
                  icon={<Search size={14} color={colors.white} />}
                  onPress={applySearch}
                />
              </View>
              {(q || location || workMode) ? (
                <Button label="Clear" variant="outline" onPress={clearFilters} />
              ) : null}
            </View>
          </Card>
        }
        renderItem={({ item }) => {
          const salary = formatSalaryRange(item);
          return (
            <Card
              style={styles.jobCard}
              onPress={() => router.push(`/(public)/jobs/${item._id}` as never)}
            >
              <View style={styles.jobHeader}>
                <View style={styles.jobIcon}>
                  <Briefcase size={18} color={colors.brand.cyanDark} />
                </View>
                <View style={styles.flex}>
                  <Text style={styles.jobTitle} numberOfLines={2}>
                    {item.jobTitle}
                  </Text>
                  <Text style={styles.companyName} numberOfLines={1}>
                    {item.companyName}
                  </Text>
                </View>
              </View>

              <View style={styles.badgeRow}>
                <Badge label={formatJobEnumLabel(item.employmentType)} tone="success" size="sm" />
                <Badge label={formatJobEnumLabel(item.workMode)} tone="neutral" size="sm" />
                <Badge
                  label={`${item.experienceMin}${item.experienceMax ? `–${item.experienceMax}` : '+'} yrs`}
                  tone="neutral"
                  size="sm"
                />
              </View>

              <View style={styles.metaList}>
                <View style={styles.metaRow}>
                  <MapPin size={13} color={colors.brand.cyanDark} />
                  <Text style={styles.metaText}>{item.location}</Text>
                </View>
                {salary ? <Text style={styles.salaryText}>{salary}</Text> : null}
                {item.applicationDeadline ? (
                  <View style={styles.metaRow}>
                    <Clock size={13} color={colors.slate.muted} />
                    <Text style={styles.deadlineText}>
                      Apply by {new Date(item.applicationDeadline).toLocaleDateString('en-IN')}
                    </Text>
                  </View>
                ) : null}
              </View>

              <Text style={styles.desc} numberOfLines={2}>
                {item.description}
              </Text>

              <Button
                label="View Details & Apply"
                variant="primary"
                onPress={() => router.push(`/(public)/jobs/${item._id}` as never)}
              />
            </Card>
          );
        }}
        ListEmptyComponent={
          isLoading ? (
            <View style={styles.skeletonWrap}>
              <Skeleton height={150} />
              <Skeleton height={150} />
            </View>
          ) : isError ? (
            <ErrorPanel
              title="Unable to load jobs"
              message={error instanceof Error ? error.message : 'Network error. Please retry.'}
              onRetry={() => void refetch()}
            />
          ) : (
            <EmptyState
              title="No matching jobs available"
              description="Try broadening your search filters or check back soon for newly published vacancies."
            />
          )
        }
        ListFooterComponent={
          !isLoading && !isError && totalPages > 1 ? (
            <View style={styles.paginationRow}>
              <Button
                label="Previous"
                variant="outline"
                disabled={page <= 1}
                onPress={() => setPage((p) => Math.max(1, p - 1))}
              />
              <Text style={styles.pageText}>
                Page {page} of {totalPages}
              </Text>
              <Button
                label="Next"
                variant="outline"
                disabled={page >= totalPages}
                onPress={() => setPage((p) => Math.min(totalPages, p + 1))}
              />
            </View>
          ) : undefined
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm + 2,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.brand.cardBorder,
  },
  iconBtn: { padding: 4 },
  headerText: { flex: 1 },
  headerTitle: { ...typography.h3, color: colors.navy.primary },
  headerSub: { ...typography.caption, color: colors.slate.muted },
  listContent: { padding: spacing.base, gap: spacing.sm, paddingBottom: spacing['3xl'] },
  filterCard: {
    gap: spacing.xs,
    borderColor: colors.brand.cardBorder,
    backgroundColor: colors.white,
    borderRadius: radii.xl,
  },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginVertical: 4 },
  pill: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 6,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.slate.border,
    backgroundColor: colors.canvas.cool,
  },
  pillActive: { backgroundColor: colors.navy.primary, borderColor: colors.navy.primary },
  pillText: { ...typography.caption, fontFamily: 'Inter_600SemiBold', color: colors.slate.body },
  pillTextActive: { color: colors.white },
  actionRow: { flexDirection: 'row', gap: spacing.sm, marginTop: 4 },
  flex: { flex: 1, minWidth: 0 },
  jobCard: {
    gap: spacing.sm,
    borderColor: colors.brand.cardBorder,
    backgroundColor: colors.white,
    borderRadius: radii.xl,
  },
  jobHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  jobIcon: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    backgroundColor: colors.canvas.cool,
    alignItems: 'center',
    justifyContent: 'center',
  },
  jobTitle: { ...typography.bodyMedium, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
  companyName: { ...typography.caption, color: colors.slate.muted },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  metaList: { gap: 4 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { ...typography.bodySmall, color: colors.slate.body },
  salaryText: { ...typography.bodySmall, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
  deadlineText: { ...typography.caption, color: colors.slate.muted },
  desc: { ...typography.bodySmall, color: colors.slate.body, lineHeight: 19 },
  skeletonWrap: { gap: spacing.sm },
  paginationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
  },
  pageText: { ...typography.caption, fontFamily: 'Inter_600SemiBold', color: colors.slate.body },
});
