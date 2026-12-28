import React, { useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Circle } from 'lucide-react-native';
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

interface PracticeTask {
  _id: string;
  title: string;
  status: string;
  dueDate?: string;
}

export default function PracticeScreen() {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const tasksQuery = useQuery({
    queryKey: ['practice-tasks'],
    queryFn: () => apiClient<PracticeTask[]>(ENDPOINTS.PRACTICE_TASKS),
  });

  const tasks = Array.isArray(tasksQuery.data?.data) ? tasksQuery.data.data : [];

  const handleCreateTask = async () => {
    if (saving || !title.trim()) return;
    setError(null);
    setSaving(true);
    try {
      const res = await apiClient(ENDPOINTS.PRACTICE_TASKS, {
        method: 'POST',
        body: JSON.stringify({ title: title.trim() }),
      });
      if (!res.success) setError(res.error?.message || 'Unable to create task.');
      else {
        setTitle('');
        await queryClient.invalidateQueries({ queryKey: ['practice-tasks'] });
      }
    } finally {
      setSaving(false);
    }
  };

  const toggleTask = async (task: PracticeTask) => {
    const nextStatus = task.status === 'COMPLETED' ? 'TODO' : 'COMPLETED';
    await apiClient(ENDPOINTS.PRACTICE_TASK_BY_ID(task._id), {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    await queryClient.invalidateQueries({ queryKey: ['practice-tasks'] });
  };

  return (
    <ScreenContainer scrollable keyboardAware edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Practice Management" subtitle="Tasks & matter follow-ups" showBack />
      <View style={styles.body}>
        {error ? <ErrorMessage message={error} /> : null}
        <View style={styles.card}>
          <CustomTextInput
            label="New Matter Task"
            value={title}
            onChangeText={setTitle}
            placeholder="Review NDA redlines..."
          />
          <PrimaryButton label="Add Task" onPress={handleCreateTask} loading={saving} />
        </View>

        <Text style={styles.heading}>Tasks ({tasks.length})</Text>
        {tasksQuery.isLoading ? (
          <LoadingIndicator label="Loading tasks..." />
        ) : tasksQuery.data && !tasksQuery.data.success ? (
          <ErrorMessage
            message={tasksQuery.data.error?.message || 'Failed to load practice tasks.'}
            onRetry={() => tasksQuery.refetch()}
          />
        ) : tasks.length === 0 ? (
          <EmptyState title="No tasks yet" description="Add your first practice task above." />
        ) : (
          <FlatList
            data={tasks}
            scrollEnabled={false}
            keyExtractor={(t) => t._id}
            renderItem={({ item }) => {
              const done = item.status === 'COMPLETED';
              return (
                <FeatureCard
                  title={item.title}
                  meta={`Status: ${item.status}`}
                  icon={
                    done ? (
                      <CheckCircle2 size={20} color={colors.success} />
                    ) : (
                      <Circle size={20} color={colors.accent} />
                    )
                  }
                  onPress={() => toggleTask(item)}
                />
              );
            }}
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
  heading: { ...typography.h3, color: colors.text, marginBottom: spacing.md },
});
