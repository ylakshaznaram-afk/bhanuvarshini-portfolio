import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

import { stubControlCenterScene } from './helpers';

/**
 * WCAG 2.2 A and AA rules from axe-core, in both prints, with every
 * disclosure on the page opened so collapsed content is checked too.
 */

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function scan(page: Page) {
  // Open each certification's course list so its contents are scanned. Located
  // by what they control, which does not change when they open.
  const toggles = page.locator('#credentials button[aria-controls^="cert-"]');
  for (let index = 0; index < (await toggles.count()); index += 1) {
    await toggles.nth(index).click();
    await expect(toggles.nth(index)).toHaveAttribute('aria-expanded', 'true');
  }
  // Judge the colours a visitor ends on, not a frame of a colour transition:
  // sections the browser skips while off screen only take the night print's
  // colours, and start transitioning, when axe first reads them.
  await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; }' });
  const results = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const summary = results.violations.map((violation) => ({
    rule: violation.id,
    impact: violation.impact,
    nodes: violation.nodes.slice(0, 5).map((node) => `${node.target.join(' ')} :: ${node.failureSummary}`),
  }));
  expect(summary).toEqual([]);
}

for (const print of ['whiteprint', 'cyanotype'] as const) {
  test(`no WCAG 2.2 AA violations in the ${print}`, async ({ page }) => {
    await page.addInitScript((value) => {
      try {
        window.localStorage.setItem('portfolio-theme', value);
      } catch {
        // Storage blocked: the test would then check the default print.
      }
    }, print === 'cyanotype' ? 'nebula' : 'editorial');
    // The scene is WebGL, which axe does not read; its page's text still is.
    await stubControlCenterScene(page);
    await page.goto('/');
    await expect(page.locator('.drafting')).toHaveClass(new RegExp(print));
    await scan(page);
  });
}
