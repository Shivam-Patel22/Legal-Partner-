import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Pressable,
  Alert,
  Switch,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Lock, Plus, Trash2 } from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { Button } from '../../src/components/common/Button';
import { KpiCard } from '../../src/components/common/KpiCard';
import { TextField } from '../../src/components/common/TextField';
import { EmptyState } from '../../src/components/common/EmptyState';
import { ErrorPanel } from '../../src/components/common/ErrorPanel';
import { Skeleton } from '../../src/components/common/Skeleton';
import { useAuth } from '../../src/auth/authContext';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import {
  EmployerAnalytics,
  EmployerApplication,
  EmployerInterview,
  EmployerJob,
  EmployerJobQuota,
  ScreeningQuestionItem,
} from '../../src/api/marketplaceTypes';
import {
  ApplicantNotesBox,
  InterviewRescheduleForm,
  InterviewScheduleForm,
  exportApplicantsCsv,
} from '../../src/components/jobs/ProviderRecruitmentActions';
import {
  formatJobEnumLabel,
  formatQuotaLabel,
  getApplicationStatusTone,
  isJobDeadlineExpired,
  normalizeScreeningQuestions,
} from '../../src/utils/jobsHelpers';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

type SubTab = 'listings' | 'post' | 'applications' | 'analytics';

interface ProviderJobsPayload {
  listings: EmployerJob[];
  quota: EmployerJobQuota | null;
  applications: EmployerApplication[];
  interviews: EmployerInterview[];
  analytics: EmployerAnalytics | null;
}

export default function ProviderJobsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [subTab, setSubTab] = useState<SubTab>('listings');
  const [notice, setNotice] = useState<string | null>(null);
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [schedulingAppId, setSchedulingAppId] = useState<string | null>(null);
  const [reschedulingInterviewId, setReschedulingInterviewId] = useState<string | null>(null);
  const [notesAppId, setNotesAppId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const [jobTitle, setJobTitle] = useState('');
  const [jobCategory, setJobCategory] = useState('Accounting & Finance');
  const [location, setLocation] = useState('');
  const [employmentType, setEmploymentType] = useState('FULL_TIME');
  const [workMode, setWorkMode] = useState('ON_SITE');
  const [qualification, setQualification] = useState('');
  const [minSalary, setMinSalary] = useState('');
  const [maxSalary, setMaxSalary] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [applicationDeadline, setApplicationDeadline] = useState('');
  const [description, setDescription] = useState('');
  const [screeningQuestions, setScreeningQuestions] = useState<ScreeningQuestionItem[]>([]);

  const { data, isLoading, isError, isRefetching, refetch } = useQuery<ProviderJobsPayload>({
    queryKey: ['provider-jobs', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const [listRes, appRes, intRes, anRes] = await Promise.allSettled([
        apiClient<{ listings: EmployerJob[]; quota: EmployerJobQuota }>(
          ENDPOINTS.JOB_EMPLOYER_LISTINGS
        ),
        apiClient<EmployerApplication[]>(ENDPOINTS.JOB_EMPLOYER_APPLICATIONS),
        apiClient<EmployerInterview[]>(ENDPOINTS.JOB_EMPLOYER_INTERVIEWS),
        apiClient<EmployerAnalytics>(ENDPOINTS.JOB_EMPLOYER_ANALYTICS),
      ]);

      return {
        listings:
          listRes.status === 'fulfilled' && listRes.value.success
            ? listRes.value.data?.listings || []
            : [],
        quota:
          listRes.status === 'fulfilled' && listRes.value.success
            ? listRes.value.data?.quota || null
            : null,
        applications:
          appRes.status === 'fulfilled' && appRes.value.success && Array.isArray(appRes.value.data)
            ? appRes.value.data
            : [],
        interviews:
          intRes.status === 'fulfilled' && intRes.value.success && Array.isArray(intRes.value.data)
            ? intRes.value.data
            : [],
        analytics:
          anRes.status === 'fulfilled' && anRes.value.success ? anRes.value.data || null : null,
      };
    },
  });

  const listings = data?.listings ?? [];
  const quota = data?.quota ?? null;
  const applications = data?.applications ?? [];
  const interviews = data?.interviews ?? [];
  const analytics = data?.analytics ?? null;

  const resetForm = () => {
    setEditingJobId(null);
    setJobTitle('');
    setJobCategory('Accounting & Finance');
    setLocation('');
    setEmploymentType('FULL_TIME');
    setWorkMode('ON_SITE');
    setQualification('');
    setMinSalary('');
    setMaxSalary('');
    setSkillsText('');
    setApplicationDeadline('');
    setDescription('');
    setScreeningQuestions([]);
  };

  const refreshJobs = async () => {
    await queryClient.invalidateQueries({ queryKey: ['provider-jobs'] });
    await queryClient.invalidateQueries({ queryKey: ['public-jobs'] });
  };

  const handleSaveJob = async (publishNow: boolean) => {
    if (saving) return;
    setNotice(null);
    if (!jobTitle.trim() || !location.trim() || !qualification.trim() || description.trim().length < 10) {
      setNotice('Please complete title, location, qualification, and description (min 10 chars).');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        jobTitle: jobTitle.trim(),
        jobCategory: jobCategory.trim() || 'Other',
        location: location.trim(),
        employmentType,
        workMode,
        qualification: qualification.trim(),
        minSalary: minSalary ? Number(minSalary) : undefined,
        maxSalary: maxSalary ? Number(maxSalary) : undefined,
        requiredSkills: skillsText.split(',').map((s) => s.trim()).filter(Boolean),
        applicationDeadline: applicationDeadline.trim() || undefined,
        description: description.trim(),
        screeningQuestions: screeningQuestions
          .map((q) => ({ text: q.text.trim(), required: Boolean(q.required) }))
          .filter((q) => q.text.length > 0),
      };

      const res = editingJobId
        ? await apiClient<EmployerJob>(ENDPOINTS.JOB_EMPLOYER_LISTING_BY_ID(editingJobId), {
            method: 'PATCH',
            body: JSON.stringify(payload),
          })
        : await apiClient<EmployerJob>(ENDPOINTS.JOB_EMPLOYER_LISTINGS, {
            method: 'POST',
            body: JSON.stringify(payload),
          });

      if (!res.success || !res.data) {
        setNotice(res.error?.message || 'Unable to save job posting.');
        return;
      }

      if (!editingJobId && publishNow) {
        const pubRes = await apiClient(ENDPOINTS.JOB_EMPLOYER_PUBLISH(res.data._id), {
          method: 'POST',
        });
        if (!pubRes.success) {
          setEditingJobId(res.data._id);
          setNotice(pubRes.error?.message || 'Saved as draft, but could not publish.');
          await refreshJobs();
          return;
        }
        setNotice('Job published successfully.');
      } else {
        setNotice(editingJobId ? 'Job updated successfully.' : 'Job saved as draft.');
      }

      resetForm();
      setSubTab('listings');
      await refreshJobs();
    } finally {
      setSaving(false);
    }
  };

  const handleJobStatus = async (jobId: string, status: string) => {
    setNotice(null);
    const res = await apiClient(ENDPOINTS.JOB_EMPLOYER_STATUS(jobId), {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (!res.success) {
      setNotice(res.error?.message || 'Unable to update job status.');
      return;
    }
    await refreshJobs();
  };

  const handleDeleteDraft = (job: EmployerJob) => {
    Alert.alert('Delete Draft', `Delete draft "${job.jobTitle}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const res = await apiClient(ENDPOINTS.JOB_EMPLOYER_LISTING_BY_ID(job._id), {
            method: 'DELETE',
          });
          if (res.success) await refreshJobs();
          else setNotice(res.error?.message || 'Unable to delete draft.');
        },
      },
    ]);
  };

  const handleAppStatus = async (appId: string, status: string) => {
    const res = await apiClient(ENDPOINTS.JOB_EMPLOYER_APP_STATUS(appId), {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (res.success) await refreshJobs();
    else setNotice(res.error?.message || 'Unable to update application status.');
  };

  const handleCancelInterview = (iv: EmployerInterview) => {
    Alert.alert(
      'Cancel Interview',
      `Cancel the interview on ${iv.interviewDate} at ${iv.interviewTime}?`,
      [
        { text: 'Keep', style: 'cancel' },
        {
          text: 'Cancel Interview',
          style: 'destructive',
          onPress: async () => {
            const res = await apiClient(ENDPOINTS.JOB_EMPLOYER_INTERVIEW_BY_ID(iv._id), {
              method: 'DELETE',
            });
            if (res.success) {
              setNotice('Interview cancelled and candidate notified.');
              await refreshJobs();
            } else {
              setNotice(res.error?.message || 'Unable to cancel interview.');
            }
          },
        },
      ]
    );
  };

  const handleExportCsv = async () => {
    if (exporting) return;
    setExporting(true);
    setNotice(null);
    try {
      const result = await exportApplicantsCsv();
      if (!result.ok) setNotice(result.error);
    } finally {
      setExporting(false);
    }
  };

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn} accessibilityRole="button">
          <ArrowLeft size={20} color={colors.navy.primary} />
        </Pressable>
        <View style={styles.flex}>
          <Text style={styles.headerTitle}>Jobs &amp; Recruitment</Text>
          {quota && (
            <Text style={styles.headerSub}>
              Active Jobs: {formatQuotaLabel(quota.activeCount, quota.maxActiveJobs)} ({quota.planName} Plan)
            </Text>
          )}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} />
        }
      >
        <View style={styles.tabRow}>
          {([
            { id: 'listings', label: 'Listings' },
            { id: 'post', label: editingJobId ? 'Edit Job' : '+ Post' },
            { id: 'applications', label: 'Applicants' },
            { id: 'analytics', label: 'Analytics' },
          ] as const).map((t) => (
            <Pressable
              key={t.id}
              onPress={() => setSubTab(t.id)}
              style={[styles.tabPill, subTab === t.id && styles.tabPillActive]}
              accessibilityRole="tab"
            >
              <Text style={[styles.tabText, subTab === t.id && styles.tabTextActive]}>
                {t.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {notice && (
          <Card style={styles.noticeCard}>
            <Text style={styles.noticeText}>{notice}</Text>
          </Card>
        )}

        {isLoading ? (
          <View style={styles.gap}>
            <Skeleton height={110} />
            <Skeleton height={110} />
          </View>
        ) : isError ? (
          <ErrorPanel
            title="Unable to load recruitment data"
            message="Please check your connection and pull down to retry."
            onRetry={() => void refetch()}
          />
        ) : subTab === 'listings' ? (
          listings.length === 0 ? (
            <EmptyState
              title="No job listings yet"
              description="Post your first vacancy to reach legal and corporate candidates."
              actionLabel="+ Post a Job"
              onAction={() => setSubTab('post')}
            />
          ) : (
            listings.map((job) => {
              const expired = isJobDeadlineExpired(job.applicationDeadline);
              return (
                <Card key={job._id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <View style={styles.flex}>
                      <Text style={styles.title}>{job.jobTitle}</Text>
                      <Text style={styles.meta}>
                        {job.jobCategory} · {job.location} · {job.applicationCount} Applicant
                        {job.applicationCount === 1 ? '' : 's'}
                      </Text>
                      {job.applicationDeadline ? (
                        <Text style={expired ? styles.errText : styles.meta}>
                          Deadline: {new Date(job.applicationDeadline).toLocaleDateString('en-IN')}
                          {expired ? ' (Expired — hidden from public Jobs)' : ''}
                        </Text>
                      ) : null}
                    </View>
                    <Badge
                      label={job.status}
                      tone={job.status === 'PUBLISHED' ? 'success' : 'neutral'}
                      size="sm"
                    />
                  </View>

                  <View style={styles.actionRow}>
                    <Button
                      label="Edit"
                      variant="outline"
                      onPress={() => {
                        setEditingJobId(job._id);
                        setJobTitle(job.jobTitle);
                        setJobCategory(job.jobCategory);
                        setLocation(job.location);
                        setEmploymentType(job.employmentType);
                        setWorkMode(job.workMode);
                        setQualification(job.qualification || '');
                        setDescription(job.description || '');
                        setApplicationDeadline(
                          job.applicationDeadline
                            ? new Date(job.applicationDeadline).toISOString().slice(0, 10)
                            : ''
                        );
                        setScreeningQuestions(normalizeScreeningQuestions(job.screeningQuestions));
                        setSubTab('post');
                      }}
                    />
                    {job.status === 'DRAFT' && (
                      <>
                        <Button
                          label="Publish"
                          variant="primary"
                          onPress={() => void handleJobStatus(job._id, 'PUBLISHED')}
                        />
                        <Button
                          label="Delete"
                          variant="danger"
                          onPress={() => handleDeleteDraft(job)}
                        />
                      </>
                    )}
                    {job.status === 'PUBLISHED' && (
                      <>
                        <Button
                          label="Pause"
                          variant="outline"
                          onPress={() => void handleJobStatus(job._id, 'PAUSED')}
                        />
                        <Button
                          label="Filled"
                          variant="outline"
                          onPress={() => void handleJobStatus(job._id, 'FILLED')}
                        />
                        <Button
                          label="Close"
                          variant="danger"
                          onPress={() => void handleJobStatus(job._id, 'CLOSED')}
                        />
                      </>
                    )}
                    {job.status === 'PAUSED' && (
                      <Button
                        label="Reopen"
                        variant="primary"
                        onPress={() => void handleJobStatus(job._id, 'PUBLISHED')}
                      />
                    )}
                  </View>
                </Card>
              );
            })
          )
        ) : subTab === 'post' ? (
          <Card style={styles.card}>
            <TextField label="Job Title *" value={jobTitle} onChangeText={setJobTitle} />
            <TextField label="Job Category *" value={jobCategory} onChangeText={setJobCategory} />
            <TextField label="Location *" value={location} onChangeText={setLocation} />
            <TextField label="Qualification *" value={qualification} onChangeText={setQualification} />
            <TextField label="Min Salary (optional)" value={minSalary} onChangeText={setMinSalary} keyboardType="numeric" />
            <TextField label="Max Salary (optional)" value={maxSalary} onChangeText={setMaxSalary} keyboardType="numeric" />
            <TextField label="Required Skills (comma-separated)" value={skillsText} onChangeText={setSkillsText} />
            <TextField
              label="Application Deadline (YYYY-MM-DD, optional)"
              value={applicationDeadline}
              onChangeText={setApplicationDeadline}
              placeholder="2027-01-31"
            />
            <TextField
              label="Job Description *"
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={4}
            />

            <View style={styles.screeningSection}>
              <View style={styles.rowBetween}>
                <Text style={styles.sectionTitle}>Screening Questions</Text>
                {quota?.canUseScreeningQuestions === false ? (
                  <Badge label="Professional+" tone="warning" size="sm" />
                ) : (
                  <Pressable
                    onPress={() => {
                      if (screeningQuestions.length < 10) {
                        setScreeningQuestions((prev) => [...prev, { text: '', required: false }]);
                      }
                    }}
                    style={styles.addBtn}
                    accessibilityRole="button"
                  >
                    <Plus size={14} color={colors.navy.primary} />
                    <Text style={styles.addBtnText}>Add</Text>
                  </Pressable>
                )}
              </View>
              {quota?.canUseScreeningQuestions === false ? (
                <View style={styles.lockRow}>
                  <Lock size={14} color={colors.slate.muted} />
                  <Text style={styles.meta}>
                    Upgrade to Professional or higher to add screening questions.
                  </Text>
                </View>
              ) : (
                screeningQuestions.map((q, idx) => (
                  <View key={idx} style={styles.qCard}>
                    <TextField
                      label={`Question ${idx + 1}`}
                      value={q.text}
                      onChangeText={(text) =>
                        setScreeningQuestions((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, text } : item))
                        )
                      }
                    />
                    <View style={styles.rowBetween}>
                      <View style={styles.lockRow}>
                        <Switch
                          value={q.required}
                          onValueChange={(required) =>
                            setScreeningQuestions((prev) =>
                              prev.map((item, i) => (i === idx ? { ...item, required } : item))
                            )
                          }
                        />
                        <Text style={styles.meta}>Required</Text>
                      </View>
                      <Pressable
                        onPress={() =>
                          setScreeningQuestions((prev) => prev.filter((_, i) => i !== idx))
                        }
                        accessibilityRole="button"
                      >
                        <Trash2 size={16} color={colors.semantic.error} />
                      </Pressable>
                    </View>
                  </View>
                ))
              )}
            </View>

            {editingJobId ? (
              <>
                <Button label="Save Changes" loading={saving} onPress={() => void handleSaveJob(false)} />
                <Button
                  label="Cancel Edit"
                  variant="outline"
                  onPress={() => {
                    resetForm();
                    setSubTab('listings');
                  }}
                />
              </>
            ) : (
              <>
                <Button label="Publish Job" loading={saving} onPress={() => void handleSaveJob(true)} />
                <Button
                  label="Save as Draft"
                  variant="outline"
                  disabled={saving}
                  onPress={() => void handleSaveJob(false)}
                />
              </>
            )}
          </Card>
        ) : subTab === 'applications' ? (
          <View style={styles.gap}>
            <Button
              label={exporting ? 'Exporting...' : 'Export Applicants CSV'}
              variant="outline"
              loading={exporting}
              disabled={exporting}
              onPress={() => void handleExportCsv()}
            />
            {interviews.length > 0 && (
              <Card style={styles.card}>
                <Text style={styles.sectionTitle}>Scheduled Interviews</Text>
                {interviews.slice(0, 6).map((iv) => (
                  <View key={iv._id} style={styles.answerBox}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.title}>
                        {typeof iv.applicationId === 'object' && iv.applicationId?.candidateName
                          ? iv.applicationId.candidateName
                          : 'Candidate'}
                      </Text>
                      <Badge label={iv.status} tone={iv.status === 'CANCELLED' ? 'alert' : 'success'} size="sm" />
                    </View>
                    <Text style={styles.meta}>
                      {iv.interviewDate} at {iv.interviewTime} ({iv.interviewType})
                    </Text>
                    <Text style={styles.meta}>{iv.locationOrInstructions}</Text>
                    {iv.status !== 'CANCELLED' && iv.status !== 'COMPLETED' && (
                      <View style={{ gap: spacing.xs }}>
                        <View style={styles.actionRow}>
                          <Button
                            label={reschedulingInterviewId === iv._id ? 'Hide Edit' : 'Reschedule'}
                            variant="outline"
                            onPress={() =>
                              setReschedulingInterviewId(reschedulingInterviewId === iv._id ? null : iv._id)
                            }
                          />
                          <Button
                            label="Cancel Interview"
                            variant="danger"
                            onPress={() => handleCancelInterview(iv)}
                          />
                        </View>
                        {reschedulingInterviewId === iv._id ? (
                          <InterviewRescheduleForm
                            interview={{
                              _id: iv._id,
                              interviewDate: iv.interviewDate,
                              interviewTime: iv.interviewTime,
                              interviewType: iv.interviewType === 'OFFLINE' ? 'OFFLINE' : 'ONLINE',
                              locationOrInstructions: iv.locationOrInstructions,
                            }}
                            onCancel={() => setReschedulingInterviewId(null)}
                            onUpdated={async () => {
                              setReschedulingInterviewId(null);
                              setNotice('Interview rescheduled and candidate notified.');
                              await refreshJobs();
                            }}
                          />
                        ) : null}
                      </View>
                    )}
                  </View>
                ))}
              </Card>
            )}
            {applications.length === 0 ? (
              <EmptyState
                title="No applications yet"
                description="Applications submitted to your published jobs will appear here."
              />
            ) : (
              applications.map((app) => (
                <Card key={app._id} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <View style={styles.flex}>
                      <Text style={styles.title}>{app.candidateName}</Text>
                      <Text style={styles.meta}>
                        {app.jobId?.jobTitle || 'Job'} · {app.qualification} · {app.experience}
                      </Text>
                    </View>
                    <Badge
                      label={formatJobEnumLabel(app.applicationStatus)}
                      tone={getApplicationStatusTone(app.applicationStatus)}
                      size="sm"
                    />
                  </View>
                  {app.screeningAnswers && app.screeningAnswers.length > 0 && (
                    <View style={styles.answerBox}>
                      {app.screeningAnswers.map((qa, idx) => (
                        <Text key={idx} style={styles.meta}>
                          Q{idx + 1}: {qa.question} — {qa.answer}
                        </Text>
                      ))}
                    </View>
                  )}
                  <View style={styles.actionRow}>
                    <Button label="Shortlist" variant="outline" onPress={() => void handleAppStatus(app._id, 'SHORTLISTED')} />
                    <Button label="Select" variant="primary" onPress={() => void handleAppStatus(app._id, 'SELECTED')} />
                    <Button label="Reject" variant="danger" onPress={() => void handleAppStatus(app._id, 'REJECTED')} />
                    <Button
                      label={schedulingAppId === app._id ? 'Hide Interview' : 'Interview'}
                      variant="outline"
                      onPress={() =>
                        setSchedulingAppId(schedulingAppId === app._id ? null : app._id)
                      }
                    />
                    <Button
                      label={notesAppId === app._id ? 'Hide Notes' : 'Notes'}
                      variant="outline"
                      onPress={() => setNotesAppId(notesAppId === app._id ? null : app._id)}
                    />
                  </View>
                  {schedulingAppId === app._id && (
                    <InterviewScheduleForm
                      applicationId={app._id}
                      onCancel={() => setSchedulingAppId(null)}
                      onScheduled={async () => {
                        setSchedulingAppId(null);
                        setNotice('Interview scheduled and candidate notified.');
                        await refreshJobs();
                      }}
                    />
                  )}
                  {notesAppId === app._id && (
                    <ApplicantNotesBox
                      applicationId={app._id}
                      notes={app.internalNotes}
                      onNoteAdded={async () => {
                        setNotice('Internal note saved.');
                        await refreshJobs();
                      }}
                    />
                  )}
                </Card>
              ))
            )}
          </View>
        ) : (
          <View style={styles.gap}>
            <View style={styles.kpiRow}>
              <View style={styles.flex}>
                <KpiCard label="Total Jobs" value={String(analytics?.totalJobs ?? 0)} />
              </View>
              <View style={styles.flex}>
                <KpiCard label="Active Jobs" value={String(analytics?.activeJobs ?? 0)} />
              </View>
            </View>
            <View style={styles.kpiRow}>
              <View style={styles.flex}>
                <KpiCard label="Applications" value={String(analytics?.totalApplications ?? 0)} />
              </View>
              <View style={styles.flex}>
                <KpiCard label="Interviews" value={String(analytics?.interviewsScheduled ?? 0)} />
              </View>
            </View>
          </View>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm + 2,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.brand.cardBorder,
  },
  iconBtn: { padding: 4 },
  flex: { flex: 1, minWidth: 0 },
  headerTitle: { ...typography.h3, color: colors.navy.primary },
  headerSub: { ...typography.caption, color: colors.slate.muted },
  scroll: { padding: spacing.base, gap: spacing.sm, paddingBottom: spacing['3xl'] },
  tabRow: { flexDirection: 'row', gap: spacing.xs },
  tabPill: {
    flex: 1,
    paddingVertical: spacing.xs + 2,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.slate.border,
    backgroundColor: colors.canvas.cool,
    alignItems: 'center',
  },
  tabPillActive: { backgroundColor: colors.navy.primary, borderColor: colors.navy.primary },
  tabText: { fontSize: 11, fontFamily: 'Inter_700Bold', color: colors.slate.body },
  tabTextActive: { color: colors.white },
  noticeCard: {
    borderColor: colors.brand.cyanDark,
    backgroundColor: colors.white,
    borderRadius: radii.md,
  },
  noticeText: { ...typography.caption, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
  card: {
    gap: spacing.xs,
    borderColor: colors.brand.cardBorder,
    backgroundColor: colors.white,
    borderRadius: radii.xl,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  title: { ...typography.bodyMedium, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
  meta: { ...typography.caption, color: colors.slate.muted },
  errText: { ...typography.caption, fontFamily: 'Inter_700Bold', color: colors.semantic.error },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginTop: 4 },
  screeningSection: { gap: spacing.xs, marginVertical: spacing.xs },
  sectionTitle: { ...typography.bodySmall, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
  addBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, padding: 4 },
  addBtnText: { ...typography.caption, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
  lockRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  qCard: {
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.slate.border,
  },
  answerBox: { gap: 2, padding: spacing.sm, borderRadius: radii.sm, backgroundColor: colors.canvas.cool },
  kpiRow: { flexDirection: 'row', gap: spacing.sm },
  gap: { gap: spacing.sm },
});
