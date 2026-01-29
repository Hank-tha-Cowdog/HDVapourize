/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './index.html',
    './src/renderer/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        // Cyberpunk dark theme - blacks with neon accents
        'hd-bg': {
          primary: '#0a0a0f',      // Near black
          secondary: '#111118',    // Slightly lighter
          tertiary: '#1a1a24',     // Dark gray
        },
        'hd-accent': {
          primary: '#00d4ff',      // Cyan
          secondary: '#ff00ff',    // Magenta
          tertiary: '#00ff9f',     // Neon green
        },
        'hd-text': {
          primary: '#ffffff',      // Pure white
          secondary: '#b0b0b0',    // Light gray
          muted: '#606070',        // Muted gray
        },
        'hd-border': {
          DEFAULT: '#252530',      // Dark border
          light: '#353545',        // Lighter border
          glow: '#00d4ff33',       // Glow effect
        },
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'Consolas', 'monospace'],
      },
      animation: {
        'progress': 'progress 1s ease-in-out infinite',
        'fade-in': 'fadeIn 0.2s ease-in-out',
        'pulse-glow': 'pulseGlow 2s ease-in-out infinite',
        'pulse-soft': 'pulseSoft 2s ease-in-out infinite',
        'glow': 'glow 1.5s ease-in-out infinite alternate',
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
        pulseGlow: {
          '0%, 100%': {
            boxShadow: '0 0 5px #00d4ff, 0 0 10px #00d4ff40',
            borderColor: '#00d4ff',
          },
          '50%': {
            boxShadow: '0 0 15px #00d4ff, 0 0 25px #00d4ff60',
            borderColor: '#00ffff',
          },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.7' },
        },
        glow: {
          '0%': { boxShadow: '0 0 5px #00d4ff40' },
          '100%': { boxShadow: '0 0 20px #00d4ff60, 0 0 30px #00d4ff30' },
        },
      },
      boxShadow: {
        'glow-sm': '0 0 10px #00d4ff40',
        'glow-md': '0 0 20px #00d4ff50',
        'glow-lg': '0 0 30px #00d4ff60',
        'glow-magenta': '0 0 20px #ff00ff50',
        'glow-green': '0 0 20px #00ff9f50',
      },
    },
  },
  plugins: [],
};
