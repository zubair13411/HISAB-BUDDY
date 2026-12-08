import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        black: '#000000',
        'french-beige': '#AD7D56',
        'rodeo-dust': '#CDB49E',
        page: '#F0E9E2',
        card: '#F8F4F0',
        soft: '#E6DACF',
        line: '#D9C9B8',
        'line-strong': '#CDB49E',
        text: '#0B0B0B',
        'text-muted': '#5E5348',
        'text-on-black': '#F0E9E2',
        'muted-on-black': '#CDB49E',
        error: '#9B3B33',
      },
      fontFamily: {
        sans: [
          '"Comic Sans MS"',
          '"Comic Sans"',
          '"Comic Neue"',
          '"Baloo Da 2"',
          '"Noto Sans Bengali"',
          'sans-serif',
        ],
      },
      fontSize: {
        base: ['15px', { lineHeight: '1.6' }],
      },
      borderRadius: {
        card: '16px',
        input: '12px',
      },
      boxShadow: {
        card: '0 1px 2px rgba(0, 0, 0, 0.05), 0 10px 30px rgba(60, 40, 20, 0.08)',
      },
    },
  },
  plugins: [],
};

export default config;
