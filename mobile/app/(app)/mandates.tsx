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
import {
  Briefcase,
  Plus,
  ChevronDown,
  ChevronUp,
  MapPin,
  PoundSterling,
  Users,
  CheckCircle2,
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
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { useAuth } from '../../src/auth/authContext';
import { colors, spacing, radii } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export interface Mandate {
  id: string;
  ref: string;
  title: string;
  practice: string;
  sub: string;
  sectors: string[];
  tier: string;
  firmName: string;
  book: string;
  targetSeniority: string;
  location: string;
  minPqeYears: number;
  candidatesCount: number;
  stage: string;
  status: string;
  description: string;
  createdAt: string;
}

const PRACTICE_FILTERS = ['All', 'Private Equity', 'M&A', 'Finance', 'Litigation', 'Corporate'];

export default function MandatesScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { activeRole } = useAuth();
  const { width, height } = useWindowDimensions();
  const isTablet = width >= 768 && height >= 600;

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPractice, setSelectedPractice] = useState('All');
  const [expandedRef, setExpandedRef] = useState<string | null>(null);
  const [selectedTabletMandate, setSelectedTabletMandate] = useState<Mandate | null>(null);

  // New Mandate Modal State
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newPractice, setNewPractice] = useState('Private Equity / M&A');
  const [newLocation, setNewLocation] = useState('London');
  const [newSeniority, setNewSeniority] = useState('Equity Partner');
  const [newBook, setNewBook] = useState('£3.5M - £5.0M');
  const [newFirmName, setNewFirmName] = useState('Retained Client Firm');
  const [newDescription, setNewDescription] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);

  const canCreateMandate = ['PLATFORM_ADMIN', 'SUPER_ADMIN', 'RECRUITER', 'ACCOUNT_MANAGER', 'FIRM_USER'].includes(
    activeRole
  );

  const { data: mandates = [], isLoading, isRefetching, error, refetch } = useQuery<Mandate[]>({
    queryKey: ['mandates'],
    queryFn: async () => {
      const res = await apiClient.get<Mandate[]>(ENDPOINTS.MANDATES);
      if (!res.success || !res.data) {
        throw new Error(res.error?.message || 'Failed to fetch retained mandates');
      }
      return res.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async (payload: {
      title: string;
      practiceArea: string;
      location: string;
      targetSeniority: string;
      bookRequirement: string;
      firmName: string;
      description: string;
    }) => {
      const res = await apiClient.post<Mandate>(ENDPOINTS.MANDATES, payload);
      if (!res.success || !res.data) {
        throw new Error(res.error?.message || 'Failed to create mandate brief');
      }
      return res.data;
    },
    onSuccess: (newMandate) => {
      queryClient.invalidateQueries({ queryKey: ['mandates'] });
      setCreateModalOpen(false);
      resetCreateForm();
      if (isTablet) setSelectedTabletMandate(newMandate);
    },
    onError: (err: Error) => {
      setCreateError(err.message);
    },
  });

  const resetCreateForm = () => {
    setNewTitle('');
    setNewDescription('');
    setCreateError(null);
  };

  const handleCreateSubmit = () => {
    setCreateError(null);
    if (!newTitle.trim()) {
      setCreateError('Mandate title is required.');
      return;
    }
    if (!newDescription.trim() || newDescription.length < 10) {
      setCreateError('Brief description must be at least 10 characters.');
      return;
    }

    createMutation.mutate({
      title: newTitle.trim(),
      practiceArea: newPractice,
      location: newLocation,
      targetSeniority: newSeniority,
      bookRequirement: newBook,
      firmName: newFirmName,
      description: newDescription.trim(),
    });
  };

  const filteredMandates = useMemo(() => {
    return mandates.filter((m) => {
      const matchesSearch =
        m.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.ref.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.practice.toLowerCase().includes(searchQuery.toLowerCase()) ||
        m.firmName.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesPractice =
        selectedPractice === 'All' ||
        m.practice.toLowerCase().includes(selectedPractice.toLowerCase());

      return matchesSearch && matchesPractice;
    });
  }, [mandates, searchQuery, selectedPractice]);

  const activeTabletMandate = selectedTabletMandate || filteredMandates[0] || null;

  const renderMandateDetail = (mandate: Mandate) => (
    <View style={styles.detailCardContent}>
      <View style={styles.detailHeader}>
        <View style={styles.detailRefRow}>
          <Text style={styles.detailRef}>{mandate.ref}</Text>
          <Badge label={mandate.tier} variant="neutral" size="sm" />
          <Badge label={mandate.stage} variant="accent" size="sm" />
        </View>
        <Text style={styles.detailTitle}>{mandate.title}</Text>
        <Text style={styles.detailFirm}>{mandate.firmName}</Text>
      </View>

      <View style={styles.specGrid}>
        <View style={styles.specBox}>
          <MapPin size={16} color={colors.slate.muted} />
          <Text style={styles.specLabel}>Location</Text>
          <Text style={styles.specValue}>{mandate.location}</Text>
        </View>
        <View style={styles.specBox}>
          <PoundSterling size={16} color={colors.accent.amber} />
          <Text style={styles.specLabel}>Portable Book</Text>
          <Text style={styles.specValue}>{mandate.book}</Text>
        </View>
        <View style={styles.specBox}>
          <Briefcase size={16} color={colors.navy.primary} />
          <Text style={styles.specLabel}>Seniority</Text>
          <Text style={styles.specValue}>{mandate.targetSeniority}</Text>
        </View>
        <View style={styles.specBox}>
          <Users size={16} color={colors.coral.primary} />
          <Text style={styles.specLabel}>Candidates in Pool</Text>
          <Text style={styles.specValue}>{mandate.candidatesCount || 4} Profiles</Text>
        </View>
      </View>

      <View style={styles.descSection}>
        <Text style={styles.descTitle}>Retained Brief & Scope</Text>
        <Text style={styles.descText}>{mandate.description}</Text>
      </View>

      <View style={styles.detailActionsRow}>
        <Button
          label="View Matched Candidates"
          variant="primary"
          icon={<Users size={16} color={colors.white} />}
          onPress={() => router.push('/(app)/candidates')}
          style={styles.detailBtn}
        />
        <Button
          label="Run Conflict Check"
          variant="outline"
          icon={<CheckCircle2 size={16} color={colors.navy.primary} />}
          onPress={() => router.push('/(app)/conflicts')}
          style={styles.detailBtn}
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
            <Text style={styles.pageTitle}>Retained Mandates</Text>
            <Text style={styles.pageSubtitle}>
              {mandates.length} active partner search briefs
            </Text>
          </View>
          {canCreateMandate && (
            <Button
              label="New Mandate"
              size="sm"
              icon={<Plus size={16} color={colors.white} />}
              onPress={() => setCreateModalOpen(true)}
            />
          )}
        </View>

        {/* Search Bar */}
        <TextField
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search by mandate ref, title, practice, or firm..."
          containerStyle={styles.searchField}
        />

        {/* Practice Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterChipRow}
        >
          {PRACTICE_FILTERS.map((p) => {
            const isSelected = selectedPractice === p;
            return (
              <Pressable
                key={p}
                style={[styles.chip, isSelected && styles.chipSelected]}
                onPress={() => setSelectedPractice(p)}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
              >
                <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                  {p}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Main Content Area */}
      {isLoading && !mandates.length ? (
        <View style={styles.loadingArea}>
          <Skeleton width="100%" height={120} borderRadius={12} style={{ marginBottom: 12 }} />
          <Skeleton width="100%" height={120} borderRadius={12} style={{ marginBottom: 12 }} />
          <Skeleton width="100%" height={120} borderRadius={12} style={{ marginBottom: 12 }} />
        </View>
      ) : error && !mandates.length ? (
        <ErrorPanel
          title="Mandates Unavailable"
          message={error.message}
          onRetry={refetch}
        />
      ) : filteredMandates.length === 0 ? (
        <EmptyState
          icon={<Briefcase size={36} color={colors.navy.primary} />}
          title="No Matching Mandates"
          description="Adjust your search query or practice area filters to view retained briefs."
        />
      ) : isTablet ? (
        /* Tablet Master-Detail Layout */
        <View style={styles.tabletLayout}>
          <View style={styles.masterListPane}>
            <FlatList
              data={filteredMandates}
              keyExtractor={(item) => item.id || item.ref}
              initialNumToRender={10}
              maxToRenderPerBatch={10}
              renderItem={({ item }) => {
                const isSelected = activeTabletMandate?.ref === item.ref;
                return (
                  <Card
                    style={[styles.mandateCard, isSelected && styles.mandateCardSelected]}
                    onPress={() => setSelectedTabletMandate(item)}
                  >
                    <View style={styles.cardHeaderRow}>
                      <Text style={styles.cardRef}>{item.ref}</Text>
                      <Badge label={item.stage} variant="accent" size="sm" />
                    </View>
                    <Text style={styles.cardTitle}>{item.title}</Text>
                    <Text style={styles.cardFirm}>{item.firmName}</Text>
                    <View style={styles.cardMetaRow}>
                      <Text style={styles.cardLocation}>{item.location}</Text>
                      <Text style={styles.metaDot}>•</Text>
                      <Text style={styles.cardBook}>{item.book}</Text>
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
            {activeTabletMandate ? (
              <Card style={styles.tabletDetailCard}>
                {renderMandateDetail(activeTabletMandate)}
              </Card>
            ) : null}
          </View>
        </View>
      ) : (
        /* Mobile Card List with Collapsible Dossier */
        <FlatList
          data={filteredMandates}
          keyExtractor={(item) => item.id || item.ref}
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
            const isExpanded = expandedRef === item.ref;
            return (
              <Card style={styles.mandateCard}>
                <Pressable
                  style={styles.cardTouchable}
                  onPress={() => setExpandedRef(isExpanded ? null : item.ref)}
                  accessibilityRole="button"
                  accessibilityLabel={`${item.ref}: ${item.title}`}
                >
                  <View style={styles.cardHeaderRow}>
                    <View style={styles.refAndTier}>
                      <Text style={styles.cardRef}>{item.ref}</Text>
                      <Badge label={item.tier} variant="neutral" size="sm" />
                    </View>
                    <Badge label={item.stage} variant="accent" size="sm" />
                  </View>

                  <Text style={styles.cardTitle}>{item.title}</Text>
                  <Text style={styles.cardFirm}>{item.firmName}</Text>

                  <View style={styles.cardMetaRow}>
                    <Text style={styles.cardLocation}>{item.location}</Text>
                    <Text style={styles.metaDot}>•</Text>
                    <Text style={styles.cardBook}>{item.book}</Text>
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
                    {renderMandateDetail(item)}
                  </View>
                )}
              </Card>
            );
          }}
        />
      )}

      {/* New Retained Mandate BottomSheet */}
      <BottomSheet
        visible={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="New Retained Mandate"
      >
        <ScrollView style={styles.modalScroll}>
          {Boolean(createError) && (
            <View style={styles.errorBox}>
              <Text style={styles.errorBoxText}>{createError}</Text>
            </View>
          )}

          <TextField
            label="Mandate Title *"
            value={newTitle}
            onChangeText={setNewTitle}
            placeholder="e.g. Lateral Partner — Private Equity / M&A"
          />

          <TextField
            label="Practice Area"
            value={newPractice}
            onChangeText={setNewPractice}
            placeholder="e.g. Private Equity / M&A"
          />

          <TextField
            label="Client Law Firm"
            value={newFirmName}
            onChangeText={setNewFirmName}
            placeholder="e.g. Clifford Chance LLP"
          />

          <TextField
            label="Location"
            value={newLocation}
            onChangeText={setNewLocation}
            placeholder="e.g. London"
          />

          <TextField
            label="Target Seniority"
            value={newSeniority}
            onChangeText={setNewSeniority}
            placeholder="e.g. Equity Partner"
          />

          <TextField
            label="Portable Book Requirement"
            value={newBook}
            onChangeText={setNewBook}
            placeholder="e.g. £3.5M - £5.0M"
          />

          <TextField
            label="Brief Description & Strategic Mandate *"
            value={newDescription}
            onChangeText={setNewDescription}
            placeholder="Detail the strategic rationale, practice expansion goals, and committee parameters..."
            multiline
            numberOfLines={4}
          />

          <Button
            label="Create Mandate Brief"
            variant="primary"
            loading={createMutation.isPending}
            disabled={createMutation.isPending}
            onPress={handleCreateSubmit}
            style={styles.submitBtn}
          />
        </ScrollView>
      </BottomSheet>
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
  mandateCard: {
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.slate.border,
    backgroundColor: colors.white,
  },
  mandateCardSelected: {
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
  refAndTier: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  cardRef: {
    ...typography.monoSm,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
  },
  cardTitle: {
    ...typography.bodyMedium,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
    marginBottom: 2,
  },
  cardFirm: {
    ...typography.bodySmall,
    color: colors.slate.muted,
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
  cardBook: {
    ...typography.caption,
    fontFamily: 'Inter_600SemiBold',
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
  detailCardContent: {
    gap: spacing.md,
  },
  detailHeader: {
    gap: spacing.xs,
  },
  detailRefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  detailRef: {
    ...typography.monoSm,
    fontSize: 14,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
  },
  detailTitle: {
    ...typography.h3,
    color: colors.navy.primary,
  },
  detailFirm: {
    ...typography.bodyMedium,
    fontFamily: 'Inter_600SemiBold',
    color: colors.slate.body,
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
  descSection: {
    gap: spacing.xs,
  },
  descTitle: {
    ...typography.bodyMedium,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
  },
  descText: {
    ...typography.bodySmall,
    color: colors.slate.body,
    lineHeight: 20,
  },
  detailActionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  detailBtn: {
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
  modalScroll: {
    maxHeight: 480,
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
