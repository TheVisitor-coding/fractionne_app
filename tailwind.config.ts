import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Signaux de phase — source de vérité (CLAUDE.md). Fond plein écran
        // pendant la session. Ne pas toucher sans revalider les tests manuels.
        phase: {
          warmup: '#F59E0B',
          effort: '#22C55E',
          rest: '#3B82F6',
          cooldown: '#64748B',
          done: '#8B5CF6',
        },
        // Neutres "instrument" — plus profonds que la base pour un feel
        // "nuit de stade", plus éditorial qu'un slate Tailwind générique.
        surface: {
          DEFAULT: '#0A0E1A',
          ink: '#0A0E1A',
          elevated: '#11172A',
        },
        ink: {
          primary: '#F4F4F1',
          secondary: 'rgba(244,244,241,0.55)',
          faint: 'rgba(244,244,241,0.25)',
          tick: 'rgba(244,244,241,0.18)',
        },
      },
      fontFamily: {
        // Archivo Black / Variable — display & UI. Caractériel, compressible.
        display: ['var(--font-display)', 'system-ui', 'sans-serif'],
        sans: ['var(--font-display)', 'system-ui', 'sans-serif'],
        // Space Mono 700 — chrono, steppers, chiffres. 0 barré, slabs.
        mono: ['var(--font-mono)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      letterSpacing: {
        eyebrow: '0.32em',
      },
    },
  },
  plugins: [],
};

export default config;
