/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#FAF7F0',
        cream: '#F3EBDD',
        sand: '#EADBC8',
        peach: '#F4C9A8',
        apricot: '#F7D9BE',
        terracotta: '#C8795B',
        'terracotta-bright': '#E06E43',
        sage: '#A8B5A0',
        'sage-soft': '#DCE3D5',
        olive: '#39483C',
        'olive-dark': '#2A362C',
        charcoal: '#33312E',
        'warm-muted': '#6E675F',
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        sans: ['"DM Sans"', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
      boxShadow: {
        warm: '0 14px 40px -12px rgba(72, 54, 38, 0.12)',
        'warm-lg': '0 24px 60px -15px rgba(72, 54, 38, 0.16)',
        'warm-sm': '0 6px 20px -6px rgba(72, 54, 38, 0.08)',
        glass: '0 8px 30px rgba(72, 54, 38, 0.08)',
      },
    },
  },
  plugins: [],
};
