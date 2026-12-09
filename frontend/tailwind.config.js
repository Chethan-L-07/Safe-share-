/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        beige: {
          50: '#fcfaf5',
          100: '#f4efe6',
          200: '#eae1d0',
          300: '#ddd1bc',
          400: '#c7b89c',
          500: '#9e8f75',
          600: '#786b55',
          700: '#5a503f',
          800: '#3f382c',
        },
        navy: {
          50: '#f1f4f9',
          100: '#e2e8f2',
          600: '#233e7b',
          700: '#1b3163',
          800: '#14264d',
          900: '#101d38',
          950: '#0a1326',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
