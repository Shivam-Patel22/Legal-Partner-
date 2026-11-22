import { Platform, TextStyle } from 'react-native';

const serifFont = Platform.select({
  ios: 'Newsreader-Regular',
  android: 'serif',
  default: 'serif',
});

const serifMedium = Platform.select({
  ios: 'Newsreader-Medium',
  android: 'serif',
  default: 'serif',
});

const sansFont = Platform.select({
  ios: 'System',
  android: 'sans-serif',
  default: 'sans-serif',
});

const monoFont = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'monospace',
});

export const typography = {
  // Serif Headings
  h1: {
    fontFamily: serifMedium,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '600',
    color: '#14213D',
  } as TextStyle,
  h2: {
    fontFamily: serifMedium,
    fontSize: 22,
    lineHeight: 28,
    fontWeight: '600',
    color: '#14213D',
  } as TextStyle,
  h3: {
    fontFamily: serifFont,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '600',
    color: '#14213D',
  } as TextStyle,

  // Sans Body Text
  bodyLarge: {
    fontFamily: sansFont,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '400',
    color: '#334155',
  } as TextStyle,
  bodyMedium: {
    fontFamily: sansFont,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400',
    color: '#334155',
  } as TextStyle,
  bodySmall: {
    fontFamily: sansFont,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400',
    color: '#64748B',
  } as TextStyle,
  caption: {
    fontFamily: sansFont,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '500',
    color: '#64748B',
  } as TextStyle,

  // Monospace technical codes & badges
  mono: {
    fontFamily: monoFont,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '600',
    letterSpacing: 0.5,
  } as TextStyle,
  monoSm: {
    fontFamily: monoFont,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
  } as TextStyle,
  monoBadge: {
    fontFamily: monoFont,
    fontSize: 10,
    lineHeight: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  } as TextStyle,

  // Button text
  button: {
    fontFamily: sansFont,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    textAlign: 'center',
  } as TextStyle,
} as const;
