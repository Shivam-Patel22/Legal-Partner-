import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Briefcase, Users, Calendar, CheckSquare, Search, ShieldCheck } from 'lucide-react-native';
import { KpiCard } from '../common/KpiCard';
import { Button } from '../common/Button';
import { colors, spacing } from '../../theme/tokens';
import { RoleDashboardData } from '../../api/types';
import { TaskList, CandidateList } from './DashboardComponents';

interface ConsultantHomeProps {
  data: RoleDashboardData;
  onToggleTask: (taskId: string, completed: boolean) => void;
}

export function ConsultantHome({ data, onToggleTask }: ConsultantHomeProps) {
  const router = useRouter();
  const overview = data.overview || {};
  const pipeline = data.pipeline || {};
  const tasks = data.dailyTasks || data.tasks || [];

  return (
    <View style={styles.container}>
      {/* KPI Grid */}
      <View style={styles.kpiGrid}>
        <KpiCard
          label="Active Mandates"
          value={overview.activeMandates ?? 5}
          helper="Direct delivery"
          icon={<Briefcase size={20} color={colors.navy.primary} />}
          onPress={() => router.push('/(app)/mandates')}
        />
        <KpiCard
          label="Pending Reviews"
          value={overview.pendingReviews ?? 4}
          helper="Candidate files"
          icon={<Users size={20} color={colors.accent.coral} />}
          onPress={() => router.push('/(app)/candidates')}
        />
        <KpiCard
          label="Interviews"
          value={overview.upcomingInterviews ?? 3}
          helper="This week"
          icon={<Calendar size={20} color={colors.accent.amber} />}
          onPress={() => router.push('/(app)/interviews')}
        />
        <KpiCard
          label="Daily Tasks"
          value={tasks.filter((t) => !t.completed).length}
          helper="Pending completion"
          icon={<CheckSquare size={20} color={colors.navy.primary} />}
        />
      </View>

      {/* Quick Actions */}
      <View style={styles.quickActions}>
        <Button
          label="Review Candidates"
          variant="primary"
          icon={<Search size={16} color={colors.canvas.white} />}
          onPress={() => router.push('/(app)/candidates')}
          style={styles.actionButton}
        />
        <Button
          label="SRA Conflict Clearance"
          variant="outline"
          icon={<ShieldCheck size={16} color={colors.navy.primary} />}
          onPress={() => router.push('/(app)/conflicts')}
          style={styles.actionButton}
        />
      </View>

      {/* Daily Tasks */}
      {tasks.length > 0 && (
        <TaskList
          title="Daily Execution Tasks"
          tasks={tasks}
          onToggleTask={onToggleTask}
        />
      )}

      {/* Discovery Pipeline Candidates */}
      {Boolean(pipeline.discovery?.candidates?.length) && (
        <CandidateList
          title="Discovery & Vetting Queue"
          count={pipeline.discovery.count}
          candidates={pipeline.discovery.candidates}
          onSelectCandidate={(ref) => router.push(`/(app)/candidates/${ref}` as any)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.base,
    paddingBottom: spacing['3xl'],
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.base,
    marginBottom: spacing.base,
  },
  quickActions: {
    flexDirection: 'row',
    gap: spacing.base,
    marginBottom: spacing.base,
  },
  actionButton: {
    flex: 1,
  },
});
