import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { Screen } from '../../../src/components/common/Screen';
import { Card } from '../../../src/components/common/Card';
import { apiClient } from '../../../src/api/client';
import { ENDPOINTS } from '../../../src/api/endpoints';
import { colors, radii, spacing } from '../../../src/theme/tokens';
import { typography } from '../../../src/theme/typography';

export default function LegalPolicyScreen() {
  const router = useRouter();
  const { type } = useLocalSearchParams<{ type: string }>();
  const slug = type === 'terms' ? 'terms' : 'privacy';
  const defaultTitle = slug === 'terms' ? 'Terms of Use' : 'Privacy Policy';
  const [title, setTitle] = useState(defaultTitle);
  const [body, setBody] = useState(`View the current ${defaultTitle} for My Legal Service.`);

  useEffect(() => {
    apiClient<{ title?: string; body?: string; content?: string }>(ENDPOINTS.CMS_PAGE(slug)).then((res) => {
      if (res.success && res.data) {
        if (res.data.title) setTitle(res.data.title);
        if (res.data.body || res.data.content) setBody(res.data.body || res.data.content || body);
      }
    });
  }, [slug]);

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <ArrowLeft size={20} color={colors.navy.primary} />
        </Pressable>
        <Text style={styles.headerTitle}>{defaultTitle}</Text>
      </View>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Card style={styles.card}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.body}>{body}</Text>
        </Card>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.base, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.brand.cardBorder },
  iconBtn: { padding: 4 },
  headerTitle: { ...typography.h3, color: colors.navy.primary },
  scroll: { padding: spacing.base },
  card: { gap: spacing.sm, borderColor: colors.brand.cardBorder, backgroundColor: colors.brand.cardBg, borderRadius: radii.xl },
  title: { ...typography.h2, color: colors.navy.primary },
  body: { ...typography.bodySmall, color: colors.slate.body, lineHeight: 22 },
});
