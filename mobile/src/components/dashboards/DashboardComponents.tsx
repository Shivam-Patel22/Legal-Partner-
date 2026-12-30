import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { CheckSquare, Square, ChevronRight, ShieldCheck, Clock } from 'lucide-react-native';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { colors, spacing, radii } from '../../theme/tokens';
import { typography } from '../../theme/typography';
import { DashboardTask, PipelineCandidate } from '../../api/types';

interface TaskListProps {
  tasks: DashboardTask[];
  onToggleTask?: (taskId: string, completed: boolean) => void;
  title?: string;
}

export function TaskList({ tasks, onToggleTask, title = 'Pending Tasks' }: TaskListProps) {
  if (!tasks || tasks.length === 0) return null;

  return (
    <Card style={styles.sectionCard}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <Badge label={`${tasks.filter((t) => !t.completed).length} open`} variant="neutral" size="sm" />
      </View>

      <View style={styles.taskList}>
        {tasks.map((task) => (
          <Pressable
            key={task.id}
            style={[styles.taskItem, task.completed && styles.taskCompletedItem]}
            onPress={() => onToggleTask?.(task.id, !task.completed)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: task.completed }}
            accessibilityLabel={`${task.title}, priority ${task.priority}`}
          >
            <View style={styles.checkboxContainer}>
              {task.completed ? (
                <CheckSquare size={20} color={colors.accent.coral} />
              ) : (
                <Square size={20} color={colors.slate.muted} />
              )}
            </View>

            <View style={styles.taskTextCol}>
              <Text
                style={[styles.taskTitle, task.completed && styles.taskTitleCompleted]}
                numberOfLines={2}
              >
                {task.title}
              </Text>
              <View style={styles.taskMetaRow}>
                <Badge
                  label={task.priority}
                  variant={task.priority === 'HIGH' ? 'error' : task.priority === 'MEDIUM' ? 'warning' : 'neutral'}
                  size="sm"
                />
                <Text style={styles.taskDeadline}>{task.deadline}</Text>
                {task.relatedRef && (
                  <Text style={styles.taskRef}>{task.relatedRef}</Text>
                )}
              </View>
            </View>
          </Pressable>
        ))}
      </View>
    </Card>
  );
}

interface CandidateListProps {
  title: string;
  count: number;
  candidates: PipelineCandidate[];
  onSelectCandidate?: (ref: string) => void;
}

export function CandidateList({
  title,
  count,
  candidates,
  onSelectCandidate,
}: CandidateListProps) {
  if (!candidates || candidates.length === 0) return null;

  return (
    <Card style={styles.sectionCard}>
      <View style={styles.headerRow}>
        <View style={styles.titleWithShield}>
          <ShieldCheck size={18} color={colors.navy.primary} />
          <Text style={styles.sectionTitle}>{title}</Text>
        </View>
        <Badge label={`${count}`} variant="accent" size="sm" />
      </View>

      <View style={styles.candidateList}>
        {candidates.map((cand) => (
          <Pressable
            key={cand.id || cand.ref}
            style={({ pressed }) => [styles.candItem, pressed && styles.itemPressed]}
            onPress={() => onSelectCandidate?.(cand.ref)}
            accessibilityRole="button"
            accessibilityLabel={`Candidate ${cand.ref}, ${cand.practice}`}
          >
            <View style={styles.candLeft}>
              <View style={styles.candRefRow}>
                <Text style={styles.candRef}>{cand.ref}</Text>
                {cand.tier && <Badge label={cand.tier} variant="neutral" size="sm" />}
              </View>
              <Text style={styles.candPractice}>{cand.practice}</Text>
              <Text style={styles.candSeniority}>{cand.seniority}</Text>
            </View>

            <View style={styles.candRight}>
              {cand.daysInStage !== undefined && (
                <View style={styles.daysBadge}>
                  <Clock size={12} color={colors.slate.muted} />
                  <Text style={styles.daysText}>{cand.daysInStage}d in stage</Text>
                </View>
              )}
              {cand.placedFirm && (
                <Text style={styles.placedFirmText}>{cand.placedFirm}</Text>
              )}
              <ChevronRight size={18} color={colors.slate.muted} />
            </View>
          </Pressable>
        ))}
      </View>
    </Card>
  );
}

interface ActivityListProps {
  activity: Array<{
    id: string;
    type: string;
    title: string;
    timestamp: string;
    entityRef?: string;
    badge?: string;
  }>;
}

export function ActivityList({ activity }: ActivityListProps) {
  if (!activity || activity.length === 0) return null;

  return (
    <Card style={styles.sectionCard}>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>Recent Audit Activity</Text>
        <Badge label="Live" variant="success" size="sm" />
      </View>

      <View style={styles.activityList}>
        {activity.map((item) => (
          <View key={item.id} style={styles.activityItem}>
            <View style={styles.activityDot} />
            <View style={styles.activityContent}>
              <Text style={styles.activityTitle}>{item.title}</Text>
              <View style={styles.activityMetaRow}>
                <Text style={styles.activityTime}>{item.timestamp}</Text>
                {item.badge && <Badge label={item.badge} variant="neutral" size="sm" />}
              </View>
            </View>
          </View>
        ))}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  sectionCard: {
    marginBottom: spacing.base,
    padding: spacing.base,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate.border,
  },
  titleWithShield: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.navy.primary,
  },
  taskList: {
    gap: spacing.sm,
  },
  taskItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: spacing.sm,
    borderRadius: radii.sm,
    backgroundColor: colors.canvas.card,
    borderWidth: 1,
    borderColor: colors.slate.border,
    minHeight: 48,
  },
  taskCompletedItem: {
    opacity: 0.6,
    backgroundColor: colors.canvas.cool,
  },
  checkboxContainer: {
    marginRight: spacing.sm,
    marginTop: 2,
  },
  taskTextCol: {
    flex: 1,
  },
  taskTitle: {
    ...typography.bodyMedium,
    color: colors.navy.primary,
    marginBottom: spacing.xs,
  },
  taskTitleCompleted: {
    textDecorationLine: 'line-through',
    color: colors.slate.muted,
  },
  taskMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  taskDeadline: {
    ...typography.caption,
    color: colors.slate.muted,
  },
  taskRef: {
    ...typography.monoSm,
    color: colors.accent.amber,
  },
  candidateList: {
    gap: spacing.sm,
  },
  candItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.canvas.white,
    borderWidth: 1,
    borderColor: colors.slate.border,
    minHeight: 48,
  },
  itemPressed: {
    backgroundColor: colors.canvas.cool,
  },
  candLeft: {
    flex: 1,
    marginRight: spacing.sm,
  },
  candRefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  candRef: {
    ...typography.monoSm,
    fontFamily: 'Inter_700Bold',
    color: colors.navy.primary,
  },
  candPractice: {
    ...typography.bodySmall,
    fontFamily: 'Inter_600SemiBold',
    color: colors.navy.primary,
  },
  candSeniority: {
    ...typography.caption,
    color: colors.slate.muted,
  },
  candRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  daysBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.canvas.cool,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radii.sm,
  },
  daysText: {
    ...typography.caption,
    color: colors.slate.muted,
  },
  placedFirmText: {
    ...typography.caption,
    fontFamily: 'Inter_600SemiBold',
    color: colors.accent.coral,
  },
  activityList: {
    gap: spacing.md,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  activityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.accent.coral,
    marginTop: 6,
  },
  activityContent: {
    flex: 1,
  },
  activityTitle: {
    ...typography.bodySmall,
    color: colors.navy.primary,
    marginBottom: 2,
  },
  activityMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  activityTime: {
    ...typography.caption,
    color: colors.slate.muted,
  },
});
