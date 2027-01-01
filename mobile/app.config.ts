import { ExpoConfig, ConfigContext } from 'expo/config';

export function shouldAllowCleartextTraffic(
  env: Record<string, string | undefined> = process.env
): boolean {
  const profile = (env.EAS_BUILD_PROFILE || '').trim().toLowerCase();
  if (profile === 'production' || profile === 'preview') {
    return false;
  }
  return profile === 'development' || env.EXPO_PUBLIC_ALLOW_CLEARTEXT === 'true';
}

export default ({ config }: ConfigContext): ExpoConfig => {
  const allowCleartextTraffic = shouldAllowCleartextTraffic(process.env);

  return {
    ...config,
    name: 'My Legal Team',
    slug: 'legal-partner-mobile',
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/icon.png',
    scheme: 'legalpartner',
    userInterfaceStyle: 'light',
    runtimeVersion: {
      policy: 'appVersion',
    },
    updates: {
      url: 'https://u.expo.dev/e15e8c3d-6ef0-4e32-a985-75314c73ac5f',
      checkAutomatically: 'ON_LOAD',
      fallbackToCacheTimeout: 5000,
    },
    ios: {
      supportsTablet: true,
      bundleIdentifier: 'com.legalpartner.app',
      infoPlist: {
        NSFaceIDUsageDescription: 'Authenticate to protect confidential My Legal Team workspace data.',
        NSCameraUsageDescription: 'Capture documents or photos for verification and legal services.',
        NSPhotoLibraryUsageDescription: 'Select images to upload to your My Legal Team workspace.',
        ITSAppUsesNonExemptEncryption: false,
      },
    },
    android: {
      adaptiveIcon: {
        backgroundColor: '#FFFFFF',
        foregroundImage: './assets/android-icon-foreground.png',
        backgroundImage: './assets/android-icon-background.png',
        monochromeImage: './assets/android-icon-monochrome.png',
      },
      package: 'com.legalpartner.app',
      predictiveBackGestureEnabled: false,
      blockedPermissions: ['android.permission.RECORD_AUDIO'],
    },
    web: {
      favicon: './assets/favicon.png',
      bundler: 'metro',
    },
    plugins: [
      'expo-router',
      'expo-secure-store',
      'expo-font',
      'expo-sharing',
      [
        'expo-document-picker',
        {
          iCloudContainerEnvironment: 'Production',
        },
      ],
      [
        'expo-image-picker',
        {
          photosPermission: 'Allow My Legal Team to select images for your firm profile or bookings.',
          cameraPermission: 'Allow My Legal Team to take photos for verification documents.',
          microphonePermission: false,
        },
      ],
      [
        'expo-local-authentication',
        {
          faceIDPermission: 'Allow My Legal Team to securely authenticate with Face ID.',
        },
      ],
      [
        'expo-build-properties',
        {
          android: {
            usesCleartextTraffic: allowCleartextTraffic,
          },
        },
      ],
      [
        'expo-notifications',
        {
          color: '#14213D',
        },
      ],
    ],
    extra: {
      ...(config.extra ?? {}),
      apiUrl:
        (process.env.EAS_BUILD_PROFILE || '').trim().toLowerCase() === 'development'
          ? process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:5000/api/v1'
          : process.env.EXPO_PUBLIC_API_URL && !/^https?:\/\/(localhost|127\.0\.0\.1|10\.0\.2\.2)/i.test(process.env.EXPO_PUBLIC_API_URL)
            ? process.env.EXPO_PUBLIC_API_URL
            : 'https://api.mylegalteam.cv/api/v1',
    },
  };
};
