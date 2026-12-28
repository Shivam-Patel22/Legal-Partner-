import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { CustomTextInput } from '@/components/forms/Inputs';
import { PrimaryButton } from '@/components/common/Buttons';
import { ErrorMessage, LoadingIndicator } from '@/components/common/Feedback';
import { apiClient } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { colors, radii, spacing, typography } from '@/theme';
import type { LegalServiceItem } from '@/types';

export default function ServiceDetailScreen() {
  const router = useRouter();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [bookingSuccess, setBookingSuccess] = useState(false);

  const query = useQuery({
    queryKey: ['service-detail', slug],
    enabled: Boolean(slug),
    queryFn: () => apiClient<LegalServiceItem>(ENDPOINTS.SERVICE_BY_SLUG(String(slug))),
  });

  const service = query.data?.data;

  const handleBook = async () => {
    if (!service || submitting) return;
    setBookingError(null);
    setSubmitting(true);
    try {
      const res = await apiClient(ENDPOINTS.BOOKINGS, {
        method: 'POST',
        body: JSON.stringify({
          serviceId: service._id,
          notes: notes.trim() || undefined,
        }),
      });
      if (!res.success) {
        setBookingError(res.error?.message || 'Unable to submit booking request.');
        return;
      }
      setBookingSuccess(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenContainer scrollable keyboardAware edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Service Details" showBack />
      {query.isLoading ? (
        <LoadingIndicator label="Loading service..." />
      ) : query.data && !query.data.success ? (
        <View style={styles.body}>
          <ErrorMessage
            message={query.data.error?.message || 'Service not found.'}
            onRetry={() => query.refetch()}
          />
        </View>
      ) : service ? (
        <View style={styles.body}>
          <Text style={styles.provider}>
            {(typeof service.companyId === 'object' && service.companyId?.name) ||
              service.company?.name ||
              'Verified Legal Provider'}
          </Text>
          <Text style={styles.title}>{service.title}</Text>
          <Text style={styles.desc}>{service.description || service.shortDescription}</Text>

          {service.price !== undefined || service.priceMin !== undefined ? (
            <View style={styles.metaCard}>
              <Text style={styles.metaLabel}>
                {service.pricingModel === 'FIXED' ? 'Fixed Fee' : 'Indicative Fee'}
              </Text>
              <Text style={styles.metaValue}>
                {service.currency || 'INR'}{' '}
                {service.price !== undefined
                  ? service.price
                  : `${service.priceMin}${service.priceMax ? ` – ${service.priceMax}` : '+'}`}
              </Text>
            </View>
          ) : null}

          {bookingError ? <ErrorMessage message={bookingError} /> : null}
          {bookingSuccess ? (
            <View style={styles.successBox}>
              <Text style={styles.successText}>
                Booking request submitted. You can track its status in the Activity tab.
              </Text>
              <PrimaryButton label="View Activity" onPress={() => router.replace('/(tabs)/activity')} />
            </View>
          ) : (
            <>
              <CustomTextInput
                label="Matter Notes / Requirements (Optional)"
                value={notes}
                onChangeText={setNotes}
                placeholder="Briefly describe your legal requirement..."
                multiline
              />
              <PrimaryButton
                label="Request Quotation / Book Service"
                onPress={handleBook}
                loading={submitting}
              />
            </>
          )}
        </View>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingTop: spacing.lg,
  },
  provider: {
    ...typography.caption,
    color: colors.accentDark,
    marginBottom: spacing.xs,
  },
  title: {
    ...typography.h1,
    color: colors.text,
    marginBottom: spacing.md,
  },
  desc: {
    ...typography.bodyLg,
    color: colors.textSecondary,
    marginBottom: spacing.xl,
  },
  metaCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: spacing.lg,
    marginBottom: spacing.xl,
  },
  metaLabel: {
    ...typography.caption,
    color: colors.textMuted,
  },
  metaValue: {
    ...typography.h2,
    color: colors.primary,
    marginTop: spacing.xs,
  },
  successBox: {
    backgroundColor: colors.successBg,
    borderRadius: radii.md,
    padding: spacing.lg,
    gap: spacing.md,
  },
  successText: {
    ...typography.body,
    color: colors.success,
  },
});
