import React, { useRef, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Briefcase, Scale, ShieldCheck } from 'lucide-react-native';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { PrimaryButton, SecondaryButton } from '@/components/common/Buttons';
import { useAuth } from '@/context/AuthContext';
import { colors, radii, shadows, spacing, typography } from '@/theme';

interface OnboardingSlide {
  id: string;
  badge: string;
  title: string;
  description: string;
  showLogo?: boolean;
  icon: 'scale' | 'briefcase' | 'shield';
}

const SLIDES: OnboardingSlide[] = [
  {
    id: 'welcome',
    badge: 'MY LEGAL TEAM',
    title: 'Your Trusted Legal Marketplace & Partner Network',
    description:
      'Discover verified law firms, compare transparent legal service listings, and manage confidential partner engagements from one mobile workspace.',
    showLogo: true,
    icon: 'scale',
  },
  {
    id: 'discover',
    badge: 'TRANSPARENT DISCOVERY',
    title: 'Request Quotations & Book Legal Services',
    description:
      'Explore incorporation, trademark, contract drafting, and compliance services. Track bookings, quotations, and invoices in real time.',
    icon: 'briefcase',
  },
  {
    id: 'governance',
    badge: 'CONFIDENTIAL GOVERNANCE',
    title: 'Staged NDA & Consent-Protected Workflows',
    description:
      'Built for strict legal confidentiality with encrypted sessions, consent-gated disclosures, and role-based access for clients, firms, and partners.',
    icon: 'shield',
  },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { completeOnboarding } = useAuth();
  const listRef = useRef<FlatList<OnboardingSlide>>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const handleFinish = async (target: '/(auth)/login' | '/(auth)/signup' = '/(auth)/login') => {
    await completeOnboarding();
    router.replace(target);
  };

  const goToIndex = (index: number) => {
    listRef.current?.scrollToIndex({ index, animated: true });
    setActiveIndex(index);
  };

  const isLast = activeIndex === SLIDES.length - 1;

  const renderIcon = (icon: OnboardingSlide['icon']) => {
    if (icon === 'scale') return <Scale size={44} color={colors.accent} />;
    if (icon === 'briefcase') return <Briefcase size={44} color={colors.accent} />;
    return <ShieldCheck size={44} color={colors.accent} />;
  };

  return (
    <ScreenContainer edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.topBar}>
        <View style={styles.stepPill}>
          <Text style={styles.stepText}>
            {activeIndex + 1} / {SLIDES.length}
          </Text>
        </View>
        {!isLast ? (
          <Pressable
            onPress={() => handleFinish('/(auth)/login')}
            accessibilityRole="button"
            accessibilityLabel="Skip onboarding"
            hitSlop={10}
            style={styles.skipButton}
          >
            <Text style={styles.skipText}>Skip</Text>
          </Pressable>
        ) : (
          <View style={styles.skipPlaceholder} />
        )}
      </View>

      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        onMomentumScrollEnd={(e) => {
          const next = Math.round(e.nativeEvent.contentOffset.x / Math.max(1, width));
          setActiveIndex(next);
        }}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width }]}>
            <View style={styles.illustrationCard}>
              {item.showLogo ? (
                <Image
                  source={require('@/assets/images/logo.png')}
                  style={styles.logo}
                  resizeMode="contain"
                  accessibilityLabel="My Legal Team logo"
                />
              ) : null}
              <View style={styles.iconCircle}>{renderIcon(item.icon)}</View>
            </View>

            <Text style={styles.badge}>{item.badge}</Text>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.description}>{item.description}</Text>
          </View>
        )}
      />

      <View style={styles.footer}>
        <View style={styles.dots} accessibilityLabel={`Slide ${activeIndex + 1} of ${SLIDES.length}`}>
          {SLIDES.map((s, idx) => (
            <View
              key={s.id}
              style={[styles.dot, idx === activeIndex && styles.dotActive]}
            />
          ))}
        </View>

        <View style={styles.ctaRow}>
          {activeIndex > 0 ? (
            <SecondaryButton
              label="Previous"
              onPress={() => goToIndex(activeIndex - 1)}
              style={styles.secondaryCta}
            />
          ) : null}
          <PrimaryButton
            label={isLast ? 'Get Started' : 'Next'}
            onPress={() => {
              if (isLast) {
                handleFinish('/(auth)/login');
              } else {
                goToIndex(activeIndex + 1);
              }
            }}
            style={styles.primaryCta}
          />
        </View>

        {isLast ? (
          <Pressable
            onPress={() => handleFinish('/(auth)/signup')}
            accessibilityRole="button"
            style={styles.createAccountLink}
          >
            <Text style={styles.createAccountText}>
              New here? <Text style={styles.createAccountHighlight}>Create an account</Text>
            </Text>
          </Pressable>
        ) : null}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
  },
  stepPill: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
  },
  stepText: {
    ...typography.caption,
    color: colors.textMuted,
  },
  skipButton: {
    minHeight: 44,
    minWidth: 44,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  skipPlaceholder: {
    minHeight: 44,
    minWidth: 44,
  },
  skipText: {
    ...typography.label,
    color: colors.accentDark,
  },
  slide: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    justifyContent: 'center',
    alignItems: 'center',
  },
  illustrationCard: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: colors.card,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xxl,
    ...shadows.md,
  },
  logo: {
    width: 180,
    height: 48,
    marginBottom: spacing.lg,
  },
  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.surfaceTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    ...typography.caption,
    color: colors.accentDark,
    letterSpacing: 1,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  title: {
    ...typography.display,
    color: colors.text,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  description: {
    ...typography.bodyLg,
    color: colors.textSecondary,
    textAlign: 'center',
    maxWidth: 340,
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
    paddingTop: spacing.md,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.borderStrong,
  },
  dotActive: {
    width: 24,
    backgroundColor: colors.primary,
  },
  ctaRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  secondaryCta: {
    flex: 1,
  },
  primaryCta: {
    flex: 2,
  },
  createAccountLink: {
    marginTop: spacing.md,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  createAccountText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  createAccountHighlight: {
    ...typography.label,
    color: colors.accentDark,
  },
});
