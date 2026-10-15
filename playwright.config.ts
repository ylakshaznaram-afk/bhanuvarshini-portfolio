import fs from 'node:fs';

import { defineConfig, devices } from '@playwright/test';

import { E2E_OWNER } from './tests/e2e/owner';

/**
 * End-to-end tests against a production build.
 *
 *   npm run build && npm run test:e2e
 *
 * The server runs on its own port with its own throwaway JSON store
 * (.data-e2e, wiped on every start), seeded from Bhanu's profile with the
 * credentials below. The tests submit the contact form and flip settings, so
 * they must never reach a real database: the run refuses to start while
 * DATABASE_URL is set anywhere it would be picked up.
 */

const PORT = Number(process.env.E2E_PORT ?? 3210);


function databaseConfigured(): boolean {
  if (process.env.DATABASE_URL) return true;
  for (const file of ['.env', '.env.local', '.env.production', '.env.production.local']) {
    try {
      // [ \t] rather than \s: an empty value must not reach onto the next line.
      const match = fs.readFileSync(file, 'utf8').match(/^[ \t]*DATABASE_URL[ \t]*=[ \t]*(\S+)/m);
      if (match && match[1] !== '""' && match[1] !== "''") return true;
    } catch {
      // No such file.
    }
  }
  return false;
}

if (databaseConfigured()) {
  throw new Error(
    'DATABASE_URL is set. The end-to-end tests write to the store, so run them without a database configured.',
  );
}

export default defineConfig({
  testDir: './tests/e2e',
  // One server and one store: run serially so tests never race each other.
  workers: 1,
  fullyParallel: false,
  retries: 0,
  reporter: [['list']],
  timeout: 45_000,
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    // Software WebGL, so the drawings render on machines and CI without a GPU.
    launchOptions: { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'phone', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: `rm -rf .data-e2e && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 90_000,
    env: {
      PORTFOLIO_DATA_DIR: '.data-e2e',
      SEED_PROFILE: 'bhanuvarshini',
      SEED_OWNER_EMAIL: E2E_OWNER.email,
      SEED_OWNER_PASSWORD: E2E_OWNER.password,
      AUTH_SECRET: 'e2e-only-secret-not-used-anywhere-else-0123456789',
    },
  },
});
