/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        spotify: {
          green: '#1DB954',
          brightgreen: '#1ED760',
          darkgreen: '#169c46',
          black: '#121212',
          card: '#181818',
          cardhover: '#242424',
          elevated: '#282828',
          border: '#282828',
          subtext: '#B3B3B3',
          darksubtext: '#727272',
          red: '#E91429',
        },
        brand: {
          50: '#eefdf3',
          100: '#d7fbe2',
          500: '#1DB954',
          600: '#169c46',
          700: '#13803a',
          800: '#146531',
          900: '#13532a',
        },
        surface: {
          base: '#f8fafc',
          card: '#ffffff',
          border: '#e2e8f0',
          dark: '#0f172a',
          darkcard: '#1e293b',
        },
        risk: {
          low: '#1DB954',
          medium: '#FFA42B',
          high: '#E91429',
          critical: '#BA0D1D',
        }
      },
      fontFamily: {
        sans: ['Circular Std', 'Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'Courier New', 'monospace'],
      }
    },
  },
  plugins: [],
}
