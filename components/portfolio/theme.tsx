'use client';

import * as React from 'react';

import { cn } from '@/lib/utils';
import { themeColorFor } from '@/lib/theme-colors';
import type { PortfolioLayout, PortfolioTheme } from '@/lib/types';

/**
 * Which palette the portfolio is wearing, and the control to change it.
 *
 * The provider owns the wrapper element rather than just supplying a value: the
 * palette is a class on that element, so a visitor toggling day/night has to be
 * able to change it, and `PortfolioView` is a server component that cannot.
 *
 * The 3D scenes need it as a value too - they pick colours in JavaScript and
 * write them into materials, and cannot read a CSS variable - which is why the
 * context carries the name as well as applying the class.
 *
 * The visitor's choice is held in localStorage and read through
 * `useSyncExternalStore` rather than copied into state by an effect. That keeps
 * the server render and the first client render agreed (the server snapshot is
 * "no choice stored", so the published theme wins), and it means a second tab
 * follows along for free through the storage event.
 */

const STORAGE_KEY = 'portfolio-theme';

interface ThemeState {
  theme: PortfolioTheme;
  setTheme: (next: PortfolioTheme) => void;
  toggle: () => void;
}

const ThemeContext = React.createContext<ThemeState>({
  theme: 'editorial',
  setTheme: () => {},
  toggle: () => {},
});

function isTheme(value: unknown): value is PortfolioTheme {
  return value === 'editorial' || value === 'nebula';
}

/* --- the stored preference, as an external store --- */

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab changing the preference should move this one too.
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

function readStored(): PortfolioTheme | null {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return isTheme(value) ? value : null;
  } catch {
    // Private windows and blocked storage: no stored choice.
    return null;
  }
}

/** The server has no storage, so it always reports "nothing chosen". */
function readServer(): PortfolioTheme | null {
  return null;
}

function writeStored(next: PortfolioTheme) {
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Not being able to remember the choice must not prevent making it, so the
    // listeners still fire and this session still switches.
  }
  listeners.forEach((listener) => listener());
}

export function PortfolioThemeProvider({
  theme: published,
  layout = 'classic',
  className,
  children,
}: {
  /** The theme the portfolio is published with; a visitor's choice wins. */
  theme: PortfolioTheme;
  /** Which design wraps the page. Each scopes its own stylesheet by class. */
  layout?: PortfolioLayout;
  /** Extra classes for the wrapper, such as the font variables a design loads. */
  className?: string;
  children: React.ReactNode;
}) {
  const stored = React.useSyncExternalStore(subscribe, readStored, readServer);
  const theme = stored ?? published;

  const setTheme = React.useCallback((next: PortfolioTheme) => writeStored(next), []);
  const toggle = React.useCallback(
    () => writeStored(theme === 'nebula' ? 'editorial' : 'nebula'),
    [theme],
  );

  // The phone browser bar is painted from a meta tag rather than from the page,
  // so it has to be told separately or it keeps the colour the server sent.
  React.useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', themeColorFor(layout, theme));
    document.documentElement.style.colorScheme = theme === 'nebula' ? 'dark' : 'light';
  }, [layout, theme]);

  const value = React.useMemo(() => ({ theme, setTheme, toggle }), [theme, setTheme, toggle]);

  return (
    <ThemeContext.Provider value={value}>
      <div
        className={cn(
          layout === 'exploded'
            ? // Night is printed as a cyanotype, day as a whiteprint.
              cn('drafting min-h-screen', theme === 'nebula' ? 'cyanotype' : 'whiteprint')
            : cn('folio min-h-screen', theme === 'nebula' && 'nebula'),
          className,
        )}
      >
        {children}
      </div>
    </ThemeContext.Provider>
  );
}

export function usePortfolioTheme(): PortfolioTheme {
  return React.useContext(ThemeContext).theme;
}

export function useThemeControl(): ThemeState {
  return React.useContext(ThemeContext);
}

/** The matching palette name used by the 3D scenes. */
export function useSceneVariant(): 'dark' | 'light' {
  return usePortfolioTheme() === 'nebula' ? 'dark' : 'light';
}
