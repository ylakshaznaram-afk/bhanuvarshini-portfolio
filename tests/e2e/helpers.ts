import type { Page } from '@playwright/test';

/**
 * Collects uncaught page errors and console errors from the moment it is
 * called. Returns a getter so a test can assert at the end that nothing broke.
 *
 * The three.js "Clock is deprecated" warning is a library notice, not a fault,
 * and only errors are collected anyway.
 */
export function trackErrors(page: Page): () => string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  return () => errors;
}

/** Instant scrolling, so assertions about what is in view do not race an animation. */
export async function disableSmoothScroll(page: Page) {
  await page.addStyleTag({ content: 'html { scroll-behavior: auto !important; }' });
}

export const isPhone = (projectName: string) => projectName === 'phone';
