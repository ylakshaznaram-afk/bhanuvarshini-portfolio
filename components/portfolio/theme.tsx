'use client';

import * as React from 'react';

import type { PortfolioTheme } from '@/lib/types';

/**
 * Which palette the portfolio is wearing.
 *
 * The 3D scenes cannot read a CSS variable - they pick colours in JavaScript
 * and write them into materials - so the theme has to reach them as a value.
 * A context rather than a prop threaded through four sections, which would
 * have to be passed again by every section added later.
 */
const ThemeContext = React.createContext<PortfolioTheme>('editorial');

export function PortfolioThemeProvider({
  theme,
  children,
}: {
  theme: PortfolioTheme;
  children: React.ReactNode;
}) {
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function usePortfolioTheme(): PortfolioTheme {
  return React.useContext(ThemeContext);
}

/** The matching palette name used by the 3D scenes. */
export function useSceneVariant(): 'dark' | 'light' {
  return usePortfolioTheme() === 'nebula' ? 'dark' : 'light';
}
