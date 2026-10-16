import { expect, test, type APIRequestContext } from '@playwright/test';

import { stubControlCenterScene } from './helpers';
import { E2E_OWNER } from './owner';

/**
 * The CMS still drives the redesigned page: an edit in the dashboard appears
 * on the next request, and the design itself is a per-portfolio setting that
 * can be switched back to the original.
 */

test.skip(({ isMobile }) => isMobile, 'Admin behaviour does not depend on the viewport.');

test.beforeEach(async ({ page }) => {
  await stubControlCenterScene(page);
});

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

test('a project that matches no system type gets a plain sheet and stays off the hero drawing', async ({ page }) => {
  await signIn(page.request);
  const created = await page.request.post('/api/admin/projects', {
    data: {
      title: 'Credit Risk Scoring',
      category: 'Machine Learning',
      description: 'Gradient-boosted model that scores loan applications for default risk.',
      highlights: [],
      tech: ['XGBoost'],
      link: '',
      repo: '',
      featured: false,
    },
  });
  expect(created.status()).toBe(201);
  const { item } = (await created.json()) as { item: { id: string } };

  try {
    await page.goto('/');
    const sheet = page.locator('article[id^="sheet-"]', { hasText: 'Credit Risk Scoring' });
    await expect(sheet).toHaveCount(1);
    await expect(sheet.locator('[role="img"]')).toHaveCount(0);
    await expect(sheet.getByRole('button', { name: 'Play the flow' })).toHaveCount(0);
    await expect(page.locator('#top ol')).not.toContainText('Credit Risk Scoring');
  } finally {
    await page.request.delete(`/api/admin/projects/${item.id}`);
  }
});

test('a drawing names a tool only while the project record does', async ({ page }) => {
  await signIn(page.request);
  const list = await page.request.get('/api/admin/projects');
  const { items } = (await list.json()) as { items: Array<Record<string, unknown> & { id: string; title: string; tech: string[] }> };
  const project = items.find((item) => item.title === 'Agentic Browser Orchestrator');
  expect(project, 'seeded agentic project').toBeTruthy();
  if (!project) return;
  const { id, order: _order, ...fields } = project;

  await page.goto('/');
  await expect(page.locator('#sheet-01')).toContainText('Playwright');

  try {
    const tech = fields.tech.filter((name) => name !== 'Playwright');
    const update = await page.request.put(`/api/admin/projects/${id}`, { data: { ...fields, tech } });
    expect(update.status()).toBe(200);
    await page.goto('/');
    await expect(page.locator('#sheet-01')).not.toContainText('Playwright');
  } finally {
    await page.request.put(`/api/admin/projects/${id}`, { data: fields });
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
