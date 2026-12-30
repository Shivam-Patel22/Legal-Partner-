import React, { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import * as Updates from 'expo-updates';
import { queryClient } from '../src/api/queryClient';
import { AuthProvider } from '../src/auth/authContext';
import { NetworkBanner } from '../src/components/navigation/NetworkBanner';
import { NativePushProvider } from '../src/components/navigation/NativePushProvider';
import { LockOverlay } from '../src/components/common/LockOverlay';
import { View, StyleSheet, Platform, ActivityIndicator } from 'react-native';
import { colors } from '../src/theme/tokens';
import { fontAssets } from '../src/theme/fontAssets';

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(fontAssets);
  const [fontTimedOut, setFontTimedOut] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setFontTimedOut(true), 3000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    async function checkForOtaUpdates() {
      if (__DEV__ || Platform.OS === 'web') return;
      try {
        const update = await Updates.checkForUpdateAsync();
        if (update.isAvailable) {
          await Updates.fetchUpdateAsync();
          await Updates.reloadAsync();
        }
      } catch {
        // Silently continue if offline or update check fails
      }
    }
    checkForOtaUpdates();
  }, []);

  if (!fontsLoaded && !fontError && !fontTimedOut) {
    return (
      <View style={styles.loadingRoot}>
        <ActivityIndicator size="small" color={colors.editorial.accent} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <View style={styles.root}>
            <NativePushProvider />
            <NetworkBanner />
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: colors.canvas.background },
                animation: 'fade',
              }}
            >
              <Stack.Screen name="(public)" options={{ headerShown: false }} />
              <Stack.Screen name="(auth)" options={{ headerShown: false }} />
              <Stack.Screen name="(customer)" options={{ headerShown: false }} />
              <Stack.Screen name="(provider)" options={{ headerShown: false }} />
              <Stack.Screen name="(admin)" options={{ headerShown: false }} />
              <Stack.Screen name="(app)" options={{ headerShown: false }} />
            </Stack>
            <LockOverlay />
          </View>
        </AuthProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.canvas.background,
  },
  loadingRoot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.canvas.background,
  },
});
