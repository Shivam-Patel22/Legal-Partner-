import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ShieldAlert, Users, Building2, Briefcase, Activity, UserCheck } from 'lucide-react-native';
import { KpiCard } from '../common/KpiCard';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { apiClient } from '../../api/client';
import { ENDPOINTS } from '../../api/endpoints';
import { colors, spacing, radii } from '../../theme/tokens';
import { typography } from '../../theme/typography';
import { RoleDashboardData } from '../../api/types';

interface AdminHomeProps {
  data: RoleDashboardData;
}

export function AdminHome({ data }: AdminHomeProps) {
  const router = useRouter();
  const kpis = data.kpis || [];
  const sections = (data.sections || {}) as {
    systemHealth?: {
      database: string;
      api: string;
      encryption: string;
    };
    onboardingQueue?: Array<{
      id: string;
      name: string;
      type: string;
      status: string;
      createdAt: string;
    }>;
    recentAdminEvents?: Array<{
      id: string;
      action: string;
      userEmail: string;
      timestamp: string;
      resource: string;
    }>;
  };

  const health = sections.systemHealth;
  const onboarding = sections.onboardingQueue || [];

  const { data: accessRequestsSummary } = useQuery({
    queryKey: ['admin-access-requests', 'PENDING', 'summary'],
    queryFn: async () => {
      const res = await apiClient.get<{ counts?: { pending: number } }>(
        `${ENDPOINTS.ADMIN_ACCESS_REQUESTS}?status=PENDING&limit=1`
      );
      return res.success ? res.data : undefined;
    },
    staleTime: 30 * 1000,
  });

  const pendingAccessCount = accessRequestsSummary?.counts?.pending ?? onboarding.length;

  return (
    <View style={styles.container}>
      {/* Admin Scope Notice */}
      <Card style={styles.adminBanner}>
        <View style={styles.bannerRow}>
          <ShieldAlert size={20} color={colors.accent.coral} />
          <View style={styles.bannerTextCol}>
            <Text style={styles.bannerTitle}>Platform Administration Console</Text>
            <Text style={styles.bannerBody}>
              Full governance authority. Switch Active Role Scope in &quot;More&quot; tab to inspect workspaces under any role.
            </Text>
          </View>
        </View>
      </Card>

      {/* Dynamic KPI row */}
      <View style={styles.kpiGrid}>
        {kpis.map((kpi) => (
          <KpiCard
            key={kpi.key}
            label={kpi.label}
            value={kpi.value}
            helper={kpi.helper}
            icon={
              kpi.key.includes('user') ? (
                <Users size={20} color={colors.navy.primary} />
              ) : kpi.key.includes('firm') ? (
                <Building2 size={20} color={colors.accent.coral} />
              ) : kpi.key.includes('mandate') ? (
                <Briefcase size={20} color={colors.accent.amber} />
              ) : (
                <Activity size={20} color={colors.navy.primary} />
              )
            }
          />
        ))}
      </View>

      {/* Access Requests & Onboarding Queue Action Card */}
      <Card style={styles.sectionCard}>
        <View style={styles.headerRow}>
          <View style={styles.titleRow}>
            <UserCheck size={18} color={colors.navy.primary} />
            <Text style={styles.sectionTitle}>Access Requests Queue</Text>
          </View>
          <Badge label={`${pendingAccessCount} pending`} variant="warning" size="sm" />
        </View>

        <Text style={styles.queueHelpText}>
          Review corporate lateral placement applicant requests and assign role privileges.
        </Text>

        <Button
          label="Manage Access Requests"
          variant="primary"
          onPress={() => router.push('/(app)/admin/access-requests')}
          style={styles.actionBtn}
        />
      </Card>

      {/* System Operational Health */}
      {health && (
        <Card style={styles.sectionCard}>
          <View style={styles.headerRow}>
            <Text style={styles.sectionTitle}>System Security & Infrastructure</Text>
            <Badge label="Operational" variant="success" size="sm" />
          </View>

          <View style={styles.healthList}>
            <View style={styles.healthItem}>
              <Text style={styles.healthLabel}>Database Connection:</Text>
              <Badge label={health.database} variant="success" size="sm" />
            </View>
            <View style={styles.healthItem}>
              <Text style={styles.healthLabel}>REST API Service:</Text>
              <Badge label={health.api} variant="success" size="sm" />
            </View>
            <View style={styles.healthItem}>
              <Text style={styles.healthLabel}>Candidate Cryptography:</Text>
              <Badge label={health.encryption} variant="accent" size="sm" />
            </View>
          </View>
        </Card>
      )}

      {/* Recent Admin Audit Events */}
      {Boolean(sections.recentAdminEvents?.length) && (
        <Card style={styles.sectionCard}>
          <View style={styles.headerRow}>
            <Text style={styles.sectionTitle}>Security & Audit Stream</Text>
            <Badge label="Merkle" variant="neutral" size="sm" />
          </View>

          <View style={styles.eventList}>
            {sections.recentAdminEvents?.map((evt) => (
              <View key={evt.id} style={styles.eventItem}>
                <View style={styles.eventLeft}>
                  <Text style={styles.eventAction}>{evt.action}</Text>
                  <Text style={styles.eventMeta}>
                    {evt.userEmail} • {evt.resource}
                  </Text>
                </View>
                <Text style={styles.eventTime}>{evt.timestamp}</Text>
              </View>
            ))}
          </View>
        </Card>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.base,
    paddingBottom: spacing['3xl'],
  },
  adminBanner: {
    marginBottom: spacing.base,
    backgroundColor: colors.semantic.warningBg,
    borderColor: colors.semantic.warningBorder,
    borderWidth: 1,
  },
  bannerRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
  },
  bannerTextCol: {
    flex: 1,
  },
  bannerTitle: {
    ...typography.bodyMedium,
    fontWeight: '700',
    color: colors.semantic.warningText,
    marginBottom: 2,
  },
  bannerBody: {
    ...typography.caption,
    color: colors.semantic.warningText,
    lineHeight: 18,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.base,
    marginBottom: spacing.base,
  },
  sectionCard: {
    marginBottom: spacing.base,
    padding: spacing.base,
  },
  headerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate.border,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flex: 1,
    minWidth: 0,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.navy.primary,
    flexShrink: 1,
  },
  queueHelpText: {
    ...typography.bodySmall,
    color: colors.slate.neutral,
    marginBottom: spacing.md,
  },
  actionBtn: {
    width: '100%',
  },
  healthList: {
    gap: spacing.sm,
  },
  healthItem: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: 4,
  },
  healthLabel: {
    ...typography.bodySmall,
    color: colors.navy.primary,
    marginRight: spacing.sm,
  },
  eventList: {
    gap: spacing.sm,
  },
  eventItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.sm,
    borderRadius: radii.sm,
    backgroundColor: colors.canvas.card,
    borderWidth: 1,
    borderColor: colors.slate.border,
  },
  eventLeft: {
    flex: 1,
    marginRight: spacing.sm,
  },
  eventAction: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.navy.primary,
  },
  eventMeta: {
    ...typography.caption,
    color: colors.slate.muted,
  },
  eventTime: {
    ...typography.caption,
    color: colors.slate.muted,
  },
});
