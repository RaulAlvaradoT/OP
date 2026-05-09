/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,jsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        bangers: ['Bangers', 'cursive'],
        inter: ['Inter', 'sans-serif'],
      },
      colors: {
        brand: {
          red: '#dc2626',
          dark: '#0f0f0f',
          card: '#1a1a1a',
        },
      },
      keyframes: {
        slideDown: {
          from: { opacity: '0', transform: 'translateY(-8px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'slide-down': 'slideDown 0.2s ease-out',
      },
    },
  },
  plugins: [],
};
