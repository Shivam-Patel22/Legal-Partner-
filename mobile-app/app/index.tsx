import React from 'react';
import { Redirect } from 'expo-router';
import { View, StyleSheet } from 'react-native';
import { useAuth } from '@/context/AuthContext';
import { LoadingIndicator } from '@/components/common/Feedback';
import { colors } from '@/theme';

export default function EntryGate() {
  const { isLoading, onboardingCompleted, isAuthenticated, user } = useAuth();

  if (isLoading) {
    return (
      <View style={styles.center}>
        <LoadingIndicator label="Restoring session..." />
      </View>
    );
  }

  if (!onboardingCompleted) {
    return <Redirect href="/onboarding" />;
  }

  if (isAuthenticated) {
    const isAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'PLATFORM_ADMIN';
    return <Redirect href={isAdmin ? ('/admin' as never) : '/(tabs)'} />;
  }

  return <Redirect href="/(auth)/login" />;
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
