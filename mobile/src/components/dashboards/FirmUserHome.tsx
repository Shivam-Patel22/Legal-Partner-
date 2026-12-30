import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Briefcase, Users, FileCheck2, Calendar, Shield, Lock } from 'lucide-react-native';
import { KpiCard } from '../common/KpiCard';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { colors, spacing, radii } from '../../theme/tokens';
import { typography } from '../../theme/typography';
import { RoleDashboardData } from '../../api/types';

interface FirmUserHomeProps {
  data: RoleDashboardData;
}

export function FirmUserHome({ data }: FirmUserHomeProps) {
  const kpis = data.kpis || [];
  const sections = (data.sections || {}) as {
    firmProfile?: { name: string; tier: string; headquarters: string };
    myOpenMandates?: Array<{
      id: string;
      referenceCode: string;
      title: string;
      practiceArea: string;
      location: string;
      targetSeniority: string;
      stage: string;
      daysOpen: number;
      candidatesCount: number;
    }>;
    shortlistQueue?: Array<{
      candidateRef: string;
      seniority: string;
      practiceAreas: string[];
      pqeYears: number;
      currentFirmTier: string;
      anonymisedSummary: string;
      mandateTitle: string;
      matchScore: string;
    }>;
    consentRequests?: Array<{
      id: string;
      candidateRef: string;
      stage: string;
      status: string;
    }>;
  };

  return (
    <View style={styles.container}>
      {/* Confidentiality Notice */}
      <Card style={styles.confidentialityBanner}>
        <View style={styles.bannerRow}>
          <Lock size={18} color={colors.accent.coral} />
          <View style={styles.bannerTextCol}>
            <Text style={styles.bannerTitle}>Stage 1 Anonymised Discovery</Text>
            <Text style={styles.bannerBody}>
              All candidates are presented under anonymised reference codes. Identity disclosures require executed bilateral Stage 2 consent.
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
              kpi.key.includes('mandate') ? (
                <Briefcase size={20} color={colors.navy.primary} />
              ) : kpi.key.includes('candidate') || kpi.key.includes('shortlist') ? (
                <Users size={20} color={colors.accent.coral} />
              ) : kpi.key.includes('consent') ? (
                <FileCheck2 size={20} color={colors.accent.amber} />
              ) : (
                <Calendar size={20} color={colors.navy.primary} />
              )
            }
          />
        ))}
      </View>

      {/* Active Firm Mandates */}
      {Boolean(sections.myOpenMandates?.length) && (
        <Card style={styles.sectionCard}>
          <View style={styles.headerRow}>
            <Text style={styles.sectionTitle}>Hiring Committee Mandates</Text>
            <Badge label={`${sections.myOpenMandates?.length} open`} variant="neutral" size="sm" />
          </View>

          <View style={styles.mandateList}>
            {sections.myOpenMandates?.map((m) => (
              <View key={m.id} style={styles.mandateItem}>
                <View style={styles.mandateLeft}>
                  <View style={styles.refRow}>
                    <Text style={styles.mandateRef}>{m.referenceCode}</Text>
                    <Badge label={m.stage} variant="accent" size="sm" />
                  </View>
                  <Text style={styles.mandateTitle}>{m.title}</Text>
                  <Text style={styles.mandateMeta}>
                    {m.location} • {m.targetSeniority} • {m.daysOpen}d active
                  </Text>
                </View>
                <Badge label={`${m.candidatesCount} in pool`} variant="neutral" size="sm" />
              </View>
            ))}
          </View>
        </Card>
      )}

      {/* Shortlist Queue (Anonymised) */}
      {Boolean(sections.shortlistQueue?.length) && (
        <Card style={styles.sectionCard}>
          <View style={styles.headerRow}>
            <View style={styles.titleRow}>
              <Shield size={18} color={colors.navy.primary} />
              <Text style={styles.sectionTitle}>Active Candidate Shortlist</Text>
            </View>
            <Badge label={`${sections.shortlistQueue?.length} profiles`} variant="success" size="sm" />
          </View>

          <View style={styles.shortlist}>
            {sections.shortlistQueue?.map((cand) => (
              <View key={cand.candidateRef} style={styles.candCard}>
                <View style={styles.candTopRow}>
                  <Text style={styles.candRef}>{cand.candidateRef}</Text>
                  <Badge label={`${cand.matchScore}% Match`} variant="accent" size="sm" />
                </View>
                <Text style={styles.candPractice}>{cand.practiceAreas.join(', ')}</Text>
                <Text style={styles.candDetails}>
                  {cand.seniority} • {cand.pqeYears} Years PQE • {cand.currentFirmTier}
                </Text>
                <Text style={styles.candSummary} numberOfLines={3}>
                  {cand.anonymisedSummary}
                </Text>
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
  confidentialityBanner: {
    marginBottom: spacing.base,
    backgroundColor: '#FFF5F4',
    borderColor: colors.semantic.errorLightBorder,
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
    fontFamily: 'Inter_700Bold',
    color: colors.accent.coral,
    marginBottom: 2,
  },
  bannerBody: {
    ...typography.caption,
    color: colors.slate.neutral,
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
  mandateList: {
    gap: spacing.sm,
  },
  mandateItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.sm,
    borderRadius: radii.sm,
    backgroundColor: colors.canvas.card,
    borderWidth: 1,
    borderColor: colors.slate.border,
  },
  mandateLeft: {
    flex: 1,
    marginRight: spacing.sm,
  },
  refRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: 2,
  },
  mandateRef: {
    ...typography.monoSm,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
  },
  mandateTitle: {
    ...typography.bodyMedium,
    fontFamily: 'Inter_600SemiBold',
    color: colors.navy.primary,
  },
  mandateMeta: {
    ...typography.caption,
    color: colors.slate.muted,
  },
  shortlist: {
    gap: spacing.md,
  },
  candCard: {
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.canvas.card,
    borderWidth: 1,
    borderColor: colors.slate.border,
  },
  candTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  candRef: {
    ...typography.monoSm,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
  },
  candPractice: {
    ...typography.bodyMedium,
    fontFamily: 'Inter_600SemiBold',
    color: colors.navy.primary,
    marginBottom: 2,
  },
  candDetails: {
    ...typography.caption,
    color: colors.slate.muted,
    marginBottom: spacing.sm,
  },
  candSummary: {
    ...typography.bodySmall,
    color: colors.slate.neutral,
    lineHeight: 18,
  },
});
