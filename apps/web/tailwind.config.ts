import type { Config } from 'tailwindcss'
import animate from 'tailwindcss-animate'

const config: Config = {
  darkMode: ['class'],
  content: [
    './index.html',
    './src/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        background: '#0a0b0d',
        surface: '#111316',
        overlay: '#181b20',
        accent: {
          DEFAULT: '#00e0b8',
          muted: '#009f89',
        },
        warning: '#f4b400',
      },
      fontFamily: {
        sans: ['"IBM Plex Sans"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular'],
      },
      animation: {
        'scanline': 'scanline 6s linear infinite',
        'pulse-soft': 'pulseSoft 2.5s ease-in-out infinite',
      },
      keyframes: {
        scanline: {
          '0%': { transform: 'translateY(-100%)', opacity: '0' },
          '10%': { opacity: '0.2' },
          '50%': { opacity: '0.15' },
          '100%': { transform: 'translateY(100%)', opacity: '0' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: 0.35 },
          '50%': { opacity: 0.6 },
        },
      },
    },
  },
  plugins: [animate],
}

export default config
