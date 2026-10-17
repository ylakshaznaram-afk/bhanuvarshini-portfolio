import { expect, test } from '@playwright/test';

import { disableSmoothScroll, isPhone, scrollPastControlCenter, stubControlCenterScene, trackErrors } from './helpers';

/**
 * The public portfolio's journeys: identity and actions, every link, the CV,
 * the contact form, the one control-room print, and each interactive drawing
 * and demo by pointer and by keyboard.
 */

// Each test gets a fresh browser context, so nothing is stored between them.

test.beforeEach(async ({ page }, testInfo) => {
  if (!/control center/.test(testInfo.title)) await stubControlCenterScene(page);
});

test('leads with her name, title and the three actions', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/');

  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Bhanu\s*Varshini/);
  await expect(page.locator('#top')).toContainText('Senior AI/ML & Agentic AI Engineer');

  const hero = page.locator('#top');
  await expect(hero.getByRole('link', { name: 'View the work' })).toHaveAttribute('href', '#work');
  await expect(hero.getByRole('link', { name: 'Download CV' })).toHaveAttribute('href', /\/api\/resume/);
  await expect(hero.getByRole('link', { name: 'Contact', exact: true })).toHaveAttribute('href', '#contact');

  // Her taglines, as specialisms, and a caption that does not claim the
  // projects were ever one system.
  const specialisms = hero.getByRole('list', { name: 'Specialisms' }).getByRole('listitem');
  await expect(specialisms).toHaveCount(4);
  await expect(specialisms.first()).toHaveText('Agentic AI & Multi-Agent Systems');
  await expect(hero).toContainText('Where each project sits in an LLM stack');

  expect(errors()).toEqual([]);
});

test('the page opens on the 3D control center, which leads into the portfolio', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/');
  const frameElement = page.locator('#control-center iframe');
  await expect(frameElement).toHaveAttribute('src', /^\/control-center\?embed=1/);
  await expect(frameElement).toBeInViewport();
  const scene = page.frameLocator('#control-center iframe');
  // Her name and current role come from the record, and the scene draws.
  await expect(scene.locator('.name')).toContainText('BHANU');
  await expect(scene.locator('.role')).toContainText('Perplexity');
  await expect(scene.locator('body')).toHaveClass(/ready/, { timeout: 30_000 });
  await expect(scene.getByRole('link', { name: 'Download CV' })).toHaveAttribute('href', /\/api\/resume/);
  await scene.getByRole('link', { name: /View the work/ }).click();
  await expect(page.locator('#work')).toBeInViewport();
  expect(errors()).toEqual([]);
});

test('the full-screen control center draws on its own and links back', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/control-center');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Bhanu Varshini');
  await page.waitForFunction(() => document.body.classList.contains('ready'), null, { timeout: 30_000 });
  await expect(page.getByRole('link', { name: /Back to the portfolio/ })).toHaveAttribute('href', '/');
  expect(errors()).toEqual([]);
});

test('renders every section and six case-study sheets, with no dead in-page links', async ({ page }) => {
  await page.goto('/');
  for (const id of ['top', 'work', 'experience', 'capabilities', 'credentials', 'contact']) {
    await expect(page.locator(`#${id}`)).toHaveCount(1);
  }
  await expect(page.locator('article[id^="sheet-"]')).toHaveCount(6);

  const broken = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')]
      .map((anchor) => anchor.getAttribute('href') ?? '')
      .filter((href) => href !== '#' && !document.getElementById(href.slice(1))),
  );
  expect(broken).toEqual([]);
});

test('every figure shown is one of her reported figures', async ({ page }) => {
  await page.goto('/');
  const text = await page.locator('main').innerText();
  // Figures that used to appear in component code with no source in her CV.
  for (const unsourced of ['3.6×', '2.3×', '−42%', '42% reduction', 'LIVE ARCHITECTURE', 'DAU ONLINE']) {
    expect(text).not.toContain(unsourced);
  }
});

test('every section link lands on its section', async ({ page }, testInfo) => {
  await page.goto('/');
  for (const name of ['Contact', 'Credentials', 'Capabilities', 'Experience', 'Work']) {
    // Start from the top each time, the longest jump a visitor can make.
    await page.evaluate(() => window.scrollTo(0, 0));
    if (isPhone(testInfo.project.name)) {
      await page.getByRole('button', { name: 'Open menu' }).click();
      await page.locator('#sheet-menu').getByRole('link', { name: new RegExp(name) }).click();
    } else {
      await page.getByRole('navigation', { name: 'Sections' }).first().getByRole('link', { name, exact: true }).click();
    }
    const id = name.toLowerCase();
    // Settles just below the fixed header: never short of the section, never
    // past it. Sections render as they arrive, so allow a moment to settle.
    await expect
      .poll(
        () => page.evaluate((target) => Math.round(document.getElementById(target)!.getBoundingClientRect().top), id),
        { timeout: 3000 },
      )
      .toBe(80);
  }
});

test('downloads the CV generated from the live profile', async ({ page }) => {
  await page.goto('/');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#top').getByRole('link', { name: 'Download CV' }).click(),
  ]);
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(chunk as Buffer);
  const body = Buffer.concat(chunks).toString('utf8');
  expect(body).toContain('BHANU VARSHINI');
  expect(body).toContain('PROFESSIONAL EXPERIENCE');
});

test('contact form validates, then delivers to the inbox', async ({ page }) => {
  await page.goto('/');
  const contact = page.locator('#contact');
  await contact.scrollIntoViewIfNeeded();

  await contact.getByRole('button', { name: 'Send message' }).click();
  await expect(contact.getByText('Please tell me your name')).toBeVisible();
  await expect(contact.getByLabel('Name', { exact: true })).toHaveAttribute('aria-invalid', 'true');

  await contact.getByLabel('Name', { exact: true }).fill('Test Recruiter');
  await contact.getByLabel('Email', { exact: true }).fill('recruiter@example.com');
  await contact.getByLabel('Message', { exact: true }).fill('Testing the contact form from the end-to-end suite.');

  const [response] = await Promise.all([
    page.waitForResponse((res) => res.url().endsWith('/api/contact')),
    contact.getByRole('button', { name: 'Send message' }).click(),
  ]);
  expect(response.status()).toBe(201);
  await expect(contact.getByText('Message received')).toBeVisible();
  // The confirmation is announced and takes focus, so nobody is left on a
  // control that no longer exists.
  await expect(contact.getByRole('status')).toHaveText('Your message has been sent.');
  await expect(contact.getByText('Message received').locator('..')).toBeFocused();
  await contact.getByRole('button', { name: 'Write another' }).click();
  await expect(contact.getByLabel('Name', { exact: true })).toBeFocused();
});

test('a stray % in the address does not break the page', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('/#100%');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.waitForTimeout(500);
  expect(errors()).toEqual([]);
});

test('contact details are real links', async ({ page }) => {
  await page.goto('/');
  const contact = page.locator('#contact');
  await expect(contact.getByRole('link', { name: 'bhanu.varshini09@gmail.com' })).toHaveAttribute(
    'href',
    'mailto:bhanu.varshini09@gmail.com',
  );
  await expect(contact.getByRole('link', { name: '(608) 580-3307' })).toHaveAttribute('href', 'tel:6085803307');
  const linkedin = contact.getByRole('link', { name: 'LinkedIn' });
  await expect(linkedin).toHaveAttribute('href', 'https://linkedin.com/in/bhanuvarshini09/');
  await expect(linkedin).toHaveAttribute('target', '_blank');
});

test('each certification links to its verification page', async ({ page }) => {
  await page.goto('/');
  const links = page.locator('#credentials a[href*="deeplearning.ai/certificates/"]');
  await expect(links).toHaveCount(3);
  for (const link of await links.all()) {
    await expect(link).toHaveAttribute('target', '_blank');
  }

  // Courses sit behind a disclosure.
  const toggle = page.locator('#credentials button[aria-controls^="cert-"]').first();
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#credentials')).toContainText('Neural Networks and Deep Learning');
});

test('the whole portfolio is the control room, with no second print', async ({ page }) => {
  await page.goto('/');
  // One dark print from the 3D screen down: no day/night switch, and the
  // browser bar takes the control room's colour.
  await expect(page.locator('.drafting')).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Night' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Day' })).toHaveCount(0);
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#040810');
  const ground = await page.locator('.drafting').evaluate((node) => getComputedStyle(node).backgroundColor);
  expect(ground).toBe('rgb(4, 8, 16)');
});

test('choosing a layer in the hero opens its sheet', async ({ page }) => {
  await page.goto('/');
  await disableSmoothScroll(page);
  await page.locator('#top ol').getByRole('link', { name: /Agentic Browser Orchestrator/ }).click();
  const sheet = page.locator('#sheet-01');
  await expect(sheet).toBeInViewport();
  await expect(sheet).toBeFocused();
});

test('clicking or tapping a layer in the hero drawing opens its sheet', async ({ page }, testInfo) => {
  await page.goto('/');
  await scrollPastControlCenter(page);
  const slot = page.locator('#top [role="img"]').first();
  // Wait for the WebGL view to take over from the SVG.
  await expect(slot.locator('svg.d-svg')).toHaveClass(/opacity-0/, { timeout: 15_000 });
  // The layers drop into place over about a second and a half; a click lands
  // on whatever is drawn, so wait for them to settle.
  await page.waitForTimeout(2000);
  // On a phone the drawing sits below the title block; bring it on screen,
  // clear of the fixed header.
  await slot.evaluate((element) => element.scrollIntoView({ block: 'center' }));
  // The hidden SVG shares the 3D view's projection exactly, so its geometry
  // says where the top layer (sheet 05) sits on screen.
  const box = await slot.locator('svg.d-svg g[data-n="5"] polygon.f-top').first().boundingBox();
  expect(box).not.toBeNull();
  const x = box!.x + box!.width / 2;
  const y = box!.y + box!.height / 2;
  if (isPhone(testInfo.project.name)) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
  await expect(page.locator('#sheet-05')).toBeInViewport({ timeout: 5000 });
  // A tap leaves nothing highlighted behind it.
  if (isPhone(testInfo.project.name)) {
    await expect(page.locator('#top ol a.text-d-signal')).toHaveCount(0);
  }
});

test('pointing at a numbered balloon in the hero drawing highlights its layer', async ({ page }, testInfo) => {
  test.skip(isPhone(testInfo.project.name), 'Hover needs a mouse.');
  await page.goto('/');
  await scrollPastControlCenter(page);
  const slot = page.locator('#top [role="img"]').first();
  await expect(slot.locator('svg.d-svg')).toHaveClass(/opacity-0/, { timeout: 15_000 });
  await page.waitForTimeout(2000);
  await slot.evaluate((element) => element.scrollIntoView({ block: 'center' }));
  const box = await slot.locator('svg.d-svg g.d-svg-balloon[data-n="5"] circle:not(.dot)').first().boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await expect(page.locator('#top ol a[href="#sheet-05"]')).toHaveClass(/text-d-signal/);
});

test('a lost WebGL context brings the drawings back as posters', async ({ page }) => {
  await page.goto('/');
  await scrollPastControlCenter(page);
  const poster = page.locator('#top [role="img"] svg.d-svg').first();
  await expect(poster).toHaveClass(/opacity-0/, { timeout: 15_000 });
  await page.evaluate(() => {
    // The drawings' canvas is the fixed one; asking any other canvas for a
    // WebGL context would create a new one instead.
    const canvas = document.querySelector<HTMLCanvasElement>('div[style*="position: fixed"] canvas');
    const lose = canvas!.getContext('webgl2')!.getExtension('WEBGL_lose_context')!;
    (window as unknown as { __lose: WEBGL_lose_context }).__lose = lose;
    lose.loseContext();
  });
  await expect(poster).toHaveClass(/opacity-100/);
  await page.evaluate(() => (window as unknown as { __lose: WEBGL_lose_context }).__lose.restoreContext());
  await expect(poster).toHaveClass(/opacity-0/, { timeout: 15_000 });
});

test('a sheet walks through its parts in the order data moves', async ({ page }) => {
  await page.goto('/');
  const sheet = page.locator('#sheet-01');
  await sheet.scrollIntoViewIfNeeded();
  await sheet.getByRole('button', { name: 'Play the flow' }).click();
  const status = sheet.locator('[aria-live="polite"]').first();
  await expect(status).toHaveText('Step 1 of 6: Planner');
  await expect(status).toHaveText('Step 2 of 6: Executor', { timeout: 5000 });

  // Picking a part in the legend jumps the walk-through to it.
  await sheet.getByRole('button', { name: /State encoder/ }).click();
  await expect(status).toContainText('State encoder');
  await expect(sheet.getByRole('button', { name: /State encoder/ })).toHaveAttribute('aria-current', 'step');
});

test('the retrieval demo answers to the keyboard and to mode changes', async ({ page }) => {
  await page.goto('/');
  const demo = page.getByRole('region', { name: 'One query, three ways to retrieve' });
  await demo.scrollIntoViewIfNeeded();
  const matches = demo.locator('ol li');
  await expect(matches).toHaveCount(6);
  const before = await matches.allInnerTexts();

  const field = demo.getByRole('application');
  await field.focus();
  for (let i = 0; i < 6; i += 1) await page.keyboard.press('ArrowRight');
  for (let i = 0; i < 4; i += 1) await page.keyboard.press('ArrowDown');
  await expect.poll(() => matches.allInnerTexts()).not.toEqual(before);

  const hybrid = await matches.allInnerTexts();
  await demo.getByRole('button', { name: 'Sparse · BM25' }).click();
  await expect(demo.getByRole('button', { name: 'Sparse · BM25' })).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => matches.allInnerTexts()).not.toEqual(hybrid);

  // BM25 depends on the query too: moving it changes the sparse matches.
  const sparse = await matches.allInnerTexts();
  await field.focus();
  for (let i = 0; i < 4; i += 1) await page.keyboard.press('Shift+ArrowLeft');
  await expect.poll(() => matches.allInnerTexts()).not.toEqual(sparse);
});

test('the inference race runs both lanes to completion', async ({ page }) => {
  await page.goto('/');
  const race = page.getByRole('region', { name: 'Same prompt, two serving paths' });
  await race.scrollIntoViewIfNeeded();
  await race.getByRole('button', { name: '8×' }).click();
  await race.getByRole('button', { name: 'Run both' }).click();
  await expect(race.getByText(/^28 of 28 tokens/)).toHaveCount(2, { timeout: 15_000 });
  await expect(race.getByRole('button', { name: 'Run both' })).toBeEnabled();

  // Results always describe the level that ran: a new level clears them.
  await race.getByRole('button', { name: '64×' }).click();
  await expect(race.getByText(/^0 of 28 tokens/)).toHaveCount(2);
  await expect(race.locator('[aria-live="polite"]')).toHaveText('');
});

test('experience is a set of tabs operable with the arrow keys', async ({ page }) => {
  await page.goto('/');
  const section = page.locator('#experience');
  await section.scrollIntoViewIfNeeded();
  const current = section.getByRole('tab', { selected: true });
  await expect(current).toContainText('Perplexity');
  // Revisions are lettered oldest first.
  await expect(current).toContainText('Rev C');

  await current.focus();
  await page.keyboard.press('ArrowRight');
  await expect(section.getByRole('tab', { selected: true })).toContainText('NVIDIA');
  await expect(section.getByRole('tabpanel')).toContainText('AI/ML Engineer, NVIDIA');
  await expect(section.getByRole('tabpanel')).toContainText('Mar 2024 – Jun 2025');
});

test('the capability schedule filters by domain and marks only evidenced skills', async ({ page }) => {
  await page.goto('/');
  const section = page.locator('#capabilities');
  await section.scrollIntoViewIfNeeded();
  await section.getByRole('button', { name: 'Search & Vector Databases' }).click();
  const rows = section.locator('tbody th[scope="row"]');
  await expect(rows).toHaveCount(5);
  await expect(rows.first()).toHaveText('Vector Search');

  // FAISS is in the RAG project's stack, so its row is marked for sheet 02.
  const faiss = section.locator('tr', { has: page.locator('th', { hasText: /^FAISS$/ }) });
  await expect(faiss.locator('td').nth(1)).toContainText('Yes');
  // "vector databases" in the RAG project's record marks Vector Search.
  const vector = section.locator('tr', { has: page.locator('th', { hasText: /^Vector Search$/ }) });
  await expect(vector.locator('td').nth(1)).toContainText('Yes');
  await expect(section).toContainText('A blank row means no project or role description names that skill.');
});

test('the phone menu opens, closes with Escape and returns focus', async ({ page }, testInfo) => {
  test.skip(!isPhone(testInfo.project.name), 'The menu exists only below the desktop breakpoint.');
  await page.goto('/');
  const button = page.getByRole('button', { name: 'Open menu' });
  await button.click();
  const menu = page.locator('#sheet-menu');
  await expect(menu).toBeVisible();
  await expect(menu.getByRole('link', { name: /Work/ })).toBeFocused();
  // The page under the open menu cannot take focus.
  await expect(page.locator('#drafting-main')).toHaveAttribute('inert', '');
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(page.locator('#drafting-main')).not.toHaveAttribute('inert');
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused();
});

test.describe('with reduced motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });

  test('renders without errors and everything still works', async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto('/');
    // Long enough for hydration and the idle-time canvas to have run.
    await page.waitForTimeout(2500);
    const sheet = page.locator('#sheet-02');
    await sheet.scrollIntoViewIfNeeded();
    await sheet.getByRole('button', { name: 'Play the flow' }).click();
    await expect(sheet.locator('[aria-live="polite"]').first()).toHaveText(/Step 1 of 7/);
    expect(errors()).toEqual([]);
  });
});

test('one WebGL context draws every drawing, and nothing is drawn at rest', async ({ page }) => {
  await page.addInitScript(() => {
    const counters = { contexts: 0, draws: 0 };
    (window as unknown as { __gl: typeof counters }).__gl = counters;
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      const context = (getContext as (...args: unknown[]) => unknown).call(this, type, ...rest);
      if (context && /webgl/.test(type) && !(this as unknown as { __counted?: boolean }).__counted) {
        (this as unknown as { __counted?: boolean }).__counted = true;
        counters.contexts += 1;
      }
      return context;
    } as typeof getContext;
    for (const proto of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype]) {
      for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced'] as const) {
        const original = (proto as unknown as Record<string, (...args: unknown[]) => unknown>)[name];
        if (!original) continue;
        (proto as unknown as Record<string, unknown>)[name] = function (this: unknown, ...args: unknown[]) {
          counters.draws += 1;
          return original.apply(this, args);
        };
      }
    }
  });

  await page.goto('/');
  await scrollPastControlCenter(page);
  // The canvas starts once the browser is idle after load.
  await expect.poll(() => page.evaluate(() => (window as unknown as { __gl: { contexts: number } }).__gl.contexts), {
    timeout: 15_000,
  }).toBe(1);
  await expect.poll(() => page.evaluate(() => (window as unknown as { __gl: { draws: number } }).__gl.draws)).toBeGreaterThan(0);

  // Let the intro finish, then confirm the canvas stays still.
  await page.mouse.move(2, 2);
  await page.waitForTimeout(3500);
  const before = await page.evaluate(() => (window as unknown as { __gl: { draws: number } }).__gl.draws);
  await page.waitForTimeout(2000);
  const after = await page.evaluate(() => (window as unknown as { __gl: { draws: number } }).__gl.draws);
  expect(after - before).toBe(0);

  // Scrolling the whole page never adds a second context.
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => (window as unknown as { __gl: { contexts: number } }).__gl.contexts)).toBe(1);
});
