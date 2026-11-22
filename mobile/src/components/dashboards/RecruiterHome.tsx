import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Briefcase, Users, Calendar, Award, UserPlus, ShieldAlert } from 'lucide-react-native';
import { KpiCard } from '../common/KpiCard';
import { Button } from '../common/Button';
import { colors, spacing } from '../../theme/tokens';
import { RoleDashboardData } from '../../api/types';
import { TaskList, CandidateList, ActivityList } from './DashboardComponents';

interface RecruiterHomeProps {
  data: RoleDashboardData;
  onToggleTask: (taskId: string, completed: boolean) => void;
}

export function RecruiterHome({ data, onToggleTask }: RecruiterHomeProps) {
  const router = useRouter();
  const overview = data.overview || {};
  const pipeline = data.pipeline || {};

  return (
    <View style={styles.container}>
      {/* KPI Grid */}
      <View style={styles.kpiGrid}>
        <KpiCard
          label="Active Mandates"
          value={overview.activeMandates ?? 6}
          helper="High priority"
          icon={<Briefcase size={20} color={colors.navy.primary} />}
          onPress={() => router.push('/(app)/mandates')}
        />
        <KpiCard
          label="Candidates"
          value={overview.assignedCandidates ?? 18}
          helper="Assigned pipeline"
          icon={<Users size={20} color={colors.navy.primary} />}
          onPress={() => router.push('/(app)/candidates')}
        />
        <KpiCard
          label="Interviews"
          value={overview.upcomingInterviews ?? 3}
          helper="This week"
          icon={<Calendar size={20} color={colors.accent.coral} />}
          onPress={() => router.push('/(app)/interviews')}
        />
        <KpiCard
          label="Placements"
          value={overview.completedPlacements ?? 5}
          helper="Verified 365d"
          icon={<Award size={20} color={colors.accent.amber} />}
        />
      </View>

      {/* Quick Actions */}
      <View style={styles.quickActions}>
        <Button
          label="Find Candidates"
          variant="primary"
          icon={<UserPlus size={16} color={colors.canvas.white} />}
          onPress={() => router.push('/(app)/candidates')}
          style={styles.actionButton}
        />
        <Button
          label="Conflict Check"
          variant="outline"
          icon={<ShieldAlert size={16} color={colors.navy.primary} />}
          onPress={() => router.push('/(app)/conflicts')}
          style={styles.actionButton}
        />
      </View>

      {/* Tasks Section */}
      {Boolean(data.tasks?.length) && (
        <TaskList
          title="Recruiter Priority Tasks"
          tasks={data.tasks || []}
          onToggleTask={onToggleTask}
        />
      )}

      {/* Newly Assigned Candidates */}
      {Boolean(pipeline.newlyAssigned?.candidates?.length) && (
        <CandidateList
          title="Newly Assigned (Discovery)"
          count={pipeline.newlyAssigned.count}
          candidates={pipeline.newlyAssigned.candidates}
          onSelectCandidate={(ref) => router.push(`/(app)/candidates/${ref}` as any)}
        />
      )}

      {/* Interview Stage */}
      {Boolean(pipeline.interviewStage?.candidates?.length) && (
        <CandidateList
          title="Active Interview Stage"
          count={pipeline.interviewStage.count}
          candidates={pipeline.interviewStage.candidates}
          onSelectCandidate={(ref) => router.push(`/(app)/candidates/${ref}` as any)}
        />
      )}

      {/* Recent Activity */}
      {Boolean(data.recentActivity?.length) && (
        <ActivityList activity={data.recentActivity || []} />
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
