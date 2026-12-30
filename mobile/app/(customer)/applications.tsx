import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  Pressable,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Calendar, ChevronDown, ChevronUp } from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { Button } from '../../src/components/common/Button';
import { EmptyState } from '../../src/components/common/EmptyState';
import { ErrorPanel } from '../../src/components/common/ErrorPanel';
import { Skeleton } from '../../src/components/common/Skeleton';
import { useAuth } from '../../src/auth/authContext';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { CandidateApplication } from '../../src/api/marketplaceTypes';
import {
  canWithdrawApplication,
  formatJobEnumLabel,
  getApplicationStatusTone,
} from '../../src/utils/jobsHelpers';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

const STATUS_FILTERS = [
  '',
  'APPLIED',
  'UNDER_REVIEW',
  'SHORTLISTED',
  'INTERVIEW_SCHEDULED',
  'SELECTED',
  'REJECTED',
] as const;

export default function CustomerApplicationsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data: apps = [], isLoading, isError, isRefetching, refetch } = useQuery<
    CandidateApplication[]
  >({
    queryKey: ['my-job-applications', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const res = await apiClient<CandidateApplication[]>(ENDPOINTS.JOB_APPLICATIONS_MY);
      if (!res.success || !Array.isArray(res.data)) {
        throw new Error(res.error?.message || 'Unable to load applications.');
      }
      return res.data;
    },
  });

  const filtered = useMemo(
    () =>
      statusFilter
        ? apps.filter((a) => a.applicationStatus === statusFilter)
        : apps,
    [apps, statusFilter]
  );

  const handleWithdraw = (app: CandidateApplication) => {
    Alert.alert(
      'Withdraw Application',
      `Withdraw your application (${app.referenceCode}) for ${app.jobId?.jobTitle || 'this role'}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Withdraw',
          style: 'destructive',
          onPress: async () => {
            const res = await apiClient(ENDPOINTS.JOB_APPLICATION_WITHDRAW(app._id), {
              method: 'PATCH',
            });
            if (res.success) {
              await queryClient.invalidateQueries({ queryKey: ['my-job-applications'] });
            } else {
              Alert.alert('Error', res.error?.message || 'Unable to withdraw application.');
            }
          },
        },
      ]
    );
  };

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn} accessibilityRole="button">
          <ArrowLeft size={20} color={colors.navy.primary} />
        </Pressable>
        <Text style={styles.headerTitle}>My Applications</Text>
        <Button
          label="Jobs"
          variant="outline"
          onPress={() => router.push('/(public)/jobs' as never)}
        />
      </View>

      <FlatList
        data={isLoading || isError ? [] : filtered}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />
        }
        ListHeaderComponent={
          <View style={styles.filterRow}>
            {STATUS_FILTERS.map((st) => (
              <Pressable
                key={st || 'ALL'}
                onPress={() => setStatusFilter(st)}
                style={[styles.pill, statusFilter === st && styles.pillActive]}
                accessibilityRole="button"
              >
                <Text style={[styles.pillText, statusFilter === st && styles.pillTextActive]}>
                  {st ? formatJobEnumLabel(st) : 'All'}
                </Text>
              </Pressable>
            ))}
          </View>
        }
        renderItem={({ item }) => {
          const expanded = expandedId === item._id;
          return (
            <Card style={styles.card}>
              <Pressable
                onPress={() => setExpandedId(expanded ? null : item._id)}
                style={styles.rowBetween}
                accessibilityRole="button"
              >
                <View style={styles.flex}>
                  <Text style={styles.title}>{item.jobId?.jobTitle || 'Job Opportunity'}</Text>
                  <Text style={styles.meta}>
                    {item.jobId?.companyName || 'Company'} · {item.referenceCode}
                  </Text>
                </View>
                <View style={styles.rightCol}>
                  <Badge
                    label={formatJobEnumLabel(item.applicationStatus)}
                    tone={getApplicationStatusTone(item.applicationStatus)}
                    size="sm"
                  />
                  {expanded ? (
                    <ChevronUp size={16} color={colors.slate.muted} />
                  ) : (
                    <ChevronDown size={16} color={colors.slate.muted} />
                  )}
                </View>
              </Pressable>

              {expanded && (
                <View style={styles.details}>
                  <Text style={styles.meta}>
                    Applied {new Date(item.createdAt).toLocaleDateString('en-IN')}
                  </Text>
                  {item.interviews && item.interviews.length > 0 && (
                    <View style={styles.interviewBox}>
                      <View style={styles.metaRow}>
                        <Calendar size={14} color={colors.brand.cyanDark} />
                        <Text style={styles.sectionTitle}>Scheduled Interviews</Text>
                      </View>
                      {item.interviews.map((iv) => (
                        <View key={iv._id} style={styles.interviewItem}>
                          <Text style={styles.bodyText}>
                            {iv.interviewDate} at {iv.interviewTime} ({iv.interviewType})
                          </Text>
                          <Text style={styles.meta}>{iv.locationOrInstructions}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                  {item.screeningAnswers && item.screeningAnswers.length > 0 && (
                    <View style={styles.interviewBox}>
                      <Text style={styles.sectionTitle}>Your Screening Answers</Text>
                      {item.screeningAnswers.map((qa, idx) => (
                        <Text key={idx} style={styles.meta}>
                          Q{idx + 1}: {qa.question} — {qa.answer}
                        </Text>
                      ))}
                    </View>
                  )}
                  {canWithdrawApplication(item.applicationStatus) && (
                    <Button
                      label="Withdraw Application"
                      variant="danger"
                      onPress={() => handleWithdraw(item)}
                    />
                  )}
                </View>
              )}
            </Card>
          );
        }}
        ListEmptyComponent={
          isLoading ? (
            <View style={styles.gap}>
              <Skeleton height={90} />
              <Skeleton height={90} />
            </View>
          ) : isError ? (
            <ErrorPanel
              title="Unable to load applications"
              message="Please check your connection and pull down to retry."
              onRetry={() => void refetch()}
            />
          ) : (
            <EmptyState
              title="No applications found"
              description="Browse open legal and corporate roles to submit your first application."
              actionLabel="Browse Jobs"
              onAction={() => router.push('/(public)/jobs' as never)}
            />
          )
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
  headerTitle: { ...typography.h3, color: colors.navy.primary, flex: 1 },
  listContent: { padding: spacing.base, gap: spacing.sm, paddingBottom: spacing['3xl'] },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginBottom: spacing.xs },
  pill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.slate.border,
    backgroundColor: colors.canvas.cool,
  },
  pillActive: { backgroundColor: colors.navy.primary, borderColor: colors.navy.primary },
  pillText: { fontSize: 11, fontFamily: 'Inter_600SemiBold', color: colors.slate.body },
  pillTextActive: { color: colors.white },
  card: {
    gap: spacing.xs,
    borderColor: colors.brand.cardBorder,
    backgroundColor: colors.white,
    borderRadius: radii.xl,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1, minWidth: 0 },
  rightCol: { alignItems: 'flex-end', gap: 4 },
  title: { ...typography.bodyMedium, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
  meta: { ...typography.caption, color: colors.slate.muted },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sectionTitle: { ...typography.caption, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
  bodyText: { ...typography.bodySmall, color: colors.slate.body },
  details: { gap: spacing.xs, paddingTop: spacing.xs, borderTopWidth: 1, borderTopColor: colors.slate.border },
  interviewBox: {
    gap: 4,
    padding: spacing.sm,
    borderRadius: radii.sm,
    backgroundColor: colors.canvas.cool,
  },
  interviewItem: { gap: 2 },
  gap: { gap: spacing.sm },
});
