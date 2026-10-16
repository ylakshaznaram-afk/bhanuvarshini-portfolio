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

/**
 * Serves an empty scene to the 3D control center. Tests that are not about it
 * use this: in the test browser's software GPU its shaders take seconds to
 * compile on the page's main thread, which only makes other tests slow and
 * flaky. The control center's own tests run the real scene.
 */
export async function stubControlCenterScene(page: Page) {
  await page.route('**/control-center/scene.js', (route) =>
    route.fulfill({ contentType: 'application/javascript', body: 'export {};' }),
  );
}

/**
 * Scrolls past the 3D control center that opens the page, as a visitor does
 * to reach the drawings. Out of view it stops drawing, so it no longer shares
 * the test browser's software GPU with them.
 */
export async function scrollPastControlCenter(page: Page) {
  await page.evaluate(() => document.getElementById('top')?.scrollIntoView({ block: 'start' }));
}
