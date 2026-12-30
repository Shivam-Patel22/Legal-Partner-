import React, { useState } from 'react';
import { Text, View, StyleSheet, Pressable, ScrollView, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, UserCheck } from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { Button } from '../../src/components/common/Button';
import { TextField } from '../../src/components/common/TextField';
import { EmptyState } from '../../src/components/common/EmptyState';
import { Skeleton } from '../../src/components/common/Skeleton';
import { useAuth } from '../../src/auth/authContext';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { extractAdminList } from '../../src/utils/adminDataFormatters';
import { validateConsultantApplication } from '../../src/utils/secondaryFeaturesHelpers';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

interface PublicConsultant {
  _id: string;
  fullName?: string;
  name?: string;
  specialty?: string;
  experienceYears?: number;
}

export default function PublicConsultantsScreen() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const [showApply, setShowApply] = useState(false);
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [specialty, setSpecialty] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const listQ = useQuery({
    queryKey: ['public-consultants'],
    queryFn: () => apiClient(ENDPOINTS.CONSULTANTS_PUBLIC, { skipAuth: true }),
  });

  const accessQ = useQuery({
    queryKey: ['consultant-me-access', user?.id],
    enabled: Boolean(isAuthenticated && user?.id),
    queryFn: () => apiClient<{ approved?: boolean; status?: string }>(ENDPOINTS.CONSULTANTS_ME_ACCESS),
  });

  const consultants = extractAdminList<PublicConsultant>(listQ.data?.data);

  const handleApply = async () => {
    if (saving) return;
    const err = validateConsultantApplication({ fullName, email, specialty });
    if (err) {
      setError(err);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await apiClient(ENDPOINTS.CONSULTANTS_REGISTER, {
        method: 'POST',
        skipAuth: !isAuthenticated,
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim().toLowerCase(),
          specialty: specialty.trim() || 'Legal Advisory',
        }),
      });
      if (res.success) {
        setSubmitted(true);
        setShowApply(false);
      } else {
        setError(res.error?.message || 'Unable to submit consultant application.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={listQ.isRefetching}
            onRefresh={() => {
              void listQ.refetch();
              if (isAuthenticated) void accessQ.refetch();
            }}
            tintColor={colors.brand.cyanDark}
          />
        }
      >
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} accessibilityLabel="Go back">
            <ArrowLeft size={20} color={colors.slate.dark} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Legal Consultants</Text>
            <Text style={styles.subtitle}>Discover advisors or apply to join.</Text>
          </View>
        </View>

        {accessQ.data?.success && accessQ.data.data?.status ? (
          <Card style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.itemTitle}>Your Consultant Status</Text>
              <Badge label={accessQ.data.data.status} tone={accessQ.data.data.approved ? 'success' : 'warning'} size="sm" />
            </View>
          </Card>
        ) : null}

        {submitted ? (
          <Card style={styles.successCard}>
            <Text style={styles.successText}>
              Consultant application submitted for administrator review.
            </Text>
          </Card>
        ) : (
          <Button
            label={showApply ? 'Hide Application Form' : 'Apply as a Legal Consultant'}
            variant="secondary"
            onPress={() => setShowApply((v) => !v)}
          />
        )}

        {showApply ? (
          <Card style={styles.card}>
            <TextField label="Full Name *" value={fullName} onChangeText={setFullName} />
            <TextField label="Email *" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
            <TextField label="Specialty" value={specialty} onChangeText={setSpecialty} placeholder="Corporate / M&A / Compliance" />
            {error ? <Text style={styles.errText}>{error}</Text> : null}
            <Button label={saving ? 'Submitting...' : 'Submit Application'} onPress={handleApply} loading={saving} />
          </Card>
        ) : null}

        <Text style={styles.sectionTitle}>Verified Consultants ({consultants.length})</Text>
        {listQ.isLoading ? (
          <Skeleton height={120} />
        ) : consultants.length === 0 ? (
          <EmptyState title="No public consultants yet" description="Approved legal consultants will appear here." />
        ) : (
          consultants.map((c) => (
            <Card key={c._id} style={styles.card}>
              <View style={styles.rowGap}>
                <UserCheck size={16} color={colors.brand.cyanDark} />
                <Text style={styles.itemTitle}>{c.fullName || c.name || 'Consultant'}</Text>
              </View>
              <Text style={styles.meta}>
                {c.specialty || 'Legal Advisory'}
                {c.experienceYears ? ` · ${c.experienceYears} yrs exp` : ''}
              </Text>
            </Card>
          ))
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.md, gap: spacing.sm, paddingBottom: spacing['2xl'] },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.brand.cardBorder,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { ...typography.h2, color: colors.slate.dark },
  subtitle: { ...typography.caption, color: colors.slate.muted },
  sectionTitle: { ...typography.h3, color: colors.slate.dark, marginTop: spacing.xs },
  card: { gap: spacing.xs },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  itemTitle: { fontSize: 14, fontFamily: 'Inter_700Bold', color: colors.slate.dark },
  meta: { fontSize: 12, color: colors.slate.muted },
  errText: { fontSize: 12, color: colors.semantic.error, fontFamily: 'Inter_600SemiBold' },
  successCard: { backgroundColor: colors.semantic.successBg, borderColor: colors.semantic.successBorder },
  successText: { fontSize: 12, fontFamily: 'Inter_600SemiBold', color: colors.semantic.successText },
});
