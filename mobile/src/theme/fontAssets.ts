import { fontFamilies } from './typography';

/**
 * Bundled Inter TTF font assets (SIL OFL) loaded offline via expo-font in app/_layout.tsx.
 * Kept separate from typography.ts so Node/Vitest unit tests can import typography tokens
 * without attempting to parse binary .ttf files.
 */
export const fontAssets = {
  [fontFamilies.regular]: require('../../assets/fonts/Inter_400Regular.ttf'),
  [fontFamilies.medium]: require('../../assets/fonts/Inter_500Medium.ttf'),
  [fontFamilies.semiBold]: require('../../assets/fonts/Inter_600SemiBold.ttf'),
  [fontFamilies.bold]: require('../../assets/fonts/Inter_700Bold.ttf'),
  [fontFamilies.extraBold]: require('../../assets/fonts/Inter_800ExtraBold.ttf'),
} as const;
