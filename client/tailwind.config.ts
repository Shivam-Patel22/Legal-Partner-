import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        canvas: {
          DEFAULT: '#F8FAFC',
          cool: '#F1F5F9',
        },
        navy: {
          DEFAULT: '#14213D',
          dark: '#000A24',
          deep: '#14213D',
          surface: '#1E2D4A',
          border: '#233862',
          primary: '#14213D',
        },
        cream: {
          DEFAULT: '#F4EDE0',
          light: '#FAF6F0',
          canvas: '#F4EDE0',
          border: '#E2D9CB',
        },
        coral: {
          DEFAULT: '#FF6B5B',
          hover: '#FA5846',
          subtle: 'rgba(255, 107, 91, 0.12)',
        },
        amber: {
          restrained: '#F4A261',
          subtle: 'rgba(244, 162, 97, 0.15)',
        },
        slate: {
          soft: '#F1F5F9',
          body: '#334155',
          muted: '#64748B',
          border: '#E2E8F0',
          line: '#CBD5E1',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        serif: ['Newsreader', 'EB Garamond', 'Charter', 'Georgia', 'serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      boxShadow: {
        subtle: '0 1px 3px 0 rgba(15, 23, 42, 0.05), 0 1px 2px -1px rgba(15, 23, 42, 0.05)',
        card: '0 4px 20px -2px rgba(15, 23, 42, 0.05)',
        elevated: '0 10px 25px -3px rgba(15, 23, 42, 0.08), 0 4px 6px -4px rgba(15, 23, 42, 0.04)',
      },
    },
  },
  plugins: [],
};

export default config;
