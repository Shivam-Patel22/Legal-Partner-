import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#14213D',
          dark: '#0B132B',
          deep: '#14213D',
          surface: '#1A294A',
          border: '#233862',
          primary: '#14213D',
          secondary: '#1E3E62',
          accent: '#F4A261',
        },
        cream: {
          DEFAULT: '#F4EDE0',
          light: '#FAF6F0',
          canvas: '#FBF9F5',
          dark: '#EADBCA',
          border: '#E5DACB',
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
          soft: '#E9EDF2',
          muted: '#64748B',
          line: '#CBD5E1',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        serif: ['Newsreader', 'EB Garamond', 'Charter', 'Georgia', 'serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
      boxShadow: {
        subtle: '0 1px 3px 0 rgba(20, 33, 61, 0.05), 0 1px 2px -1px rgba(20, 33, 61, 0.05)',
        card: '0 4px 6px -1px rgba(20, 33, 61, 0.05), 0 2px 4px -2px rgba(20, 33, 61, 0.05)',
        elevated: '0 10px 15px -3px rgba(20, 33, 61, 0.08), 0 4px 6px -4px rgba(20, 33, 61, 0.04)',
      },
    },
  },
  plugins: [],
};

export default config;
