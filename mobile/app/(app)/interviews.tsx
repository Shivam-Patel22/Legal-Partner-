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
import { useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import {
  Calendar,
  Clock,
  MapPin,
  Video,
  Download,
  Plus,
  UserCheck,
  ChevronDown,
  ChevronUp,
  ArrowLeft,
  ShieldAlert,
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
import { colors, spacing, radii } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export interface InterviewItem {
  id: string;
  mandateId?: string;
  mandateTitle: string;
  candidateRef: string;
  firmId?: string;
  firmName: string;
  stage: string;
  format: string;
  location: string;
  scheduledAt: string;
  durationMinutes: number;
  interviewerNames: string[];
  status: string;
  bilateralNDAsSealed: boolean;
  notes?: string;
  feedback?: {
    submittedBy: string;
    submittedAt: string;
    technicalScore: number;
    culturalScore: number;
    portabilityScore: number;
    recommendation: string;
    comments: string;
  } | null;
}

export default function InterviewsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { activeRole } = useAuth();
  const isPermitted = ROLE_DEFINITIONS[activeRole]?.permittedViews.includes('interviews');
  const canSchedule = ['PLATFORM_ADMIN', 'SUPER_ADMIN', 'RECRUITER', 'ACCOUNT_MANAGER'].includes(activeRole);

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

  const [activeTab, setActiveTab] = useState<'UPCOMING' | 'PAST'>('UPCOMING');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // New Interview Modal
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [mandateTitle, setMandateTitle] = useState('');
  const [candidateRef, setCandidateRef] = useState('');
  const [firmName, setFirmName] = useState('');
  const [location, setLocation] = useState('Clifford Chance, 10 Upper Bank St, London');
  const [format] = useState('IN_PERSON');
  const [stage] = useState('FIRST_ROUND');
  const [dateStr, setDateStr] = useState('2026-11-28T14:00:00.000Z');
  const [scheduleError, setScheduleError] = useState<string | null>(null);

  const { data: interviews = [], isLoading, isRefetching, error, refetch } = useQuery<InterviewItem[]>({
    queryKey: ['interviews'],
    enabled: Boolean(isPermitted),
    queryFn: async () => {
      const res = await apiClient.get<InterviewItem[]>(ENDPOINTS.INTERVIEWS);
      if (!res.success || !res.data) {
        throw new Error(res.error?.message || 'Failed to fetch interviews');
      }
      return res.data;
    },
  });

  const scheduleMutation = useMutation({
    mutationFn: async (payload: {
      mandateTitle: string;
      candidateRef: string;
      firmName: string;
      location: string;
      format: string;
      stage: string;
      scheduledAt: string;
      durationMinutes: number;
      interviewerNames: string[];
      bilateralNDAsSealed: boolean;
    }) => {
      const res = await apiClient.post<InterviewItem>(ENDPOINTS.INTERVIEWS, payload);
      if (!res.success || !res.data) {
        throw new Error(res.error?.message || 'Failed to schedule interview');
      }
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['interviews'] });
      setScheduleModalOpen(false);
      setToastMessage('Interview scheduled successfully and calendar invites dispatched.');
    },
    onError: (err: Error) => {
      setScheduleError(err.message);
    },
  });

  const handleScheduleSubmit = () => {
    setScheduleError(null);
    if (!mandateTitle.trim() || !candidateRef.trim() || !firmName.trim()) {
      setScheduleError('Mandate, candidate reference, and firm name are required.');
      return;
    }

    const parsedDate = new Date(dateStr);
    if (isNaN(parsedDate.getTime())) {
      setScheduleError('Invalid date format. Use ISO format (e.g. 2026-11-28T14:00:00Z).');
      return;
    }

    scheduleMutation.mutate({
      mandateTitle: mandateTitle.trim(),
      candidateRef: candidateRef.trim(),
      firmName: firmName.trim(),
      location: location.trim(),
      format,
      stage,
      scheduledAt: parsedDate.toISOString(),
      durationMinutes: 60,
      interviewerNames: ['Managing Partner', 'Head of Practice'],
      bilateralNDAsSealed: true,
    });
  };

  const handleExportICS = async (item: InterviewItem) => {
    try {
      const startDate = new Date(item.scheduledAt);
      const endDate = new Date(startDate.getTime() + (item.durationMinutes || 60) * 60000);

      const formatICSDate = (d: Date) =>
        d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

      const icsContent = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Legal Partner//Lateral Placement Platform//EN',
        'CALSCALE:GREGORIAN',
        'METHOD:REQUEST',
        'BEGIN:VEVENT',
        `UID:lp-interview-${item.id}@legalpartner.co.uk`,
        `DTSTAMP:${formatICSDate(new Date())}`,
        `DTSTART:${formatICSDate(startDate)}`,
        `DTEND:${formatICSDate(endDate)}`,
        `SUMMARY:Confidential Interview: ${item.candidateRef} — ${item.mandateTitle}`,
        `DESCRIPTION:Lateral Partner Hearing\\nFirm: ${item.firmName}\\nCandidate Ref: ${item.candidateRef}\\nNDA Sealed: ${item.bilateralNDAsSealed ? 'YES' : 'PENDING'}`,
        `LOCATION:${item.location}`,
        'STATUS:CONFIRMED',
        'END:VEVENT',
        'END:VCALENDAR',
      ].join('\r\n');

      const fileName = `interview-${item.candidateRef}-${item.id.slice(-4)}.ics`;
      const fileUri = `${FileSystem.cacheDirectory}${fileName}`;

      await FileSystem.writeAsStringAsync(fileUri, icsContent, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'text/calendar',
          dialogTitle: 'Add Interview to Calendar',
          UTI: 'com.apple.ical.ics',
        });
      } else {
        setToastMessage(`Calendar invite created: ${fileName}`);
      }
    } catch {
      setToastMessage('Could not export calendar file on this device.');
    }
  };

  const upcomingInterviews = useMemo(
    () => interviews.filter((i) => i.status !== 'COMPLETED' && i.status !== 'CANCELLED'),
    [interviews]
  );

  const pastInterviews = useMemo(
    () => interviews.filter((i) => i.status === 'COMPLETED' || i.status === 'CANCELLED'),
    [interviews]
  );

  const displayList = activeTab === 'UPCOMING' ? upcomingInterviews : pastInterviews;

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
              <Text style={styles.pageTitle}>Interviews & Calendar</Text>
              <Text style={styles.pageSubtitle}>Scope restricted view</Text>
            </View>
          </View>
        </View>
        <Card style={styles.restrictedCard}>
          <ShieldAlert size={40} color={colors.coral.primary} style={styles.restrictedIcon} />
          <Text style={styles.restrictedTitle}>Access Restricted</Text>
          <Text style={styles.restrictedText}>
            Your active role scope ({ROLE_DEFINITIONS[activeRole]?.name || activeRole}) does not have permission to view Lateral Interviews & Calendar.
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
      {/* Top Header */}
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
            <Text style={styles.pageTitle}>Lateral Interviews</Text>
            <Text style={styles.pageSubtitle}>
              {interviews.length} partner hearings and hiring debriefs
            </Text>
          </View>
          {canSchedule && (
            <Button
              label="Schedule"
              size="sm"
              icon={<Plus size={16} color={colors.white} />}
              onPress={() => setScheduleModalOpen(true)}
            />
          )}
        </View>

        {/* Tab switch */}
        <View style={styles.tabSwitch}>
          <Pressable
            style={[styles.tabButton, activeTab === 'UPCOMING' && styles.tabButtonActive]}
            onPress={() => setActiveTab('UPCOMING')}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'UPCOMING' }}
          >
            <Text style={[styles.tabButtonText, activeTab === 'UPCOMING' && styles.tabButtonTextActive]}>
              Upcoming ({upcomingInterviews.length})
            </Text>
          </Pressable>
          <Pressable
            style={[styles.tabButton, activeTab === 'PAST' && styles.tabButtonActive]}
            onPress={() => setActiveTab('PAST')}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'PAST' }}
          >
            <Text style={[styles.tabButtonText, activeTab === 'PAST' && styles.tabButtonTextActive]}>
              Debriefs & Past ({pastInterviews.length})
            </Text>
          </Pressable>
        </View>
      </View>

      {/* List */}
      {isLoading && !interviews.length ? (
        <View style={styles.loadingArea}>
          <Skeleton width="100%" height={120} borderRadius={12} style={{ marginBottom: 12 }} />
          <Skeleton width="100%" height={120} borderRadius={12} style={{ marginBottom: 12 }} />
        </View>
      ) : error && !interviews.length ? (
        <ErrorPanel
          title="Interviews Unavailable"
          message={error.message}
          onRetry={refetch}
        />
      ) : displayList.length === 0 ? (
        <EmptyState
          icon={<Calendar size={36} color={colors.navy.primary} />}
          title={activeTab === 'UPCOMING' ? 'No Upcoming Interviews' : 'No Completed Debriefs'}
          description="Schedule a committee interview or switch tabs to view past records."
        />
      ) : (
        <FlatList
          data={displayList}
          keyExtractor={(item) => item.id}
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
            const isExpanded = expandedId === item.id;
            const date = new Date(item.scheduledAt);
            const formattedDate = date.toLocaleDateString('en-GB', {
              weekday: 'short',
              day: 'numeric',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            });

            return (
              <Card style={styles.interviewCard}>
                <Pressable
                  style={styles.cardHeaderArea}
                  onPress={() => setExpandedId(isExpanded ? null : item.id)}
                  accessibilityRole="button"
                >
                  <View style={styles.cardTopRow}>
                    <View style={styles.refRow}>
                      <Text style={styles.cardRef}>{item.candidateRef}</Text>
                      {item.bilateralNDAsSealed && (
                        <Badge label="NDA Sealed" variant="success" size="sm" />
                      )}
                    </View>
                    <Badge label={item.status} variant="accent" size="sm" />
                  </View>

                  <Text style={styles.mandateTitle}>{item.mandateTitle}</Text>
                  <Text style={styles.firmName}>{item.firmName}</Text>

                  <View style={styles.metaRow}>
                    <Clock size={14} color={colors.slate.muted} />
                    <Text style={styles.metaText}>{formattedDate}</Text>
                    <Text style={styles.metaDot}>•</Text>
                    {item.format === 'VIDEO' ? (
                      <Video size={14} color={colors.accent.coral} />
                    ) : (
                      <MapPin size={14} color={colors.navy.primary} />
                    )}
                    <Text style={styles.metaText}>{item.location}</Text>
                    <View style={styles.expandChevron}>
                      {isExpanded ? (
                        <ChevronUp size={20} color={colors.slate.muted} />
                      ) : (
                        <ChevronDown size={20} color={colors.slate.muted} />
                      )}
                    </View>
                  </View>
                </Pressable>

                {/* Collapsible dossier */}
                {isExpanded && (
                  <View style={styles.expandedWrapper}>
                    <View style={styles.interviewerRow}>
                      <UserCheck size={16} color={colors.navy.primary} />
                      <Text style={styles.interviewerLabel}>Panel:</Text>
                      <Text style={styles.interviewerNames}>
                        {item.interviewerNames.join(', ')}
                      </Text>
                    </View>

                    {Boolean(item.notes) && (
                      <Text style={styles.notesText}>{item.notes}</Text>
                    )}

                    {/* Scorecard Debrief if feedback present */}
                    {item.feedback && (
                      <View style={styles.scorecardBox}>
                        <View style={styles.scorecardHeader}>
                          <Text style={styles.scorecardTitle}>Committee Debrief Scorecard</Text>
                          <Badge
                            label={item.feedback.recommendation}
                            accessibilityLabel={`Recommendation: ${item.feedback.recommendation}`}
                            variant="accent"
                            size="sm"
                          />
                        </View>
                        <View style={styles.scoreRow}>
                          <Text style={styles.scoreLabel}>Technical Acumen:</Text>
                          <Text style={styles.scoreValue}>{item.feedback.technicalScore}/5</Text>
                        </View>
                        <View style={styles.scoreRow}>
                          <Text style={styles.scoreLabel}>Cultural Synergy:</Text>
                          <Text style={styles.scoreValue}>{item.feedback.culturalScore}/5</Text>
                        </View>
                        <View style={styles.scoreRow}>
                          <Text style={styles.scoreLabel}>Portability Confidence:</Text>
                          <Text style={styles.scoreValue}>{item.feedback.portabilityScore}/5</Text>
                        </View>
                        <Text style={styles.commentsText}>&quot;{item.feedback.comments}&quot;</Text>
                      </View>
                    )}

                    <View style={styles.actionsRow}>
                      <Button
                        label="Add to Calendar (.ics)"
                        variant="outline"
                        icon={<Download size={16} color={colors.navy.primary} />}
                        onPress={() => handleExportICS(item)}
                        style={styles.actionBtn}
                      />
                    </View>
                  </View>
                )}
              </Card>
            );
          }}
        />
      )}

      {/* Schedule Interview Modal */}
      <BottomSheet
        visible={scheduleModalOpen}
        onClose={() => setScheduleModalOpen(false)}
        title="Schedule Partner Hearing"
      >
        <ScrollView style={styles.modalScroll}>
          {Boolean(scheduleError) && (
            <View style={styles.errorBox}>
              <Text style={styles.errorBoxText}>{scheduleError}</Text>
            </View>
          )}

          <TextField
            label="Mandate Title *"
            value={mandateTitle}
            onChangeText={setMandateTitle}
            placeholder="e.g. Lateral Partner — Private Equity / M&A"
          />

          <TextField
            label="Candidate Reference Code *"
            value={candidateRef}
            onChangeText={setCandidateRef}
            placeholder="e.g. LP-MUM-MA-001"
          />

          <TextField
            label="Client Law Firm *"
            value={firmName}
            onChangeText={setFirmName}
            placeholder="e.g. Clifford Chance LLP"
          />

          <TextField
            label="Location or Secure Video Link *"
            value={location}
            onChangeText={setLocation}
            placeholder="e.g. Clifford Chance Boardroom, 10 Upper Bank St"
          />

          <TextField
            label="Scheduled Date / Time (ISO format)"
            value={dateStr}
            onChangeText={setDateStr}
            placeholder="2026-11-28T14:00:00Z"
            helper="Format: YYYY-MM-DDTHH:mm:ssZ"
          />

          <Button
            label="Confirm & Dispatch Calendar Invite"
            variant="primary"
            loading={scheduleMutation.isPending}
            disabled={scheduleMutation.isPending}
            onPress={handleScheduleSubmit}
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
    marginBottom: spacing.md,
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
  tabSwitch: {
    flexDirection: 'row',
    backgroundColor: colors.canvas.cool,
    borderRadius: radii.sm,
    padding: 3,
  },
  tabButton: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: radii.sm,
  },
  tabButtonActive: {
    backgroundColor: colors.white,
    elevation: 1,
    shadowColor: colors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
  },
  tabButtonText: {
    ...typography.bodySmall,
    fontWeight: '600',
    color: colors.slate.muted,
  },
  tabButtonTextActive: {
    color: colors.navy.primary,
    fontWeight: '700',
  },
  loadingArea: {
    padding: spacing.base,
  },
  listContent: {
    padding: spacing.base,
    gap: spacing.base,
    paddingBottom: spacing['3xl'],
  },
  interviewCard: {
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
  cardRef: {
    ...typography.monoSm,
    fontWeight: '700',
    color: colors.navy.primary,
  },
  mandateTitle: {
    ...typography.bodyMedium,
    fontWeight: '700',
    color: colors.navy.primary,
    marginBottom: 2,
  },
  firmName: {
    ...typography.bodySmall,
    color: colors.slate.muted,
    marginBottom: spacing.xs,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flexWrap: 'wrap',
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
  interviewerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  interviewerLabel: {
    ...typography.caption,
    fontWeight: '700',
    color: colors.slate.muted,
  },
  interviewerNames: {
    ...typography.bodySmall,
    color: colors.navy.primary,
  },
  notesText: {
    ...typography.bodySmall,
    color: colors.slate.body,
    lineHeight: 18,
  },
  scorecardBox: {
    padding: spacing.md,
    backgroundColor: colors.canvas.cool,
    borderRadius: radii.sm,
    gap: spacing.xs,
  },
  scorecardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  scorecardTitle: {
    ...typography.bodySmall,
    fontWeight: '700',
    color: colors.navy.primary,
  },
  scoreRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  scoreLabel: {
    ...typography.caption,
    color: colors.slate.body,
  },
  scoreValue: {
    ...typography.monoSm,
    fontWeight: '700',
    color: colors.navy.primary,
  },
  commentsText: {
    ...typography.caption,
    fontStyle: 'italic',
    color: colors.slate.muted,
    marginTop: spacing.xs,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  actionBtn: {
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
