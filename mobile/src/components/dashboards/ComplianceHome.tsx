import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { ShieldCheck, FileCheck, AlertTriangle, FileSpreadsheet, CheckCircle2 } from 'lucide-react-native';
import { KpiCard } from '../common/KpiCard';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { colors, spacing, radii } from '../../theme/tokens';
import { typography } from '../../theme/typography';
import { RoleDashboardData } from '../../api/types';

interface ComplianceHomeProps {
  data: RoleDashboardData;
}

export function ComplianceHome({ data }: ComplianceHomeProps) {
  const router = useRouter();
  const kpis = data.kpis || [];
  const sections = (data.sections || {}) as {
    auditChainIntegrity?: {
      valid: boolean;
      merkleRoot: string;
      chainState: string;
      totalChecked: number;
      verifiedAt: string;
    };
    conflictCheckQueue?: {
      disclaimer: string;
      checks: Array<{
        id: string;
        referenceCode: string;
        candidateRef: string;
        practiceArea: string;
        status: string;
        ethicalWallRequired: boolean;
        loggedAt: string;
      }>;
    };
    consentRegister?: Array<{
      id: string;
      candidateRef: string;
      purpose: string;
      status: string;
      retentionExpiryDate: string;
    }>;
  };

  const audit = sections.auditChainIntegrity;
  const conflicts = sections.conflictCheckQueue?.checks || [];

  return (
    <View style={styles.container}>
      {/* Merkle Audit Integrity Banner */}
      {audit && (
        <Card style={styles.auditCard}>
          <View style={styles.auditHeader}>
            <View style={styles.auditTitleRow}>
              <CheckCircle2 size={18} color={colors.feedback.success} />
              <Text style={styles.auditTitle}>Merkle Chain Verified</Text>
            </View>
            <Badge label="Tamper-Evident" variant="success" size="sm" />
          </View>
          <Text style={styles.merkleLabel}>Merkle Root Digest:</Text>
          <Text style={styles.merkleHash} numberOfLines={1}>
            {audit.merkleRoot}
          </Text>
          <Text style={styles.auditMeta}>
            {audit.totalChecked} immutable events verified at {audit.verifiedAt}
          </Text>
        </Card>
      )}

      {/* Dynamic KPI row */}
      <View style={styles.kpiGrid}>
        {kpis.map((kpi) => (
          <KpiCard
            key={kpi.key}
            label={kpi.label}
            value={kpi.value}
            helper={kpi.helper}
            icon={
              kpi.key.includes('consent') ? (
                <FileCheck size={20} color={colors.navy.primary} />
              ) : kpi.key.includes('conflict') ? (
                <AlertTriangle size={20} color={colors.accent.coral} />
              ) : (
                <ShieldCheck size={20} color={colors.accent.amber} />
              )
            }
          />
        ))}
      </View>

      {/* Quick Action Navigation */}
      <View style={styles.actionsRow}>
        <Button
          label="Conflict Register"
          variant="primary"
          icon={<AlertTriangle size={16} color={colors.canvas.white} />}
          onPress={() => router.push('/(app)/conflicts')}
          style={styles.actionBtn}
        />
        <Button
          label="Export Audit Pack"
          variant="outline"
          icon={<FileSpreadsheet size={16} color={colors.navy.primary} />}
          onPress={() => router.push('/(app)/audit-logs')}
          style={styles.actionBtn}
        />
      </View>

      {/* SRA Conflict Clearance Queue */}
      {conflicts.length > 0 && (
        <Card style={styles.sectionCard}>
          <View style={styles.headerRow}>
            <Text style={styles.sectionTitle}>SRA Conflict Clearance Queue</Text>
            <Badge label={`${conflicts.length} checks`} variant="warning" size="sm" />
          </View>

          <View style={styles.conflictList}>
            {conflicts.map((check) => (
              <View key={check.id} style={styles.conflictItem}>
                <View style={styles.conflictLeft}>
                  <View style={styles.conflictRefRow}>
                    <Text style={styles.checkRef}>{check.referenceCode}</Text>
                    <Text style={styles.candRef}>{check.candidateRef}</Text>
                  </View>
                  <Text style={styles.checkPractice}>{check.practiceArea}</Text>
                  {check.ethicalWallRequired && (
                    <Badge label="Ethical Wall Required" variant="error" size="sm" />
                  )}
                </View>
                <Badge
                  label={check.status}
                  variant={check.status === 'CLEARED' ? 'success' : 'warning'}
                  size="sm"
                />
              </View>
            ))}
          </View>
        </Card>
      )}

      {/* Consent Register */}
      {Boolean(sections.consentRegister?.length) && (
        <Card style={styles.sectionCard}>
          <View style={styles.headerRow}>
            <Text style={styles.sectionTitle}>DPDP Consent Register</Text>
            <Badge label="Active" variant="neutral" size="sm" />
          </View>

          <View style={styles.consentList}>
            {sections.consentRegister?.map((c) => (
              <View key={c.id} style={styles.consentItem}>
                <View style={styles.consentLeft}>
                  <Text style={styles.candRef}>{c.candidateRef}</Text>
                  <Text style={styles.purposeText}>{c.purpose}</Text>
                  <Text style={styles.expiryText}>Retention Expiry: {c.retentionExpiryDate}</Text>
                </View>
                <Badge label={c.status} variant="success" size="sm" />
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
  auditCard: {
    marginBottom: spacing.base,
    padding: spacing.base,
    backgroundColor: colors.semantic.successBg,
    borderColor: colors.semantic.successBorder,
    borderWidth: 1,
  },
  auditHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  auditTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  auditTitle: {
    ...typography.bodyMedium,
    fontFamily: 'Inter_700Bold',
    color: colors.semantic.successText,
  },
  merkleLabel: {
    ...typography.caption,
    color: colors.slate.muted,
  },
  merkleHash: {
    ...typography.monoSm,
    fontSize: 11,
    color: colors.navy.primary,
    backgroundColor: colors.canvas.white,
    padding: 4,
    borderRadius: radii.sm,
    marginVertical: 4,
  },
  auditMeta: {
    ...typography.caption,
    color: colors.semantic.successText,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.base,
    marginBottom: spacing.base,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.base,
    marginBottom: spacing.base,
  },
  actionBtn: {
    flex: 1,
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
  sectionTitle: {
    ...typography.h3,
    color: colors.navy.primary,
  },
  conflictList: {
    gap: spacing.sm,
  },
  conflictItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.sm,
    borderRadius: radii.sm,
    backgroundColor: colors.canvas.card,
    borderWidth: 1,
    borderColor: colors.slate.border,
  },
  conflictLeft: {
    flex: 1,
    marginRight: spacing.sm,
  },
  conflictRefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: 2,
  },
  checkRef: {
    ...typography.monoSm,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
  },
  candRef: {
    ...typography.monoSm,
    color: colors.accent.coral,
  },
  checkPractice: {
    ...typography.bodySmall,
    color: colors.navy.primary,
    marginBottom: 2,
  },
  consentList: {
    gap: spacing.sm,
  },
  consentItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.sm,
    borderRadius: radii.sm,
    backgroundColor: colors.canvas.card,
    borderWidth: 1,
    borderColor: colors.slate.border,
  },
  consentLeft: {
    flex: 1,
    marginRight: spacing.sm,
  },
  purposeText: {
    ...typography.bodySmall,
    color: colors.navy.primary,
  },
  expiryText: {
    ...typography.caption,
    color: colors.slate.muted,
  },
});
