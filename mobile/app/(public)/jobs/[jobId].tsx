import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Switch } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, Clock, MapPin } from 'lucide-react-native';
import { Screen } from '../../../src/components/common/Screen';
import { Card } from '../../../src/components/common/Card';
import { Badge } from '../../../src/components/common/Badge';
import { Button } from '../../../src/components/common/Button';
import { TextField } from '../../../src/components/common/TextField';
import { ErrorPanel } from '../../../src/components/common/ErrorPanel';
import { Skeleton } from '../../../src/components/common/Skeleton';
import { useAuth } from '../../../src/auth/authContext';
import { apiClient } from '../../../src/api/client';
import { ENDPOINTS } from '../../../src/api/endpoints';
import { PublicJob } from '../../../src/api/marketplaceTypes';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { formatFileSize, validateResumeFile } from '../../../src/utils/uploadHelpers';
import {
  formatJobEnumLabel,
  formatSalaryRange,
  normalizeScreeningQuestions,
} from '../../../src/utils/jobsHelpers';
import { colors, radii, spacing } from '../../../src/theme/tokens';
import { typography } from '../../../src/theme/typography';

export default function JobDetailsScreen() {
  const { jobId } = useLocalSearchParams<{ jobId: string }>();
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  const [candidateName, setCandidateName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [qualification, setQualification] = useState('');
  const [experience, setExperience] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [resumeUrl, setResumeUrl] = useState('');
  const [resumeDoc, setResumeDoc] = useState<{
    id: string;
    fileName: string;
    sizeBytes?: number;
  } | null>(null);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [resumeFeedback, setResumeFeedback] = useState<string | null>(null);
  const [coverLetter, setCoverLetter] = useState('');
  const [consent, setConsent] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const { data: job, isLoading, isError, error, refetch } = useQuery<PublicJob>({
    queryKey: ['public-job', jobId],
    enabled: Boolean(jobId),
    queryFn: async () => {
      const res = await apiClient<PublicJob>(ENDPOINTS.JOB_BY_ID(String(jobId)), {
        skipAuth: !isAuthenticated,
      });
      if (!res.success || !res.data) {
        throw new Error(res.error?.message || 'This job vacancy is no longer available.');
      }
      return res.data;
    },
  });

  const screeningQuestions = useMemo(
    () => normalizeScreeningQuestions(job?.screeningQuestions),
    [job?.screeningQuestions]
  );

  const handlePickResume = async () => {
    if (uploadingResume) return;
    if (!isAuthenticated) {
      router.push('/(auth)/login' as never);
      return;
    }
    setResumeFeedback(null);
    const picked = await DocumentPicker.getDocumentAsync({
      type: [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      ],
      copyToCacheDirectory: true,
    });
    if (picked.canceled || !picked.assets?.[0]) return;
    const asset = picked.assets[0];
    const check = validateResumeFile({
      name: asset.name,
      mimeType: asset.mimeType,
      size: asset.size,
    });
    if (!check.ok) {
      setResumeFeedback(check.error);
      return;
    }

    setUploadingResume(true);
    try {
      const contentBase64 = await FileSystem.readAsStringAsync(asset.uri, {
        encoding: FileSystem.EncodingType.Base64,
      });
      const res = await apiClient<{ _id: string; fileName: string; sizeBytes?: number }>(
        ENDPOINTS.DOCUMENTS,
        {
          method: 'POST',
          body: JSON.stringify({
            title: `Resume - ${asset.name}`.slice(0, 150),
            fileName: asset.name,
            mimeType: check.mimeType,
            contentBase64,
            visibility: 'JOB_RESUME',
          }),
        }
      );
      if (!res.success || !res.data?._id) {
        setResumeFeedback(res.error?.message || 'Unable to upload resume. Please retry.');
        return;
      }
      setResumeDoc({
        id: res.data._id,
        fileName: res.data.fileName,
        sizeBytes: res.data.sizeBytes ?? asset.size,
      });
      setResumeFeedback('Resume uploaded securely.');
    } catch {
      setResumeFeedback('Unable to read or upload selected resume. Please try again.');
    } finally {
      setUploadingResume(false);
    }
  };

  const handleApply = async () => {
    if (submitting || !job) return;
    if (!isAuthenticated) {
      router.push('/(auth)/login' as never);
      return;
    }

    setApplyError(null);
    if (!candidateName.trim() || !email.trim() || !phone.trim() || !location.trim() || !qualification.trim() || !experience.trim()) {
      setApplyError('Please fill in all required application fields.');
      return;
    }
    if (resumeUrl.trim() && !/^https?:\/\//i.test(resumeUrl.trim())) {
      setApplyError('Resume link must start with http:// or https://');
      return;
    }
    for (let i = 0; i < screeningQuestions.length; i++) {
      const q = screeningQuestions[i];
      if (q.required && !(answers[q.text] || '').trim()) {
        setApplyError(`Please answer required screening question ${i + 1}.`);
        return;
      }
    }
    if (!consent) {
      setApplyError('You must consent to sharing your application details with the employer.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiClient<{ referenceCode: string }>(ENDPOINTS.JOB_APPLY(job._id), {
        method: 'POST',
        body: JSON.stringify({
          candidateName: candidateName.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim(),
          location: location.trim(),
          qualification: qualification.trim(),
          experience: experience.trim(),
          skills: skillsText.split(',').map((s) => s.trim()).filter(Boolean),
          coverLetter: coverLetter.trim() || undefined,
          resumeUrl: resumeUrl.trim() || undefined,
          resumeDocumentId: resumeDoc?.id || undefined,
          consent: true,
          screeningAnswers: screeningQuestions
            .map((q) => ({ question: q.text, answer: (answers[q.text] || '').trim() }))
            .filter((entry) => entry.answer.length > 0),
        }),
      });
      if (!res.success || !res.data) {
        setApplyError(res.error?.message || 'Unable to submit application. Please try again.');
        return;
      }
      setSubmittedRef(res.data.referenceCode);
      await queryClient.invalidateQueries({ queryKey: ['my-job-applications'] });
    } catch {
      setApplyError('Unable to connect to server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const salary = job ? formatSalaryRange(job) : null;

  return (
    <Screen scrollable contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn} accessibilityRole="button">
          <ArrowLeft size={20} color={colors.navy.primary} />
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {job?.jobTitle || 'Job Details'}
        </Text>
      </View>

      <View style={styles.body}>
        {isLoading ? (
          <View style={styles.gap}>
            <Skeleton height={160} />
            <Skeleton height={240} />
          </View>
        ) : isError || !job ? (
          <ErrorPanel
            title="Job unavailable"
            message={error instanceof Error ? error.message : 'Unable to load job details.'}
            onRetry={() => void refetch()}
          />
        ) : (
          <>
            <Card style={styles.card}>
              <Text style={styles.title}>{job.jobTitle}</Text>
              <Text style={styles.company}>{job.companyName}</Text>
              <View style={styles.badgeRow}>
                <Badge label={formatJobEnumLabel(job.employmentType)} tone="success" size="sm" />
                <Badge label={formatJobEnumLabel(job.workMode)} tone="neutral" size="sm" />
                <Badge
                  label={`${job.experienceMin}${job.experienceMax ? `–${job.experienceMax}` : '+'} yrs`}
                  tone="neutral"
                  size="sm"
                />
              </View>
              <View style={styles.metaRow}>
                <MapPin size={14} color={colors.brand.cyanDark} />
                <Text style={styles.metaText}>{job.location}</Text>
              </View>
              {salary ? <Text style={styles.salary}>{salary}</Text> : null}
              {job.applicationDeadline ? (
                <View style={styles.metaRow}>
                  <Clock size={14} color={colors.slate.muted} />
                  <Text style={styles.metaText}>
                    Apply by {new Date(job.applicationDeadline).toLocaleDateString('en-IN')}
                  </Text>
                </View>
              ) : null}
            </Card>

            <Card style={styles.card}>
              <Text style={styles.sectionTitle}>Job Description</Text>
              <Text style={styles.bodyText}>{job.description}</Text>
              {job.responsibilities ? (
                <>
                  <Text style={styles.sectionTitle}>Responsibilities</Text>
                  <Text style={styles.bodyText}>{job.responsibilities}</Text>
                </>
              ) : null}
              {job.requirements ? (
                <>
                  <Text style={styles.sectionTitle}>Requirements</Text>
                  <Text style={styles.bodyText}>{job.requirements}</Text>
                </>
              ) : null}
              {job.requiredSkills && job.requiredSkills.length > 0 ? (
                <View style={styles.badgeRow}>
                  {job.requiredSkills.map((skill) => (
                    <Badge key={skill} label={skill} tone="neutral" size="sm" />
                  ))}
                </View>
              ) : null}
            </Card>

            {submittedRef ? (
              <Card style={styles.successCard}>
                <CheckCircle2 size={32} color={colors.semantic.success} />
                <Text style={styles.successTitle}>Application Submitted</Text>
                <Text style={styles.bodyText}>Reference Code: {submittedRef}</Text>
                <Button
                  label="View My Applications"
                  onPress={() => router.replace('/(customer)/applications' as never)}
                />
              </Card>
            ) : (
              <Card style={styles.card}>
                <Text style={styles.sectionTitle}>Apply for this Role</Text>
                {!isAuthenticated ? (
                  <Button
                    label="Sign In to Apply"
                    onPress={() => router.push('/(auth)/login' as never)}
                  />
                ) : (
                  <>
                    {applyError ? <Text style={styles.errText}>{applyError}</Text> : null}
                    <TextField label="Full Name *" value={candidateName} onChangeText={setCandidateName} />
                    <TextField
                      label="Email *"
                      value={email}
                      onChangeText={setEmail}
                      autoCapitalize="none"
                      keyboardType="email-address"
                    />
                    <TextField label="Phone *" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
                    <TextField label="Current Location *" value={location} onChangeText={setLocation} />
                    <TextField label="Qualification *" value={qualification} onChangeText={setQualification} />
                    <TextField label="Experience *" value={experience} onChangeText={setExperience} placeholder="e.g. 2 years" />
                    <TextField label="Skills (comma-separated)" value={skillsText} onChangeText={setSkillsText} />
                    <View style={{ gap: spacing.xs }}>
                      <Text style={styles.sectionTitle}>Upload Resume (PDF / DOC / DOCX, max 2 MB)</Text>
                      {resumeDoc ? (
                        <View style={{ gap: 4 }}>
                          <Text style={{ fontSize: 12, color: colors.navy.primary, fontFamily: 'Inter_600SemiBold' }}>
                            {resumeDoc.fileName}
                            {resumeDoc.sizeBytes ? ` (${formatFileSize(resumeDoc.sizeBytes)})` : ''}
                          </Text>
                          <View style={{ flexDirection: 'row', gap: spacing.xs }}>
                            <Button
                              label="Replace"
                              variant="outline"
                              size="sm"
                              loading={uploadingResume}
                              onPress={() => void handlePickResume()}
                            />
                            <Button
                              label="Remove"
                              variant="outline"
                              size="sm"
                              disabled={uploadingResume}
                              onPress={() => {
                                setResumeDoc(null);
                                setResumeFeedback(null);
                              }}
                            />
                          </View>
                        </View>
                      ) : (
                        <Button
                          label={uploadingResume ? 'Uploading Resume...' : 'Choose Resume File'}
                          variant="outline"
                          size="sm"
                          loading={uploadingResume}
                          onPress={() => void handlePickResume()}
                        />
                      )}
                      {resumeFeedback ? (
                        <Text style={{ fontSize: 11, color: colors.slate.muted }}>{resumeFeedback}</Text>
                      ) : null}
                    </View>
                    <TextField
                      label="Resume Link (https://..., optional)"
                      value={resumeUrl}
                      onChangeText={setResumeUrl}
                      autoCapitalize="none"
                    />
                    <TextField
                      label="Cover Letter (optional)"
                      value={coverLetter}
                      onChangeText={setCoverLetter}
                      multiline
                      numberOfLines={3}
                    />

                    {screeningQuestions.length > 0 ? (
                      <View style={styles.screeningBox}>
                        <Text style={styles.sectionTitle}>Screening Questions</Text>
                        {screeningQuestions.map((q, idx) => (
                          <TextField
                            key={`${q.text}-${idx}`}
                            label={`Q${idx + 1}. ${q.text}${q.required ? ' *' : ''}`}
                            value={answers[q.text] || ''}
                            onChangeText={(val) =>
                              setAnswers((prev) => ({ ...prev, [q.text]: val }))
                            }
                            multiline
                            numberOfLines={2}
                          />
                        ))}
                      </View>
                    ) : null}

                    <View style={styles.consentRow}>
                      <Switch value={consent} onValueChange={setConsent} />
                      <Text style={styles.consentText}>
                        I consent to sharing my application details with {job.companyName}.
                      </Text>
                    </View>

                    <Button
                      label="Submit Application"
                      loading={submitting}
                      disabled={submitting}
                      onPress={() => void handleApply()}
                    />
                  </>
                )}
              </Card>
            )}
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, paddingBottom: spacing['3xl'] },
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
  headerTitle: { ...typography.h3, color: colors.navy.primary, flex: 1 },
  body: { padding: spacing.base, gap: spacing.sm },
  gap: { gap: spacing.sm },
  card: {
    gap: spacing.xs,
    borderColor: colors.brand.cardBorder,
    backgroundColor: colors.white,
    borderRadius: radii.xl,
  },
  successCard: {
    alignItems: 'center',
    gap: spacing.sm,
    borderColor: colors.semantic.success,
    backgroundColor: colors.semantic.successBg,
    borderRadius: radii.xl,
  },
  successTitle: { ...typography.h3, color: colors.semantic.successText },
  title: { ...typography.h2, color: colors.navy.primary },
  company: { ...typography.bodyMedium, color: colors.slate.muted },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, marginVertical: 4 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { ...typography.bodySmall, color: colors.slate.body },
  salary: { ...typography.bodyMedium, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
  sectionTitle: { ...typography.bodyMedium, fontFamily: 'Inter_700Bold', color: colors.navy.primary, marginTop: 4 },
  bodyText: { ...typography.bodySmall, color: colors.slate.body, lineHeight: 20 },
  screeningBox: { gap: spacing.xs, marginTop: spacing.xs },
  consentRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginVertical: spacing.xs },
  consentText: { ...typography.caption, color: colors.slate.body, flex: 1 },
  errText: { ...typography.caption, fontFamily: 'Inter_700Bold', color: colors.semantic.error },
});
