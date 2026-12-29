import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../auth/authContext';
import {
  ANDROID_NOTIFICATION_CHANNELS,
  registerDevicePushToken,
  resolveNotificationRoute,
} from '../../utils/pushNotifications';

let lastRegisteredToken: string | null = null;
export function getLastRegisteredPushToken(): string | null {
  return lastRegisteredToken;
}
export function clearLastRegisteredPushToken(): void {
  lastRegisteredToken = null;
}

if (Platform.OS !== 'web') {
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
  } catch {
    // Gracefully ignore in unsupported runtimes
  }
}

export function NativePushProvider() {
  const { user, isAuthenticated, isLocked } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const handledResponseIds = useRef<Set<string>>(new Set());
  const requestedForUser = useRef<string | null>(null);

  // Register Android channels, request permission once, and register Expo push token
  useEffect(() => {
    if (Platform.OS === 'web' || !isAuthenticated || !user?.id) return;
    let active = true;

    async function setup() {
      try {
        if (Platform.OS === 'android') {
          await Promise.all(
            ANDROID_NOTIFICATION_CHANNELS.map((ch) =>
              Notifications.setNotificationChannelAsync(ch.id, {
                name: ch.name,
                importance:
                  ch.importance === 'high'
                    ? Notifications.AndroidImportance.HIGH
                    : Notifications.AndroidImportance.DEFAULT,
              }).catch(() => {})
            )
          );
        }

        const existing = await Notifications.getPermissionsAsync();
        let status = existing.status;
        if (status !== 'granted' && existing.canAskAgain && requestedForUser.current !== user!.id) {
          requestedForUser.current = user!.id;
          const req = await Notifications.requestPermissionsAsync();
          status = req.status;
        }
        if (!active || status !== 'granted') return;

        const projectId =
          Constants.expoConfig?.extra?.eas?.projectId ||
          (Constants as unknown as { easConfig?: { projectId?: string } }).easConfig?.projectId;
        if (!projectId) return;

        const tokenRes = await Notifications.getExpoPushTokenAsync({ projectId });
        if (!active || !tokenRes?.data) return;

        const reg = await registerDevicePushToken({
          token: tokenRes.data,
          platform: Platform.OS === 'ios' ? 'IOS' : 'ANDROID',
        });
        if (reg.ok && active) {
          lastRegisteredToken = tokenRes.data;
        }
      } catch {
        // Gracefully skip on simulators / Expo Go without remote push credentials
      }
    }

    void setup();
    return () => {
      active = false;
    };
  }, [isAuthenticated, user?.id]);

  // Foreground notification receipt & tap response listeners
  useEffect(() => {
    if (Platform.OS === 'web') return;

    const receivedSub = Notifications.addNotificationReceivedListener(() => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    });

    const handleResponse = (response: Notifications.NotificationResponse | null) => {
      if (!response) return;
      const id = response.notification?.request?.identifier;
      if (!id || handledResponseIds.current.has(id)) return;
      if (!isAuthenticated || isLocked || !user?.role) return;

      handledResponseIds.current.add(id);
      const data = response.notification?.request?.content?.data as { type?: string } | undefined;
      const dest = resolveNotificationRoute(data?.type, user.role);
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      router.push(dest as never);
    };

    const responseSub = Notifications.addNotificationResponseReceivedListener(handleResponse);

    void Notifications.getLastNotificationResponseAsync()
      .then(handleResponse)
      .catch(() => {});

    return () => {
      receivedSub.remove();
      responseSub.remove();
    };
  }, [isAuthenticated, isLocked, user?.role, router, queryClient]);

  return null;
}
