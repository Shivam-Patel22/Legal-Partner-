import React, { useState } from 'react';
import { Text, View, StyleSheet, Alert } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AdminModuleShell } from '../../src/components/admin/AdminListScreen';
import { Card } from '../../src/components/common/Card';
import { Button } from '../../src/components/common/Button';
import { TextField } from '../../src/components/common/TextField';
import { EmptyState } from '../../src/components/common/EmptyState';
import { useAuth } from '../../src/auth/authContext';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { extractAdminList } from '../../src/utils/adminDataFormatters';
import { canEditPlatformSettings, isSensitiveSettingKey } from '../../src/utils/adminParityValidators';
import { colors, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

interface SettingRow { _id?: string; key?: string; label?: string; value?: unknown; category?: string; }

export default function AdminPlatformSettingsScreen() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isSuperAdmin = canEditPlatformSettings(user?.role);

  const [editKey, setEditKey] = useState<string | null>(null);
  const [editVal, setEditVal] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const q = useQuery({ queryKey: ['admin-platform-settings'], queryFn: () => apiClient(ENDPOINTS.ADMIN_SETTINGS) });
  const settings = extractAdminList<SettingRow>(q.data?.data);

  const saveSetting = (s: SettingRow) => {
    if (!s.key || !isSuperAdmin) return;
    Alert.alert('Confirm Setting Update', `Update "${s.label || s.key}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Save',
        onPress: async () => {
          setSaving(true);
          setNotice(null);
          try {
            const res = await apiClient(ENDPOINTS.ADMIN_SETTINGS, {
              method: 'PUT',
              body: JSON.stringify({ key: s.key, value: editVal }),
            });
            if (res.success) {
              setEditKey(null);
              setNotice('Setting updated.');
              await queryClient.invalidateQueries({ queryKey: ['admin-platform-settings'] });
            } else {
              setNotice(res.error?.message || 'Unable to update setting.');
            }
          } finally { setSaving(false); }
        },
      },
    ]);
  };

  return (
    <AdminModuleShell
      title="Platform Settings"
      subtitle={isSuperAdmin ? 'SUPER_ADMIN editing enabled (secrets masked)' : 'Read-only (editing requires SUPER_ADMIN)'}
      isLoading={q.isLoading}
      error={q.data && !q.data.success ? q.data.error?.message : null}
      refreshing={q.isRefetching}
      onRefresh={() => void q.refetch()}
    >
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}
      {settings.length === 0 ? (
        <EmptyState title="No platform settings" description="Global configuration entries appear here." />
      ) : settings.map((s, idx) => {
        const sensitive = isSensitiveSettingKey(s.key || s.label);
        const canEdit = isSuperAdmin && Boolean(s.key) && !sensitive && typeof s.value !== 'object';
        return (
          <Card key={s._id || s.key || String(idx)} style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.title}>{s.label || s.key || 'Setting'}</Text>
              <Text style={styles.cat}>{s.category || 'GENERAL'}</Text>
            </View>
            <Text style={styles.meta}>
              Value: {sensitive ? '••••••••' : typeof s.value === 'object' ? 'Configured' : String(s.value ?? '—')}
            </Text>
            {canEdit ? (
              editKey === s.key ? (
                <View style={styles.form}>
                  <TextField label="New Value" value={editVal} onChangeText={setEditVal} />
                  <View style={styles.row}>
                    <Button label="Cancel" variant="outline" size="sm" onPress={() => setEditKey(null)} />
                    <Button label="Save" size="sm" loading={saving} onPress={() => saveSetting(s)} />
                  </View>
                </View>
              ) : (
                <Button label="Edit" variant="outline" size="sm" onPress={() => { setEditKey(s.key || null); setEditVal(String(s.value ?? '')); }} />
              )
            ) : null}
          </Card>
        );
      })}
    </AdminModuleShell>
  );
}

const styles = StyleSheet.create({
  notice: { ...typography.caption, color: colors.brand.cyanDark, fontFamily: 'Inter_600SemiBold' },
  card: { gap: spacing.xs },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6 },
  title: { flex: 1, fontSize: 13, fontFamily: 'Inter_700Bold', color: colors.slate.dark },
  cat: { fontSize: 10, fontFamily: 'Inter_700Bold', color: colors.brand.cyanDark },
  meta: { fontSize: 11, color: colors.slate.muted },
  form: { gap: spacing.xs, paddingTop: spacing.xs, borderTopWidth: 1, borderTopColor: colors.slate.border },
});
