import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { AdminModuleMenuButton } from '@/components/admin/AdminModuleMenu';
import { CustomTextInput } from '@/components/forms/Inputs';
import { PrimaryButton } from '@/components/common/Buttons';
import { ErrorMessage, LoadingIndicator } from '@/components/common/Feedback';
import { apiClient } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { colors, radii, spacing, typography } from '@/theme';

export default function AdminSettingsScreen() {
  const queryClient = useQueryClient();
  const [supportEmail, setSupportEmail] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ['admin-settings'],
    queryFn: () => apiClient<Record<string, unknown>>(ENDPOINTS.ADMIN_SETTINGS),
  });

  const handleSave = async () => {
    if (saving || !supportEmail.trim()) return;
    setError(null);
    setNotice(null);
    setSaving(true);
    try {
      const res = await apiClient(ENDPOINTS.ADMIN_SETTINGS, {
        method: 'PUT',
        body: JSON.stringify({ supportEmail: supportEmail.trim() }),
      });
      if (!res.success) setError(res.error?.message || 'Failed to save settings.');
      else {
        setNotice('Platform settings updated.');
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

        {query.isLoading ? (
          <LoadingIndicator label="Loading settings..." />
        ) : query.data?.success && query.data.data ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Current Platform Configuration</Text>
            <Text style={styles.jsonText}>{JSON.stringify(query.data.data, null, 2).slice(0, 800)}</Text>
          </View>
        ) : null}

        <CustomTextInput
          label="Update Support Email"
          value={supportEmail}
          onChangeText={setSupportEmail}
          placeholder="support@mylegalteam.cv"
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <PrimaryButton label="Save Platform Settings" onPress={handleSave} loading={saving} />
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  notice: { ...typography.bodySm, color: colors.success, marginBottom: spacing.md },
  card: { backgroundColor: colors.card, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border, padding: spacing.lg, marginBottom: spacing.lg },
  sectionTitle: { ...typography.h3, color: colors.text, marginBottom: spacing.sm },
  jsonText: { ...typography.caption, color: colors.textSecondary },
});
