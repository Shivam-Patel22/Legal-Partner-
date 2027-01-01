import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Calendar } from 'lucide-react-native';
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

interface ComplianceProfile {
  entityType?: string;
  incorporationDate?: string;
  gstRegistered?: boolean;
}

interface ComplianceEventItem {
  _id: string;
  title: string;
  dueDate: string;
  category?: string;
  status: string;
}

export function ComplianceCalendarPanel() {
  const [notice, setNotice] = useState<string | null>(null);

  const { data, isLoading, isError, error, isRefetching, refetch } = useQuery({
    queryKey: ['business-compliance'],
    queryFn: async () => {
      const [profRes, evRes] = await Promise.all([
        apiClient<ComplianceProfile | null>(ENDPOINTS.BUSINESS_COMPLIANCE_PROFILE),
        apiClient<ComplianceEventItem[]>(ENDPOINTS.BUSINESS_COMPLIANCE_EVENTS),
      ]);
      if (!profRes.success && !evRes.success) {
        throw new Error(evRes.error?.message || 'Unable to load compliance calendar.');
      }
      return {
        profile: profRes.data ?? null,
        events: Array.isArray(evRes.data) ? evRes.data : [],
      };
    },
  });

  const events = data?.events ?? [];

  const handleToggleStatus = async (ev: ComplianceEventItem) => {
    setNotice(null);
    const nextStatus = ev.status === 'COMPLETED' ? 'PENDING' : 'COMPLETED';
    const res = await apiClient.patch(ENDPOINTS.BUSINESS_COMPLIANCE_EVENT_BY_ID(ev._id), {
      status: nextStatus,
    });
    if (res.success) {
      setNotice(`Marked "${ev.title}" as ${nextStatus}.`);
      await refetch();
    } else {
      setNotice(res.error?.message || 'Unable to update compliance event.');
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
          <Skeleton height={90} />
          <Skeleton height={90} />
        </View>
      ) : isError ? (
        <ErrorPanel
          title="Unable to load Compliance Calendar"
          message={(error as Error)?.message || 'Please pull down to retry.'}
          onRetry={() => void refetch()}
        />
      ) : (
        <>
          {data?.profile && (
            <Card style={styles.card}>
              <Text style={styles.sectionTitle}>Business Compliance Profile</Text>
              <Text style={styles.meta}>Entity Type: {data.profile.entityType || '—'}</Text>
              <Text style={styles.meta}>
                GST Registered: {data.profile.gstRegistered ? 'Yes' : 'No'}
              </Text>
            </Card>
          )}

          {events.length === 0 ? (
            <EmptyState
              title="No compliance deadlines"
              description="Configure your compliance profile on the website or pull to refresh deadlines."
              icon={<Calendar size={28} color={colors.slate.muted} />}
            />
          ) : (
            events.map((ev) => (
              <Card key={ev._id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.title}>{ev.title}</Text>
                  <Badge
                    label={ev.status}
                    tone={ev.status === 'COMPLETED' ? 'success' : 'warning'}
                    size="sm"
                  />
                </View>
                <Text style={styles.meta}>Due: {new Date(ev.dueDate).toLocaleDateString()}</Text>
                {Boolean(ev.category) && <Text style={styles.meta}>{ev.category}</Text>}
                <Button
                  label={ev.status === 'COMPLETED' ? 'Mark Pending' : 'Mark Completed'}
                  variant="outline"
                  size="sm"
                  onPress={() => void handleToggleStatus(ev)}
                  style={styles.btn}
                />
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
  sectionTitle: { ...typography.label, color: colors.editorial.inverse },
  card: { gap: spacing.xs },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  title: { ...typography.h3, fontSize: 16, color: colors.editorial.inverse, flex: 1 },
  meta: { ...typography.caption, color: colors.slate.muted },
  notice: { ...typography.caption, color: colors.editorial.accent },
  btn: { marginTop: spacing.xs, alignSelf: 'flex-start' },
});
