import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { CustomTextInput } from '@/components/forms/Inputs';
import { PrimaryButton } from '@/components/common/Buttons';
import { ErrorMessage } from '@/components/common/Feedback';
import { apiClient } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { colors, radii, spacing, typography } from '@/theme';

export default function VerifyCertificateScreen() {
  const [certificateId, setCertificateId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ valid?: boolean; message?: string } | null>(null);

  const handleVerify = async () => {
    if (loading || !certificateId.trim()) return;
    setError(null);
    setResult(null);
    setLoading(true);
    try {
      const res = await apiClient<{ valid?: boolean; message?: string }>(
        ENDPOINTS.AUDIT_CERTIFICATE_VERIFY,
        {
          method: 'POST',
          skipAuth: true,
          body: JSON.stringify({ certificateId: certificateId.trim() }),
        }
      );
      if (!res.success) setError(res.error?.message || 'Verification failed.');
      else setResult(res.data || { valid: true, message: 'Certificate verified.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer scrollable keyboardAware edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Verify Audit Certificate" showBack />
      <View style={styles.body}>
        <Text style={styles.desc}>
          Enter an SRA / compliance audit certificate ID to verify cryptographic authenticity.
        </Text>
        {error ? <ErrorMessage message={error} /> : null}
        {result ? (
          <View style={styles.resultBox}>
            <Text style={styles.resultText}>
              {result.valid ? 'VALID CERTIFICATE' : 'UNVERIFIED'}
              {result.message ? ` — ${result.message}` : ''}
            </Text>
          </View>
        ) : null}
        <CustomTextInput
          label="Certificate ID"
          value={certificateId}
          onChangeText={setCertificateId}
          placeholder="CERT-..."
          autoCapitalize="none"
        />
        <PrimaryButton label="Verify Certificate" onPress={handleVerify} loading={loading} />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  body: { paddingTop: spacing.lg },
  desc: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.lg },
  resultBox: {
    backgroundColor: colors.successBg,
    borderRadius: radii.md,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  resultText: { ...typography.label, color: colors.success },
});
