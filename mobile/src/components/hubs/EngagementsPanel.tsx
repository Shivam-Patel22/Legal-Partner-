import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Scale } from 'lucide-react-native';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { EmptyState } from '../common/EmptyState';
import { ErrorPanel } from '../common/ErrorPanel';
import { Skeleton } from '../common/Skeleton';
import { apiClient } from '../../api/client';
import { ENDPOINTS } from '../../api/endpoints';
import { colors, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';

interface RequirementItem {
  _id: string;
  requirementCode?: string;
  title: string;
  category?: string;
  status: string;
  budgetMin?: number;
  budgetMax?: number;
}

interface EngagementItem {
  _id: string;
  engagementCode?: string;
  title: string;
  status: string;
  agreedAmount?: number;
  currency?: string;
}

interface EngagementsPanelProps {
  role: 'CUSTOMER' | 'PROVIDER';
}

export function EngagementsPanel({ role }: EngagementsPanelProps) {
  const [notice, setNotice] = useState<string | null>(null);

  const { data, isLoading, isError, error, isRefetching, refetch } = useQuery({
    queryKey: ['requirements-engagements', role],
    queryFn: async () => {
      const [reqRes, engRes] = await Promise.all([
        apiClient<RequirementItem[]>(ENDPOINTS.REQUIREMENTS),
        apiClient<EngagementItem[]>(ENDPOINTS.ENGAGEMENTS),
      ]);
      if (!reqRes.success && !engRes.success) {
        throw new Error(reqRes.error?.message || engRes.error?.message || 'Unable to load engagements.');
      }
      return {
        requirements: Array.isArray(reqRes.data) ? reqRes.data : [],
        engagements: Array.isArray(engRes.data) ? engRes.data : [],
      };
    },
  });

  const requirements = data?.requirements ?? [];
  const engagements = data?.engagements ?? [];

  const handleAccept = async (id: string) => {
    setNotice(null);
    const res = await apiClient.post(ENDPOINTS.ENGAGEMENT_ACCEPT(id), {});
    if (res.success) {
      setNotice('Engagement accepted.');
      await refetch();
    } else {
      setNotice(res.error?.message || 'Unable to accept engagement.');
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.scroll}
      refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />}
    >
      {Boolean(notice) && <Text style={styles.notice}>{notice}</Text>}

      {isLoading ? (
        <View style={styles.skeletonWrap}>
          <Skeleton height={100} />
          <Skeleton height={100} />
        </View>
      ) : isError ? (
        <ErrorPanel
          title="Unable to load engagements"
          message={(error as Error)?.message || 'Please pull down to retry.'}
          onRetry={() => void refetch()}
        />
      ) : (
        <>
          <Text style={styles.sectionTitle}>
            {role === 'PROVIDER' ? 'Client Leads & Requirements' : 'My Requirements'}
          </Text>
          {requirements.length === 0 ? (
            <EmptyState
              title="No requirements found"
              description={
                role === 'PROVIDER'
                  ? 'New matching client requirements will appear here.'
                  : 'Submitted legal requirements will appear here.'
              }
              icon={<Scale size={28} color={colors.slate.muted} />}
            />
          ) : (
            requirements.map((r) => (
              <Card key={r._id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.code}>{r.requirementCode || 'REQ'}</Text>
                  <Badge label={r.status} tone="neutral" size="sm" />
                </View>
                <Text style={styles.title}>{r.title}</Text>
                {Boolean(r.category) && <Text style={styles.meta}>{r.category}</Text>}
              </Card>
            ))
          )}

          <Text style={styles.sectionTitle}>Active Engagements</Text>
          {engagements.length === 0 ? (
            <EmptyState
              title="No active engagements"
              description="Accepted proposals and milestone engagements will appear here."
            />
          ) : (
            engagements.map((e) => (
              <Card key={e._id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.code}>{e.engagementCode || 'ENG'}</Text>
                  <Badge label={e.status} tone={e.status === 'ACTIVE' ? 'success' : 'neutral'} size="sm" />
                </View>
                <Text style={styles.title}>{e.title}</Text>
                {typeof e.agreedAmount === 'number' && (
                  <Text style={styles.meta}>
                    Agreed: {e.currency || 'INR'} {e.agreedAmount.toLocaleString('en-IN')}
                  </Text>
                )}
                {e.status === 'PENDING_ACCEPTANCE' && (
                  <Button
                    label="Accept Engagement"
                    size="sm"
                    onPress={() => void handleAccept(e._id)}
                    style={styles.btn}
                  />
                )}
              </Card>
            ))
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.base, gap: spacing.md, paddingBottom: spacing['3xl'] },
  skeletonWrap: { gap: spacing.sm },
  sectionTitle: { ...typography.label, color: colors.editorial.inverse, marginTop: spacing.xs },
  card: { gap: spacing.xs },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  code: { ...typography.mono, color: colors.slate.muted },
  title: { ...typography.h3, fontSize: 16, color: colors.editorial.inverse },
  meta: { ...typography.caption, color: colors.slate.muted },
  notice: { ...typography.caption, color: colors.editorial.accent },
  btn: { marginTop: spacing.xs, alignSelf: 'flex-start' },
});
