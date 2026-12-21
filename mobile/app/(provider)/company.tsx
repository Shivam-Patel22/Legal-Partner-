import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { Button } from '../../src/components/common/Button';
import { TextField } from '../../src/components/common/TextField';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { CompanySummary } from '../../src/api/marketplaceTypes';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function ProviderCompanyEditScreen() {
  const router = useRouter();
  const [status, setStatus] = useState<string>('PENDING');
  const [name, setName] = useState('');
  const [entityType, setEntityType] = useState('Law Firm / LLP');
  const [headquarters, setHeadquarters] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [introduction, setIntroduction] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    apiClient<CompanySummary | null>(ENDPOINTS.COMPANIES_ME).then((res) => {
      if (res.success && res.data) {
        const c = res.data;
        setStatus(c.verificationStatus || 'PENDING');
        setName(c.name || '');
        setEntityType(c.legalEntityType || 'Law Firm / LLP');
        setHeadquarters(c.headquarters || '');
        setContactEmail(c.contactEmail || '');
        setContactPhone(c.contactPhone || '');
        setWebsite(c.website || '');
        setIntroduction(c.introduction || '');
        setDescription(c.description || '');
      }
    });
  }, []);

  const handleSave = async () => {
    if (!name.trim() || !headquarters.trim() || !contactEmail.trim()) {
      setFeedback({ type: 'err', text: 'Company name, headquarters, and contact email are required.' });
      return;
    }
    setSaving(true);
    setFeedback(null);
    try {
      const res = await apiClient.put(ENDPOINTS.COMPANIES_ME, {
        name: name.trim(),
        legalEntityType: entityType.trim(),
        headquarters: headquarters.trim(),
        contactEmail: contactEmail.trim(),
        contactPhone: contactPhone.trim() || undefined,
        website: website.trim() || undefined,
        introduction: introduction.trim() || undefined,
        description: description.trim() || undefined,
      });
      if (res.success) {
        setFeedback({ type: 'ok', text: 'Company profile saved.' });
      } else {
        setFeedback({ type: 'err', text: res.error?.message || 'Unable to save profile.' });
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen scrollable contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <ArrowLeft size={20} color={colors.navy.primary} />
        </Pressable>
        <Text style={styles.headerTitle}>Company Profile</Text>
        <Badge label={status} tone={status === 'VERIFIED' ? 'success' : 'warning'} size="sm" />
      </View>

      <View style={styles.body}>
        <Card style={styles.card}>
          {feedback && (
            <Text style={feedback.type === 'ok' ? styles.okText : styles.errText}>
              {feedback.text}
            </Text>
          )}
          <TextField label="Firm / Company Name *" value={name} onChangeText={setName} />
          <TextField label="Legal Entity Type" value={entityType} onChangeText={setEntityType} />
          <TextField label="Headquarters *" value={headquarters} onChangeText={setHeadquarters} />
          <TextField label="Contact Email *" value={contactEmail} onChangeText={setContactEmail} autoCapitalize="none" keyboardType="email-address" />
          <TextField label="Contact Phone" value={contactPhone} onChangeText={setContactPhone} keyboardType="phone-pad" />
          <TextField label="Website" value={website} onChangeText={setWebsite} autoCapitalize="none" />
          <TextField label="Short Introduction" value={introduction} onChangeText={setIntroduction} multiline numberOfLines={2} />
          <TextField label="Detailed Description" value={description} onChangeText={setDescription} multiline numberOfLines={4} />
          <Button label="Save Company Profile" onPress={handleSave} loading={saving} />
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, paddingBottom: spacing['3xl'] },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.base, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.brand.cardBorder },
  iconBtn: { padding: 4 },
  headerTitle: { ...typography.h3, color: colors.navy.primary, flex: 1 },
  body: { padding: spacing.base },
  card: { gap: spacing.xs, borderColor: colors.brand.cardBorder, backgroundColor: colors.white, borderRadius: radii.xl },
  okText: { ...typography.caption, fontWeight: '700', color: colors.semantic.successText },
  errText: { ...typography.caption, fontWeight: '700', color: colors.semantic.error },
});
