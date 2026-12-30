import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  RefreshControl,
  Alert,
  BackHandler,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  FileCheck,
  Shield,
  FileText,
  Clock,
  Lock,
  ChevronDown,
  ChevronUp,
  ArrowLeft,
  ShieldAlert,
} from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { Button } from '../../src/components/common/Button';
import { KpiCard } from '../../src/components/common/KpiCard';
import { EmptyState } from '../../src/components/common/EmptyState';
import { Skeleton } from '../../src/components/common/Skeleton';
import { ErrorPanel } from '../../src/components/common/ErrorPanel';
import { Toast } from '../../src/components/common/Toast';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { useAuth } from '../../src/auth/authContext';
import { ROLE_DEFINITIONS } from '../../src/shared/roles';
import {
  formatConsentStatus,
  formatConsentStage,
  findMatchingCaseId,
  matchesCandidateContext,
  normalizeRouteParam,
} from '../../src/shared/formatters';
import { colors, spacing, radii } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export interface ConsentRecord {
  id?: string;
  _id?: string;
  referenceCode?: string;
  candidateRef?: string;
  candidateId?: string;
  firmId?: string;
  firmName?: string;
  targetFirm?: string;
  targetFirmTier?: string;
  stage?: string;
  purpose?: string;
  status?: string;
  grantedAt?: string;
  signedAt?: string;
  createdAt?: string;
  expiresAt?: string;
  retentionExpiryDate?: string | Date;
}

export interface NdaRecord {
  id?: string;
  _id?: string;
  candidateRef?: string;
  firmName?: string;
  targetFirm?: string;
  mandateTitle?: string;
  type?: string;
  status?: string;
  signedDate?: string;
  expiresInDays?: number;
}

export interface ConsentSummary {
  total: number;
  pending: number;
  executed: number;
  withdrawn: number;
  expiringSoon: number;
}

export default function ConsentNdaScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    caseId?: string;
    caseNumber?: string;
    candidateRef?: string;
    candidateId?: string;
    tab?: string;
  }>();
  const paramCaseId = normalizeRouteParam(params.caseId);
  const paramCaseNumber = normalizeRouteParam(params.caseNumber);
  const paramCandidateRef = normalizeRouteParam(params.candidateRef);
  const paramCandidateId = normalizeRouteParam(params.candidateId);
  const paramTab = normalizeRouteParam(params.tab);

  const queryClient = useQueryClient();
  const { activeRole } = useAuth();
  const isPermitted = ROLE_DEFINITIONS[activeRole]?.permittedViews.includes('consent-nda');

  const [activeTab, setActiveTab] = useState<'CONSENTS' | 'NDAS'>(
    paramTab === 'NDAS' ? 'NDAS' : 'CONSENTS'
  );
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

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

  // 1. Fetch Summary
  const { data: summary } = useQuery<ConsentSummary>({
    queryKey: ['consents-summary'],
    enabled: Boolean(isPermitted),
    queryFn: async () => {
      const res = await apiClient.get<ConsentSummary>(ENDPOINTS.CONSENTS_SUMMARY);
      return res.data || { total: 0, pending: 0, executed: 0, withdrawn: 0, expiringSoon: 0 };
    },
  });

  // 2. Fetch Consents
  const {
    data: consents = [],
    isLoading: consentsLoading,
    isRefetching: consentsRefetching,
    error: consentsError,
    refetch: refetchConsents,
  } = useQuery<ConsentRecord[]>({
    queryKey: ['consents', paramCandidateRef ?? 'ALL', paramCaseId ?? '', paramCaseNumber ?? ''],
    enabled: Boolean(isPermitted),
    queryFn: async () => {
      const qs = new URLSearchParams();
      if (paramCandidateRef) qs.set('candidateRef', paramCandidateRef);
      const endpoint = qs.toString()
        ? `${ENDPOINTS.CONSENTS}?${qs.toString()}`
        : ENDPOINTS.CONSENTS;
      const res = await apiClient.get<ConsentRecord[]>(endpoint);
      if (!res.success || !res.data) {
        throw new Error(res.error?.message || 'Failed to load consent ledger');
      }
      return Array.isArray(res.data) ? res.data : [];
    },
  });

  // Reset UI selection when navigation target changes (prevents stale state in persistent Tabs)
  useEffect(() => {
    if (paramTab === 'CONSENTS' || paramTab === 'NDAS') {
      setActiveTab(paramTab);
    }
    setStatusFilter('ALL');
    setExpandedId(null);
  }, [paramCaseId, paramCaseNumber, paramCandidateRef, paramCandidateId, paramTab]);

  // Automatically locate and open the exact consent case associated with the route params
  useEffect(() => {
    if (!paramCaseId && !paramCaseNumber && !paramCandidateRef && !paramCandidateId) {
      return;
    }
    const matchedId = findMatchingCaseId(consents, {
      caseId: paramCaseId,
      caseNumber: paramCaseNumber,
      candidateRef: paramCandidateRef,
      candidateId: paramCandidateId,
    });
    setExpandedId(matchedId);
  }, [consents, paramCaseId, paramCaseNumber, paramCandidateRef, paramCandidateId]);

  // 3. Fetch NDAs
  const {
    data: ndas = [],
    isLoading: ndasLoading,
    isRefetching: ndasRefetching,
    refetch: refetchNdas,
  } = useQuery<NdaRecord[]>({
    queryKey: ['ndas'],
    enabled: Boolean(isPermitted),
    queryFn: async () => {
      const res = await apiClient.get<NdaRecord[]>(ENDPOINTS.NDAS);
      if (!res.success || !res.data) return [];
      return Array.isArray(res.data) ? res.data : [];
    },
  });

  // 4. Withdraw Consent Mutation (DPDP Section 6)
  const withdrawMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiClient.patch(ENDPOINTS.CONSENT_WITHDRAW(id), {
        reason: 'Candidate requested statutory DPDP consent withdrawal',
      });
      if (!res.success) {
        throw new Error(res.error?.message || 'Failed to withdraw consent');
      }
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['consents'] });
      queryClient.invalidateQueries({ queryKey: ['consents-summary'] });
      setToastMessage('Statutory consent successfully withdrawn under DPDP compliance.');
    },
    onError: (err: Error) => {
      setToastMessage(err.message);
    },
  });

  const confirmWithdrawal = (id: string, ref: string) => {
    Alert.alert(
      'Withdraw Statutory Consent',
      `Are you sure you want to withdraw DPDP Section 6 consent for candidate ${ref}? This action cannot be undone and halts further lateral processing.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Withdraw Consent',
          style: 'destructive',
          onPress: () => withdrawMutation.mutate(id),
        },
      ]
    );
  };

  const filteredConsents = useMemo(() => {
    if (!Array.isArray(consents)) return [];
    return consents.filter((c) => {
      if (!c) return false;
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
      if (statusFilter === 'ALL') return true;
      const s = typeof c.status === 'string' ? c.status : '';
      if (statusFilter === 'EXECUTED') {
        return s === 'EXECUTED_SEALED' || s === 'APPROVED' || s === 'ACTIVE';
      }
      if (statusFilter === 'PENDING') {
        return s === 'PENDING_REVIEW' || s === 'REQUESTED' || !s;
      }
      if (statusFilter === 'WITHDRAWN') {
        return s === 'WITHDRAWN';
      }
      return true;
    });
  }, [consents, statusFilter, paramCandidateRef, paramCandidateId, paramCaseId, paramCaseNumber]);

  const isLoading = activeTab === 'CONSENTS' ? consentsLoading : ndasLoading;
  const isRefetching = activeTab === 'CONSENTS' ? consentsRefetching : ndasRefetching;
  const refetch = activeTab === 'CONSENTS' ? refetchConsents : refetchNdas;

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
              <Text style={styles.pageTitle}>Consent & NDA Register</Text>
              <Text style={styles.pageSubtitle}>Scope restricted view</Text>
            </View>
          </View>
        </View>
        <Card style={styles.restrictedCard}>
          <ShieldAlert size={40} color={colors.coral.primary} style={styles.restrictedIcon} />
          <Text style={styles.restrictedTitle}>Access Restricted</Text>
          <Text style={styles.restrictedText}>
            Your active role scope ({ROLE_DEFINITIONS[activeRole]?.name || activeRole}) does not have permission to view the Consent & NDA Register.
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
            <Text style={styles.pageTitle}>Consent & NDA Register</Text>
            <Text style={styles.pageSubtitle}>
              Immutable DPDP statutory consent ledger & bilateral NDAs
            </Text>
          </View>
          <View style={styles.complianceBadge}>
            <Shield size={14} color={colors.semantic.success} />
            <Text style={styles.complianceBadgeText}>DPDP Act Compliant</Text>
          </View>
        </View>

        {/* Summary KPI Cards */}
        {summary && (
          <View style={styles.kpiRow}>
            <KpiCard
              label="Executed & Sealed"
              value={summary.executed}
              helper="Active legal basis"
              tone="success"
            />
            <KpiCard
              label="Pending Review"
              value={summary.pending}
              helper="Awaiting countersign"
              tone="warning"
            />
            <KpiCard
              label="Expiring Soon"
              value={summary.expiringSoon}
              helper="Within 30 days"
              tone="accent"
            />
          </View>
        )}

        {/* Tab Switcher */}
        <View style={styles.tabSwitch}>
          <Pressable
            style={[styles.tabBtn, activeTab === 'CONSENTS' && styles.tabBtnActive]}
            onPress={() => setActiveTab('CONSENTS')}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'CONSENTS' }}
          >
            <Text style={[styles.tabBtnText, activeTab === 'CONSENTS' && styles.tabBtnTextActive]}>
              DPDP Consents ({consents.length})
            </Text>
          </Pressable>
          <Pressable
            style={[styles.tabBtn, activeTab === 'NDAS' && styles.tabBtnActive]}
            onPress={() => setActiveTab('NDAS')}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'NDAS' }}
          >
            <Text style={[styles.tabBtnText, activeTab === 'NDAS' && styles.tabBtnTextActive]}>
              Bilateral NDAs ({ndas.length})
            </Text>
          </Pressable>
        </View>

        {/* Filters */}
        {activeTab === 'CONSENTS' && (
          <View style={styles.filterChipRow}>
            {['ALL', 'EXECUTED', 'PENDING', 'WITHDRAWN'].map((s) => {
              const isSelected = statusFilter === s;
              return (
                <Pressable
                  key={s}
                  style={[styles.chip, isSelected && styles.chipSelected]}
                  onPress={() => setStatusFilter(s)}
                  accessibilityRole="button"
                >
                  <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                    {s}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>

      {/* Main List */}
      {isLoading && !(activeTab === 'CONSENTS' ? consents.length : ndas.length) ? (
        <View style={styles.loadingArea}>
          <Skeleton width="100%" height={100} borderRadius={12} style={{ marginBottom: 12 }} />
          <Skeleton width="100%" height={100} borderRadius={12} style={{ marginBottom: 12 }} />
        </View>
      ) : activeTab === 'CONSENTS' && consentsError && !consents.length ? (
        <ErrorPanel
          title="Consent Ledger Offline"
          message={consentsError.message}
          onRetry={refetchConsents}
        />
      ) : activeTab === 'CONSENTS' ? (
        filteredConsents.length === 0 ? (
          <EmptyState
            icon={<FileCheck size={36} color={colors.navy.primary} />}
            title="No Consent Records Found"
            description="All DPDP consent records will appear here as candidates grant representation clearance."
          />
        ) : (
          <FlatList
            data={filteredConsents}
            keyExtractor={(item, index) => item?.id || item?._id || item?.candidateRef || `consent-${index}`}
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
              if (!item) return null;
              const itemId = item.id || item._id || '';
              const isExpanded = expandedId === itemId;
              const rawStatus = typeof item.status === 'string' ? item.status : '';
              const statusLabel = formatConsentStatus(item.status);
              const isWithdrawn = rawStatus === 'WITHDRAWN';
              const isExecuted =
                rawStatus === 'EXECUTED_SEALED' || rawStatus === 'APPROVED' || rawStatus === 'ACTIVE';

              const stageLabel = formatConsentStage(item.stage);
              const candRef = item.candidateRef || 'REF-CANDIDATE';
              const purpose = item.purpose || 'Candidate Consent Record';
              const firmName = item.firmName || item.targetFirm;

              const dateVal = item.grantedAt || item.signedAt || item.createdAt;
              const grantedDateStr =
                dateVal && !isNaN(new Date(dateVal).getTime())
                  ? new Date(dateVal).toLocaleDateString('en-GB')
                  : 'Active Record';

              return (
                <Card style={styles.recordCard}>
                  <Pressable
                    style={styles.cardHeaderArea}
                    onPress={() => setExpandedId(isExpanded ? null : itemId)}
                    accessibilityRole="button"
                  >
                    <View style={styles.cardTopRow}>
                      <View style={styles.refRow}>
                        <Text style={styles.candRef}>{candRef}</Text>
                        <Badge label={stageLabel} variant="neutral" size="sm" />
                      </View>
                      <Badge
                        label={statusLabel}
                        variant={isExecuted ? 'success' : isWithdrawn ? 'error' : 'warning'}
                        size="sm"
                      />
                    </View>

                    <Text style={styles.purposeTitle}>{purpose}</Text>
                    {firmName ? <Text style={styles.firmNameText}>{firmName}</Text> : null}

                    <View style={styles.metaRow}>
                      <Clock size={14} color={colors.slate.muted} />
                      <Text style={styles.metaText}>
                        Granted: {grantedDateStr}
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

                  {/* Expanded view with statutory withdrawal */}
                  {isExpanded && (
                    <View style={styles.expandedWrapper}>
                      {Boolean(item.referenceCode) && (
                        <View style={styles.detailRow}>
                          <Text style={styles.detailLabel}>Case Reference:</Text>
                          <Text style={styles.detailValue}>{item.referenceCode}</Text>
                        </View>
                      )}
                      <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Retention Expiry:</Text>
                        <Text style={styles.detailValue}>
                          {item.expiresAt && !isNaN(new Date(item.expiresAt).getTime())
                            ? new Date(item.expiresAt).toLocaleDateString('en-GB')
                            : item.retentionExpiryDate && !isNaN(new Date(item.retentionExpiryDate).getTime())
                            ? new Date(item.retentionExpiryDate).toLocaleDateString('en-GB')
                            : typeof item.retentionExpiryDate === 'string'
                            ? item.retentionExpiryDate
                            : '7 Years (Statutory)'}
                        </Text>
                      </View>

                      <View style={styles.statutoryNotice}>
                        <Shield size={14} color={colors.slate.muted} />
                        <Text style={styles.statutoryNoticeText}>
                          Candidate may withdraw consent unconditionally at any time under DPDP Section 6 without prejudice to prior processing.
                        </Text>
                      </View>

                      {!isWithdrawn && (
                        <Button
                          label="Withdraw Consent (DPDP Sec 6)"
                          variant="outline"
                          loading={withdrawMutation.isPending}
                          disabled={withdrawMutation.isPending}
                          onPress={() => confirmWithdrawal(itemId, candRef)}
                          style={styles.withdrawBtn}
                        />
                      )}
                    </View>
                  )}
                </Card>
              );
            }}
          />
        )
      ) : (
        /* NDAs List */
        ndas.length === 0 ? (
          <EmptyState
            icon={<FileText size={36} color={colors.navy.primary} />}
            title="No Bilateral NDAs"
            description="Executed bilateral non-disclosure agreements with law firms will appear here."
          />
        ) : (
          <FlatList
            data={ndas}
            keyExtractor={(item, index) => item?.id || (item as any)?._id || item?.candidateRef || `nda-${index}`}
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
              if (!item) return null;
              const rawNdaStatus = typeof item.status === 'string' ? item.status : 'PENDING';
              const ndaStatusLabel = rawNdaStatus.replace(/_/g, ' ');
              const candRef = item.candidateRef || 'NDA';
              const firmName = item.firmName || (item as any)?.targetFirm || 'Law Firm';

              return (
                <Card style={styles.recordCard}>
                  <View style={styles.cardTopRow}>
                    <Text style={styles.candRef}>{candRef}</Text>
                    <Badge
                      label={ndaStatusLabel}
                      variant={rawNdaStatus === 'SIGNED' || rawNdaStatus === 'EXECUTED' ? 'success' : 'warning'}
                      size="sm"
                    />
                  </View>
                  <Text style={styles.purposeTitle}>{firmName}</Text>
                  {item.mandateTitle ? (
                    <Text style={styles.firmNameText}>{item.mandateTitle}</Text>
                  ) : null}
                  <View style={styles.metaRow}>
                    <Lock size={14} color={colors.accent.coral} />
                    <Text style={styles.metaText}>Bilateral Sealed NDA</Text>
                    {item.signedDate && (
                      <>
                        <Text style={styles.metaDot}>•</Text>
                        <Text style={styles.metaText}>Signed: {item.signedDate}</Text>
                      </>
                    )}
                  </View>
                </Card>
              );
            }}
          />
        )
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
    marginBottom: spacing.sm,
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
  complianceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.semantic.successBg,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.semantic.successBorder,
  },
  complianceBadgeText: {
    ...typography.caption,
    fontFamily: 'Inter_700Bold',
    color: colors.semantic.success,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  tabSwitch: {
    flexDirection: 'row',
    backgroundColor: colors.canvas.cool,
    borderRadius: radii.sm,
    padding: 3,
    marginBottom: spacing.xs,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: radii.sm,
  },
  tabBtnActive: {
    backgroundColor: colors.white,
    elevation: 1,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
  },
  tabBtnText: {
    ...typography.bodySmall,
    fontFamily: 'Inter_600SemiBold',
    color: colors.slate.muted,
  },
  tabBtnTextActive: {
    color: colors.navy.primary,
    fontFamily: 'Inter_700Bold',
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
  recordCard: {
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
  candRef: {
    ...typography.monoSm,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
  },
  purposeTitle: {
    ...typography.bodyMedium,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
    marginBottom: 2,
  },
  firmNameText: {
    ...typography.bodySmall,
    color: colors.slate.muted,
    marginBottom: spacing.xs,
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
  metaDot: {
    color: colors.slate.muted,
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
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  detailLabel: {
    ...typography.caption,
    color: colors.slate.muted,
  },
  detailValue: {
    ...typography.bodySmall,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
  },
  statutoryNotice: {
    flexDirection: 'row',
    gap: spacing.xs,
    padding: spacing.sm,
    backgroundColor: colors.canvas.cool,
    borderRadius: radii.sm,
    alignItems: 'flex-start',
  },
  statutoryNoticeText: {
    ...typography.caption,
    color: colors.slate.body,
    flex: 1,
    lineHeight: 16,
  },
  withdrawBtn: {
    marginTop: spacing.xs,
    borderColor: colors.semantic.error,
  },
});
