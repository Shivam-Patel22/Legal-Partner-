import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { CustomTextInput } from '@/components/forms/Inputs';
import { PrimaryButton } from '@/components/common/Buttons';
import { ErrorMessage, LoadingIndicator } from '@/components/common/Feedback';
import { apiClient } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { colors, radii, spacing, typography } from '@/theme';
import type { JobItem } from '@/types';

export default function JobDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [coverNote, setCoverNote] = useState('');
  const [applying, setApplying] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);
  const [applied, setApplied] = useState(false);

  const query = useQuery({
    queryKey: ['job-detail', id],
    enabled: Boolean(id),
    queryFn: () => apiClient<JobItem>(ENDPOINTS.JOB_BY_ID(String(id))),
  });

  const job = query.data?.data;

  const handleApply = async () => {
    if (!job || applying) return;
    setApplyError(null);
    setApplying(true);
    try {
      const res = await apiClient(ENDPOINTS.JOB_APPLY(job._id), {
        method: 'POST',
        body: JSON.stringify({ coverNote: coverNote.trim() || undefined }),
      });
      if (!res.success) {
        setApplyError(res.error?.message || 'Unable to submit application.');
        return;
      }
      setApplied(true);
    } finally {
      setApplying(false);
    }
  };

  return (
    <ScreenContainer scrollable keyboardAware edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Role Details" showBack />
      {query.isLoading ? (
        <LoadingIndicator label="Loading opportunity..." />
      ) : query.data && !query.data.success ? (
        <View style={styles.body}>
          <ErrorMessage
            message={query.data.error?.message || 'Role not found.'}
            onRetry={() => query.refetch()}
          />
        </View>
      ) : job ? (
        <View style={styles.body}>
          <Text style={styles.company}>{job.company?.name || job.companyName || 'Legal Employer'}</Text>
          <Text style={styles.title}>{job.title}</Text>
          <Text style={styles.meta}>
            {[job.location, job.employmentType, job.practiceArea].filter(Boolean).join(' • ')}
          </Text>
          <Text style={styles.desc}>{job.description}</Text>

          {applyError ? <ErrorMessage message={applyError} /> : null}
          {applied ? (
            <View style={styles.successBox}>
              <Text style={styles.successText}>Application submitted successfully.</Text>
            </View>
          ) : (
            <>
              <CustomTextInput
                label="Cover Note (Optional)"
                value={coverNote}
                onChangeText={setCoverNote}
                placeholder="Highlight relevant experience..."
                multiline
              />
              <PrimaryButton label="Apply Now" onPress={handleApply} loading={applying} />
            </>
          )}
        </View>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingTop: spacing.lg,
  },
  company: {
    ...typography.caption,
    color: colors.accentDark,
    marginBottom: spacing.xs,
  },
  title: {
    ...typography.h1,
    color: colors.text,
  },
  meta: {
    ...typography.bodySm,
    color: colors.textMuted,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  desc: {
    ...typography.bodyLg,
    color: colors.textSecondary,
    marginBottom: spacing.xl,
  },
  successBox: {
    backgroundColor: colors.successBg,
    borderRadius: radii.md,
    padding: spacing.lg,
  },
  successText: {
    ...typography.body,
    color: colors.success,
  },
});
