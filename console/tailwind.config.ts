import type { Config } from 'tailwindcss';
import dsConfig from './lib/design-system/tailwind.config';

export default {
  presets: [dsConfig],
  theme: { extend: { fontSize: {
    caption: ['var(--fs-11)', { lineHeight: '1.15', fontWeight: '400' }],
    'body-sm': ['var(--fs-12)', { lineHeight: '1.3', fontWeight: '400' }],
    body: ['var(--fs-14)', { lineHeight: '1.5', fontWeight: '400' }],
  } } },
  content: [
    './app/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
} satisfies Config;
