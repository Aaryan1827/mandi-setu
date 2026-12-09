import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--color-bg)',
        surface: 'var(--color-surface)',
        ink: 'var(--color-ink)',
        'ink-muted': 'var(--color-ink-muted)',
        brand: 'var(--color-brand)',
        header: 'var(--color-header)',
        'brand-light': 'var(--color-brand-light)',
        'brand-tint': 'var(--color-brand-tint)',
        cash: 'var(--color-cash)',
        'cash-bg': 'var(--color-cash-bg)',
        deduction: 'var(--color-deduction)',
        'deduction-bg': 'var(--color-deduction-bg)',
        pool: 'var(--color-pool)',
        'pool-ink': 'var(--color-pool-ink)',
        'pool-bg': 'var(--color-pool-bg)',
        verified: 'var(--color-verified)',
        'verified-bg': 'var(--color-verified-bg)',
        ai: 'var(--color-ai)',
        'ai-bg': 'var(--color-ai-bg)',
        border: 'var(--color-border)',
      },
      fontFamily: {
        sans: [
          '"Mukta"',
          '"Noto Sans Devanagari"',
          '"Kohinoor Devanagari"',
          'system-ui',
          '-apple-system',
          'sans-serif',
        ],
      },
    },
  },
};

export default config;
