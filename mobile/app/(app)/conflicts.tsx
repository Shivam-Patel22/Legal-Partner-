import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  BackHandler,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  Plus,
  Clock,
  ChevronDown,
  ChevronUp,
  ArrowLeft,
} from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { Button } from '../../src/components/common/Button';
import { TextField } from '../../src/components/common/TextField';
import { EmptyState } from '../../src/components/common/EmptyState';
import { Skeleton } from '../../src/components/common/Skeleton';
import { ErrorPanel } from '../../src/components/common/ErrorPanel';
import { BottomSheet } from '../../src/components/common/BottomSheet';
import { Toast } from '../../src/components/common/Toast';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { useAuth } from '../../src/auth/authContext';
import { ROLE_DEFINITIONS } from '../../src/shared/roles';
import {
  findMatchingCaseId,
  matchesCandidateContext,
  normalizeRouteParam,
} from '../../src/shared/formatters';
import { colors, spacing, radii } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export interface ConflictCheckItem {
  id?: string;
  _id?: string;
  referenceCode?: string;
  candidateRef: string;
  firmName?: string;
  mandateTitle?: string;
  practiceArea?: string;
  adverseEntities?: string[];
  adverseParties?: string[];
  status: string;
  sraPrincipleReview?: string;
  notes?: string;
  ethicalWallRequired?: boolean;
  reviewedBy?: string;
  loggedAt?: string;
  createdAt?: string;
}

export default function ConflictsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    caseId?: string;
    caseNumber?: string;
    candidateRef?: string;
    candidateId?: string;
  }>();
  const paramCaseId = normalizeRouteParam(params.caseId);
  const paramCaseNumber = normalizeRouteParam(params.caseNumber);
  const paramCandidateRef = normalizeRouteParam(params.candidateRef);
  const paramCandidateId = normalizeRouteParam(params.candidateId);

  const queryClient = useQueryClient();
  const { activeRole } = useAuth();
  const isPermitted = ROLE_DEFINITIONS[activeRole]?.permittedViews.includes('conflicts');
  const canLogCheck = ['PLATFORM_ADMIN', 'SUPER_ADMIN', 'RECRUITER', 'COMPLIANCE_OFFICER'].includes(
    activeRole
  );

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

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // New Conflict Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [newCandRef, setNewCandRef] = useState('');
  const [newFirmName, setNewFirmName] = useState('');
  const [newMandateTitle, setNewMandateTitle] = useState('');
  const [newAdverseEntities, setNewAdverseEntities] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);

  const { data: checks = [], isLoading, isRefetching, error, refetch } = useQuery<ConflictCheckItem[]>({
    queryKey: ['conflicts', paramCandidateRef ?? 'ALL', paramCaseId ?? '', paramCaseNumber ?? ''],
    enabled: Boolean(isPermitted),
    queryFn: async () => {
      const qs = new URLSearchParams();
      if (paramCandidateRef) qs.set('candidateRef', paramCandidateRef);
      const endpoint = qs.toString()
        ? `${ENDPOINTS.ADMIN_CONFLICTS}?${qs.toString()}`
        : ENDPOINTS.ADMIN_CONFLICTS;
      const res = await apiClient.get<{ checks: ConflictCheckItem[]; count: number }>(endpoint);
      if (!res.success || !res.data) {
        throw new Error(res.error?.message || 'Failed to fetch conflict register');
      }
      return res.data.checks;
    },
  });

  // Reset UI selection when navigation target changes (prevents stale state in persistent Tabs)
  useEffect(() => {
    setStatusFilter('ALL');
    setSearchQuery('');
    setExpandedId(null);
    if (paramCandidateRef) {
      setNewCandRef(paramCandidateRef);
    }
  }, [paramCaseId, paramCaseNumber, paramCandidateRef, paramCandidateId]);

  // Automatically locate and open the exact case associated with the route params
  useEffect(() => {
    if (!paramCaseId && !paramCaseNumber && !paramCandidateRef && !paramCandidateId) {
      return;
    }
    const matchedId = findMatchingCaseId(checks, {
      caseId: paramCaseId,
      caseNumber: paramCaseNumber,
      candidateRef: paramCandidateRef,
      candidateId: paramCandidateId,
    });
    setExpandedId(matchedId);
  }, [checks, paramCaseId, paramCaseNumber, paramCandidateRef, paramCandidateId]);

  const createConflictMutation = useMutation({
    mutationFn: async (payload: {
      candidateRef: string;
      firmName: string;
      mandateTitle: string;
      adverseEntities: string[];
      sraPrincipleReview: string;
    }) => {
      const res = await apiClient.post(ENDPOINTS.ADMIN_CONFLICTS, payload);
      if (!res.success) {
        throw new Error(res.error?.message || 'Failed to log conflict check');
      }
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conflicts'] });
      setModalOpen(false);
      resetModal();
      setToastMessage('SRA conflict check logged and queued for compliance clearance.');
    },
    onError: (err: Error) => {
      setModalError(err.message);
    },
  });

  const resetModal = () => {
    setNewCandRef('');
    setNewFirmName('');
    setNewMandateTitle('');
    setNewAdverseEntities('');
    setNewNotes('');
    setModalError(null);
  };

  const handleCreateSubmit = () => {
    setModalError(null);
    if (!newCandRef.trim() || !newAdverseEntities.trim()) {
      setModalError('Candidate reference and adverse entities are required.');
      return;
    }

    createConflictMutation.mutate({
      candidateRef: newCandRef.trim(),
      firmName: newFirmName.trim() || 'Clifford Chance LLP',
      mandateTitle: newMandateTitle.trim() || 'Lateral Partner Retained Brief',
      adverseEntities: newAdverseEntities.split(',').map((s) => s.trim()).filter(Boolean),
      sraPrincipleReview: newNotes.trim() || 'Logged via Mobile App for compliance review',
    });
  };

  const filteredChecks = useMemo(() => {
    return checks.filter((c) => {
      if (
        (paramCandidateRef || paramCandidateId) &&
        !matchesCandidateContext(c, { candidateRef: paramCandidateRef, candidateId: paramCandidateId })
      ) {
        return false;
      }

      if (paramCaseId || paramCaseNumber) {
        const itemId = c.id || c._id || '';
        const matchesId = Boolean(paramCaseId && itemId === paramCaseId);
        const matchesCode = Boolean(
          paramCaseNumber && c.referenceCode?.trim().toUpperCase() === paramCaseNumber.toUpperCase()
        );
        if (!matchesId && !matchesCode) {
          return false;
        }
      }

      const adverseList = c.adverseParties || c.adverseEntities || [];
      const matchesSearch =
        c.candidateRef.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (c.referenceCode && c.referenceCode.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (c.firmName && c.firmName.toLowerCase().includes(searchQuery.toLowerCase())) ||
        adverseList.some((a) => a.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'CLEARED' && (c.status === 'CLEARED' || c.status === 'APPROVED')) ||
        (statusFilter === 'PENDING' && c.status === 'PENDING_REVIEW') ||
        (statusFilter === 'ETHICAL_WALL' && (c.ethicalWallRequired || c.status === 'ETHICAL_WALL_MANDATED'));

      return matchesSearch && matchesStatus;
    });
  }, [checks, searchQuery, statusFilter, paramCandidateRef, paramCandidateId, paramCaseId, paramCaseNumber]);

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
              <Text style={styles.pageTitle}>Lateral Conflict Clearance</Text>
              <Text style={styles.pageSubtitle}>Scope restricted view</Text>
            </View>
          </View>
        </View>
        <Card style={styles.restrictedCard}>
          <ShieldAlert size={40} color={colors.coral.primary} style={styles.restrictedIcon} />
          <Text style={styles.restrictedTitle}>Access Restricted</Text>
          <Text style={styles.restrictedText}>
            Your active role scope ({ROLE_DEFINITIONS[activeRole]?.name || activeRole}) does not have permission to view Lateral Conflict Clearance.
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
          >
            <ArrowLeft size={20} color={colors.navy.primary} />
          </Pressable>
          <View style={styles.headerTitleArea}>
            <Text style={styles.pageTitle}>Conflict Register</Text>
            <Text style={styles.pageSubtitle}>
              SRA Principles & Bar adverse matter screening
            </Text>
          </View>
          {canLogCheck && (
            <Button
              label="Log Check"
              size="sm"
              icon={<Plus size={16} color={colors.white} />}
              onPress={() => setModalOpen(true)}
            />
          )}
        </View>

        {/* SRA Compliance Pill */}
        <View style={styles.compliancePill}>
          <ShieldAlert size={14} color={colors.navy.primary} />
          <Text style={styles.compliancePillText}>
            SRA Principles 2, 4 & 7 Conflict Clearance Protocol
          </Text>
        </View>

        {/* Search */}
        <TextField
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search by candidate ref, adverse party, or code..."
          containerStyle={styles.searchField}
        />

        {/* Status Filters */}
        <View style={styles.filterChipRow}>
          {['ALL', 'CLEARED', 'PENDING', 'ETHICAL_WALL'].map((s) => {
            const isSelected = statusFilter === s;
            return (
              <Pressable
                key={s}
                style={[styles.chip, isSelected && styles.chipSelected]}
                onPress={() => setStatusFilter(s)}
                accessibilityRole="button"
              >
                <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                  {s.replace('_', ' ')}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Main Content */}
      {isLoading && !checks.length ? (
        <View style={styles.loadingArea}>
          <Skeleton width="100%" height={110} borderRadius={12} style={{ marginBottom: 12 }} />
          <Skeleton width="100%" height={110} borderRadius={12} style={{ marginBottom: 12 }} />
        </View>
      ) : error && !checks.length ? (
        <ErrorPanel
          title="Conflict Register Offline"
          message={error.message}
          onRetry={refetch}
        />
      ) : filteredChecks.length === 0 ? (
        <EmptyState
          icon={<ShieldCheck size={36} color={colors.navy.primary} />}
          title="No Conflicts Logged"
          description="Screenings for adverse client matters will appear here upon initiation."
        />
      ) : (
        <FlatList
          data={filteredChecks}
          keyExtractor={(item) => item.id || item._id || item.candidateRef}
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
            const itemId = item.id || item._id || '';
            const isExpanded = expandedId === itemId;
            const adverseList = item.adverseParties || item.adverseEntities || [];
            const isCleared = item.status === 'CLEARED' || item.status === 'APPROVED';

            return (
              <Card style={styles.checkCard}>
                <Pressable
                  style={styles.cardHeaderArea}
                  onPress={() => setExpandedId(isExpanded ? null : itemId)}
                  accessibilityRole="button"
                >
                  <View style={styles.cardTopRow}>
                    <View style={styles.refRow}>
                      <Text style={styles.checkRef}>
                        {item.referenceCode || `CHK-${item.candidateRef}`}
                      </Text>
                      <Text style={styles.candRef}>{item.candidateRef}</Text>
                    </View>
                    <Badge
                      label={item.status.replace('_', ' ')}
                      variant={isCleared ? 'success' : item.ethicalWallRequired ? 'error' : 'warning'}
                      size="sm"
                    />
                  </View>

                  <Text style={styles.mandateTitle}>
                    {item.mandateTitle || 'Corporate & M&A Mandate'}
                  </Text>
                  <Text style={styles.firmName}>
                    Target: {item.firmName || 'Clifford Chance LLP'}
                  </Text>

                  {/* Adverse Parties Pills */}
                  <View style={styles.adverseSection}>
                    <Text style={styles.adverseLabel}>Adverse Entities Screened:</Text>
                    <View style={styles.adverseTagsRow}>
                      {adverseList.map((adv) => (
                        <Badge key={adv} label={adv} variant="neutral" size="sm" />
                      ))}
                    </View>
                  </View>

                  <View style={styles.metaRow}>
                    <Clock size={14} color={colors.slate.muted} />
                    <Text style={styles.metaText}>
                      Logged: {item.createdAt ? new Date(item.createdAt).toLocaleDateString('en-GB') : 'Active'}
                    </Text>
                    <View style={styles.expandChevron}>
                      {isExpanded ? (
                        <ChevronUp size={20} color={colors.slate.muted} />
                      ) : (
                        <ChevronDown size={20} color={colors.slate.muted} />
                      )}
                    </View>
                  </View>
                </Pressable>

                {/* Collapsible details */}
                {isExpanded && (
                  <View style={styles.expandedWrapper}>
                    <View style={styles.reviewBox}>
                      <Text style={styles.reviewTitle}>SRA Principle Review Notes</Text>
                      <Text style={styles.reviewNotes}>
                        {item.sraPrincipleReview || item.notes || 'No adverse regulatory conflicts detected under SRA Principle 4.'}
                      </Text>
                    </View>

                    {item.ethicalWallRequired && (
                      <View style={styles.ethicalWallAlert}>
                        <AlertTriangle size={16} color={colors.semantic.error} />
                        <Text style={styles.ethicalWallText}>
                          Ethical wall mandated: Partner restricted from matter docket LP-MND-8492.
                        </Text>
                      </View>
                    )}
                  </View>
                )}
              </Card>
            );
          }}
        />
      )}

      {/* Log Conflict Modal */}
      <BottomSheet
        visible={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Log Adverse Conflict Check"
      >
        <ScrollView style={styles.modalScroll}>
          {Boolean(modalError) && (
            <View style={styles.errorBox}>
              <Text style={styles.errorBoxText}>{modalError}</Text>
            </View>
          )}

          <TextField
            label="Candidate Reference Code *"
            value={newCandRef}
            onChangeText={setNewCandRef}
            placeholder="e.g. LP-MUM-MA-001"
          />

          <TextField
            label="Client Law Firm *"
            value={newFirmName}
            onChangeText={setNewFirmName}
            placeholder="e.g. Clifford Chance LLP"
          />

          <TextField
            label="Retained Mandate Title"
            value={newMandateTitle}
            onChangeText={setNewMandateTitle}
            placeholder="e.g. Lateral Partner — Private Equity / M&A"
          />

          <TextField
            label="Adverse Entities / Client Parties (Comma separated) *"
            value={newAdverseEntities}
            onChangeText={setNewAdverseEntities}
            placeholder="e.g. Blackstone, KKR Europe, Carlyle Group"
          />

          <TextField
            label="SRA Principle 4 & 7 Review Rationale"
            value={newNotes}
            onChangeText={setNewNotes}
            placeholder="Document confidential matter screening scope..."
            multiline
            numberOfLines={3}
          />

          <Button
            label="Submit for Compliance Clearance"
            variant="primary"
            loading={createConflictMutation.isPending}
            onPress={handleCreateSubmit}
            style={styles.submitBtn}
          />
        </ScrollView>
      </BottomSheet>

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
  compliancePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.canvas.cool,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.sm,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  compliancePillText: {
    ...typography.caption,
    color: colors.navy.primary,
    fontFamily: 'Inter_600SemiBold',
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
    paddingVertical: 4,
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
  checkCard: {
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.slate.border,
  },
  cardHeaderArea: {
    width: '100%',
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  refRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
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
  mandateTitle: {
    ...typography.bodyMedium,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
    marginBottom: 2,
  },
  firmName: {
    ...typography.bodySmall,
    color: colors.slate.muted,
    marginBottom: spacing.sm,
  },
  adverseSection: {
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  adverseLabel: {
    ...typography.caption,
    fontFamily: 'Inter_700Bold',
    color: colors.slate.muted,
    textTransform: 'uppercase',
  },
  adverseTagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  metaText: {
    ...typography.caption,
    color: colors.slate.body,
  },
  expandChevron: {
    marginLeft: 'auto',
  },
  expandedWrapper: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.slate.border,
    gap: spacing.sm,
  },
  reviewBox: {
    padding: spacing.sm,
    backgroundColor: colors.canvas.cool,
    borderRadius: radii.sm,
    gap: 4,
  },
  reviewTitle: {
    ...typography.caption,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
  },
  reviewNotes: {
    ...typography.bodySmall,
    color: colors.slate.body,
    lineHeight: 18,
  },
  ethicalWallAlert: {
    flexDirection: 'row',
    gap: spacing.xs,
    padding: spacing.sm,
    backgroundColor: colors.semantic.errorBg,
    borderColor: colors.semantic.errorBorder,
    borderWidth: 1,
    borderRadius: radii.sm,
    alignItems: 'center',
  },
  ethicalWallText: {
    ...typography.caption,
    color: colors.semantic.error,
    fontFamily: 'Inter_600SemiBold',
    flex: 1,
  },
  modalScroll: {
    maxHeight: 460,
  },
  errorBox: {
    backgroundColor: colors.semantic.errorBg,
    borderColor: colors.semantic.errorBorder,
    borderWidth: 1,
    padding: spacing.sm,
    borderRadius: radii.sm,
    marginBottom: spacing.sm,
  },
  errorBoxText: {
    ...typography.bodySmall,
    color: colors.semantic.errorText,
  },
  submitBtn: {
    marginTop: spacing.md,
    marginBottom: spacing.xl,
  },
});
