import React, { useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Briefcase } from 'lucide-react-native';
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
import type { MandateItem } from '@/types';

export default function MandatesScreen() {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [practiceArea, setPracticeArea] = useState('');
  const [geography, setGeography] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ['placement-mandates'],
    queryFn: () => apiClient<MandateItem[]>(ENDPOINTS.MANDATES),
  });

  const mandates = Array.isArray(query.data?.data) ? query.data.data : [];

  const handleCreate = async () => {
    if (saving || title.trim().length < 3) {
      setError('Mandate title must be at least 3 characters.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const res = await apiClient(ENDPOINTS.MANDATES, {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          practiceArea: practiceArea.trim() || 'Corporate / M&A',
          geography: geography.trim() || 'London',
        }),
      });
      if (!res.success) setError(res.error?.message || 'Unable to create mandate.');
      else {
        setTitle('');
        setPracticeArea('');
        setGeography('');
        await queryClient.invalidateQueries({ queryKey: ['placement-mandates'] });
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer scrollable keyboardAware edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Lateral Mandates" showBack />
      <View style={styles.body}>
        {error ? <ErrorMessage message={error} /> : null}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Create Search Mandate</Text>
          <CustomTextInput
            label="Mandate Title"
            value={title}
            onChangeText={setTitle}
            placeholder="Senior Private Equity Partner"
          />
          <CustomTextInput
            label="Practice Area"
            value={practiceArea}
            onChangeText={setPracticeArea}
            placeholder="Private Equity"
          />
          <CustomTextInput
            label="Geography"
            value={geography}
            onChangeText={setGeography}
            placeholder="London / New York"
          />
          <PrimaryButton label="Create Mandate" onPress={handleCreate} loading={saving} />
        </View>

        <Text style={styles.heading}>Active Mandates ({mandates.length})</Text>
        {query.isLoading ? (
          <LoadingIndicator label="Loading mandates..." />
        ) : mandates.length === 0 ? (
          <EmptyState title="No mandates found" description="Create a search mandate above." />
        ) : (
          <FlatList
            data={mandates}
            scrollEnabled={false}
            keyExtractor={(m) => m._id}
            renderItem={({ item }) => (
              <FeatureCard
                title={item.title}
                subtitle={[item.practiceArea, item.geography].filter(Boolean).join(' • ')}
                meta={`Status: ${item.status}`}
                icon={<Briefcase size={20} color={colors.accent} />}
              />
            )}
          />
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
  heading: { ...typography.h3, color: colors.text, marginBottom: spacing.md },
});
