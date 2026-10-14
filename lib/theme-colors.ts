import type { PortfolioLayout, PortfolioTheme } from './types';

/**
 * The colour a phone paints its browser bar, per design and palette. Kept in
 * one place because the server sets it in the viewport metadata and the client
 * rewrites it when a visitor switches between day and night.
 */
export function themeColorFor(layout: PortfolioLayout, theme: PortfolioTheme): string {
  if (layout === 'exploded') return theme === 'nebula' ? '#0f2a4a' : '#f1f2ee';
  return theme === 'nebula' ? '#04060a' : '#f2f1ec';
}
