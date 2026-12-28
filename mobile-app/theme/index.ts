/**
 * Mobile Design System Tokens — "My Legal Team" & "Legal Partner"
 * Synthesized from client/styles/tokens.css (warm-cream editorial) and DESIGN.md (executive navy).
 */

export const colors = {
  background: '#F7F4EF',
  surface: '#EFEBE5',
  card: '#FFFFFF',
  surfaceTint: '#E4F0E8',
  primary: '#000A24',
  primaryContainer: '#14213D',
  onPrimary: '#FFFFFF',
  accent: '#438E91',
  accentDark: '#357679',
  accentSoft: 'rgba(67, 142, 145, 0.14)',
  text: '#131B2E',
  textSecondary: '#414141',
  textMuted: '#5C5A55',
  border: '#DCD8D1',
  borderStrong: '#C5C6CE',
  success: '#059669',
  successBg: '#ECFDF5',
  warning: '#D97706',
  warningBg: '#FFFBEB',
  error: '#BA1A1A',
  errorBg: '#FFDAD6',
  info: '#2563EB',
  infoBg: '#EFF6FF',
  white: '#FFFFFF',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radii = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  pill: 9999,
} as const;

export const typography = {
  display: { fontSize: 28, lineHeight: 36, fontWeight: '700' as const, letterSpacing: -0.4 },
  h1: { fontSize: 24, lineHeight: 32, fontWeight: '700' as const, letterSpacing: -0.3 },
  h2: { fontSize: 20, lineHeight: 26, fontWeight: '600' as const, letterSpacing: -0.2 },
  h3: { fontSize: 17, lineHeight: 22, fontWeight: '600' as const },
  bodyLg: { fontSize: 16, lineHeight: 24, fontWeight: '400' as const },
  body: { fontSize: 14, lineHeight: 20, fontWeight: '400' as const },
  bodySm: { fontSize: 13, lineHeight: 18, fontWeight: '400' as const },
  label: { fontSize: 13, lineHeight: 16, fontWeight: '600' as const },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '500' as const },
} as const;

export const shadows = {
  sm: {
    shadowColor: '#080808',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 1,
  },
  md: {
    shadowColor: '#080808',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
} as const;
