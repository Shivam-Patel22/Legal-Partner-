import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  RefreshControl,
  BackHandler,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { usePreventScreenCapture } from 'expo-screen-capture';
import {
  ShieldCheck,
  AlertTriangle,
  Lock,
  ArrowLeft,
  ShieldAlert,
} from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { Button } from '../../src/components/common/Button';
import { KpiCard } from '../../src/components/common/KpiCard';
import { Skeleton } from '../../src/components/common/Skeleton';
import { ErrorPanel } from '../../src/components/common/ErrorPanel';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { useAuth } from '../../src/auth/authContext';
import { ROLE_DEFINITIONS } from '../../src/shared/roles';
import { colors, spacing, radii } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export interface DimensionItem {
  dimension: string;
  score: number;
  evidence: 'VERIFIED' | 'FIRM_REPORTED' | 'CANDIDATE_REPORTED' | 'ESTIMATED' | 'UNVERIFIED';
  notes: string;
  certifiedBy?: string;
}

export interface PortabilityData {
  candidateRef: string;
  practiceArea: string;
  seniority: string;
  baseBookLow: number;
  baseBookHigh: number;
  projectedBook: number;
  evidenceConfidenceIndex: number;
  verifiedDimensionCount: number;
  dimensions: DimensionItem[];
  integrityFlags: string[];
  status: string;
  lastAuditedAt?: string;
}

const CANDIDATE_REFS = ['REF-7718', 'LP-MUM-MA-001', 'LP-LON-PE-091', 'LP-DEL-DIS-002'];

export default function PortabilityScreen() {
  usePreventScreenCapture();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isCompact = width < 520;
  const { activeRole } = useAuth();
  const isPermitted = ROLE_DEFINITIONS[activeRole]?.permittedViews.includes('portability');
  const [selectedRef, setSelectedRef] = useState('REF-7718');

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(app)/more');
    }
  };

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      handleBack();
      return true;
    });
    return () => subscription.remove();
  }, []);

  const {
    data: assessment,
    isLoading,
    isRefetching,
    error,
    refetch,
  } = useQuery<PortabilityData>({
    queryKey: ['portability', selectedRef],
    enabled: Boolean(isPermitted),
    queryFn: async () => {
      const res = await apiClient.get<PortabilityData>(ENDPOINTS.CANDIDATE_PORTABILITY(selectedRef));
      if (!res.success || !res.data) {
        throw new Error(res.error?.message || 'Failed to load portability model');
      }
      return res.data;
    },
  });

  if (!isPermitted) {
    return (
      <Screen contentContainerStyle={styles.container}>
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <Pressable
              style={styles.backBtn}
              onPress={handleBack}
              accessibilityLabel="Go back"
              accessibilityRole="button"
            >
              <ArrowLeft size={20} color={colors.navy.primary} />
            </Pressable>
            <View style={styles.headerTitleArea}>
              <Text style={styles.pageTitle}>Portability Model (10D)</Text>
              <Text style={styles.pageSubtitle}>Scope restricted view</Text>
            </View>
          </View>
        </View>
        <Card style={styles.restrictedCard}>
          <ShieldAlert size={40} color={colors.coral.primary} style={styles.restrictedIcon} />
          <Text style={styles.restrictedTitle}>Access Restricted</Text>
          <Text style={styles.restrictedText}>
            Your active role scope ({ROLE_DEFINITIONS[activeRole]?.name || activeRole}) does not have permission to view the Portability Model.
          </Text>
          <Button
            label="Return to Workspace"
            onPress={handleBack}
            variant="outline"
            style={styles.restrictedButton}
          />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen contentContainerStyle={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Pressable
            style={styles.backBtn}
            onPress={handleBack}
            accessibilityLabel="Go back"
            accessibilityRole="button"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <ArrowLeft size={20} color={colors.navy.primary} />
          </Pressable>
          <View style={styles.headerTitleArea}>
            <Text style={styles.pageTitle}>Portability Model (10D)</Text>
            <Text style={styles.pageSubtitle}>
              Evidence-weighted portable practice audit
            </Text>
          </View>
          <View style={styles.verifiedBadge}>
            <ShieldCheck size={14} color={colors.semantic.success} />
            <Text style={styles.verifiedBadgeText}>SRA Audited</Text>
          </View>
        </View>

        {/* Candidate Selector Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.refChipRow}
        >
          {CANDIDATE_REFS.map((ref) => {
            const isSelected = selectedRef === ref;
            return (
              <Pressable
                key={ref}
                style={[styles.chip, isSelected && styles.chipSelected]}
                onPress={() => setSelectedRef(ref)}
                accessibilityRole="button"
                hitSlop={{ top: 4, bottom: 4, left: 4, right: 4 }}
              >
                <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                  {ref}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Main Content */}
      {isLoading && !assessment ? (
        <View style={styles.loadingArea}>
          <Skeleton width="100%" height={120} borderRadius={12} style={{ marginBottom: 12 }} />
          <Skeleton width="100%" height={140} borderRadius={12} style={{ marginBottom: 12 }} />
          <Skeleton width="100%" height={260} borderRadius={12} />
        </View>
      ) : error && !assessment ? (
        <ErrorPanel
          title="Portability Model Unavailable"
          message={error.message}
          onRetry={refetch}
        />
      ) : assessment ? (
        <ScrollView
          style={styles.scrollArea}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => {
                refetch();
              }}
              tintColor={colors.navy.primary}
            />
          }
        >
          {/* Candidate Overview Card */}
          <Card style={styles.profileCard}>
            <View style={styles.profileTopRow}>
              <View style={styles.profileInfoArea}>
                <Text style={styles.profileRef}>{assessment.candidateRef}</Text>
                <Text style={styles.profileSub}>
                  {assessment.practiceArea} • {assessment.seniority}
                </Text>
              </View>
              <Badge
                label={assessment.status.replace('_', ' ')}
                variant={assessment.status === 'AUDITED_AND_VERIFIED' ? 'success' : 'accent'}
                size="sm"
                style={styles.profileBadge}
              />
            </View>

            <View style={styles.confidenceRow}>
              <View style={styles.confidenceMetric}>
                <Text style={styles.confidenceLabel}>Confidence Index</Text>
                <Text style={styles.confidenceValue}>
                  {assessment.evidenceConfidenceIndex || 88}%
                </Text>
              </View>
              <View style={styles.confidenceDivider} />
              <View style={styles.confidenceMetric}>
                <Text style={styles.confidenceLabel}>Verified Dimensions</Text>
                <Text style={styles.confidenceValue}>
                  {assessment.verifiedDimensionCount || 8} / 10
                </Text>
              </View>
            </View>
          </Card>

          {/* Portable Book Scenarios */}
          <Text style={styles.sectionHeader}>Projected Portable Book Scenarios</Text>
          <View style={[styles.scenarioRow, isCompact ? styles.scenarioRowCompact : styles.scenarioRowWide]}>
            <KpiCard
              label="Conservative"
              value={`£${(assessment.baseBookLow || 4.2).toFixed(1)}M`}
              helper="Retained panel baseline"
              tone="neutral"
              style={isCompact ? styles.scenarioCardCompact : styles.scenarioCardWide}
            />
            <KpiCard
              label="Expected Book"
              value={`£${(assessment.projectedBook || 5.2).toFixed(1)}M`}
              helper="Weighted probability"
              tone="accent"
              style={isCompact ? styles.scenarioCardCompact : styles.scenarioCardWide}
            />
            <KpiCard
              label="Optimistic"
              value={`£${(assessment.baseBookHigh || 6.5).toFixed(1)}M`}
              helper="Full institutional transfer"
              tone="success"
              style={isCompact ? styles.scenarioCardCompact : styles.scenarioCardWide}
            />
          </View>

          {/* Integrity Flags if any */}
          {Boolean(assessment.integrityFlags?.length) && (
            <Card style={styles.flagCard}>
              <View style={styles.flagHeader}>
                <AlertTriangle size={16} color={colors.semantic.warning} />
                <Text style={styles.flagTitle}>Audit Integrity Disclosures</Text>
              </View>
              {assessment.integrityFlags.map((flag, idx) => (
                <Text key={idx} style={styles.flagText}>
                  • {flag}
                </Text>
              ))}
            </Card>
          )}

          {/* 10 Dimensions Breakdown */}
          <Text style={styles.sectionHeader}>10-Dimension Audit Breakdown</Text>
          <View style={styles.dimensionsList}>
            {assessment.dimensions?.map((dim, idx) => {
              const isVerified = dim.evidence === 'VERIFIED';
              return (
                <Card key={idx} style={styles.dimensionCard}>
                  <View style={styles.dimensionTop}>
                    <View style={styles.dimTitleArea}>
                      <Text style={styles.dimNumber}>
                        {idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                      </Text>
                      <Text style={styles.dimTitle}>{dim.dimension}</Text>
                    </View>
                    <Badge
                      label={dim.evidence.replace('_', ' ')}
                      variant={isVerified ? 'success' : dim.evidence === 'ESTIMATED' ? 'warning' : 'neutral'}
                      size="sm"
                      style={styles.dimBadge}
                    />
                  </View>

                  {/* Score Progress Bar */}
                  <View style={styles.scoreBarTrack}>
                    <View
                      style={[
                        styles.scoreBarFill,
                        {
                          width: `${Math.min(100, Math.max(0, dim.score))}%`,
                          backgroundColor:
                            dim.score >= 80
                              ? colors.semantic.success
                              : dim.score >= 60
                              ? colors.accent.amber
                              : colors.coral.primary,
                        },
                      ]}
                    />
                  </View>

                  <View style={styles.scoreMetaRow}>
                    <Text style={styles.dimScoreText}>Score: {dim.score} / 100</Text>
                    {dim.certifiedBy && (
                      <Text style={styles.certifiedByText}>By {dim.certifiedBy}</Text>
                    )}
                  </View>

                  <Text style={styles.dimNotes}>{dim.notes}</Text>
                </Card>
              );
            })}
          </View>

          {/* Regulatory Disclaimer */}
          <View style={styles.disclaimerBox}>
            <Lock size={14} color={colors.slate.muted} />
            <Text style={styles.disclaimerText}>
              Confidential SRA-compliant assessment. Projections are evidence-weighted estimates and do not constitute a legal or financial guarantee of matter following.
            </Text>
          </View>
        </ScrollView>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.canvas.background,
    maxWidth: 960,
    width: '100%',
    alignSelf: 'center',
  },
  header: {
    padding: spacing.base,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate.border,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    backgroundColor: colors.canvas.cool,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  restrictedCard: {
    margin: spacing.base,
    padding: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  restrictedIcon: {
    marginBottom: spacing.md,
  },
  restrictedTitle: {
    ...typography.h3,
    color: colors.navy.primary,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  restrictedText: {
    ...typography.bodyMedium,
    color: colors.slate.muted,
    textAlign: 'center',
    marginBottom: spacing.base,
  },
  restrictedButton: {
    minWidth: 180,
    maxWidth: '100%',
  },
  headerTitleArea: {
    flex: 1,
    flexShrink: 1,
    minWidth: 0,
    marginRight: spacing.xs,
  },
  pageTitle: {
    ...typography.h2,
    color: colors.navy.primary,
    flexShrink: 1,
  },
  pageSubtitle: {
    ...typography.caption,
    color: colors.slate.muted,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.semantic.successBg,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.semantic.successBorder,
    alignSelf: 'flex-start',
  },
  verifiedBadgeText: {
    ...typography.caption,
    fontFamily: 'Inter_700Bold',
    color: colors.semantic.success,
  },
  refChipRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    paddingTop: spacing.xs,
    paddingBottom: 2,
    paddingRight: spacing.base,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    minHeight: 36,
    flexShrink: 0,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: radii.full,
    backgroundColor: colors.canvas.cool,
    borderWidth: 1,
    borderColor: colors.slate.border,
  },
  chipSelected: {
    backgroundColor: colors.navy.primary,
    borderColor: colors.navy.primary,
  },
  chipText: {
    ...typography.caption,
    fontFamily: 'Inter_700Bold',
    color: colors.slate.body,
  },
  chipTextSelected: {
    color: colors.white,
  },
  loadingArea: {
    padding: spacing.base,
  },
  scrollArea: {
    flex: 1,
    width: '100%',
  },
  scrollContent: {
    padding: spacing.base,
    paddingBottom: spacing['3xl'],
    width: '100%',
  },
  profileCard: {
    padding: spacing.base,
    borderRadius: radii.md,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate.border,
    marginBottom: spacing.base,
  },
  profileTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  profileInfoArea: {
    flex: 1,
    minWidth: 160,
    marginRight: spacing.xs,
  },
  profileRef: {
    ...typography.monoSm,
    fontSize: 16,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
  },
  profileSub: {
    ...typography.caption,
    color: colors.slate.muted,
    marginTop: 2,
  },
  profileBadge: {
    alignSelf: 'flex-start',
  },
  confidenceRow: {
    flexDirection: 'row',
    backgroundColor: colors.canvas.cool,
    borderRadius: radii.sm,
    padding: spacing.sm,
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  confidenceMetric: {
    flex: 1,
    alignItems: 'center',
    minWidth: 100,
  },
  confidenceDivider: {
    width: 1,
    height: 32,
    backgroundColor: colors.slate.border,
  },
  confidenceLabel: {
    ...typography.caption,
    color: colors.slate.muted,
    marginBottom: 2,
  },
  confidenceValue: {
    ...typography.monoSm,
    fontSize: 18,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
  },
  sectionHeader: {
    ...typography.h3,
    color: colors.navy.primary,
    marginBottom: spacing.sm,
  },
  scenarioRow: {
    marginBottom: spacing.base,
    gap: spacing.sm,
  },
  scenarioRowCompact: {
    flexDirection: 'column',
  },
  scenarioRowWide: {
    flexDirection: 'row',
  },
  scenarioCardCompact: {
    minWidth: 0,
    width: '100%',
  },
  scenarioCardWide: {
    flex: 1,
    minWidth: 140,
  },
  flagCard: {
    padding: spacing.md,
    backgroundColor: colors.semantic.warningBg,
    borderColor: colors.semantic.warningBorder,
    borderWidth: 1,
    borderRadius: radii.md,
    marginBottom: spacing.base,
    gap: 4,
  },
  flagHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: 2,
  },
  flagTitle: {
    ...typography.bodySmall,
    fontFamily: 'Inter_700Bold',
    color: colors.semantic.warningText,
    flexShrink: 1,
  },
  flagText: {
    ...typography.caption,
    color: colors.semantic.warningText,
    lineHeight: 16,
  },
  dimensionsList: {
    gap: spacing.sm,
    marginBottom: spacing.base,
  },
  dimensionCard: {
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate.border,
    gap: spacing.xs,
  },
  dimensionTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: 4,
  },
  dimTitleArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    minWidth: 160,
    gap: spacing.xs,
    marginRight: spacing.xs,
  },
  dimNumber: {
    ...typography.monoSm,
    fontSize: 12,
    fontFamily: 'Inter_700Bold',
    color: colors.slate.muted,
    marginTop: 2,
  },
  dimTitle: {
    ...typography.bodyMedium,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
    flex: 1,
    flexShrink: 1,
  },
  dimBadge: {
    alignSelf: 'flex-start',
  },
  scoreBarTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.canvas.cool,
    overflow: 'hidden',
    marginVertical: 4,
    width: '100%',
  },
  scoreBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  scoreMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  dimScoreText: {
    ...typography.caption,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
  },
  certifiedByText: {
    ...typography.caption,
    color: colors.slate.muted,
  },
  dimNotes: {
    ...typography.bodySmall,
    color: colors.slate.body,
    lineHeight: 18,
    marginTop: 2,
  },
  disclaimerBox: {
    flexDirection: 'row',
    gap: spacing.xs,
    padding: spacing.md,
    backgroundColor: colors.canvas.cool,
    borderRadius: radii.sm,
    alignItems: 'flex-start',
  },
  disclaimerText: {
    ...typography.caption,
    color: colors.slate.muted,
    flex: 1,
    lineHeight: 16,
  },
});
