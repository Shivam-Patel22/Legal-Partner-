import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  useWindowDimensions,
  RefreshControl,
  ScrollView,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { usePreventScreenCapture } from 'expo-screen-capture';
import {
  Users,
  Lock,
  MapPin,
  ChevronDown,
  ChevronUp,
  FileCheck,
  ShieldAlert,
  Clock,
} from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { Button } from '../../src/components/common/Button';
import { TextField } from '../../src/components/common/TextField';
import { EmptyState } from '../../src/components/common/EmptyState';
import { Skeleton } from '../../src/components/common/Skeleton';
import { ErrorPanel } from '../../src/components/common/ErrorPanel';
import { Toast } from '../../src/components/common/Toast';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { colors, spacing, radii } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export interface CandidateItem {
  _id: string;
  referenceId: string;
  seniority: string;
  pqeYears: number;
  practiceAreas: string[];
  sectors?: string[];
  primaryLocation: string;
  currentFirmTier: string;
  statedMobility: string;
  anonymisedSummary: string;
  hasIdentityLinked?: boolean;
  isActive?: boolean;
  conflictCaseId?: string;
  conflictCaseNumber?: string;
  consentCaseId?: string;
  consentCaseNumber?: string;
}

interface ConsentRequestResponse {
  status: string;
  consentRecord?: {
    id: string;
    referenceCode: string;
    candidateRef: string;
    stage: string;
    status: string;
  };
}

const SENIORITY_FILTERS = ['All', 'EQUITY_PARTNER', 'PARTNER', 'SENIOR_PARTNER', 'COUNSEL'];

export default function CandidatesScreen() {
  usePreventScreenCapture();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { width, height } = useWindowDimensions();
  const isTablet = width >= 768 && height >= 600;

  const [searchQuery, setSearchQuery] = useState('');
  const [seniorityFilter, setSeniorityFilter] = useState('All');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [selectedTabletCand, setSelectedTabletCand] = useState<CandidateItem | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const { data: candidates = [], isLoading, isRefetching, error, refetch } = useQuery<CandidateItem[]>({
    queryKey: ['candidates'],
    queryFn: async () => {
      const res = await apiClient.get<{ candidates: CandidateItem[]; count: number }>(
        ENDPOINTS.CANDIDATES
      );
      if (!res.success || !res.data) {
        throw new Error(res.error?.message || 'Failed to fetch candidate directory');
      }
      return res.data.candidates;
    },
  });

  const consentRequestMutation = useMutation({
    mutationFn: async (cand: CandidateItem) => {
      const targetId = cand.referenceId || cand._id;
      const res = await apiClient.post<ConsentRequestResponse>(
        ENDPOINTS.CANDIDATE_CONSENT_REQUEST(encodeURIComponent(targetId)),
        {
          candidateRef: cand.referenceId,
          candidateId: cand._id,
          purpose: 'Stage 2 Identity & Portability Disclosure Review',
        }
      );
      if (!res.success) {
        throw new Error(res.error?.message || 'Failed to submit Stage 2 consent request');
      }
      return { data: res.data, cand };
    },
    onSuccess: ({ data, cand }) => {
      queryClient.invalidateQueries({ queryKey: ['consents'] });
      queryClient.invalidateQueries({ queryKey: ['consents-summary'] });
      queryClient.invalidateQueries({ queryKey: ['candidates'] });
      const caseId = data?.consentRecord?.id || cand.consentCaseId;
      const caseNumber = data?.consentRecord?.referenceCode || cand.consentCaseNumber;
      const candidateRef = data?.consentRecord?.candidateRef || cand.referenceId;

      if (!caseId && !caseNumber) {
        setToastMessage(`No Stage 2 consent case could be resolved for ${candidateRef}.`);
        return;
      }

      router.push({
        pathname: '/(app)/consent-nda',
        params: {
          candidateRef,
          candidateId: cand._id,
          ...(caseId ? { caseId } : {}),
          ...(caseNumber ? { caseNumber } : {}),
          tab: 'CONSENTS',
        },
      });
    },
    onError: (err: Error) => {
      setToastMessage(err.message);
    },
  });

  const handleOpenConflicts = (cand: CandidateItem) => {
    router.push({
      pathname: '/(app)/conflicts',
      params: {
        candidateRef: cand.referenceId,
        candidateId: cand._id,
        ...(cand.conflictCaseId ? { caseId: cand.conflictCaseId } : {}),
        ...(cand.conflictCaseNumber ? { caseNumber: cand.conflictCaseNumber } : {}),
      },
    });
  };

  const filteredCandidates = useMemo(() => {
    return candidates.filter((c) => {
      const matchesSearch =
        c.referenceId.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.anonymisedSummary.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.primaryLocation.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.practiceAreas.some((p) => p.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesSeniority =
        seniorityFilter === 'All' || c.seniority === seniorityFilter;

      return matchesSearch && matchesSeniority;
    });
  }, [candidates, searchQuery, seniorityFilter]);

  const activeTabletCandidate = selectedTabletCand || filteredCandidates[0] || null;

  const renderCandidateDossier = (cand: CandidateItem) => (
    <View style={styles.dossierContent}>
      <View style={styles.dossierHeader}>
        <View style={styles.dossierRefRow}>
          <Text style={styles.dossierRef}>{cand.referenceId}</Text>
          <Badge label={cand.currentFirmTier.replace('_', ' ')} variant="neutral" size="sm" />
          <Badge
            label={cand.statedMobility.replace('_', ' ')}
            variant={cand.statedMobility === 'ACTIVELY_EXPLORING' ? 'accent' : 'neutral'}
            size="sm"
          />
        </View>
        <Text style={styles.dossierTitle}>
          {cand.seniority.replace('_', ' ')} • {cand.primaryLocation}
        </Text>
      </View>

      {/* Grid of specs */}
      <View style={styles.specGrid}>
        <View style={styles.specBox}>
          <Clock size={16} color={colors.slate.muted} />
          <Text style={styles.specLabel}>Experience</Text>
          <Text style={styles.specValue}>{cand.pqeYears} Years PQE</Text>
        </View>
        <View style={styles.specBox}>
          <MapPin size={16} color={colors.slate.muted} />
          <Text style={styles.specLabel}>Primary Jurisdiction</Text>
          <Text style={styles.specValue}>{cand.primaryLocation}</Text>
        </View>
        <View style={styles.specBox}>
          <Lock size={16} color={colors.accent.coral} />
          <Text style={styles.specLabel}>Candidate Identity</Text>
          <Text style={styles.specValue}>AES-256 Encrypted</Text>
        </View>
      </View>

      {/* Practice areas & Sectors */}
      <View style={styles.tagSection}>
        <Text style={styles.sectionLabel}>Practice Areas</Text>
        <View style={styles.tagRow}>
          {cand.practiceAreas.map((p) => (
            <Badge key={p} label={p} variant="neutral" size="sm" />
          ))}
        </View>
      </View>

      {Boolean(cand.sectors?.length) && (
        <View style={styles.tagSection}>
          <Text style={styles.sectionLabel}>Industry Sectors</Text>
          <View style={styles.tagRow}>
            {cand.sectors?.map((s) => (
              <Badge key={s} label={s} variant="subtle" size="sm" />
            ))}
          </View>
        </View>
      )}

      {/* Anonymised Brief */}
      <View style={styles.summarySection}>
        <Text style={styles.sectionLabel}>Anonymised Candidate Profile</Text>
        <Text style={styles.summaryText}>{cand.anonymisedSummary}</Text>
      </View>

      {/* Actions */}
      <View style={styles.dossierActions}>
        <Button
          label="Request Stage 2 Consent"
          variant="primary"
          icon={<FileCheck size={16} color={colors.white} />}
          loading={consentRequestMutation.isPending}
          disabled={consentRequestMutation.isPending}
          onPress={() => consentRequestMutation.mutate(cand)}
          style={styles.actionBtn}
        />
        <Button
          label="Check SRA Conflicts"
          variant="outline"
          icon={<ShieldAlert size={16} color={colors.navy.primary} />}
          onPress={() => handleOpenConflicts(cand)}
          style={styles.actionBtn}
        />
      </View>
    </View>
  );

  return (
    <Screen contentContainerStyle={styles.container}>
      {/* Top Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.headerTitleArea}>
            <Text style={styles.pageTitle}>Candidate Directory</Text>
            <Text style={styles.pageSubtitle}>
              {candidates.length} vetted candidates in anonymised discovery
            </Text>
          </View>
          <View style={styles.anonymityPill}>
            <Lock size={14} color={colors.coral.primary} />
            <Text style={styles.anonymityPillText}>Stage 1 Anonymised</Text>
          </View>
        </View>

        {/* Search */}
        <TextField
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search by reference, practice, summary, or location..."
          containerStyle={styles.searchField}
        />

        {/* Seniority Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterChipRow}
        >
          {SENIORITY_FILTERS.map((s) => {
            const isSelected = seniorityFilter === s;
            return (
              <Pressable
                key={s}
                style={[styles.chip, isSelected && styles.chipSelected]}
                onPress={() => setSeniorityFilter(s)}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
              >
                <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                  {s.replace('_', ' ')}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Main Content Area */}
      {isLoading && !candidates.length ? (
        <View style={styles.loadingArea}>
          <Skeleton width="100%" height={110} borderRadius={12} style={{ marginBottom: 12 }} />
          <Skeleton width="100%" height={110} borderRadius={12} style={{ marginBottom: 12 }} />
          <Skeleton width="100%" height={110} borderRadius={12} style={{ marginBottom: 12 }} />
        </View>
      ) : error && !candidates.length ? (
        <ErrorPanel
          title="Directory Unavailable"
          message={error.message}
          onRetry={refetch}
        />
      ) : filteredCandidates.length === 0 ? (
        <EmptyState
          icon={<Users size={36} color={colors.navy.primary} />}
          title="No Candidates Found"
          description="Adjust your search keywords or seniority filters to browse the directory."
        />
      ) : isTablet ? (
        /* Tablet Master-Detail Layout */
        <View style={styles.tabletLayout}>
          <View style={styles.masterListPane}>
            <FlatList
              data={filteredCandidates}
              keyExtractor={(item) => item._id || item.referenceId}
              initialNumToRender={10}
              maxToRenderPerBatch={10}
              renderItem={({ item }) => {
                const isSelected = activeTabletCandidate?._id === item._id;
                return (
                  <Card
                    style={[styles.candCard, isSelected && styles.candCardSelected]}
                    onPress={() => setSelectedTabletCand(item)}
                  >
                    <View style={styles.cardHeaderRow}>
                      <Text style={styles.cardRef}>{item.referenceId}</Text>
                      <Badge label={`${item.pqeYears}y PQE`} variant="neutral" size="sm" />
                    </View>
                    <Text style={styles.cardSeniority}>{item.seniority.replace('_', ' ')}</Text>
                    <Text style={styles.cardPractices}>{item.practiceAreas.join(' • ')}</Text>
                    <View style={styles.cardMetaRow}>
                      <Text style={styles.cardLocation}>{item.primaryLocation}</Text>
                      <Text style={styles.metaDot}>•</Text>
                      <Text style={styles.cardTier}>{item.currentFirmTier.replace('_', ' ')}</Text>
                    </View>
                  </Card>
                );
              }}
              refreshControl={
                <RefreshControl
                  refreshing={isRefetching}
                  onRefresh={() => {
                    refetch();
                  }}
                  tintColor={colors.navy.primary}
                />
              }
            />
          </View>

          <View style={styles.detailPane}>
            {activeTabletCandidate ? (
              <Card style={styles.tabletDetailCard}>
                {renderCandidateDossier(activeTabletCandidate)}
              </Card>
            ) : null}
          </View>
        </View>
      ) : (
        /* Mobile Card List with Collapsible Dossier */
        <FlatList
          data={filteredCandidates}
          keyExtractor={(item) => item._id || item.referenceId}
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => {
                refetch();
              }}
              tintColor={colors.navy.primary}
            />
          }
          renderItem={({ item }) => {
            const isExpanded = expandedId === item._id;
            return (
              <Card style={styles.candCard}>
                <Pressable
                  style={styles.cardTouchable}
                  onPress={() => setExpandedId(isExpanded ? null : item._id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Candidate ${item.referenceId}`}
                >
                  <View style={styles.cardHeaderRow}>
                    <View style={styles.refAndBadge}>
                      <Text style={styles.cardRef}>{item.referenceId}</Text>
                      <Badge label={`${item.pqeYears}y PQE`} variant="neutral" size="sm" />
                    </View>
                    <Badge
                      label={item.statedMobility.replace('_', ' ')}
                      variant={item.statedMobility === 'ACTIVELY_EXPLORING' ? 'accent' : 'neutral'}
                      size="sm"
                    />
                  </View>

                  <Text style={styles.cardSeniority}>{item.seniority.replace('_', ' ')}</Text>
                  <Text style={styles.cardPractices}>{item.practiceAreas.join(' • ')}</Text>

                  <View style={styles.cardMetaRow}>
                    <Text style={styles.cardLocation}>{item.primaryLocation}</Text>
                    <Text style={styles.metaDot}>•</Text>
                    <Text style={styles.cardTier}>{item.currentFirmTier.replace('_', ' ')}</Text>
                    <View style={styles.expandChevron}>
                      {isExpanded ? (
                        <ChevronUp size={20} color={colors.slate.muted} />
                      ) : (
                        <ChevronDown size={20} color={colors.slate.muted} />
                      )}
                    </View>
                  </View>
                </Pressable>

                {isExpanded && (
                  <View style={styles.expandedWrapper}>
                    {renderCandidateDossier(item)}
                  </View>
                )}
              </Card>
            );
          }}
        />
      )}

      {Boolean(toastMessage) && (
        <Toast
          message={toastMessage || ''}
          visible={Boolean(toastMessage)}
          onDismiss={() => setToastMessage(null)}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.canvas.background,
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
    marginBottom: spacing.sm,
  },
  headerTitleArea: {
    flex: 1,
    flexShrink: 1,
    marginRight: spacing.sm,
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
  anonymityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFF5F4',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.semantic.errorLightBorder,
  },
  anonymityPillText: {
    ...typography.caption,
    fontFamily: 'Inter_700Bold',
    color: colors.coral.primary,
  },
  searchField: {
    marginBottom: spacing.xs,
  },
  filterChipRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    paddingTop: spacing.xs,
    paddingRight: spacing.base,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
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
    ...typography.bodySmall,
    fontFamily: 'Inter_600SemiBold',
    color: colors.slate.body,
  },
  chipTextSelected: {
    color: colors.white,
  },
  loadingArea: {
    padding: spacing.base,
  },
  listContent: {
    padding: spacing.base,
    gap: spacing.base,
    paddingBottom: spacing['3xl'],
  },
  candCard: {
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.slate.border,
    backgroundColor: colors.white,
  },
  candCardSelected: {
    borderColor: colors.navy.primary,
    backgroundColor: colors.canvas.cool,
  },
  cardTouchable: {
    width: '100%',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  refAndBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  cardRef: {
    ...typography.monoSm,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
  },
  cardSeniority: {
    ...typography.bodyMedium,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
    marginBottom: 2,
  },
  cardPractices: {
    ...typography.bodySmall,
    color: colors.slate.body,
    marginBottom: spacing.xs,
  },
  cardMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  cardLocation: {
    ...typography.caption,
    color: colors.slate.muted,
  },
  metaDot: {
    color: colors.slate.muted,
  },
  cardTier: {
    ...typography.caption,
    color: colors.accent.amber,
  },
  expandChevron: {
    marginLeft: 'auto',
  },
  expandedWrapper: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.slate.border,
  },
  dossierContent: {
    gap: spacing.md,
  },
  dossierHeader: {
    gap: spacing.xs,
  },
  dossierRefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  dossierRef: {
    ...typography.monoSm,
    fontSize: 14,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
  },
  dossierTitle: {
    ...typography.h3,
    color: colors.navy.primary,
  },
  specGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  specBox: {
    flex: 1,
    minWidth: 130,
    padding: spacing.sm,
    borderRadius: radii.sm,
    backgroundColor: colors.canvas.cool,
    borderWidth: 1,
    borderColor: colors.slate.border,
  },
  specLabel: {
    ...typography.caption,
    color: colors.slate.muted,
    marginTop: 4,
  },
  specValue: {
    ...typography.bodySmall,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
    marginTop: 2,
  },
  tagSection: {
    gap: spacing.xs,
  },
  sectionLabel: {
    ...typography.caption,
    fontFamily: 'Inter_700Bold',
    textTransform: 'uppercase',
    color: colors.slate.muted,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  summarySection: {
    gap: spacing.xs,
  },
  summaryText: {
    ...typography.bodySmall,
    color: colors.slate.body,
    lineHeight: 20,
  },
  dossierActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  actionBtn: {
    flex: 1,
  },
  tabletLayout: {
    flex: 1,
    flexDirection: 'row',
  },
  masterListPane: {
    flex: 0.38,
    minWidth: 320,
    maxWidth: 400,
    borderRightWidth: 1,
    borderRightColor: colors.slate.border,
    padding: spacing.base,
  },
  detailPane: {
    flex: 1,
    padding: spacing.base,
  },
  tabletDetailCard: {
    padding: spacing.xl,
    borderRadius: radii.lg,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate.border,
  },
});
