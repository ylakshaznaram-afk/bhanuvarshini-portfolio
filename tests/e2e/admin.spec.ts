import { expect, test, type APIRequestContext } from '@playwright/test';

import { E2E_OWNER } from './owner';

/**
 * The CMS still drives the redesigned page: an edit in the dashboard appears
 * on the next request, and the design itself is a per-portfolio setting that
 * can be switched back to the original.
 */

test.skip(({ isMobile }) => isMobile, 'Admin behaviour does not depend on the viewport.');

async function signIn(request: APIRequestContext) {
  const response = await request.post('/api/auth/login', { data: E2E_OWNER });
  expect(response.status(), 'sign in with the e2e owner account').toBe(200);
}

async function setLayout(request: APIRequestContext, layout: 'classic' | 'exploded') {
  const response = await request.put('/api/admin/settings', {
    data: { username: 'bhanuvarshini', published: true, layout },
  });
  expect(response.status()).toBe(200);
}

test('the design can be switched per portfolio, and back', async ({ page }) => {
  await signIn(page.request);

  await setLayout(page.request, 'classic');
  await page.goto('/');
  await expect(page.locator('.folio')).toHaveCount(1);
  await expect(page.locator('.drafting')).toHaveCount(0);

  await setLayout(page.request, 'exploded');
  await page.goto('/');
  await expect(page.locator('.drafting')).toHaveCount(1);
  await expect(page.locator('#sheet-01')).toHaveCount(1);
});

test('a project edited in the dashboard appears on the page without a deploy', async ({ page }) => {
  await signIn(page.request);
  const list = await page.request.get('/api/admin/projects');
  const { items } = (await list.json()) as { items: Array<Record<string, unknown> & { id: string; title: string }> };
  const project = items.find((item) => item.title === 'Distributed Evaluation Harness');
  expect(project, 'seeded evaluation project').toBeTruthy();
  if (!project) return;

  const { id, order: _order, ...fields } = project;
  const edited = { ...fields, title: 'Distributed Evaluation Harness (edited)', role: 'Owned the replay pipeline' };

  try {
    const update = await page.request.put(`/api/admin/projects/${id}`, { data: edited });
    expect(update.status()).toBe(200);

    await page.goto('/');
    const sheet = page.locator('article[id^="sheet-"]', { hasText: 'Distributed Evaluation Harness (edited)' });
    await expect(sheet).toHaveCount(1);
    // An optional case-study field appears only once it has been written.
    await expect(sheet).toContainText('Owned the replay pipeline');
  } finally {
    await page.request.put(`/api/admin/projects/${id}`, { data: { ...fields, role: '' } });
  }
});

test('the dashboard offers the design switch and the case-study fields', async ({ page }) => {
  await signIn(page.request);
  await page.goto('/admin/settings');
  await expect(page.getByLabel('Page design')).toHaveValue('exploded');

  await page.goto('/admin/projects');
  await page.getByRole('button', { name: /edit/i }).first().click();
  for (const label of ['Where it was built', 'Your role', 'The problem', 'Approach', 'Why it mattered']) {
    await expect(page.getByLabel(label)).toBeVisible();
  }
});
