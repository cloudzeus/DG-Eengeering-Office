import type { Config } from 'tailwindcss';
import dsConfig from './lib/design-system/tailwind.config';

export default {
  presets: [dsConfig],
  content: [
    './app/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
} satisfies Config;
