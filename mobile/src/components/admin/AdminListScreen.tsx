import React from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, RefreshControl } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, ShieldCheck } from 'lucide-react-native';
import { Screen } from '../common/Screen';
import { Card } from '../common/Card';
import { Button } from '../common/Button';
import { Skeleton } from '../common/Skeleton';
import { ErrorPanel } from '../common/ErrorPanel';
import { useAuth } from '../../auth/authContext';
import { colors, radii, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';

const ADMIN_ALLOWED_ROLES = new Set(['SUPER_ADMIN', 'PLATFORM_ADMIN']);

export function AdminModuleShell({
  title,
  subtitle,
  isLoading,
  error,
  refreshing,
  onRefresh,
  children,
}: {
  title: string;
  subtitle?: string;
  isLoading?: boolean;
  error?: string | null;
  refreshing?: boolean;
  onRefresh?: () => void;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { user } = useAuth();
  const authorized = Boolean(user?.role && ADMIN_ALLOWED_ROLES.has(user.role));

  if (!authorized) {
    return (
      <Screen>
        <Card style={styles.deniedCard}>
          <ShieldCheck size={28} color={colors.semantic.error} />
          <Text style={styles.deniedTitle}>Administrator Access Required</Text>
          <Text style={styles.subtitle}>This module is restricted to platform administrators.</Text>
          <Button label="Go Back" variant="secondary" onPress={() => router.back()} />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          onRefresh ? (
            <RefreshControl refreshing={Boolean(refreshing)} onRefresh={onRefresh} tintColor={colors.brand.cyanDark} />
          ) : undefined
        }
      >
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} accessibilityLabel="Go back">
            <ArrowLeft size={20} color={colors.slate.dark} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{title}</Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>
        </View>

        {isLoading ? (
          <View style={{ gap: spacing.sm }}>
            <Skeleton height={86} />
            <Skeleton height={86} />
          </View>
        ) : error ? (
          <ErrorPanel title={`Unable to load ${title.toLowerCase()}`} message={error} onRetry={onRefresh} />
        ) : (
          children
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.md, gap: spacing.sm, paddingBottom: spacing['2xl'] },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xs },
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
  deniedCard: { alignItems: 'center', gap: spacing.sm, padding: spacing.lg, margin: spacing.md },
  deniedTitle: { ...typography.h3, color: colors.slate.dark },
});
