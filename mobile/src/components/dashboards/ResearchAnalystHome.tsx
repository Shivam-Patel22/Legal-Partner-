import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Building2, Database, AlertCircle, BarChart3 } from 'lucide-react-native';
import { KpiCard } from '../common/KpiCard';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { colors, spacing, radii } from '../../theme/tokens';
import { typography } from '../../theme/typography';
import { RoleDashboardData } from '../../api/types';

interface ResearchAnalystHomeProps {
  data: RoleDashboardData;
}

export function ResearchAnalystHome({ data }: ResearchAnalystHomeProps) {
  const kpis = data.kpis || [];
  const sections = (data.sections || {}) as {
    marketMap?: Array<{ practice: string; tier: string; firmCount: number }>;
    dataQualityQueue?: Array<{ candidateRef: string; missingFields: string[]; seniority: string }>;
    recentlyUpdatedFirms?: Array<{ id: string; name: string; tier: string; practicesCount: number }>;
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
              kpi.key.includes('firm') ? (
                <Building2 size={20} color={colors.navy.primary} />
              ) : kpi.key.includes('pool') || kpi.key.includes('candidate') ? (
                <Database size={20} color={colors.accent.coral} />
              ) : (
                <BarChart3 size={20} color={colors.accent.amber} />
              )
            }
          />
        ))}
      </View>

      {/* Market Map Practice Strengths */}
      {Boolean(sections.marketMap?.length) && (
        <Card style={styles.sectionCard}>
          <View style={styles.headerRow}>
            <Text style={styles.sectionTitle}>Market Mapping: Practice Density</Text>
            <Badge label="Aggregated" variant="neutral" size="sm" />
          </View>
          <View style={styles.marketMapList}>
            {sections.marketMap?.map((item, idx) => (
              <View key={`${item.practice}-${idx}`} style={styles.mapItem}>
                <View style={styles.mapLeft}>
                  <Text style={styles.mapPractice}>{item.practice}</Text>
                  <Text style={styles.mapTier}>{item.tier}</Text>
                </View>
                <Badge label={`${item.firmCount} firms`} variant="neutral" size="sm" />
              </View>
            ))}
          </View>
        </Card>
      )}

      {/* Candidate Data Quality Queue */}
      {Boolean(sections.dataQualityQueue?.length) && (
        <Card style={styles.sectionCard}>
          <View style={styles.headerRow}>
            <View style={styles.titleRow}>
              <AlertCircle size={18} color={colors.accent.coral} />
              <Text style={styles.sectionTitle}>Candidate Data Quality Queue</Text>
            </View>
            <Badge label={`${sections.dataQualityQueue?.length} files`} variant="warning" size="sm" />
          </View>
          <View style={styles.qualityList}>
            {sections.dataQualityQueue?.map((item) => (
              <View key={item.candidateRef} style={styles.qualityItem}>
                <View style={styles.qualityHeader}>
                  <Text style={styles.qualityRef}>{item.candidateRef}</Text>
                  <Text style={styles.qualitySeniority}>{item.seniority}</Text>
                </View>
                <Text style={styles.missingLabel}>Needs enrichment:</Text>
                <View style={styles.tagsRow}>
                  {item.missingFields.map((field) => (
                    <Badge key={field} label={field} variant="error" size="sm" />
                  ))}
                </View>
              </View>
            ))}
          </View>
        </Card>
      )}

      {/* Recently Updated Firms */}
      {Boolean(sections.recentlyUpdatedFirms?.length) && (
        <Card style={styles.sectionCard}>
          <View style={styles.headerRow}>
            <Text style={styles.sectionTitle}>Recently Updated Firm Profiles</Text>
            <Badge label="Active" variant="success" size="sm" />
          </View>
          <View style={styles.firmList}>
            {sections.recentlyUpdatedFirms?.map((firm) => (
              <View key={firm.id} style={styles.firmItem}>
                <View style={styles.firmLeft}>
                  <Text style={styles.firmName}>{firm.name}</Text>
                  <Text style={styles.firmTier}>{firm.tier}</Text>
                </View>
                <Badge label={`${firm.practicesCount} practices`} variant="neutral" size="sm" />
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
  marketMapList: {
    gap: spacing.sm,
  },
  mapItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.sm,
    borderRadius: radii.sm,
    backgroundColor: colors.canvas.card,
    borderWidth: 1,
    borderColor: colors.slate.border,
  },
  mapLeft: {
    flex: 1,
  },
  mapPractice: {
    ...typography.bodyMedium,
    color: colors.navy.primary,
  },
  mapTier: {
    ...typography.caption,
    color: colors.slate.muted,
  },
  qualityList: {
    gap: spacing.md,
  },
  qualityItem: {
    padding: spacing.sm,
    borderRadius: radii.sm,
    backgroundColor: colors.canvas.card,
    borderWidth: 1,
    borderColor: colors.slate.border,
  },
  qualityHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  qualityRef: {
    ...typography.monoSm,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
  },
  qualitySeniority: {
    ...typography.caption,
    color: colors.slate.muted,
  },
  missingLabel: {
    ...typography.caption,
    color: colors.slate.muted,
    marginBottom: 4,
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  firmList: {
    gap: spacing.sm,
  },
  firmItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.sm,
    borderRadius: radii.sm,
    backgroundColor: colors.canvas.card,
    borderWidth: 1,
    borderColor: colors.slate.border,
  },
  firmLeft: {
    flex: 1,
  },
  firmName: {
    ...typography.bodyMedium,
    color: colors.navy.primary,
  },
  firmTier: {
    ...typography.caption,
    color: colors.slate.muted,
  },
});
