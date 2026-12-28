import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { AdminModuleMenuButton } from '@/components/admin/AdminModuleMenu';
import { CustomTextInput } from '@/components/forms/Inputs';
import { PrimaryButton } from '@/components/common/Buttons';
import { ErrorMessage, LoadingIndicator } from '@/components/common/Feedback';
import { apiClient, extractList } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { colors, radii, spacing, typography } from '@/theme';

interface SettingItem {
  key: string;
  label?: string;
  value: unknown;
  category?: string;
}

export default function AdminSettingsScreen() {
  const queryClient = useQueryClient();
  const [settingKey, setSettingKey] = useState('');
  const [settingValue, setSettingValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ['admin-settings'],
    queryFn: () => apiClient<unknown>(ENDPOINTS.ADMIN_SETTINGS),
  });

  const settings = extractList<SettingItem>(query.data?.data);

  const handleSave = async () => {
    if (saving || !settingKey.trim()) {
      setError('Select or enter a setting key.');
      return;
    }
    setError(null);
    setNotice(null);
    setSaving(true);
    try {
      const res = await apiClient(ENDPOINTS.ADMIN_SETTINGS, {
        method: 'PUT',
        body: JSON.stringify({ key: settingKey.trim(), value: settingValue.trim() }),
      });
      if (!res.success) setError(res.error?.message || 'Failed to save setting.');
      else {
        setNotice(`Updated "${settingKey.trim()}".`);
        await queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer scrollable keyboardAware edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Admin Settings" showBack rightAction={<AdminModuleMenuButton />} />
      <ScrollView contentContainerStyle={styles.scroll}>
        {error ? <ErrorMessage message={error} /> : null}
        {notice ? <Text style={styles.notice}>{notice}</Text> : null}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Update System Setting</Text>
          <CustomTextInput
            label="Setting Key"
            value={settingKey}
            onChangeText={setSettingKey}
            placeholder="e.g. supportEmail"
            autoCapitalize="none"
          />
          <CustomTextInput
            label="Value"
            value={settingValue}
            onChangeText={setSettingValue}
            placeholder="Enter value..."
            autoCapitalize="none"
          />
          <PrimaryButton label="Save Setting" onPress={handleSave} loading={saving} />
        </View>

        <Text style={styles.sectionTitle}>Current Settings ({settings.length})</Text>
        {query.isLoading ? (
          <LoadingIndicator label="Loading settings..." />
        ) : query.data && !query.data.success ? (
          <ErrorMessage
            message={query.data.error?.message || 'Failed to load settings.'}
            onRetry={() => query.refetch()}
          />
        ) : (
          settings.map((s) => (
            <View key={s.key} style={styles.card}>
              <Text style={styles.keyTitle}>{s.label || s.key}</Text>
              <Text style={styles.meta}>
                {s.key} = {String(s.value)}
              </Text>
            </View>
          ))
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  notice: { ...typography.bodySm, color: colors.success, marginBottom: spacing.md },
  card: {
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  sectionTitle: { ...typography.h3, color: colors.text, marginBottom: spacing.sm },
  keyTitle: { ...typography.label, color: colors.text },
  meta: { ...typography.caption, color: colors.textSecondary, marginTop: 4 },
});
