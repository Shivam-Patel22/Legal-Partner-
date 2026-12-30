import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Briefcase, Users, CheckCircle, TrendingUp, UserCheck } from 'lucide-react-native';
import { KpiCard } from '../common/KpiCard';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { colors, spacing, radii } from '../../theme/tokens';
import { typography } from '../../theme/typography';
import { RoleDashboardData } from '../../api/types';

interface SeniorConsultantHomeProps {
  data: RoleDashboardData;
}

export function SeniorConsultantHome({ data }: SeniorConsultantHomeProps) {
  const router = useRouter();
  const portfolio = (data.portfolio || {}) as Record<string, number | string>;
  const approvals = data.reviewApprovalCentre || [];
  const workloads = data.teamOverview?.recruiterWorkloads || [];

  return (
    <View style={styles.container}>
      {/* Portfolio KPIs */}
      <View style={styles.kpiGrid}>
        <KpiCard
          label="Assigned Mandates"
          value={portfolio.assignedMandates ?? 6}
          helper="Portfolio scope"
          icon={<Briefcase size={20} color={colors.navy.primary} />}
          onPress={() => router.push('/(app)/mandates')}
        />
        <KpiCard
          label="Active Pipeline"
          value={portfolio.activeCandidatePipeline ?? 26}
          helper="Team candidates"
          icon={<Users size={20} color={colors.navy.primary} />}
          onPress={() => router.push('/(app)/candidates')}
        />
        <KpiCard
          label="Pending Approvals"
          value={portfolio.pendingApprovals ?? approvals.length}
          helper="Action required"
          icon={<CheckCircle size={20} color={colors.accent.coral} />}
        />
        <KpiCard
          label="Conversion Rate"
          value={data.teamOverview?.interviewConversionRate ?? '76.4%'}
          helper="Team benchmark"
          icon={<TrendingUp size={20} color={colors.accent.amber} />}
          onPress={() => router.push('/(app)/analytics')}
        />
      </View>

      {/* Review & Approval Centre */}
      {approvals.length > 0 && (
        <Card style={styles.sectionCard}>
          <View style={styles.headerRow}>
            <View style={styles.titleRow}>
              <UserCheck size={18} color={colors.navy.primary} />
              <Text style={styles.sectionTitle}>Review & Approval Queue</Text>
            </View>
            <Badge label={`${approvals.length}`} variant="accent" size="sm" />
          </View>

          <View style={styles.approvalList}>
            {approvals.map((app) => (
              <View key={app.id} style={styles.approvalItem}>
                <View style={styles.approvalTop}>
                  <Text style={styles.approvalType}>{app.type}</Text>
                  <Badge
                    label={app.status === 'PENDING_APPROVAL' ? 'Pending' : 'Approved'}
                    variant={app.status === 'PENDING_APPROVAL' ? 'warning' : 'success'}
                    size="sm"
                  />
                </View>
                <Text style={styles.approvalSummary}>{app.summary}</Text>
                <View style={styles.approvalMetaRow}>
                  <Text style={styles.approvalRef}>{app.candidateRef}</Text>
                  <Text style={styles.metaDivider}>•</Text>
                  <Text style={styles.approvalMeta}>By {app.submittedBy}</Text>
                  <Text style={styles.metaDivider}>•</Text>
                  <Text style={styles.approvalMeta}>{app.submittedDate}</Text>
                </View>
              </View>
            ))}
          </View>
        </Card>
      )}

      {/* Team Recruiter Workloads */}
      {workloads.length > 0 && (
        <Card style={styles.sectionCard}>
          <View style={styles.headerRow}>
            <Text style={styles.sectionTitle}>Team Consultant Capacity</Text>
            <Badge label="4 Consultants" variant="neutral" size="sm" />
          </View>

          <View style={styles.workloadList}>
            {workloads.map((rec) => (
              <View key={rec.recruiterName} style={styles.workloadItem}>
                <View style={styles.workloadLeft}>
                  <Text style={styles.recName}>{rec.recruiterName}</Text>
                  <Text style={styles.recTitle}>{rec.title}</Text>
                  <Text style={styles.recStats}>
                    {rec.activeMandates} mandates • {rec.activeCandidates} candidates
                  </Text>
                </View>
                <View style={styles.workloadRight}>
                  <Badge
                    label={rec.capacity}
                    variant={parseInt(rec.capacity, 10) > 80 ? 'warning' : 'neutral'}
                    size="sm"
                  />
                </View>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate.border,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.navy.primary,
  },
  approvalList: {
    gap: spacing.md,
  },
  approvalItem: {
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.canvas.card,
    borderWidth: 1,
    borderColor: colors.slate.border,
  },
  approvalTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  approvalType: {
    ...typography.bodyMedium,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
  },
  approvalSummary: {
    ...typography.bodySmall,
    color: colors.slate.neutral,
    marginBottom: spacing.sm,
  },
  approvalMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  approvalRef: {
    ...typography.monoSm,
    fontFamily: 'Inter_700Bold',
    color: colors.accent.coral,
  },
  metaDivider: {
    color: colors.slate.muted,
  },
  approvalMeta: {
    ...typography.caption,
    color: colors.slate.muted,
  },
  workloadList: {
    gap: spacing.sm,
  },
  workloadItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.sm,
    borderRadius: radii.sm,
    backgroundColor: colors.canvas.card,
    borderWidth: 1,
    borderColor: colors.slate.border,
  },
  workloadLeft: {
    flex: 1,
  },
  recName: {
    ...typography.bodyMedium,
    color: colors.navy.primary,
  },
  recTitle: {
    ...typography.caption,
    color: colors.slate.muted,
  },
  recStats: {
    ...typography.caption,
    color: colors.accent.amber,
    marginTop: 2,
  },
  workloadRight: {
    marginLeft: spacing.sm,
  },
});
