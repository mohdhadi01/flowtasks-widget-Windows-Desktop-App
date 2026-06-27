/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{jsx,js,tsx,ts}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
      },
      colors: {
        violet: { DEFAULT: '#7B61FF', soft: 'rgba(123,97,255,0.15)', border: 'rgba(123,97,255,0.35)' },
        cyan:   { DEFAULT: '#00C2FF', soft: 'rgba(0,194,255,0.12)'  },
        coral:  { DEFAULT: '#FF5F5F', soft: 'rgba(255,95,95,0.12)',  glow: 'rgba(255,95,95,0.4)' },
        emerald:{ DEFAULT: '#00E5A0', soft: 'rgba(0,229,160,0.12)'  },
        amber:  { DEFAULT: '#FFB547', soft: 'rgba(255,181,71,0.12)' },
      },
      animation: {
        'overdue-pulse': 'overduePulse 2s ease-in-out infinite',
        'check-pop':     'checkPop 0.35s cubic-bezier(0.34,1.56,0.64,1)',
        'slide-up':      'slideUp 0.25s ease-out',
        'fade-in':       'fadeIn 0.2s ease-out',
      },
      keyframes: {
        overduePulse: {
          '0%,100%': { boxShadow: '0 0 0 0 rgba(255,95,95,0)' },
          '50%':      { boxShadow: '0 0 0 3px rgba(255,95,95,0.35)' },
        },
        checkPop: {
          '0%':   { transform: 'scale(0.5)' },
          '60%':  { transform: 'scale(1.25)' },
          '100%': { transform: 'scale(1)' },
        },
        slideUp: {
          from: { opacity: 0, transform: 'translateY(12px)' },
          to:   { opacity: 1, transform: 'translateY(0)' },
        },
        fadeIn: {
          from: { opacity: 0 },
          to:   { opacity: 1 },
        },
      },
    },
  },
  plugins: [],
};
