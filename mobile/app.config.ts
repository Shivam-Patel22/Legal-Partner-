import { ExpoConfig, ConfigContext } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: 'My Legal Service',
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
      NSFaceIDUsageDescription: 'Authenticate to access confidential lateral partner search data.',
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    adaptiveIcon: {
      backgroundColor: '#14213D',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    package: 'com.legalpartner.app',
    predictiveBackGestureEnabled: false,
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
      'expo-local-authentication',
      {
        faceIDPermission: 'Allow Legal Partner to securely authenticate with Face ID.',
      },
    ],
    [
      'expo-build-properties',
      {
        android: {
          usesCleartextTraffic: true,
        },
      },
    ],
  ],
});
