/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './index.html',
    './src/renderer/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // Custom dark theme colors matching original Tkinter dark theme
        'hd-bg': {
          primary: '#1a1a2e',
          secondary: '#16213e',
          tertiary: '#0f3460',
        },
        'hd-accent': {
          primary: '#e94560',
          secondary: '#533483',
        },
        'hd-text': {
          primary: '#eaeaea',
          secondary: '#a0a0a0',
          muted: '#6b6b6b',
        },
        'hd-border': {
          DEFAULT: '#2d2d44',
          light: '#3d3d5c',
        },
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'Consolas', 'monospace'],
      },
      animation: {
        'progress': 'progress 1s ease-in-out infinite',
        'fade-in': 'fadeIn 0.2s ease-in-out',
      },
      keyframes: {
        progress: {
          '0%': { width: '0%' },
          '50%': { width: '70%' },
          '100%': { width: '100%' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
};
