/**
 * Legal Partner Mobile Design System Tokens
 * Aligned with web theme (tailwind.config.ts, DESIGN.md)
 */

export const colors = {
  // My Legal Service Marketplace Brand Tokens
  brand: {
    cyan: '#00A5EC',
    cyanDark: '#008BDC',
    navy: '#0B2545',
    star: '#FBBC04',
    cardBorder: '#D5DCE4',
    cardBg: '#FAFBFD',
  },
  // Primary Navy & Dark Chrome
  navy: {
    primary: '#14213D',
    dark: '#000A24',
    surface: '#1E2D4A',
    border: '#233862',
  },
  // Coral Accent (CTAs, badge highlights, active tab indicator)
  coral: {
    primary: '#FF6B5B',
    hover: '#FA5846',
    subtle: 'rgba(255, 107, 91, 0.12)',
  },
  // Amber & Status Warning
  amber: {
    primary: '#F4A261',
    subtle: 'rgba(244, 162, 97, 0.15)',
  },
  // Accent convenience mapping
  accent: {
    coral: '#FF6B5B',
    amber: '#F4A261',
  },
  // Light Canvas & Card Surfaces
  canvas: {
    background: '#F8FAFC',
    cool: '#F1F5F9',
    card: '#FFFFFF',
    cream: '#FAF6F0',
    white: '#FFFFFF',
  },
  // Slate Neutral Hierarchy
  slate: {
    border: '#E2E8F0',
    line: '#CBD5E1',
    muted: '#64748B',
    body: '#334155',
    neutral: '#334155',
    dark: '#0F172A',
  },
  // Semantic Indicators
  semantic: {
    success: '#059669',
    successBg: '#ECFDF5',
    successBorder: '#BBF7D0',
    successText: '#166534',
    warning: '#D97706',
    warningBg: '#FFFBEB',
    warningBorder: '#FDE68A',
    warningText: '#92400E',
    error: '#DC2626',
    errorBg: '#FEF2F2',
    errorBorder: '#F87171',
    errorLightBorder: '#FED7D2',
    errorText: '#DC2626',
    info: '#2563EB',
    infoBg: '#EFF6FF',
  },
  // Feedback convenience alias
  feedback: {
    success: '#059669',
    warning: '#D97706',
    error: '#DC2626',
    info: '#2563EB',
  },
  // Common
  white: '#FFFFFF',
  black: '#000000',
  transparent: 'transparent',
} as const;

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  '2xl': 32,
  '3xl': 40,
  '4xl': 48,
} as const;

export const radii = {
  xs: 2,
  sm: 4,
  md: 6,
  lg: 8,
  xl: 12,
  '2xl': 16,
  full: 9999,
} as const;

export const shadows = {
  subtle: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  card: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  elevated: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
} as const;
