import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, Alert } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, MessageSquare, Plus, Trash2 } from 'lucide-react-native';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { TextField } from '../common/TextField';
import { EmptyState } from '../common/EmptyState';
import { Skeleton } from '../common/Skeleton';
import { useAuth } from '../../auth/authContext';
import { apiClient } from '../../api/client';
import { ENDPOINTS } from '../../api/endpoints';
import {
  PracticeAppointment,
  PracticeCalendarData,
  PracticeTask,
} from '../../api/marketplaceTypes';
import {
  formatShortDate,
  isTaskOverdue,
  validateAppointmentInput,
  validateTaskInput,
} from '../../utils/subscriptionHelpers';
import { colors, radii, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';

export function PracticeTasksPanel({
  canComment,
}: {
  canComment: boolean;
}) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'>('MEDIUM');
  const [dueDate, setDueDate] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [commentTaskId, setCommentTaskId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');

  const { data: tasks = [], isLoading } = useQuery<PracticeTask[]>({
    queryKey: ['practice-tasks', user?.id, statusFilter, search],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());
      const qs = params.toString() ? `?${params.toString()}` : '';
      const res = await apiClient<PracticeTask[]>(`${ENDPOINTS.PRACTICE_TASKS}${qs}`);
      return res.success && Array.isArray(res.data) ? res.data : [];
    },
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['practice-tasks', user?.id] });
    void queryClient.invalidateQueries({ queryKey: ['practice-calendar', user?.id] });
  };

  const handleCreate = async () => {
    if (saving) return;
    const err = validateTaskInput({ title, dueDate });
    if (err) {
      setNotice(err);
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      const res = await apiClient<PracticeTask>(ENDPOINTS.PRACTICE_TASKS, {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim() || undefined,
          priority,
          dueDate: dueDate.trim() || undefined,
        }),
      });
      if (res.success) {
        setTitle('');
        setDescription('');
        setDueDate('');
        setShowForm(false);
        setNotice('Task created.');
        invalidate();
      } else {
        setNotice(res.error?.message || 'Unable to create task.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggleComplete = async (task: PracticeTask) => {
    const nextStatus = task.status === 'COMPLETED' ? 'TODO' : 'COMPLETED';
    const res = await apiClient(ENDPOINTS.PRACTICE_TASK_BY_ID(task._id), {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.success) {
      invalidate();
    } else {
      setNotice(res.error?.message || 'Unable to update task.');
    }
  };

  const handleDelete = (task: PracticeTask) => {
    Alert.alert('Delete Task', `Delete "${task.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const res = await apiClient(ENDPOINTS.PRACTICE_TASK_BY_ID(task._id), {
            method: 'DELETE',
          });
          if (res.success) invalidate();
          else setNotice(res.error?.message || 'Unable to delete task.');
        },
      },
    ]);
  };

  const handleAddComment = async (taskId: string) => {
    if (!commentText.trim()) return;
    const res = await apiClient(ENDPOINTS.PRACTICE_TASK_COMMENTS(taskId), {
      method: 'POST',
      body: JSON.stringify({ body: commentText.trim() }),
    });
    if (res.success) {
      setCommentText('');
      setNotice('Internal comment added.');
      invalidate();
    } else {
      setNotice(res.error?.message || 'Unable to post comment.');
    }
  };

  return (
    <View style={{ gap: spacing.sm }}>
      <View style={styles.rowBetween}>
        <Text style={styles.sectionTitle}>Tasks & Deadlines</Text>
        <Button
          label={showForm ? 'Close' : 'Add Task'}
          variant="secondary"
          onPress={() => setShowForm((v) => !v)}
        />
      </View>

      {notice ? <Text style={styles.notice}>{notice}</Text> : null}

      {showForm ? (
        <Card style={styles.formCard}>
          <TextField label="Task Title *" value={title} onChangeText={setTitle} placeholder="e.g. File reply affidavit" />
          <TextField label="Description" value={description} onChangeText={setDescription} placeholder="Optional notes" multiline />
          <TextField label="Due Date (YYYY-MM-DD)" value={dueDate} onChangeText={setDueDate} placeholder="2026-12-31" />
          <View style={styles.chipRow}>
            {(['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const).map((p) => (
              <Pressable
                key={p}
                onPress={() => setPriority(p)}
                style={[styles.chip, priority === p && styles.chipActive]}
              >
                <Text style={[styles.chipText, priority === p && styles.chipTextActive]}>{p}</Text>
              </Pressable>
            ))}
          </View>
          <Button label={saving ? 'Saving...' : 'Create Task'} onPress={handleCreate} loading={saving} />
        </Card>
      ) : null}

      <TextField
        label="Search Tasks"
        value={search}
        onChangeText={setSearch}
        placeholder="Search by task title..."
      />

      <View style={styles.chipRow}>
        {(['', 'TODO', 'IN_PROGRESS', 'COMPLETED'] as const).map((s) => (
          <Pressable
            key={s || 'ALL'}
            onPress={() => setStatusFilter(s)}
            style={[styles.chip, statusFilter === s && styles.chipActive]}
          >
            <Text style={[styles.chipText, statusFilter === s && styles.chipTextActive]}>
              {s || 'ALL'}
            </Text>
          </Pressable>
        ))}
      </View>

      {isLoading ? (
        <Skeleton height={100} />
      ) : tasks.length === 0 ? (
        <EmptyState title="No tasks found" description="Create a task to track legal deadlines and deliverables." />
      ) : (
        tasks.map((task) => {
          const overdue = isTaskOverdue(task.dueDate, task.status);
          return (
            <Card key={task._id} style={styles.itemCard}>
              <View style={styles.rowBetween}>
                <Text style={styles.itemTitle} numberOfLines={2}>{task.title}</Text>
                <Badge
                  label={overdue ? 'OVERDUE' : task.status}
                  tone={
                    task.status === 'COMPLETED'
                      ? 'success'
                      : overdue
                        ? 'error'
                        : 'info'
                  }
                />
              </View>
              {task.description ? <Text style={styles.itemDesc}>{task.description}</Text> : null}
              <Text style={styles.metaText}>
                Priority: {task.priority} · Due: {formatShortDate(task.dueDate)}
              </Text>
              <View style={styles.actionRow}>
                <Pressable style={styles.iconBtn} onPress={() => handleToggleComplete(task)}>
                  <CheckCircle2 size={14} color={colors.semantic.success} />
                  <Text style={styles.iconBtnText}>
                    {task.status === 'COMPLETED' ? 'Reopen' : 'Complete'}
                  </Text>
                </Pressable>
                {canComment ? (
                  <Pressable
                    style={styles.iconBtn}
                    onPress={() => setCommentTaskId((cur) => (cur === task._id ? null : task._id))}
                  >
                    <MessageSquare size={14} color={colors.brand.cyanDark} />
                    <Text style={styles.iconBtnText}>
                      Comments ({task.comments?.length || 0})
                    </Text>
                  </Pressable>
                ) : null}
                <Pressable style={styles.iconBtn} onPress={() => handleDelete(task)}>
                  <Trash2 size={14} color={colors.semantic.error} />
                  <Text style={[styles.iconBtnText, { color: colors.semantic.error }]}>Delete</Text>
                </Pressable>
              </View>
              {canComment && commentTaskId === task._id ? (
                <View style={styles.commentBox}>
                  {(task.comments || []).map((c, idx) => (
                    <Text key={idx} style={styles.commentLine}>
                      {c.authorName || 'Member'}: {c.body}
                    </Text>
                  ))}
                  <TextField
                    label="Internal Comment"
                    value={commentText}
                    onChangeText={setCommentText}
                    placeholder="Private team note..."
                  />
                  <Button label="Post Comment" variant="secondary" onPress={() => handleAddComment(task._id)} />
                </View>
              ) : null}
            </Card>
          );
        })
      )}
    </View>
  );
}

export function PracticeAppointmentsPanel() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingApptId, setEditingApptId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [clientName, setClientName] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const { data: items = [], isLoading } = useQuery<PracticeAppointment[]>({
    queryKey: ['practice-appointments', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const res = await apiClient<PracticeAppointment[]>(ENDPOINTS.PRACTICE_APPOINTMENTS);
      return res.success && Array.isArray(res.data) ? res.data : [];
    },
  });

  const openEditAppt = (a: PracticeAppointment) => {
    setEditingApptId(a._id);
    setTitle(a.title || '');
    setClientName(a.clientName || '');
    setStartsAt(a.startsAt ? new Date(a.startsAt).toISOString().slice(0, 16) : '');
    setLocation(a.location || '');
    setNotes(a.notes || '');
    setNotice(null);
    setShowForm(true);
  };

  const handleCancelAppt = (a: PracticeAppointment) => {
    Alert.alert('Cancel Appointment', `Cancel "${a.title}"?`, [
      { text: 'Keep', style: 'cancel' },
      {
        text: 'Cancel Appointment',
        style: 'destructive',
        onPress: async () => {
          const res = await apiClient(ENDPOINTS.PRACTICE_APPOINTMENT_BY_ID(a._id), {
            method: 'PATCH',
            body: JSON.stringify({ status: 'CANCELLED' }),
          });
          if (res.success) {
            setNotice('Appointment cancelled.');
            void queryClient.invalidateQueries({ queryKey: ['practice-appointments', user?.id] });
            void queryClient.invalidateQueries({ queryKey: ['practice-calendar', user?.id] });
          } else {
            setNotice(res.error?.message || 'Unable to cancel appointment.');
          }
        },
      },
    ]);
  };

  const handleCreate = async () => {
    if (saving) return;
    const err = validateAppointmentInput({ title, startsAt });
    if (err) {
      setNotice(err);
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      const payload = {
        title: title.trim(),
        clientName: clientName.trim() || undefined,
        startsAt: new Date(startsAt.trim()).toISOString(),
        location: location.trim() || undefined,
        notes: notes.trim() || undefined,
      };
      const res = editingApptId
        ? await apiClient(ENDPOINTS.PRACTICE_APPOINTMENT_BY_ID(editingApptId), {
            method: 'PATCH',
            body: JSON.stringify(payload),
          })
        : await apiClient(ENDPOINTS.PRACTICE_APPOINTMENTS, {
            method: 'POST',
            body: JSON.stringify(payload),
          });
      if (res.success) {
        const wasEdit = Boolean(editingApptId);
        setEditingApptId(null);
        setTitle('');
        setClientName('');
        setStartsAt('');
        setLocation('');
        setNotes('');
        setShowForm(false);
        setNotice(wasEdit ? 'Appointment updated.' : 'Appointment scheduled.');
        void queryClient.invalidateQueries({ queryKey: ['practice-appointments', user?.id] });
        void queryClient.invalidateQueries({ queryKey: ['practice-calendar', user?.id] });
      } else {
        setNotice(res.error?.message || 'Unable to save appointment.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={{ gap: spacing.sm }}>
      <View style={styles.rowBetween}>
        <Text style={styles.sectionTitle}>Appointments</Text>
        <Button
          label={showForm ? 'Close' : 'Schedule'}
          variant="secondary"
          onPress={() => setShowForm((v) => !v)}
        />
      </View>

      {notice ? <Text style={styles.notice}>{notice}</Text> : null}

      {showForm ? (
        <Card style={styles.formCard}>
          <TextField label="Title *" value={title} onChangeText={setTitle} placeholder="Client consultation" />
          <TextField label="Client Name" value={clientName} onChangeText={setClientName} placeholder="Optional client name" />
          <TextField label="Start Date/Time *" value={startsAt} onChangeText={setStartsAt} placeholder="2026-12-30T10:30" />
          <TextField label="Location / Link" value={location} onChangeText={setLocation} placeholder="Office or video link" />
          <TextField label="Notes" value={notes} onChangeText={setNotes} placeholder="Agenda notes" multiline />
          <Button
            label={saving ? 'Saving...' : editingApptId ? 'Save Changes' : 'Create Appointment'}
            onPress={handleCreate}
            loading={saving}
          />
        </Card>
      ) : null}

      {isLoading ? (
        <Skeleton height={100} />
      ) : items.length === 0 ? (
        <EmptyState title="No appointments yet" description="Schedule your upcoming client consultations here." />
      ) : (
        items.map((a) => (
          <Card key={a._id} style={styles.itemCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.itemTitle}>{a.title}</Text>
              <Badge label={a.status} tone={a.status === 'COMPLETED' ? 'success' : a.status === 'CANCELLED' ? 'error' : 'info'} />
            </View>
            <Text style={styles.metaText}>
              {formatShortDate(a.startsAt)} {a.clientName ? `· ${a.clientName}` : ''}
            </Text>
            {a.location ? <Text style={styles.itemDesc}>{a.location}</Text> : null}
            {a.status === 'SCHEDULED' ? (
              <View style={{ flexDirection: 'row', gap: spacing.xs, marginTop: 4 }}>
                <Button label="Reschedule" variant="outline" size="sm" onPress={() => openEditAppt(a)} />
                <Button label="Cancel" variant="danger" size="sm" onPress={() => handleCancelAppt(a)} />
              </View>
            ) : null}
          </Card>
        ))
      )}
    </View>
  );
}

export function PracticeCalendarPanel() {
  const { user } = useAuth();
  const { data, isLoading } = useQuery<PracticeCalendarData>({
    queryKey: ['practice-calendar', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const res = await apiClient<PracticeCalendarData>(ENDPOINTS.PRACTICE_CALENDAR);
      if (res.success && res.data) {
        return {
          tasks: Array.isArray(res.data.tasks) ? res.data.tasks : [],
          appointments: Array.isArray(res.data.appointments) ? res.data.appointments : [],
        };
      }
      return { tasks: [], appointments: [] };
    },
  });

  if (isLoading) return <Skeleton height={120} />;
  const tasks = data?.tasks ?? [];
  const appointments = data?.appointments ?? [];

  return (
    <View style={{ gap: spacing.sm }}>
      <Text style={styles.sectionTitle}>Calendar Overview</Text>
      <Card style={styles.itemCard}>
        <Text style={styles.groupHeading}>Upcoming Appointments ({appointments.length})</Text>
        {appointments.length === 0 ? (
          <Text style={styles.metaText}>No scheduled appointments.</Text>
        ) : (
          appointments.map((a) => (
            <View key={a._id} style={styles.calRow}>
              <Plus size={12} color={colors.brand.cyanDark} />
              <Text style={styles.calText}>
                {formatShortDate(a.startsAt)} — {a.title} ({a.status})
              </Text>
            </View>
          ))
        )}
      </Card>
      <Card style={styles.itemCard}>
        <Text style={styles.groupHeading}>Task Deadlines ({tasks.length})</Text>
        {tasks.length === 0 ? (
          <Text style={styles.metaText}>No tasks with due dates.</Text>
        ) : (
          tasks.map((t) => (
            <View key={t._id} style={styles.calRow}>
              <CheckCircle2 size={12} color={isTaskOverdue(t.dueDate, t.status) ? colors.semantic.error : colors.semantic.success} />
              <Text style={styles.calText}>
                {formatShortDate(t.dueDate)} — {t.title} ({t.priority})
              </Text>
            </View>
          ))
        )}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  sectionTitle: { ...typography.h3, color: colors.slate.dark },
  groupHeading: { fontSize: 13, fontFamily: 'Inter_700Bold', color: colors.slate.dark, marginBottom: 4 },
  notice: { ...typography.caption, color: colors.brand.cyanDark, fontFamily: 'Inter_600SemiBold' },
  formCard: { gap: spacing.xs },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.brand.cardBorder,
    backgroundColor: colors.white,
  },
  chipActive: { backgroundColor: colors.brand.cyanDark, borderColor: colors.brand.cyanDark },
  chipText: { fontSize: 11, fontFamily: 'Inter_600SemiBold', color: colors.slate.muted },
  chipTextActive: { color: colors.white },
  itemCard: { gap: 4 },
  itemTitle: { flex: 1, fontSize: 14, fontFamily: 'Inter_700Bold', color: colors.slate.dark },
  itemDesc: { fontSize: 12, color: colors.slate.muted },
  metaText: { fontSize: 11, color: colors.slate.muted },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, marginTop: spacing.xs },
  iconBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  iconBtnText: { fontSize: 12, fontFamily: 'Inter_600SemiBold', color: colors.slate.dark },
  commentBox: {
    marginTop: spacing.xs,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.brand.cardBorder,
    gap: spacing.xs,
  },
  commentLine: { fontSize: 12, color: colors.slate.dark },
  calRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 2 },
  calText: { fontSize: 12, color: colors.slate.dark, flex: 1 },
});
