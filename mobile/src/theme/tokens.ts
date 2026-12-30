/**
 * My Legal Team Mobile Design System Tokens
 * Synchronized with live website design system (client/styles/tokens.css)
 * Warm-cream editorial palette with muted teal accent and crisp ink buttons.
 */

export const colors = {
  // Exact website CSS-variable equivalents (client/styles/tokens.css)
  editorial: {
    background: '#F7F4EF',        // --lp-background
    surface: '#EFEBE5',           // --lp-surface
    card: '#FFFFFF',              // --lp-card
    modal: '#FFFFFF',             // --lp-modal
    inverse: '#080808',           // --lp-inverse
    text: '#414141',              // --lp-text
    muted: '#5C5A55',             // --lp-muted
    neutral: '#78746D',           // --lp-neutral
    border: '#DCD8D1',            // --lp-border
    onInverse: '#FFFFFF',         // --lp-on-inverse
    accent: '#438E91',            // --lp-accent (muted teal)
    primaryHighlight: '#357679',  // --lp-primary-highlight (darker teal)
    sage: '#E4F0E8',              // --lp-blue-100
    sageHover: '#CFE3D6',         // --lp-blue-150
  },
  // My Legal Team Brand Tokens
  brand: {
    ink: '#080808',
    teal: '#438E91',
    tealDark: '#357679',
    sage: '#E4F0E8',
    sageHover: '#CFE3D6',
    logoBlue: '#4361EE',
    cyan: '#438E91',              // Mapped to website muted teal accent
    cyanDark: '#357679',          // Mapped to website darker teal
    navy: '#080808',              // Mapped to website primary ink
    star: '#FBBC04',
    cardBorder: '#DCD8D1',
    cardBg: '#FFFFFF',
  },
  // Primary Ink & Dark Chrome (backward-compatible `navy.*` keys aligned to website `--lp-inverse`)
  navy: {
    primary: '#080808',
    dark: '#080808',
    deep: '#14213D',
    surface: '#1F1F1F',
    border: '#333333',
  },
  // Accent (backward-compatible `coral.*` keys mapped to website muted teal `#438E91`)
  coral: {
    primary: '#438E91',
    hover: '#357679',
    subtle: 'rgba(67, 142, 145, 0.12)',
  },
  // Amber & Status Warning
  amber: {
    primary: '#D97706',
    subtle: 'rgba(217, 119, 6, 0.12)',
  },
  // Accent convenience mapping
  accent: {
    coral: '#438E91',
    amber: '#D97706',
    teal: '#438E91',
  },
  // Warm-Cream Canvas & Card Surfaces (matching client/styles/tokens.css)
  canvas: {
    background: '#F7F4EF',
    cool: '#EFEBE5',
    card: '#FFFFFF',
    cream: '#F7F4EF',
    white: '#FFFFFF',
  },
  // Warm Neutral Hierarchy (matching client/styles/tokens.css)
  slate: {
    border: '#DCD8D1',
    line: '#DCD8D1',
    muted: '#5C5A55',
    body: '#414141',
    neutral: '#78746D',
    dark: '#080808',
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
    info: '#438E91',
    infoBg: '#E4F0E8',
  },
  // Feedback convenience alias
  feedback: {
    success: '#059669',
    warning: '#D97706',
    error: '#DC2626',
    info: '#438E91',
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
    shadowColor: '#080808',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 2,
    elevation: 1,
  },
  card: {
    shadowColor: '#080808',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 2,
  },
  elevated: {
    shadowColor: '#080808',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 4,
  },
} as const;
