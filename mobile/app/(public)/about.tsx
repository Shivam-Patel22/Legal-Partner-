import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function AboutScreen() {
  const router = useRouter();
  const [title, setTitle] = useState('About My Legal Service');
  const [content, setContent] = useState(
    'My Legal Service connects businesses and individuals with verified law firms and legal service providers through transparent pricing, structured bookings, and secure communication.'
  );

  useEffect(() => {
    apiClient<{ title?: string; body?: string; summary?: string }>(ENDPOINTS.CMS_PAGE('about')).then((res) => {
      if (res.success && res.data) {
        if (res.data.title) setTitle(res.data.title);
        if (res.data.body || res.data.summary) setContent(res.data.body || res.data.summary || content);
      }
    });
  }, []);

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <ArrowLeft size={20} color={colors.navy.primary} />
        </Pressable>
        <Text style={styles.headerTitle}>About Us</Text>
      </View>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Card style={styles.card}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.body}>{content}</Text>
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
