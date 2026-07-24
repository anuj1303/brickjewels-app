/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        gold: {
          50: '#fdf8ed',
          100: '#f9edca',
          200: '#f3d890',
          300: '#ecbe55',
          400: '#e5a830',
          500: '#C9A84C',
          600: '#D4AF37',
          700: '#b8860b',
          800: '#9a6f0d',
          900: '#7d5a0e',
        },
        jewel: {
          bg: '#0D0A06',
          card: '#1A1008',
          cardHover: '#241608',
          border: '#3D2E10',
          text: '#F5E6C8',
          muted: '#A08050',
          accent: '#8B0000',
        },
      },
      fontFamily: {
        display: ['Playfair Display', 'Georgia', 'serif'],
        body: ['Lato', 'system-ui', 'sans-serif'],
        cinzel: ['Cinzel', 'Georgia', 'serif'],
      },
      boxShadow: {
        gold: '0 4px 20px rgba(201, 168, 76, 0.15)',
        'gold-lg': '0 8px 40px rgba(201, 168, 76, 0.25)',
      },
      animation: {
        'shimmer': 'shimmer 2s infinite',
        'fade-in': 'fadeIn 0.5s ease-in-out',
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
}
