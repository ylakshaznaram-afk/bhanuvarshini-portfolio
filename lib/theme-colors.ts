import type { PortfolioLayout, PortfolioTheme } from './types';

/**
 * The colour a phone paints its browser bar, per design and palette. Kept in
 * one place because the server sets it in the viewport metadata and the client
 * rewrites it when a visitor switches between day and night (classic only).
 */
export function themeColorFor(layout: PortfolioLayout, theme: PortfolioTheme): string {
  // The exploded layout has one print, the control center's dark.
  if (layout === 'exploded') return '#040810';
  return theme === 'nebula' ? '#04060a' : '#f2f1ec';
}
