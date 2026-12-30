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
  Alert,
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
  ChevronLeft,
  ChevronRight,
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
import {
  getMonthCalendarGrid,
  isPastDateKey,
  toLocalDateKey,
} from '../../src/shared/formatters';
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

const HEARING_STAGES = [
  { key: 'PRELIMINARY_SCREENING', label: 'Preliminary' },
  { key: 'PRACTICE_LEADER_INTERVIEW', label: 'Practice Lead' },
  { key: 'PARTNERSHIP_COMMITTEE_DINNER', label: 'Committee' },
  { key: 'FINAL_MANAGEMENT_BOARD', label: 'Mgmt Board' },
  { key: 'OFFER_DISCUSSION', label: 'Offer' },
] as const;

const HEARING_FORMATS = ['IN_PERSON', 'VIDEO', 'PHONE', 'DINNER'] as const;
const TIME_SLOTS = ['09:30', '11:00', '14:00', '16:30', '18:00'] as const;
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface MandateOption {
  id: string;
  ref?: string;
  title: string;
  firmName: string;
}

interface CandidateOption {
  _id: string;
  referenceId: string;
}

export default function InterviewsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { activeRole, actualRole } = useAuth();
  const isPermitted = ROLE_DEFINITIONS[activeRole]?.permittedViews.includes('interviews');
  const canSchedule = ['PLATFORM_ADMIN', 'SUPER_ADMIN', 'RECRUITER', 'SENIOR_CONSULTANT', 'CONSULTANT', 'ACCOUNT_MANAGER'].includes(activeRole);
  const canFetchCandidates = actualRole === 'PLATFORM_ADMIN' || actualRole === 'SUPER_ADMIN';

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

  const todayDate = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => toLocalDateKey(todayDate), [todayDate]);

  const [activeTab, setActiveTab] = useState<'UPCOMING' | 'PAST'>('UPCOMING');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Calendar State
  const [calendarMonth, setCalendarMonth] = useState(
    () => new Date(todayDate.getFullYear(), todayDate.getMonth(), 1)
  );
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);

  // Schedule / Edit Hearing Modal
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [editingInterviewId, setEditingInterviewId] = useState<string | null>(null);
  const [selectedMandateId, setSelectedMandateId] = useState<string | undefined>(undefined);
  const [mandateTitle, setMandateTitle] = useState('');
  const [candidateRef, setCandidateRef] = useState('');
  const [firmName, setFirmName] = useState('');
  const [location, setLocation] = useState('Clifford Chance, 10 Upper Bank St, London');
  const [format, setFormat] = useState<(typeof HEARING_FORMATS)[number]>('IN_PERSON');
  const [stage, setStage] = useState<string>('PRELIMINARY_SCREENING');
  const [hearingDate, setHearingDate] = useState(() => {
    const tomorrow = new Date(Date.now() + 86400000);
    return toLocalDateKey(tomorrow);
  });
  const [hearingTime, setHearingTime] = useState('14:00');
  const [interviewerText, setInterviewerText] = useState('Managing Partner, Head of Practice');
  const [notes, setNotes] = useState('');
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

  const { data: mandatesList = [] } = useQuery<MandateOption[]>({
    queryKey: ['mandates'],
    enabled: Boolean(isPermitted && canSchedule),
    queryFn: async () => {
      const res = await apiClient.get<MandateOption[]>(ENDPOINTS.MANDATES);
      return res.success && Array.isArray(res.data) ? res.data : [];
    },
  });

  const { data: candidatesList = [] } = useQuery<CandidateOption[]>({
    queryKey: ['candidates'],
    enabled: Boolean(isPermitted && canSchedule && canFetchCandidates),
    queryFn: async () => {
      const res = await apiClient.get<{ candidates: CandidateOption[] }>(ENDPOINTS.CANDIDATES);
      return res.success && Array.isArray(res.data?.candidates) ? res.data.candidates : [];
    },
  });

  const scheduleMutation = useMutation({
    mutationFn: async (params: {
      id?: string | null;
      payload: {
        mandateId?: string;
        mandateTitle: string;
        candidateRef: string;
        firmName: string;
        location: string;
        format: string;
        stage: string;
        scheduledAt: string;
        durationMinutes: number;
        interviewerNames: string[];
        notes?: string;
        status?: string;
      };
    }) => {
      const res = params.id
        ? await apiClient.patch<InterviewItem>(ENDPOINTS.INTERVIEW_BY_ID(params.id), params.payload)
        : await apiClient.post<InterviewItem>(ENDPOINTS.INTERVIEWS, {
            ...params.payload,
            bilateralNDAsSealed: true,
          });
      if (!res.success || !res.data) {
        throw new Error(res.error?.message || 'Failed to save partner hearing');
      }
      return res.data;
    },
    onSuccess: (saved, vars) => {
      queryClient.invalidateQueries({ queryKey: ['interviews'] });
      setScheduleModalOpen(false);
      setEditingInterviewId(null);
      const savedDay = toLocalDateKey(saved.scheduledAt);
      if (savedDay) {
        setSelectedDateKey(savedDay);
        const d = new Date(saved.scheduledAt);
        setCalendarMonth(new Date(d.getFullYear(), d.getMonth(), 1));
      }
      setToastMessage(
        vars.id
          ? 'Partner hearing updated and calendar refreshed.'
          : 'Partner hearing scheduled successfully.'
      );
    },
    onError: (err: Error) => {
      setScheduleError(err.message);
    },
  });

  const cancelMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiClient.patch<InterviewItem>(ENDPOINTS.INTERVIEW_BY_ID(id), {
        status: 'CANCELLED',
      });
      if (!res.success) {
        throw new Error(res.error?.message || 'Failed to cancel hearing');
      }
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['interviews'] });
      setToastMessage('Partner hearing cancelled.');
    },
    onError: (err: Error) => {
      setToastMessage(err.message);
    },
  });

  const openNewScheduleModal = (dateKeyOverride?: string) => {
    setScheduleError(null);
    setEditingInterviewId(null);
    const chosenDay =
      dateKeyOverride && !isPastDateKey(dateKeyOverride)
        ? dateKeyOverride
        : selectedDateKey && !isPastDateKey(selectedDateKey)
        ? selectedDateKey
        : toLocalDateKey(new Date(Date.now() + 86400000));
    setHearingDate(chosenDay);
    setHearingTime('14:00');
    setStage('PRELIMINARY_SCREENING');
    setFormat('IN_PERSON');
    setNotes('');
    setScheduleModalOpen(true);
  };

  const openEditScheduleModal = (item: InterviewItem) => {
    setScheduleError(null);
    setEditingInterviewId(item.id);
    setSelectedMandateId(item.mandateId);
    setMandateTitle(item.mandateTitle);
    setCandidateRef(item.candidateRef);
    setFirmName(item.firmName);
    setLocation(item.location);
    setFormat((HEARING_FORMATS.includes(item.format as (typeof HEARING_FORMATS)[number]) ? item.format : 'IN_PERSON') as (typeof HEARING_FORMATS)[number]);
    setStage(HEARING_STAGES.some((s) => s.key === item.stage) ? item.stage : 'PRELIMINARY_SCREENING');
    const dt = new Date(item.scheduledAt);
    if (!isNaN(dt.getTime())) {
      setHearingDate(toLocalDateKey(dt));
      setHearingTime(
        `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`
      );
    }
    setInterviewerText(item.interviewerNames.join(', '));
    setNotes(item.notes || '');
    setScheduleModalOpen(true);
  };

  const confirmCancelHearing = (item: InterviewItem) => {
    Alert.alert(
      'Cancel Partner Hearing',
      `Cancel the scheduled hearing for ${item.candidateRef} with ${item.firmName}?`,
      [
        { text: 'Keep Hearing', style: 'cancel' },
        {
          text: 'Cancel Hearing',
          style: 'destructive',
          onPress: () => cancelMutation.mutate(item.id),
        },
      ]
    );
  };

  const handleScheduleSubmit = () => {
    setScheduleError(null);
    if (!mandateTitle.trim() || !candidateRef.trim() || !firmName.trim() || !location.trim()) {
      setScheduleError('Case/mandate, partner reference, firm name, and location are required.');
      return;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(hearingDate.trim()) || !/^\d{2}:\d{2}$/.test(hearingTime.trim())) {
      setScheduleError('Enter a valid hearing date (YYYY-MM-DD) and time (HH:MM).');
      return;
    }

    if (isPastDateKey(hearingDate.trim())) {
      setScheduleError('Cannot schedule a partner hearing on a past date.');
      return;
    }

    const parsedDate = new Date(`${hearingDate.trim()}T${hearingTime.trim()}:00`);
    if (isNaN(parsedDate.getTime()) || parsedDate.getTime() < Date.now() - 60_000) {
      setScheduleError('Selected hearing date and time must be in the future.');
      return;
    }

    const panel = interviewerText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (panel.length === 0) {
      setScheduleError('At least one panel member is required.');
      return;
    }

    scheduleMutation.mutate({
      id: editingInterviewId,
      payload: {
        ...(selectedMandateId ? { mandateId: selectedMandateId } : {}),
        mandateTitle: mandateTitle.trim(),
        candidateRef: candidateRef.trim(),
        firmName: firmName.trim(),
        location: location.trim(),
        format,
        stage,
        scheduledAt: parsedDate.toISOString(),
        durationMinutes: 60,
        interviewerNames: panel,
        ...(notes.trim() ? { notes: notes.trim() } : {}),
        ...(editingInterviewId ? { status: 'RESCHEDULED' } : {}),
      },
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

  const hearingsByDate = useMemo(() => {
    const map = new Map<string, InterviewItem[]>();
    for (const item of interviews) {
      if (item.status === 'CANCELLED') continue;
      const key = toLocalDateKey(item.scheduledAt);
      if (!key) continue;
      const list = map.get(key) || [];
      list.push(item);
      map.set(key, list);
    }
    return map;
  }, [interviews]);

  const calendarCells = useMemo(
    () => getMonthCalendarGrid(calendarMonth.getFullYear(), calendarMonth.getMonth()),
    [calendarMonth]
  );

  const monthLabel = useMemo(
    () => calendarMonth.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }),
    [calendarMonth]
  );

  const upcomingInterviews = useMemo(
    () => interviews.filter((i) => i.status !== 'COMPLETED' && i.status !== 'CANCELLED'),
    [interviews]
  );

  const pastInterviews = useMemo(
    () => interviews.filter((i) => i.status === 'COMPLETED' || i.status === 'CANCELLED'),
    [interviews]
  );

  const displayList = useMemo(() => {
    if (selectedDateKey) {
      return interviews.filter((i) => toLocalDateKey(i.scheduledAt) === selectedDateKey);
    }
    return activeTab === 'UPCOMING' ? upcomingInterviews : pastInterviews;
  }, [selectedDateKey, interviews, activeTab, upcomingInterviews, pastInterviews]);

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
              onPress={() => openNewScheduleModal()}
            />
          )}
        </View>

        {/* Tab switch */}
        <View style={styles.tabSwitch}>
          <Pressable
            style={[styles.tabButton, !selectedDateKey && activeTab === 'UPCOMING' && styles.tabButtonActive]}
            onPress={() => {
              setSelectedDateKey(null);
              setActiveTab('UPCOMING');
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: !selectedDateKey && activeTab === 'UPCOMING' }}
          >
            <Text style={[styles.tabButtonText, !selectedDateKey && activeTab === 'UPCOMING' && styles.tabButtonTextActive]}>
              Upcoming ({upcomingInterviews.length})
            </Text>
          </Pressable>
          <Pressable
            style={[styles.tabButton, !selectedDateKey && activeTab === 'PAST' && styles.tabButtonActive]}
            onPress={() => {
              setSelectedDateKey(null);
              setActiveTab('PAST');
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: !selectedDateKey && activeTab === 'PAST' }}
          >
            <Text style={[styles.tabButtonText, !selectedDateKey && activeTab === 'PAST' && styles.tabButtonTextActive]}>
              Debriefs & Past ({pastInterviews.length})
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Monthly Partner Hearing Calendar */}
      <Card style={styles.calendarCard}>
        <View style={styles.calendarHeader}>
          <Pressable
            style={styles.calNavBtn}
            onPress={() =>
              setCalendarMonth((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1))
            }
            accessibilityLabel="Previous month"
            accessibilityRole="button"
          >
            <ChevronLeft size={18} color={colors.navy.primary} />
          </Pressable>
          <Text style={styles.calMonthTitle}>{monthLabel}</Text>
          <Pressable
            style={styles.calNavBtn}
            onPress={() =>
              setCalendarMonth((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1))
            }
            accessibilityLabel="Next month"
            accessibilityRole="button"
          >
            <ChevronRight size={18} color={colors.navy.primary} />
          </Pressable>
        </View>

        <View style={styles.calWeekRow}>
          {WEEKDAYS.map((wd) => (
            <Text key={wd} style={styles.calWeekLabel}>
              {wd}
            </Text>
          ))}
        </View>

        <View style={styles.calGrid}>
          {calendarCells.map((cell, idx) => {
            if (!cell.dateKey || !cell.dayNumber) {
              return <View key={`empty-${idx}`} style={styles.calCellEmpty} />;
            }
            const isToday = cell.dateKey === todayKey;
            const isSelected = cell.dateKey === selectedDateKey;
            const isPast = isPastDateKey(cell.dateKey, todayDate);
            const dayHearings = hearingsByDate.get(cell.dateKey) || [];
            const hasHearings = dayHearings.length > 0;

            return (
              <Pressable
                key={cell.dateKey}
                onPress={() => {
                  setSelectedDateKey((prev) => (prev === cell.dateKey ? null : cell.dateKey));
                }}
                style={[
                  styles.calCell,
                  isToday && styles.calCellToday,
                  isSelected && styles.calCellSelected,
                  isPast && !isSelected && styles.calCellPast,
                ]}
                accessibilityRole="button"
                accessibilityLabel={`Select ${cell.dateKey}${hasHearings ? `, ${dayHearings.length} scheduled` : ''}`}
              >
                <Text
                  style={[
                    styles.calDayText,
                    isPast && !isSelected && styles.calDayTextPast,
                    isSelected && styles.calDayTextSelected,
                  ]}
                >
                  {cell.dayNumber}
                </Text>
                {hasHearings && (
                  <View style={[styles.calDot, isSelected && styles.calDotSelected]} />
                )}
              </Pressable>
            );
          })}
        </View>

        {Boolean(selectedDateKey) && (
          <View style={styles.calSelectedBar}>
            <Text style={styles.calSelectedText}>
              {selectedDateKey} ({displayList.length} hearing{displayList.length === 1 ? '' : 's'})
            </Text>
            <View style={styles.calSelectedActions}>
              {canSchedule && !isPastDateKey(selectedDateKey || '', todayDate) && (
                <Pressable
                  onPress={() => openNewScheduleModal(selectedDateKey || undefined)}
                  style={styles.calQuickBtn}
                  accessibilityRole="button"
                >
                  <Text style={styles.calQuickBtnText}>+ Schedule</Text>
                </Pressable>
              )}
              <Pressable
                onPress={() => setSelectedDateKey(null)}
                style={styles.calClearBtn}
                accessibilityRole="button"
              >
                <Text style={styles.calClearBtnText}>All Dates</Text>
              </Pressable>
            </View>
          </View>
        )}
      </Card>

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
                        size="sm"
                        icon={<Download size={14} color={colors.navy.primary} />}
                        onPress={() => handleExportICS(item)}
                        style={styles.actionBtn}
                      />
                      {canSchedule && item.status !== 'CANCELLED' && item.status !== 'COMPLETED' && (
                        <>
                          <Button
                            label="Reschedule"
                            variant="secondary"
                            size="sm"
                            onPress={() => openEditScheduleModal(item)}
                            style={styles.actionBtn}
                          />
                          <Button
                            label="Cancel"
                            variant="danger"
                            size="sm"
                            onPress={() => confirmCancelHearing(item)}
                            style={styles.actionBtn}
                          />
                        </>
                      )}
                    </View>
                  </View>
                )}
              </Card>
            );
          }}
        />
      )}

      {/* Schedule / Reschedule Hearing Modal */}
      <BottomSheet
        visible={scheduleModalOpen}
        onClose={() => {
          setScheduleModalOpen(false);
          setEditingInterviewId(null);
        }}
        title={editingInterviewId ? 'Reschedule Partner Hearing' : 'Schedule Partner Hearing'}
      >
        <ScrollView style={styles.modalScroll}>
          {Boolean(scheduleError) && (
            <View style={styles.errorBox}>
              <Text style={styles.errorBoxText}>{scheduleError}</Text>
            </View>
          )}

          {mandatesList.length > 0 && (
            <View style={styles.pickerSection}>
              <Text style={styles.pickerLabel}>Select Case / Mandate</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                {mandatesList.slice(0, 6).map((m) => {
                  const selected = selectedMandateId === m.id || mandateTitle === m.title;
                  return (
                    <Pressable
                      key={m.id}
                      onPress={() => {
                        setSelectedMandateId(m.id);
                        setMandateTitle(m.title);
                        if (m.firmName) setFirmName(m.firmName);
                      }}
                      style={[styles.selectChip, selected && styles.selectChipActive]}
                    >
                      <Text style={[styles.selectChipText, selected && styles.selectChipTextActive]}>
                        {m.ref || m.title.slice(0, 22)}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          )}

          <TextField
            label="Case / Mandate Title *"
            value={mandateTitle}
            onChangeText={setMandateTitle}
            placeholder="e.g. Lateral Partner — Private Equity / M&A"
          />

          {candidatesList.length > 0 && (
            <View style={styles.pickerSection}>
              <Text style={styles.pickerLabel}>Select Partner / Candidate</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                {candidatesList.slice(0, 6).map((c) => {
                  const selected = candidateRef === c.referenceId;
                  return (
                    <Pressable
                      key={c._id}
                      onPress={() => setCandidateRef(c.referenceId)}
                      style={[styles.selectChip, selected && styles.selectChipActive]}
                    >
                      <Text style={[styles.selectChipText, selected && styles.selectChipTextActive]}>
                        {c.referenceId}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          )}

          <TextField
            label="Partner / Candidate Reference *"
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

          <View style={styles.pickerSection}>
            <Text style={styles.pickerLabel}>Hearing Type / Stage</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
              {HEARING_STAGES.map((st) => {
                const selected = stage === st.key;
                return (
                  <Pressable
                    key={st.key}
                    onPress={() => setStage(st.key)}
                    style={[styles.selectChip, selected && styles.selectChipActive]}
                  >
                    <Text style={[styles.selectChipText, selected && styles.selectChipTextActive]}>
                      {st.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          <View style={styles.pickerSection}>
            <Text style={styles.pickerLabel}>Hearing Format</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
              {HEARING_FORMATS.map((fmt) => {
                const selected = format === fmt;
                return (
                  <Pressable
                    key={fmt}
                    onPress={() => setFormat(fmt)}
                    style={[styles.selectChip, selected && styles.selectChipActive]}
                  >
                    <Text style={[styles.selectChipText, selected && styles.selectChipTextActive]}>
                      {fmt.replace('_', ' ')}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          <TextField
            label="Hearing Date (YYYY-MM-DD) *"
            value={hearingDate}
            onChangeText={setHearingDate}
            placeholder="2026-12-10"
          />

          <View style={styles.pickerSection}>
            <Text style={styles.pickerLabel}>Quick Time Slots</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
              {TIME_SLOTS.map((slot) => {
                const selected = hearingTime === slot;
                return (
                  <Pressable
                    key={slot}
                    onPress={() => setHearingTime(slot)}
                    style={[styles.selectChip, selected && styles.selectChipActive]}
                  >
                    <Text style={[styles.selectChipText, selected && styles.selectChipTextActive]}>
                      {slot}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          <TextField
            label="Hearing Time (HH:MM) *"
            value={hearingTime}
            onChangeText={setHearingTime}
            placeholder="14:00"
          />

          <TextField
            label="Location or Secure Video Link *"
            value={location}
            onChangeText={setLocation}
            placeholder="e.g. Clifford Chance Boardroom, 10 Upper Bank St"
          />

          <TextField
            label="Panel / Interviewers *"
            value={interviewerText}
            onChangeText={setInterviewerText}
            placeholder="Managing Partner, Head of Practice"
          />

          <TextField
            label="Hearing Notes / Instructions"
            value={notes}
            onChangeText={setNotes}
            placeholder="Confidential briefing notes or room details..."
            multiline
            numberOfLines={2}
          />

          <Button
            label={editingInterviewId ? 'Save Updated Hearing' : 'Confirm & Dispatch Calendar Invite'}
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
    fontFamily: 'Inter_600SemiBold',
    color: colors.slate.muted,
  },
  tabButtonTextActive: {
    color: colors.navy.primary,
    fontFamily: 'Inter_700Bold',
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
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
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
    fontFamily: 'Inter_700Bold',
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
    fontFamily: 'Inter_700Bold',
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
    fontFamily: 'Inter_700Bold',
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
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  actionBtn: {
    flexGrow: 1,
    minWidth: 100,
  },
  calendarCard: {
    marginHorizontal: spacing.base,
    marginTop: spacing.sm,
    padding: spacing.md,
  },
  calendarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  calNavBtn: {
    width: 32,
    height: 32,
    borderRadius: radii.sm,
    backgroundColor: colors.canvas.cool,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calMonthTitle: {
    ...typography.bodyMedium,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
  },
  calWeekRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  calWeekLabel: {
    width: '14.285%',
    textAlign: 'center',
    ...typography.caption,
    fontSize: 10,
    fontFamily: 'Inter_700Bold',
    color: colors.slate.muted,
  },
  calGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  calCellEmpty: {
    width: '14.285%',
    height: 36,
  },
  calCell: {
    width: '14.285%',
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.sm,
  },
  calCellToday: {
    borderWidth: 1,
    borderColor: colors.coral.primary,
  },
  calCellSelected: {
    backgroundColor: colors.navy.primary,
  },
  calCellPast: {
    opacity: 0.55,
  },
  calDayText: {
    ...typography.caption,
    fontFamily: 'Inter_600SemiBold',
    color: colors.navy.primary,
  },
  calDayTextPast: {
    color: colors.slate.muted,
  },
  calDayTextSelected: {
    color: colors.white,
    fontFamily: 'Inter_700Bold',
  },
  calDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.coral.primary,
    marginTop: 1,
  },
  calDotSelected: {
    backgroundColor: colors.white,
  },
  calSelectedBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.slate.border,
  },
  calSelectedText: {
    ...typography.caption,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
  },
  calSelectedActions: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  calQuickBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.sm,
    backgroundColor: colors.navy.primary,
  },
  calQuickBtnText: {
    ...typography.caption,
    color: colors.white,
    fontFamily: 'Inter_700Bold',
  },
  calClearBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.sm,
    backgroundColor: colors.canvas.cool,
  },
  calClearBtnText: {
    ...typography.caption,
    color: colors.navy.primary,
    fontFamily: 'Inter_600SemiBold',
  },
  pickerSection: {
    marginBottom: spacing.sm,
  },
  pickerLabel: {
    ...typography.caption,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
    marginBottom: 4,
  },
  chipRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    paddingVertical: 2,
  },
  selectChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radii.full,
    backgroundColor: colors.canvas.cool,
    borderWidth: 1,
    borderColor: colors.slate.border,
  },
  selectChipActive: {
    backgroundColor: colors.navy.primary,
    borderColor: colors.navy.primary,
  },
  selectChipText: {
    ...typography.caption,
    color: colors.navy.primary,
    fontFamily: 'Inter_600SemiBold',
  },
  selectChipTextActive: {
    color: colors.white,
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
