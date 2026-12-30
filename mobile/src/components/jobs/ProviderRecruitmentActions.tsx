import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { Button } from '../common/Button';
import { TextField } from '../common/TextField';
import { apiClient, getApiBaseUrl } from '../../api/client';
import { ENDPOINTS } from '../../api/endpoints';
import { secureAuthStorage } from '../../auth/secureStore';
import { validateInternalNote, validateInterviewInput } from '../../utils/jobsHelpers';
import { colors, radii, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';

export async function exportApplicantsCsv(): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const token = await secureAuthStorage.getToken();
    const res = await fetch(`${getApiBaseUrl()}${ENDPOINTS.JOB_EMPLOYER_APP_EXPORT}`, {
      method: 'GET',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });

    if (res.status === 403) {
      return {
        ok: false,
        error: 'CSV applicant export requires the Professional plan or higher.',
      };
    }
    if (!res.ok) {
      return { ok: false, error: `Unable to export CSV (HTTP ${res.status}).` };
    }

    const csvText = await res.text();
    const fileUri = `${FileSystem.cacheDirectory || ''}job-applications.csv`;
    await FileSystem.writeAsStringAsync(fileUri, csvText, {
      encoding: FileSystem.EncodingType.UTF8,
    });

    const canShare = await Sharing.isAvailableAsync();
    if (!canShare) {
      return { ok: false, error: 'Sharing is not available on this device.' };
    }
    await Sharing.shareAsync(fileUri, {
      mimeType: 'text/csv',
      dialogTitle: 'Export Job Applications CSV',
    });
    return { ok: true };
  } catch {
    return { ok: false, error: 'Unable to export CSV. Please check your connection and retry.' };
  }
}

export function InterviewScheduleForm({
  applicationId,
  onScheduled,
  onCancel,
}: {
  applicationId: string;
  onScheduled: () => Promise<void>;
  onCancel: () => void;
}) {
  const [interviewDate, setInterviewDate] = useState('');
  const [interviewTime, setInterviewTime] = useState('');
  const [interviewType, setInterviewType] = useState<'ONLINE' | 'OFFLINE'>('ONLINE');
  const [locationOrInstructions, setLocationOrInstructions] = useState('');
  const [internalNote, setInternalNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (saving) return;
    const check = validateInterviewInput({
      interviewDate,
      interviewTime,
      locationOrInstructions,
    });
    if (!check.ok) {
      setError(check.error);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const res = await apiClient(ENDPOINTS.JOB_EMPLOYER_INTERVIEWS, {
        method: 'POST',
        body: JSON.stringify({
          applicationId,
          interviewDate: interviewDate.trim(),
          interviewTime: interviewTime.trim(),
          interviewType,
          locationOrInstructions: locationOrInstructions.trim(),
          ...(internalNote.trim() ? { internalNote: internalNote.trim() } : {}),
        }),
      });
      if (!res.success) {
        setError(res.error?.message || 'Unable to schedule interview.');
        return;
      }
      await onScheduled();
    } catch {
      setError('Unable to connect to server. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.box}>
      <Text style={styles.title}>Schedule Interview</Text>
      {error ? <Text style={styles.errText}>{error}</Text> : null}
      <TextField
        label="Date (YYYY-MM-DD) *"
        value={interviewDate}
        onChangeText={setInterviewDate}
        placeholder="2027-01-15"
      />
      <TextField
        label="Time *"
        value={interviewTime}
        onChangeText={setInterviewTime}
        placeholder="11:00 AM"
      />
      <View style={styles.typeRow}>
        {(['ONLINE', 'OFFLINE'] as const).map((t) => (
          <Pressable
            key={t}
            onPress={() => setInterviewType(t)}
            style={[styles.typePill, interviewType === t && styles.typePillActive]}
            accessibilityRole="button"
          >
            <Text style={[styles.typeText, interviewType === t && styles.typeTextActive]}>{t}</Text>
          </Pressable>
        ))}
      </View>
      <TextField
        label={interviewType === 'ONLINE' ? 'Meeting Link / Instructions *' : 'Office Address / Instructions *'}
        value={locationOrInstructions}
        onChangeText={setLocationOrInstructions}
        multiline
        numberOfLines={2}
      />
      <TextField
        label="Internal Note (private, optional)"
        value={internalNote}
        onChangeText={setInternalNote}
      />
      <View style={styles.btnRow}>
        <View style={styles.flex}>
          <Button label="Cancel" variant="outline" onPress={onCancel} />
        </View>
        <View style={styles.flex}>
          <Button
            label="Confirm"
            variant="primary"
            loading={saving}
            disabled={saving}
            onPress={() => void handleSubmit()}
          />
        </View>
      </View>
    </View>
  );
}

export function InterviewRescheduleForm({
  interview,
  onUpdated,
  onCancel,
}: {
  interview: {
    _id: string;
    interviewDate: string;
    interviewTime: string;
    interviewType: 'ONLINE' | 'OFFLINE';
    locationOrInstructions: string;
    internalNote?: string;
  };
  onUpdated: () => Promise<void>;
  onCancel: () => void;
}) {
  const [interviewDate, setInterviewDate] = useState(interview.interviewDate || '');
  const [interviewTime, setInterviewTime] = useState(interview.interviewTime || '');
  const [interviewType, setInterviewType] = useState<'ONLINE' | 'OFFLINE'>(
    interview.interviewType === 'OFFLINE' ? 'OFFLINE' : 'ONLINE'
  );
  const [locationOrInstructions, setLocationOrInstructions] = useState(
    interview.locationOrInstructions || ''
  );
  const [internalNote, setInternalNote] = useState(interview.internalNote || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async () => {
    if (saving) return;
    const check = validateInterviewInput({
      interviewDate,
      interviewTime,
      locationOrInstructions,
    });
    if (!check.ok) {
      setError(check.error);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const res = await apiClient(ENDPOINTS.JOB_EMPLOYER_INTERVIEW_BY_ID(interview._id), {
        method: 'PATCH',
        body: JSON.stringify({
          interviewDate: interviewDate.trim(),
          interviewTime: interviewTime.trim(),
          interviewType,
          locationOrInstructions: locationOrInstructions.trim(),
          ...(internalNote.trim() ? { internalNote: internalNote.trim() } : {}),
        }),
      });
      if (!res.success) {
        setError(res.error?.message || 'Unable to reschedule interview.');
        return;
      }
      await onUpdated();
    } catch {
      setError('Unable to connect to server. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.box}>
      <Text style={styles.title}>Reschedule / Edit Interview</Text>
      {error ? <Text style={styles.errText}>{error}</Text> : null}
      <TextField
        label="Date (YYYY-MM-DD) *"
        value={interviewDate}
        onChangeText={setInterviewDate}
        placeholder="2027-01-20"
      />
      <TextField
        label="Time *"
        value={interviewTime}
        onChangeText={setInterviewTime}
        placeholder="03:00 PM"
      />
      <View style={styles.typeRow}>
        {(['ONLINE', 'OFFLINE'] as const).map((t) => (
          <Pressable
            key={t}
            onPress={() => setInterviewType(t)}
            style={[styles.typePill, interviewType === t && styles.typePillActive]}
            accessibilityRole="button"
          >
            <Text style={[styles.typeText, interviewType === t && styles.typeTextActive]}>{t}</Text>
          </Pressable>
        ))}
      </View>
      <TextField
        label={interviewType === 'ONLINE' ? 'Meeting Link / Instructions *' : 'Office Address / Instructions *'}
        value={locationOrInstructions}
        onChangeText={setLocationOrInstructions}
        multiline
        numberOfLines={2}
      />
      <TextField
        label="Internal Note (private, optional)"
        value={internalNote}
        onChangeText={setInternalNote}
      />
      <View style={styles.btnRow}>
        <View style={styles.flex}>
          <Button label="Cancel" variant="outline" onPress={onCancel} />
        </View>
        <View style={styles.flex}>
          <Button
            label="Save Changes"
            variant="primary"
            loading={saving}
            disabled={saving}
            onPress={() => void handleSave()}
          />
        </View>
      </View>
    </View>
  );
}

export function ApplicantNotesBox({
  applicationId,
  notes,
  onNoteAdded,
}: {
  applicationId: string;
  notes?: Array<{ authorName: string; body: string; createdAt: string }>;
  onNoteAdded: () => Promise<void>;
}) {
  const [body, setBody] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAdd = async () => {
    if (saving) return;
    const check = validateInternalNote(body);
    if (!check.ok) {
      setError(check.error);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const res = await apiClient(ENDPOINTS.JOB_EMPLOYER_APP_NOTES(applicationId), {
        method: 'POST',
        body: JSON.stringify({ body: check.text }),
      });
      if (!res.success) {
        setError(res.error?.message || 'Unable to save note.');
        return;
      }
      setBody('');
      await onNoteAdded();
    } catch {
      setError('Unable to connect to server.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.box}>
      <Text style={styles.title}>Internal Notes (Private)</Text>
      {Array.isArray(notes) && notes.length > 0 ? (
        notes.map((n, idx) => (
          <View key={idx} style={styles.noteItem}>
            <Text style={styles.noteMeta}>
              {n.authorName} · {new Date(n.createdAt).toLocaleDateString('en-IN')}
            </Text>
            <Text style={styles.noteBody}>{n.body}</Text>
          </View>
        ))
      ) : (
        <Text style={styles.noteMeta}>No internal notes yet.</Text>
      )}
      {error ? <Text style={styles.errText}>{error}</Text> : null}
      <TextField
        label="Add Internal Note"
        value={body}
        onChangeText={setBody}
        placeholder="Private reviewer comment..."
      />
      <Button
        label="Add Note"
        variant="outline"
        loading={saving}
        disabled={saving}
        onPress={() => void handleAdd()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.slate.border,
    backgroundColor: colors.canvas.cool,
    marginTop: spacing.xs,
  },
  title: { ...typography.caption, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
  typeRow: { flexDirection: 'row', gap: spacing.xs },
  typePill: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.slate.border,
    backgroundColor: colors.white,
    alignItems: 'center',
  },
  typePillActive: { backgroundColor: colors.navy.primary, borderColor: colors.navy.primary },
  typeText: { fontSize: 11, fontFamily: 'Inter_700Bold', color: colors.slate.body },
  typeTextActive: { color: colors.white },
  btnRow: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
  noteItem: {
    gap: 2,
    paddingVertical: 4,
    borderTopWidth: 1,
    borderTopColor: colors.slate.border,
  },
  noteMeta: { fontSize: 10, color: colors.slate.muted },
  noteBody: { ...typography.caption, color: colors.slate.body },
  errText: { ...typography.caption, fontFamily: 'Inter_700Bold', color: colors.semantic.error },
});
