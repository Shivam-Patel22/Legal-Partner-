import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, CheckCircle2 } from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Button } from '../../src/components/common/Button';
import { TextField } from '../../src/components/common/TextField';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function ContactScreen() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setError(null);
    if (!name.trim() || !email.trim() || message.trim().length < 10) {
      setError('Please complete all fields (message min 10 characters).');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiClient.post(ENDPOINTS.CMS_CONTACT, {
        name: name.trim(),
        email: email.trim(),
        message: message.trim(),
      });
      if (res.success) {
        setSent(true);
      } else {
        setError(res.error?.message || 'Unable to submit message.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen scrollable contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <ArrowLeft size={20} color={colors.navy.primary} />
        </Pressable>
        <Text style={styles.headerTitle}>Contact Us</Text>
      </View>
      <View style={styles.body}>
        <Card style={styles.card}>
          {sent ? (
            <View style={styles.success}>
              <CheckCircle2 size={28} color={colors.semantic.success} />
              <Text style={styles.title}>Message Sent</Text>
              <Text style={styles.sub}>Our team will respond shortly.</Text>
            </View>
          ) : (
            <>
              <Text style={styles.title}>Get in Touch</Text>
              <TextField label="Full Name" value={name} onChangeText={setName} placeholder="Your name" />
              <TextField label="Email Address" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="name@company.com" />
              <TextField label="Message" value={message} onChangeText={setMessage} multiline numberOfLines={4} placeholder="How can we help?" error={error} />
              <Button label="Send Message" onPress={handleSubmit} loading={submitting} />
            </>
          )}
        </Card>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.base, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.brand.cardBorder },
  iconBtn: { padding: 4 },
  headerTitle: { ...typography.h3, color: colors.navy.primary },
  body: { padding: spacing.base },
  card: { gap: spacing.sm, borderColor: colors.brand.cardBorder, backgroundColor: colors.white, borderRadius: radii.xl },
  title: { ...typography.h2, color: colors.navy.primary },
  sub: { ...typography.bodySmall, color: colors.slate.muted },
  success: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.lg },
});
