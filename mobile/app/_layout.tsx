import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClientProvider } from '@tanstack/react-query';
import * as Updates from 'expo-updates';
import { queryClient } from '../src/api/queryClient';
import { AuthProvider } from '../src/auth/authContext';
import { NetworkBanner } from '../src/components/navigation/NetworkBanner';
import { NativePushProvider } from '../src/components/navigation/NativePushProvider';
import { LockOverlay } from '../src/components/common/LockOverlay';
import { View, StyleSheet, Platform } from 'react-native';
import { colors } from '../src/theme/tokens';

export default function RootLayout() {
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
});
