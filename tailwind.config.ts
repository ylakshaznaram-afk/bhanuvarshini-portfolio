import type { Config } from 'tailwindcss';
import tailwindcssAnimate from 'tailwindcss-animate';

const config: Config = {
  darkMode: ['class'],
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
  theme: {
    container: {
      center: true,
      padding: '1.5rem',
      screens: { '2xl': '1280px' },
    },
    extend: {
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        // The exploded design's palette; see app/drafting.css.
        d: {
          film: 'rgb(var(--d-film) / <alpha-value>)',
          'film-2': 'rgb(var(--d-film-2) / <alpha-value>)',
          ink: 'rgb(var(--d-ink) / <alpha-value>)',
          'ink-2': 'rgb(var(--d-ink-2) / <alpha-value>)',
          signal: 'rgb(var(--d-signal) / <alpha-value>)',
          cyan: 'rgb(var(--d-cyan) / <alpha-value>)',
        },
        neural: {
          cyan: '#22d3ee',
          violet: '#8b5cf6',
          fuchsia: '#e879f9',
          blue: '#3b82f6',
          mint: '#5eead4',
        },
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
        display: ['var(--font-display)', 'Helvetica Neue', 'Arial', 'sans-serif'],
        tech: ['var(--font-tech)', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
        'aurora-drift': {
          '0%, 100%': { transform: 'translate3d(-6%, -4%, 0) scale(1)' },
          '50%': { transform: 'translate3d(6%, 5%, 0) scale(1.12)' },
        },
        'pulse-ring': {
          '0%': { transform: 'scale(0.85)', opacity: '0.7' },
          '80%, 100%': { transform: 'scale(1.6)', opacity: '0' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        'grid-pan': {
          '0%': { backgroundPosition: '0 0' },
          '100%': { backgroundPosition: '60px 60px' },
        },
        caret: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0' },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
        'aurora-drift': 'aurora-drift 18s ease-in-out infinite',
        'pulse-ring': 'pulse-ring 2.4s cubic-bezier(0.24, 0, 0.38, 1) infinite',
        shimmer: 'shimmer 3.5s linear infinite',
        float: 'float 6s ease-in-out infinite',
        'grid-pan': 'grid-pan 8s linear infinite',
        caret: 'caret 1.1s step-end infinite',
      },
      backgroundImage: {
        'neural-gradient':
          'linear-gradient(135deg, #22d3ee 0%, #8b5cf6 50%, #e879f9 100%)',
        'glass-sheen':
          'linear-gradient(120deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.02) 40%, rgba(255,255,255,0) 60%)',
      },
      boxShadow: {
        glow: '0 0 0 1px rgba(34,211,238,0.18), 0 18px 60px -20px rgba(34,211,238,0.45)',
        'glow-violet':
          '0 0 0 1px rgba(139,92,246,0.2), 0 18px 60px -20px rgba(139,92,246,0.5)',
        glass:
          '0 1px 0 0 rgba(255,255,255,0.06) inset, 0 24px 70px -30px rgba(0,0,0,0.9)',
      },
    },
  },
  plugins: [tailwindcssAnimate],
};

export default config;
