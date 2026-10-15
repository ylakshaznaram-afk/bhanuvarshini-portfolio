'use client';

import { Moon, Sun } from 'lucide-react';

import { useThemeControl } from '@/components/portfolio/theme';
import { cn } from '@/lib/utils';

/**
 * Day and night, printed two ways: a whiteprint by day, a cyanotype by night.
 * Two labelled options rather than one icon, so the current state is never a
 * guess. The choice is remembered per visitor by the theme provider.
 */
export function PrintToggle({ className }: { className?: string }) {
  const { theme, setTheme } = useThemeControl();
  const night = theme === 'nebula';

  const option = (value: 'editorial' | 'nebula', label: string, Icon: typeof Sun) => {
    const pressed = value === 'nebula' ? night : !night;
    return (
      <button
        type="button"
        aria-pressed={pressed}
        onClick={() => setTheme(value)}
        className={cn(
          'd-tech inline-flex h-9 items-center gap-1.5 px-2.5 text-[11px] uppercase tracking-[0.08em] transition-colors',
          pressed ? 'bg-d-ink text-d-film' : 'text-d-ink-2 hover:text-d-ink',
        )}
      >
        <Icon aria-hidden className="h-3.5 w-3.5" />
        {label}
      </button>
    );
  };

  return (
    <div
      role="group"
      aria-label="Colour scheme"
      className={cn('inline-flex border border-d-ink/40', className)}
    >
      {option('editorial', 'Day', Sun)}
      {option('nebula', 'Night', Moon)}
    </div>
  );
}
