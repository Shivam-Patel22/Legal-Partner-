import { Platform, TextStyle } from 'react-native';

/**
 * Official website font family: Inter (SIL OFL)
 * Matches client/app/layout.tsx (`next/font/google` Inter weights 400, 500, 600, 700, 800)
 * Loaded offline from mobile/assets/fonts/ via expo-font in app/_layout.tsx.
 *
 * Note: On Android, pairing a custom loaded fontFamily with a numeric fontWeight
 * can cause fallback to system fonts or faux-bold rendering, so each weight maps
 * directly to its exact Inter TTF face.
 */
export const fontFamilies = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semiBold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extraBold: 'Inter_800ExtraBold',
  mono: Platform.select({
    ios: 'Menlo',
    android: 'monospace',
    default: 'monospace',
  }) as string,
} as const;

export const typography = {
  // Editorial Headings (Inter matching client --font-lp-sans / --font-lp-serif)
  h1: {
    fontFamily: fontFamilies.bold,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.4,
    color: '#080808',
  } as TextStyle,
  h2: {
    fontFamily: fontFamilies.bold,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.25,
    color: '#080808',
  } as TextStyle,
  h3: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 18,
    lineHeight: 24,
    color: '#080808',
  } as TextStyle,

  // Body Text (Inter)
  bodyLarge: {
    fontFamily: fontFamilies.regular,
    fontSize: 16,
    lineHeight: 24,
    color: '#414141',
  } as TextStyle,
  bodyMedium: {
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    lineHeight: 21,
    color: '#414141',
  } as TextStyle,
  bodySmall: {
    fontFamily: fontFamilies.regular,
    fontSize: 12,
    lineHeight: 17,
    color: '#5C5A55',
  } as TextStyle,
  label: {
    fontFamily: fontFamilies.bold,
    fontSize: 14,
    lineHeight: 20,
    color: '#080808',
  } as TextStyle,
  caption: {
    fontFamily: fontFamilies.medium,
    fontSize: 11,
    lineHeight: 15,
    color: '#5C5A55',
  } as TextStyle,

  // Technical codes & badges
  mono: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.6,
    fontVariant: ['tabular-nums'],
  } as TextStyle,
  monoSm: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 12,
    lineHeight: 16,
    fontVariant: ['tabular-nums'],
  } as TextStyle,
  monoBadge: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  } as TextStyle,

  // Button text (matches .lp-btn-primary / .lp-btn-secondary)
  button: {
    fontFamily: fontFamilies.semiBold,
    fontSize: 14,
    lineHeight: 18,
    textAlign: 'center',
  } as TextStyle,
} as const;
