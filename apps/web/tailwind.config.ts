import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-inter)', 'var(--font-malayalam)', 'system-ui', 'sans-serif'],
        serif: ['var(--font-newsreader)', 'var(--font-malayalam)', 'Georgia', 'serif'],
        malayalam: ['var(--font-malayalam)', 'sans-serif'],
      },
      colors: {
        paper: '#FAF9F6',
        ink: '#18181B',
      },
    },
  },
  plugins: [],
};

export default config;
