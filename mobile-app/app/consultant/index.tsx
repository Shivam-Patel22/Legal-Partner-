import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { CustomTextInput } from '@/components/forms/Inputs';
import { PrimaryButton } from '@/components/common/Buttons';
import { ErrorMessage, LoadingIndicator } from '@/components/common/Feedback';
import { apiClient } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { colors, radii, spacing, typography } from '@/theme';

export default function ConsultantPortalScreen() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const statusQuery = useQuery({
    queryKey: ['consultant-access'],
    queryFn: () =>
      apiClient<{ approved?: boolean; status?: string }>(ENDPOINTS.CONSULTANTS_ME_ACCESS),
  });

  const handleRegister = async () => {
    if (saving) return;
    setError(null);
    if (fullName.trim().length < 2 || !email.includes('@')) {
      setError('Enter your full name and valid email address.');
      return;
    }
    setSaving(true);
    try {
      const res = await apiClient(ENDPOINTS.CONSULTANTS_REGISTER, {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          specialty: specialty.trim() || 'Legal Advisory',
        }),
      });
      if (!res.success) setError(res.error?.message || 'Registration failed.');
      else setSubmitted(true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer scrollable keyboardAware edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Consultant Portal" showBack />
      <View style={styles.body}>
        {statusQuery.isLoading ? (
          <LoadingIndicator label="Checking consultant status..." />
        ) : statusQuery.data?.success ? (
          <View style={styles.card}>
            <Text style={styles.title}>Application Status</Text>
            <Text style={styles.meta}>
              {statusQuery.data.data?.status ||
                (statusQuery.data.data?.approved ? 'APPROVED' : 'PENDING REVIEW')}
            </Text>
          </View>
        ) : null}

        {error ? <ErrorMessage message={error} /> : null}
        {submitted ? (
          <View style={styles.successBox}>
            <Text style={styles.successText}>
              Consultant application submitted for administrator review.
            </Text>
          </View>
        ) : (
          <View style={styles.card}>
            <Text style={styles.title}>Apply as a Legal Consultant</Text>
            <CustomTextInput label="Full Name" value={fullName} onChangeText={setFullName} />
            <CustomTextInput
              label="Email"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
            <CustomTextInput
              label="Specialty"
              value={specialty}
              onChangeText={setSpecialty}
              placeholder="Corporate / M&A / Compliance"
            />
            <PrimaryButton label="Submit Application" onPress={handleRegister} loading={saving} />
          </View>
        )}
      </View>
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
  title: { ...typography.h3, color: colors.text, marginBottom: spacing.md },
  meta: { ...typography.body, color: colors.accentDark },
  successBox: {
    backgroundColor: colors.successBg,
    borderRadius: radii.md,
    padding: spacing.lg,
  },
  successText: { ...typography.body, color: colors.success },
});
