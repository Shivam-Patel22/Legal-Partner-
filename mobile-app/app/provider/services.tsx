import React, { useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react-native';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { CustomTextInput } from '@/components/forms/Inputs';
import { PrimaryButton, SecondaryButton } from '@/components/common/Buttons';
import { ConfirmationDialog } from '@/components/common/Modals';
import {
  EmptyState,
  ErrorMessage,
  FeatureCard,
  LoadingIndicator,
} from '@/components/common/Feedback';
import { apiClient } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { colors, radii, spacing, typography } from '@/theme';
import type { LegalServiceItem } from '@/types';

export default function ProviderServicesScreen() {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [priceMin, setPriceMin] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<LegalServiceItem | null>(null);

  const query = useQuery({
    queryKey: ['provider-services'],
    queryFn: () => apiClient<LegalServiceItem[]>(ENDPOINTS.SERVICES_MY),
  });

  const services = Array.isArray(query.data?.data) ? query.data.data : [];

  const handleCreate = async () => {
    if (saving) return;
    setError(null);
    if (title.trim().length < 3) {
      setError('Service title must be at least 3 characters.');
      return;
    }
    setSaving(true);
    try {
      const res = await apiClient(ENDPOINTS.SERVICES, {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          shortDescription: shortDescription.trim() || undefined,
          priceMin: priceMin ? Number(priceMin) : undefined,
        }),
      });
      if (!res.success) {
        setError(res.error?.message || 'Unable to create service.');
        return;
      }
      setTitle('');
      setShortDescription('');
      setPriceMin('');
      await queryClient.invalidateQueries({ queryKey: ['provider-services'] });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || saving) return;
    setSaving(true);
    try {
      await apiClient(ENDPOINTS.SERVICE_BY_ID(deleteTarget._id), { method: 'DELETE' });
      setDeleteTarget(null);
      await queryClient.invalidateQueries({ queryKey: ['provider-services'] });
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitVerification = async () => {
    setError(null);
    const res = await apiClient(ENDPOINTS.COMPANY_SUBMIT_VERIFICATION, { method: 'POST' });
    if (!res.success) setError(res.error?.message || 'Verification submission failed.');
  };

  return (
    <ScreenContainer scrollable keyboardAware edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Manage Firm Services" showBack />
      <View style={styles.body}>
        {error ? <ErrorMessage message={error} /> : null}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Add New Service Listing</Text>
          <CustomTextInput
            label="Service Title"
            value={title}
            onChangeText={setTitle}
            placeholder="Corporate Incorporation & Filings"
          />
          <CustomTextInput
            label="Summary"
            value={shortDescription}
            onChangeText={setShortDescription}
            placeholder="End-to-end entity formation..."
          />
          <CustomTextInput
            label="Starting Fee (Optional)"
            value={priceMin}
            onChangeText={setPriceMin}
            keyboardType="numeric"
            placeholder="500"
          />
          <PrimaryButton label="Publish Service" onPress={handleCreate} loading={saving} />
          <SecondaryButton
            label="Submit Firm for Verification"
            onPress={handleSubmitVerification}
            style={styles.verifyBtn}
          />
        </View>

        <Text style={styles.listHeading}>Your Services ({services.length})</Text>
        {query.isLoading ? (
          <LoadingIndicator label="Loading firm services..." />
        ) : services.length === 0 ? (
          <EmptyState
            title="No services listed yet"
            description="Publish your first legal service above."
          />
        ) : (
          <FlatList
            data={services}
            scrollEnabled={false}
            keyExtractor={(s) => s._id}
            renderItem={({ item }) => (
              <FeatureCard
                title={item.title}
                subtitle={item.shortDescription}
                meta={item.priceMin ? `From $${item.priceMin}` : 'Custom quote'}
                icon={<Trash2 size={18} color={colors.error} />}
                onPress={() => setDeleteTarget(item)}
              />
            )}
          />
        )}
      </View>

      <ConfirmationDialog
        visible={Boolean(deleteTarget)}
        title="Delete Service"
        message={`Remove "${deleteTarget?.title || ''}" from your firm's listings?`}
        confirmLabel="Delete"
        loading={saving}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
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
  verifyBtn: { marginTop: spacing.md },
  listHeading: { ...typography.h3, color: colors.text, marginBottom: spacing.md },
});
