'use client';

import * as React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';

import { useThemeControl } from './theme';

/**
 * Day/night switch.
 *
 * The icon follows the theme with no mount gate. A stored preference is only
 * readable on the client, so the first paint shows the published theme - but
 * the whole page flips together, and an icon that flipped separately from it
 * would be the odd thing, not this.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const { theme, toggle } = useThemeControl();
  const dark = theme === 'nebula';

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={dark ? 'Switch to the day theme' : 'Switch to the night theme'}
      title={dark ? 'Day theme' : 'Night theme'}
      className={className}
    >
      <span className="grid h-9 w-9 place-items-center rounded-full border border-[var(--rule)] text-[var(--ink-soft)] transition-colors duration-300 hover:border-[var(--accent)] hover:text-[var(--accent)]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={dark ? 'moon' : 'sun'}
            initial={{ opacity: 0, rotate: -35, scale: 0.7 }}
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            exit={{ opacity: 0, rotate: 35, scale: 0.7 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="grid place-items-center"
          >
            {dark ? (
              <Moon aria-hidden className="h-4 w-4" />
            ) : (
              <Sun aria-hidden className="h-4 w-4" />
            )}
          </motion.span>
        </AnimatePresence>
      </span>
    </button>
  );
}
