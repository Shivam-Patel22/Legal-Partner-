import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar } from 'lucide-react-native';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { CustomTextInput } from '@/components/forms/Inputs';
import { PrimaryButton } from '@/components/common/Buttons';
import {
  EmptyState,
  ErrorMessage,
  FeatureCard,
  LoadingIndicator,
} from '@/components/common/Feedback';
import { apiClient } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { colors, radii, spacing, typography } from '@/theme';

interface InterviewItem {
  _id: string;
  candidateRef?: string;
  stage?: string;
  status: string;
  scheduledAt?: string;
}

export default function InterviewsScreen() {
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ['placement-interviews'],
    queryFn: () => apiClient<InterviewItem[]>(ENDPOINTS.INTERVIEWS),
  });

  const interviews = Array.isArray(query.data?.data) ? query.data.data : [];

  const submitFeedback = async () => {
    if (!selectedId || !feedback.trim() || saving) return;
    setError(null);
    setSaving(true);
    try {
      const res = await apiClient(ENDPOINTS.INTERVIEW_FEEDBACK(selectedId), {
        method: 'POST',
        body: JSON.stringify({ notes: feedback.trim(), recommendation: 'PROCEED' }),
      });
      if (!res.success) setError(res.error?.message || 'Unable to submit feedback.');
      else {
        setFeedback('');
        setSelectedId(null);
        await queryClient.invalidateQueries({ queryKey: ['placement-interviews'] });
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer scrollable keyboardAware edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Lateral Interviews" showBack />
      <View style={styles.body}>
        {error ? <ErrorMessage message={error} /> : null}
        {selectedId ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Submit Interview Feedback</Text>
            <CustomTextInput
              label="Assessment Notes"
              value={feedback}
              onChangeText={setFeedback}
              placeholder="Summarize technical and cultural fit..."
              multiline
            />
            <PrimaryButton label="Submit Feedback" onPress={submitFeedback} loading={saving} />
          </View>
        ) : null}

        {query.isLoading ? (
          <LoadingIndicator label="Loading interviews..." />
        ) : query.data && !query.data.success ? (
          <ErrorMessage
            message={query.data.error?.message || 'Unable to load interviews.'}
            onRetry={() => query.refetch()}
          />
        ) : interviews.length === 0 ? (
          <EmptyState
            title="No interviews scheduled"
            description="Scheduled lateral interviews will appear here."
          />
        ) : (
          interviews.map((item) => (
            <FeatureCard
              key={item._id}
              title={item.candidateRef || `Interview #${item._id.slice(-6)}`}
              subtitle={item.stage || 'Committee Review'}
              meta={`Status: ${item.status} • Tap to add feedback`}
              icon={<Calendar size={20} color={colors.accent} />}
              onPress={() => setSelectedId(item._id)}
            />
          ))
        )}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  body: { paddingTop: spacing.lg },
  card: {
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.xl,
  },
  sectionTitle: { ...typography.h3, color: colors.text, marginBottom: spacing.md },
});
