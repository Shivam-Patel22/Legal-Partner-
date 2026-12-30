import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, AlertCircle } from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { Button } from '../../src/components/common/Button';
import { TextField } from '../../src/components/common/TextField';
import { Skeleton } from '../../src/components/common/Skeleton';
import {
  CompanyLogoPicker,
  VerificationDocumentUploader,
  type UploadedVerificationDoc,
} from '../../src/components/upload/NativeCompanyMediaPicker';
import { isValidTenDigitPhone } from '../../src/utils/uploadHelpers';
import { useAuth } from '../../src/auth/authContext';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { CompanySummary } from '../../src/api/marketplaceTypes';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

type WizardStep = 1 | 2 | 3;

export default function ProviderCompanyEditScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [step, setStep] = useState<WizardStep>(1);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<string>('UNSUBMITTED');
  const [verificationNotes, setVerificationNotes] = useState<string>('');

  const [name, setName] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [entityType, setEntityType] = useState('Law Firm / LLP');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [headquarters, setHeadquarters] = useState('');
  const [locationsStr, setLocationsStr] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [introduction, setIntroduction] = useState('');
  const [description, setDescription] = useState('');
  const [practiceAreasStr, setPracticeAreasStr] = useState('');
  const [verificationDocs, setVerificationDocs] = useState<UploadedVerificationDoc[]>([]);

  const [saving, setSaving] = useState(false);
  const [submittingVerification, setSubmittingVerification] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    apiClient<CompanySummary | null>(ENDPOINTS.COMPANIES_ME)
      .then((res) => {
        if (!active) return;
        if (res.success && res.data) {
          const c = res.data as CompanySummary & { verificationNotes?: string };
          setStatus(c.verificationStatus || 'PENDING');
          setVerificationNotes(c.verificationNotes || '');
          setName(c.name || '');
          setLogoUrl(c.logoUrl || '');
          setEntityType(c.legalEntityType || 'Law Firm / LLP');
          setRegistrationNumber(c.registrationNumber || '');
          setHeadquarters(c.headquarters || '');
          setLocationsStr((c.locations || []).join(', '));
          setContactEmail(c.contactEmail || user?.email || '');
          setContactPhone(c.contactPhone || '');
          setWebsite(c.website || '');
          setIntroduction(c.introduction || '');
          setDescription(c.description || '');
          setPracticeAreasStr((c.practiceAreas || []).join(', '));
          if (Array.isArray(c.verificationDocuments)) {
            setVerificationDocs(
              c.verificationDocuments.map((d) => ({
                title: d.title || 'Registration / Bar Certificate',
                documentId: d.documentId,
                fileName: d.fileName,
              }))
            );
          }
        } else {
          setContactEmail(user?.email || '');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user?.email]);

  const completion = useMemo(() => {
    const checks = [
      { label: 'Company Name', done: name.trim().length >= 2 },
      { label: 'Legal Entity Type', done: entityType.trim().length > 0 },
      { label: 'Headquarters', done: headquarters.trim().length >= 2 },
      { label: 'Contact Email', done: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim()) },
      { label: 'Contact Phone', done: contactPhone.replace(/\D/g, '').length >= 10 },
      { label: 'Short Introduction', done: introduction.trim().length >= 10 },
      { label: 'Description', done: description.trim().length >= 20 },
      { label: 'Registration Number', done: registrationNumber.trim().length >= 2 },
    ];
    const doneCount = checks.filter((c) => c.done).length;
    return {
      percent: Math.round((doneCount / checks.length) * 100),
      missing: checks.filter((c) => !c.done).map((c) => c.label),
    };
  }, [name, entityType, headquarters, contactEmail, contactPhone, introduction, description, registrationNumber]);

  const validateStep = (target: WizardStep): boolean => {
    setFeedback(null);
    if (target === 1) {
      if (name.trim().length < 2) {
        setFeedback({ type: 'err', text: 'Company name is required (at least 2 characters).' });
        return false;
      }
      if (headquarters.trim().length < 2) {
        setFeedback({ type: 'err', text: 'Headquarters location is required.' });
        return false;
      }
      return true;
    }
    if (target === 2) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim())) {
        setFeedback({ type: 'err', text: 'Enter a valid business contact email.' });
        return false;
      }
      if (!isValidTenDigitPhone(contactPhone)) {
        setFeedback({ type: 'err', text: 'Please enter a valid 10-digit business phone number.' });
        return false;
      }
      return true;
    }
    return true;
  };

  const handleSave = async (): Promise<boolean> => {
    if (saving) return false;
    if (!validateStep(1) || !validateStep(2)) return false;

    setSaving(true);
    setFeedback(null);
    try {
      const res = await apiClient<CompanySummary>(ENDPOINTS.COMPANIES_ME, {
        method: 'PUT',
        body: JSON.stringify({
          name: name.trim(),
          logoUrl: logoUrl || '',
          legalEntityType: entityType.trim() || 'Law Firm / LLP',
          registrationNumber: registrationNumber.trim() || undefined,
          headquarters: headquarters.trim(),
          locations: locationsStr.split(',').map((s) => s.trim()).filter(Boolean),
          contactEmail: contactEmail.trim(),
          contactPhone: contactPhone.trim() || undefined,
          website: website.trim() || undefined,
          introduction: introduction.trim() || undefined,
          description: description.trim() || undefined,
          practiceAreas: practiceAreasStr.split(',').map((s) => s.trim()).filter(Boolean),
          verificationDocuments: verificationDocs.map((d) => ({
            title: d.title,
            documentId: d.documentId,
            fileName: d.fileName,
          })),
        }),
      });
      if (!res.success) {
        setFeedback({ type: 'err', text: res.error?.message || 'Unable to save company profile.' });
        return false;
      }
      if (res.data?.verificationStatus) setStatus(res.data.verificationStatus);
      await queryClient.invalidateQueries({ queryKey: ['provider-dashboard'] });
      setFeedback({ type: 'ok', text: 'Company profile saved.' });
      return true;
    } catch {
      setFeedback({ type: 'err', text: 'Unable to connect to server. Please try again.' });
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSubmitVerification = async () => {
    if (submittingVerification) return;
    const saved = await handleSave();
    if (!saved) return;

    setSubmittingVerification(true);
    setFeedback(null);
    try {
      const res = await apiClient(ENDPOINTS.COMPANY_SUBMIT_VERIFICATION, {
        method: 'POST',
        body: JSON.stringify({
          registrationNumber: registrationNumber.trim() || undefined,
          documents: verificationDocs.map((d) => ({
            title: d.title,
            documentId: d.documentId,
            fileName: d.fileName,
          })),
        }),
      });
      if (!res.success) {
        setFeedback({
          type: 'err',
          text: res.error?.message || 'Unable to submit for verification.',
        });
        return;
      }
      setStatus('PENDING');
      await queryClient.invalidateQueries({ queryKey: ['provider-dashboard'] });
      setFeedback({
        type: 'ok',
        text: 'Company profile submitted for administrator verification.',
      });
    } catch {
      setFeedback({ type: 'err', text: 'Unable to connect to server. Please try again.' });
    } finally {
      setSubmittingVerification(false);
    }
  };

  return (
    <Screen scrollable contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn} accessibilityRole="button">
          <ArrowLeft size={20} color={colors.navy.primary} />
        </Pressable>
        <Text style={styles.headerTitle}>Company Profile</Text>
        <Badge
          label={status}
          tone={status === 'VERIFIED' ? 'success' : status === 'REJECTED' ? 'alert' : 'warning'}
          size="sm"
        />
      </View>

      <View style={styles.body}>
        {loading ? (
          <View style={styles.loadingWrap}>
            <Skeleton height={72} />
            <Skeleton height={240} />
          </View>
        ) : (
          <>
            <Card style={styles.progressCard}>
              <View style={styles.rowBetween}>
                <Text style={styles.progressLabel}>Profile Completion</Text>
                <Text style={styles.progressValue}>{completion.percent}%</Text>
              </View>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${completion.percent}%` }]} />
              </View>
              {verificationNotes ? (
                <Text style={styles.noteText}>Admin note: {verificationNotes}</Text>
              ) : null}
            </Card>

            <View style={styles.stepRow}>
              {([
                { id: 1, label: '1. Basic Info' },
                { id: 2, label: '2. Contact & Bio' },
                { id: 3, label: '3. Review' },
              ] as const).map((s) => (
                <Pressable
                  key={s.id}
                  onPress={() => {
                    if (s.id > step && !validateStep(step)) return;
                    setStep(s.id);
                  }}
                  style={[styles.stepPill, step === s.id && styles.stepPillActive]}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: step === s.id }}
                >
                  <Text style={[styles.stepText, step === s.id && styles.stepTextActive]}>
                    {s.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Card style={styles.card}>
              {feedback && (
                <Text style={feedback.type === 'ok' ? styles.okText : styles.errText}>
                  {feedback.text}
                </Text>
              )}

              {step === 1 && (
                <>
                  <CompanyLogoPicker logoUrl={logoUrl} onChange={setLogoUrl} />
                  <TextField label="Firm / Company Name *" value={name} onChangeText={setName} />
                  <TextField label="Legal Entity Type" value={entityType} onChangeText={setEntityType} />
                  <TextField
                    label="Registration / Bar Number"
                    value={registrationNumber}
                    onChangeText={setRegistrationNumber}
                  />
                  <TextField label="Headquarters *" value={headquarters} onChangeText={setHeadquarters} />
                  <TextField
                    label="Office Locations (comma-separated)"
                    value={locationsStr}
                    onChangeText={setLocationsStr}
                    placeholder="e.g. Mumbai, Delhi, Bengaluru"
                  />
                  <Button
                    label="Next: Contact & Bio"
                    onPress={() => {
                      if (validateStep(1)) setStep(2);
                    }}
                  />
                </>
              )}

              {step === 2 && (
                <>
                  <TextField
                    label="Contact Email *"
                    value={contactEmail}
                    onChangeText={setContactEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                  />
                  <TextField
                    label="Contact Phone (min 10 digits)"
                    value={contactPhone}
                    onChangeText={setContactPhone}
                    keyboardType="phone-pad"
                  />
                  <TextField label="Website" value={website} onChangeText={setWebsite} autoCapitalize="none" />
                  <TextField
                    label="Practice Areas (comma-separated)"
                    value={practiceAreasStr}
                    onChangeText={setPracticeAreasStr}
                    placeholder="e.g. Corporate Law, Taxation, IPR"
                  />
                  <TextField
                    label="Short Introduction"
                    value={introduction}
                    onChangeText={setIntroduction}
                    multiline
                    numberOfLines={2}
                  />
                  <TextField
                    label="Detailed Description"
                    value={description}
                    onChangeText={setDescription}
                    multiline
                    numberOfLines={4}
                  />
                  <View style={styles.btnRow}>
                    <View style={styles.flex}>
                      <Button label="Previous" variant="outline" onPress={() => setStep(1)} />
                    </View>
                    <View style={styles.flex}>
                      <Button
                        label="Next: Review"
                        onPress={() => {
                          if (validateStep(2)) setStep(3);
                        }}
                      />
                    </View>
                  </View>
                </>
              )}

              {step === 3 && (
                <>
                  <Text style={styles.reviewHeading}>Review &amp; Submit</Text>
                  <Text style={styles.reviewLine}>Name: {name || '—'}</Text>
                  <Text style={styles.reviewLine}>Entity Type: {entityType || '—'}</Text>
                  <Text style={styles.reviewLine}>Headquarters: {headquarters || '—'}</Text>
                  <Text style={styles.reviewLine}>Email: {contactEmail || '—'}</Text>
                  <Text style={styles.reviewLine}>Phone: {contactPhone || '—'}</Text>
                  <Text style={styles.reviewLine}>Reg. No: {registrationNumber || '—'}</Text>

                  {completion.missing.length > 0 ? (
                    <View style={styles.missingBox}>
                      <View style={styles.rowGap}>
                        <AlertCircle size={15} color={colors.semantic.warning} />
                        <Text style={styles.missingTitle}>Recommended missing fields</Text>
                      </View>
                      <Text style={styles.missingText}>{completion.missing.join(', ')}</Text>
                    </View>
                  ) : (
                    <View style={styles.readyBox}>
                      <CheckCircle2 size={15} color={colors.semantic.success} />
                      <Text style={styles.okText}>All core profile fields are complete.</Text>
                    </View>
                  )}

                  <VerificationDocumentUploader
                    documents={verificationDocs}
                    onDocumentsChange={setVerificationDocs}
                  />

                  <Button
                    label="Save Company Profile"
                    variant="outline"
                    loading={saving}
                    disabled={saving || submittingVerification}
                    onPress={() => void handleSave()}
                  />
                  <Button
                    label="Submit for Verification"
                    variant="primary"
                    loading={submittingVerification}
                    disabled={saving || submittingVerification}
                    onPress={() => void handleSubmitVerification()}
                  />
                  <Button label="Previous" variant="secondary" onPress={() => setStep(2)} />
                </>
              )}
            </Card>
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, paddingBottom: spacing['3xl'] },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.base,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.brand.cardBorder,
  },
  iconBtn: { padding: 4 },
  headerTitle: { ...typography.h3, color: colors.navy.primary, flex: 1 },
  body: { padding: spacing.base, gap: spacing.sm },
  loadingWrap: { gap: spacing.sm },
  progressCard: {
    gap: spacing.xs,
    borderColor: colors.brand.cardBorder,
    backgroundColor: colors.white,
    borderRadius: radii.xl,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  progressLabel: { ...typography.bodySmall, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
  progressValue: { ...typography.bodySmall, fontFamily: 'Inter_700Bold', color: colors.brand.cyanDark },
  progressTrack: {
    height: 8,
    borderRadius: radii.full,
    backgroundColor: colors.canvas.cool,
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: colors.brand.cyanDark },
  noteText: { ...typography.caption, color: colors.slate.muted },
  stepRow: { flexDirection: 'row', gap: spacing.xs },
  stepPill: {
    flex: 1,
    paddingVertical: spacing.xs + 2,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.slate.border,
    backgroundColor: colors.canvas.cool,
    alignItems: 'center',
  },
  stepPillActive: {
    backgroundColor: colors.navy.primary,
    borderColor: colors.navy.primary,
  },
  stepText: { fontSize: 11, fontFamily: 'Inter_700Bold', color: colors.slate.body },
  stepTextActive: { color: colors.white },
  card: {
    gap: spacing.xs,
    borderColor: colors.brand.cardBorder,
    backgroundColor: colors.white,
    borderRadius: radii.xl,
  },
  btnRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  flex: { flex: 1 },
  reviewHeading: { ...typography.bodyMedium, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
  reviewLine: { ...typography.bodySmall, color: colors.slate.body },
  missingBox: {
    gap: 2,
    padding: spacing.sm,
    borderRadius: radii.sm,
    backgroundColor: colors.semantic.warningBg,
    borderWidth: 1,
    borderColor: colors.semantic.warningBorder,
  },
  missingTitle: { ...typography.caption, fontFamily: 'Inter_700Bold', color: colors.semantic.warning },
  missingText: { ...typography.caption, color: colors.semantic.warningText },
  readyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    padding: spacing.sm,
    borderRadius: radii.sm,
    backgroundColor: colors.semantic.successBg,
  },
  uploadNote: { ...typography.caption, color: colors.slate.muted, lineHeight: 16 },
  okText: { ...typography.caption, fontFamily: 'Inter_700Bold', color: colors.semantic.successText },
  errText: { ...typography.caption, fontFamily: 'Inter_700Bold', color: colors.semantic.error },
});
