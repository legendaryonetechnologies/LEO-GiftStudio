/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        coral: {
          50: '#fff5f2',
          100: '#ffe8e0',
          200: '#ffd2c4',
          300: '#ffb199',
          400: '#f98463',
          500: '#ee5d3c',
          600: '#d84222',
          700: '#b43219',
          800: '#942b18',
          900: '#7b2819',
        },
        burgundy: {
          50: '#fdf2f4',
          100: '#fce7eb',
          200: '#f8d0d8',
          300: '#f2aab8',
          400: '#e97990',
          500: '#d94c6c',
          600: '#b92d50',
          700: '#8e1f3d',
          800: '#6e1b33',
          900: '#541729',
          950: '#310a16',
        },
        cream: {
          50: '#fefcf9',
          100: '#fbf6ee',
          200: '#f5ebdc',
          300: '#ecdbc3',
          400: '#dec3a0',
          500: '#cea97d',
          600: '#b98b5b',
          700: '#9a6e47',
          800: '#7d593d',
          900: '#664a34',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Fraunces"', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        soft: '0 2px 12px -2px rgba(84, 23, 41, 0.08), 0 1px 4px -1px rgba(84, 23, 41, 0.04)',
        card: '0 1px 3px rgba(84, 23, 41, 0.06), 0 4px 16px -4px rgba(84, 23, 41, 0.06)',
        elevated: '0 12px 32px -8px rgba(84, 23, 41, 0.16), 0 4px 12px -4px rgba(84, 23, 41, 0.08)',
      },
    },
  },
  plugins: [],
};
