import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { EyeOff, FileText, Calendar, CheckCircle2, ShieldCheck } from 'lucide-react-native';
import { KpiCard } from '../common/KpiCard';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { colors, spacing, radii } from '../../theme/tokens';
import { typography } from '../../theme/typography';
import { RoleDashboardData } from '../../api/types';

interface CandidateHomeProps {
  data: RoleDashboardData;
}

export function CandidateHome({ data }: CandidateHomeProps) {
  const kpis = data.kpis || [];
  const sections = (data.sections || {}) as {
    profileSummary?: {
      referenceId: string;
      seniority: string;
      pqeYears: number;
      practiceAreas: string[];
      primaryLocation: string;
      currentFirmTier: string;
      anonymisedSummary: string;
    };
    nextSteps?: Array<{
      id: string;
      step: string;
      description: string;
      status: 'COMPLETED' | 'IN_PROGRESS' | 'UPCOMING';
      date?: string;
    }>;
    visibilityControls?: {
      isAnonymous: boolean;
      restrictedFirms: string[];
    };
    consentAndNdaStatus?: Array<{
      id: string;
      documentType: string;
      title: string;
      status: 'ACTIVE' | 'PENDING_SIGNATURE' | 'EXPIRED';
    }>;
  };

  const profile = sections.profileSummary;

  return (
    <View style={styles.container}>
      {/* Candidate Profile Reference Header */}
      {profile && (
        <Card style={styles.profileCard}>
          <View style={styles.profileTopRow}>
            <View>
              <Text style={styles.profileRef}>{profile.referenceId}</Text>
              <Text style={styles.profileTitle}>
                {profile.seniority} • {profile.primaryLocation}
              </Text>
            </View>
            <Badge label="Anonymised" variant="success" size="sm" />
          </View>
          <Text style={styles.profilePractices}>
            {profile.practiceAreas?.join(' • ')}
          </Text>
          <Text style={styles.profileSummary} numberOfLines={3}>
            {profile.anonymisedSummary}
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
              kpi.key.includes('visibility') ? (
                <EyeOff size={20} color={colors.navy.primary} />
              ) : kpi.key.includes('consent') ? (
                <FileText size={20} color={colors.accent.coral} />
              ) : (
                <Calendar size={20} color={colors.accent.amber} />
              )
            }
          />
        ))}
      </View>

      {/* Placement Journey & Next Steps */}
      {Boolean(sections.nextSteps?.length) && (
        <Card style={styles.sectionCard}>
          <View style={styles.headerRow}>
            <Text style={styles.sectionTitle}>Lateral Placement Journey</Text>
            <Badge label="Active" variant="accent" size="sm" />
          </View>

          <View style={styles.stepsList}>
            {sections.nextSteps?.map((step) => (
              <View key={step.id} style={styles.stepItem}>
                <View style={styles.stepIconCol}>
                  <CheckCircle2
                    size={20}
                    color={
                      step.status === 'COMPLETED'
                        ? colors.feedback.success
                        : step.status === 'IN_PROGRESS'
                        ? colors.accent.coral
                        : colors.slate.muted
                    }
                  />
                </View>
                <View style={styles.stepTextCol}>
                  <View style={styles.stepHeaderRow}>
                    <Text style={styles.stepTitle}>{step.step}</Text>
                    <Badge
                      label={step.status.replace('_', ' ')}
                      variant={
                        step.status === 'COMPLETED'
                          ? 'success'
                          : step.status === 'IN_PROGRESS'
                          ? 'warning'
                          : 'neutral'
                      }
                      size="sm"
                    />
                  </View>
                  <Text style={styles.stepDescription}>{step.description}</Text>
                </View>
              </View>
            ))}
          </View>
        </Card>
      )}

      {/* Confidentiality & Consent Register */}
      {Boolean(sections.consentAndNdaStatus?.length) && (
        <Card style={styles.sectionCard}>
          <View style={styles.headerRow}>
            <View style={styles.titleRow}>
              <ShieldCheck size={18} color={colors.navy.primary} />
              <Text style={styles.sectionTitle}>Consents & Bilateral NDAs</Text>
            </View>
            <Badge label="DPDP Compliant" variant="success" size="sm" />
          </View>

          <View style={styles.consentList}>
            {sections.consentAndNdaStatus?.map((doc) => (
              <View key={doc.id} style={styles.consentItem}>
                <View style={styles.consentLeft}>
                  <Text style={styles.docTitle}>{doc.title}</Text>
                  <Text style={styles.docType}>{doc.documentType.replace('_', ' ')}</Text>
                </View>
                <Badge
                  label={doc.status}
                  variant={doc.status === 'ACTIVE' ? 'success' : 'warning'}
                  size="sm"
                />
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
  profileCard: {
    marginBottom: spacing.base,
    padding: spacing.base,
    backgroundColor: colors.canvas.card,
    borderColor: colors.accent.amber,
    borderWidth: 1,
  },
  profileTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.xs,
  },
  profileRef: {
    ...typography.monoSm,
    fontSize: 16,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
  },
  profileTitle: {
    ...typography.caption,
    color: colors.slate.muted,
  },
  profilePractices: {
    ...typography.bodySmall,
    fontFamily: 'Inter_600SemiBold',
    color: colors.navy.primary,
    marginBottom: spacing.xs,
  },
  profileSummary: {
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
  stepsList: {
    gap: spacing.md,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  stepIconCol: {
    marginTop: 2,
  },
  stepTextCol: {
    flex: 1,
  },
  stepHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  stepTitle: {
    ...typography.bodyMedium,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
  },
  stepDescription: {
    ...typography.caption,
    color: colors.slate.muted,
    lineHeight: 18,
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
  docTitle: {
    ...typography.bodySmall,
    fontFamily: 'Inter_600SemiBold',
    color: colors.navy.primary,
  },
  docType: {
    ...typography.caption,
    color: colors.slate.muted,
  },
});
