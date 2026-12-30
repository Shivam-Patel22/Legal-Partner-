import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Building2, Briefcase, Award, MessageSquare } from 'lucide-react-native';
import { KpiCard } from '../common/KpiCard';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { colors, spacing, radii } from '../../theme/tokens';
import { typography } from '../../theme/typography';
import { RoleDashboardData } from '../../api/types';

interface AccountManagerHomeProps {
  data: RoleDashboardData;
}

export function AccountManagerHome({ data }: AccountManagerHomeProps) {
  const kpis = data.kpis || [];
  const sections = (data.sections || {}) as {
    accountHealth?: Array<{
      firmId: string;
      firmName: string;
      tier: string;
      activeMandatesCount: number;
      avgDaysOpen: number;
      candidatesCount: number;
      statusBadge: 'EXCELLENT' | 'ACTIVE' | 'ATTENTION_NEEDED';
    }>;
    integrationMilestones?: Array<{
      id: string;
      candidateRef: string;
      firmName: string;
      milestone: string;
      status: string;
      scheduledDate: string;
    }>;
    recentClientMessages?: Array<{
      id: string;
      sender: string;
      role: string;
      time: string;
      text: string;
    }>;
  };

  return (
    <View style={styles.container}>
      {/* Dynamic KPI row */}
      <View style={styles.kpiGrid}>
        {kpis.map((kpi) => (
          <KpiCard
            key={kpi.key}
            label={kpi.label}
            value={kpi.value}
            helper={kpi.helper}
            icon={
              kpi.key.includes('account') ? (
                <Building2 size={20} color={colors.navy.primary} />
              ) : kpi.key.includes('mandate') ? (
                <Briefcase size={20} color={colors.accent.coral} />
              ) : (
                <Award size={20} color={colors.accent.amber} />
              )
            }
          />
        ))}
      </View>

      {/* Law Firm Account Health */}
      {Boolean(sections.accountHealth?.length) && (
        <Card style={styles.sectionCard}>
          <View style={styles.headerRow}>
            <Text style={styles.sectionTitle}>Law Firm Portfolio Health</Text>
            <Badge label={`${sections.accountHealth?.length} accounts`} variant="neutral" size="sm" />
          </View>

          <View style={styles.accountList}>
            {sections.accountHealth?.map((acc) => (
              <View key={acc.firmId} style={styles.accountItem}>
                <View style={styles.accountLeft}>
                  <View style={styles.nameRow}>
                    <Text style={styles.firmName}>{acc.firmName}</Text>
                    <Badge label={acc.tier} variant="neutral" size="sm" />
                  </View>
                  <Text style={styles.accountStats}>
                    {acc.activeMandatesCount} mandates • {acc.candidatesCount} active candidates • {acc.avgDaysOpen}d avg open
                  </Text>
                </View>
                <Badge
                  label={acc.statusBadge === 'ATTENTION_NEEDED' ? 'Needs Attention' : acc.statusBadge}
                  variant={
                    acc.statusBadge === 'EXCELLENT'
                      ? 'success'
                      : acc.statusBadge === 'ATTENTION_NEEDED'
                      ? 'error'
                      : 'neutral'
                  }
                  size="sm"
                />
              </View>
            ))}
          </View>
        </Card>
      )}

      {/* 365-Day Placement Integration Checkpoints */}
      {Boolean(sections.integrationMilestones?.length) && (
        <Card style={styles.sectionCard}>
          <View style={styles.headerRow}>
            <Text style={styles.sectionTitle}>365-Day Integration Checkpoints</Text>
            <Badge label="Milestones" variant="accent" size="sm" />
          </View>

          <View style={styles.milestoneList}>
            {sections.integrationMilestones?.map((m) => (
              <View key={m.id} style={styles.milestoneItem}>
                <View style={styles.milestoneLeft}>
                  <View style={styles.nameRow}>
                    <Text style={styles.candidateRef}>{m.candidateRef}</Text>
                    <Text style={styles.firmSubText}>at {m.firmName}</Text>
                  </View>
                  <Text style={styles.milestoneName}>{m.milestone}</Text>
                  <Text style={styles.milestoneDate}>Scheduled: {m.scheduledDate}</Text>
                </View>
                <Badge
                  label={m.status}
                  variant={m.status === 'COMPLETED' ? 'success' : 'warning'}
                  size="sm"
                />
              </View>
            ))}
          </View>
        </Card>
      )}

      {/* Recent Client Messages */}
      {Boolean(sections.recentClientMessages?.length) && (
        <Card style={styles.sectionCard}>
          <View style={styles.headerRow}>
            <View style={styles.titleRow}>
              <MessageSquare size={18} color={colors.navy.primary} />
              <Text style={styles.sectionTitle}>Managing Partner Communications</Text>
            </View>
            <Badge label="Encrypted" variant="success" size="sm" />
          </View>

          <View style={styles.messageList}>
            {sections.recentClientMessages?.map((msg) => (
              <View key={msg.id} style={styles.messageItem}>
                <View style={styles.messageHeader}>
                  <Text style={styles.senderName}>{msg.sender}</Text>
                  <Text style={styles.messageTime}>{msg.time}</Text>
                </View>
                <Text style={styles.senderRole}>{msg.role}</Text>
                <Text style={styles.messageText}>{msg.text}</Text>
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
  accountList: {
    gap: spacing.sm,
  },
  accountItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.sm,
    borderRadius: radii.sm,
    backgroundColor: colors.canvas.card,
    borderWidth: 1,
    borderColor: colors.slate.border,
  },
  accountLeft: {
    flex: 1,
    marginRight: spacing.sm,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: 2,
  },
  firmName: {
    ...typography.bodyMedium,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
  },
  accountStats: {
    ...typography.caption,
    color: colors.slate.muted,
  },
  milestoneList: {
    gap: spacing.sm,
  },
  milestoneItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.sm,
    borderRadius: radii.sm,
    backgroundColor: colors.canvas.card,
    borderWidth: 1,
    borderColor: colors.slate.border,
  },
  milestoneLeft: {
    flex: 1,
  },
  candidateRef: {
    ...typography.monoSm,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
  },
  firmSubText: {
    ...typography.caption,
    color: colors.slate.muted,
  },
  milestoneName: {
    ...typography.bodySmall,
    fontFamily: 'Inter_600SemiBold',
    color: colors.navy.primary,
  },
  milestoneDate: {
    ...typography.caption,
    color: colors.accent.amber,
  },
  messageList: {
    gap: spacing.md,
  },
  messageItem: {
    padding: spacing.sm,
    borderRadius: radii.sm,
    backgroundColor: colors.canvas.card,
    borderWidth: 1,
    borderColor: colors.slate.border,
  },
  messageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  senderName: {
    ...typography.bodyMedium,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
  },
  messageTime: {
    ...typography.caption,
    color: colors.slate.muted,
  },
  senderRole: {
    ...typography.caption,
    color: colors.slate.muted,
    marginBottom: spacing.xs,
  },
  messageText: {
    ...typography.bodySmall,
    color: colors.navy.primary,
  },
});
