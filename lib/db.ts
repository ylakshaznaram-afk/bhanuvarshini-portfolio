import 'server-only';

import fs from 'node:fs/promises';
import path from 'node:path';

import { pgMutate, pgRead, pgSeed } from './db-postgres';
import { hashPassword } from './crypto';
import { getSeedContent } from './content';
import { DEFAULT_USERNAME, createBlankPortfolio, createSeedPortfolio } from './seed';
import type { ContactMessage, DatabaseShape, Portfolio, User } from './types';
import { createId } from './utils';

// PORTFOLIO_DATA_DIR moves the JSON store, so the end-to-end tests can run
// against a throwaway copy instead of the one you develop with.
const DATA_DIR = process.env.PORTFOLIO_DATA_DIR
  ? path.resolve(process.env.PORTFOLIO_DATA_DIR)
  : path.join(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'portfolio-db.json');
const DB_VERSION = 1;

/**
 * The JSON file is the source of truth, so swapping this module for
 * Prisma/Supabase later only touches this file.
 *
 * The cache and the write queue hang off `globalThis` on purpose. Next bundles
 * server components and route handlers separately, so a plain module-level
 * `let` gives each of them its own copy: an admin write through a route handler
 * would leave the page's copy stale, and two copies of the write queue could
 * clobber each other. One global instance keeps every caller consistent, and
 * the mtime check below additionally catches writes from another process.
 */
interface DbState {
  cache: DatabaseShape | null;
  mtimeMs: number;
  loading: Promise<DatabaseShape> | null;
  writeChain: Promise<unknown>;
}

const STATE_KEY = Symbol.for('neural-portfolio.db-state');
const globalState = globalThis as unknown as Record<symbol, DbState | undefined>;

const state: DbState = (globalState[STATE_KEY] ??= {
  cache: null,
  mtimeMs: 0,
  loading: null,
  writeChain: Promise.resolve(),
});

async function fileMtime(): Promise<number> {
  try {
    return (await fs.stat(DB_FILE)).mtimeMs;
  } catch {
    return 0;
  }
}

/**
 * The seed password must come from the environment in production. A default
 * committed to the repository would be a publicly known admin credential on
 * every deployment, so this fails loudly instead - matching `getAuthSecret`.
 */
function seedPassword(): string {
  const fromEnv = process.env.SEED_OWNER_PASSWORD;
  if (fromEnv && fromEnv.length >= 8) return fromEnv;
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'SEED_OWNER_PASSWORD must be set (8+ characters) before the first production boot.',
    );
  }
  return 'ChangeMe!Local2026';
}

async function seedDatabase(): Promise<DatabaseShape> {
  const ownerId = createId('usr');
  const password = seedPassword();

  // Taken from the selected profile rather than hardcoded, so a second client's
  // deployment does not create an owner account carrying the first client's
  // name and address.
  const content = getSeedContent();
  const email = process.env.SEED_OWNER_EMAIL || content.profile.email;

  const owner: User = {
    id: ownerId,
    username: DEFAULT_USERNAME,
    name: content.profile.name,
    email,
    passwordHash: await hashPassword(password),
    role: 'owner',
    createdAt: new Date().toISOString(),
  };

  return {
    version: DB_VERSION,
    users: [owner],
    portfolios: [createSeedPortfolio(ownerId)],
    messages: [],
    settings: {
      defaultUsername: DEFAULT_USERNAME,
      allowRegistration: process.env.ALLOW_REGISTRATION !== 'false',
    },
  };
}

async function load(): Promise<DatabaseShape> {
  try {
    const raw = await fs.readFile(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as DatabaseShape;
    if (parsed?.version === DB_VERSION && Array.isArray(parsed.users)) {
      return parsed;
    }
  } catch {
    // Missing or corrupt file - fall through to a fresh seed.
  }
  const seeded = await seedDatabase();
  await persist(seeded);
  return seeded;
}

async function persist(db: DatabaseShape): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  // Write-then-rename so a reader never observes a half-written file.
  const tmp = `${DB_FILE}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(db, null, 2), 'utf8');
  await fs.rename(tmp, DB_FILE);
  state.mtimeMs = await fileMtime();
}

/**
 * Postgres in any environment that provides DATABASE_URL, the JSON file
 * otherwise. Serverless hosts have no writable disk, so production must use the
 * database; local development keeps working with no database to install.
 */
const postgresEnabled = () => Boolean(process.env.DATABASE_URL);

export async function getDb(): Promise<DatabaseShape> {
  if (postgresEnabled()) {
    // No cache here on purpose: a serverless instance cannot know when another
    // instance has written, and a single indexed read is cheap.
    const existing = await pgRead();
    if (existing) return existing.doc;

    const seeded = await seedDatabase();
    await pgSeed(seeded);
    return (await pgRead())?.doc ?? seeded;
  }

  if (state.cache && (await fileMtime()) === state.mtimeMs) {
    return state.cache;
  }
  if (!state.loading) {
    state.loading = load()
      .then(async (db) => {
        state.cache = db;
        state.mtimeMs = await fileMtime();
        state.loading = null;
        return db;
      })
      .catch((error) => {
        state.loading = null;
        throw error;
      });
  }
  return state.loading;
}

/**
 * Serialised read-modify-write. Every mutation goes through here so concurrent
 * admin requests can never interleave and lose an update.
 */
export async function mutateDb<T>(
  mutator: (db: DatabaseShape) => T | Promise<T>,
): Promise<T> {
  if (postgresEnabled()) {
    // Concurrency is handled by the revision guard inside pgMutate.
    return pgMutate((doc) => {
      doc.version = DB_VERSION;
      return mutator(doc);
    }, seedDatabase);
  }

  const run = state.writeChain.then(async () => {
    const db = await getDb();
    const result = await mutator(db);
    db.version = DB_VERSION;
    state.cache = db;
    await persist(db);
    return result;
  });
  state.writeChain = run.catch(() => undefined);
  return run;
}

export async function findUserByEmail(email: string): Promise<User | undefined> {
  const db = await getDb();
  const needle = email.trim().toLowerCase();
  return db.users.find((user) => user.email.toLowerCase() === needle);
}

export async function findUserByUsername(username: string): Promise<User | undefined> {
  const db = await getDb();
  const needle = username.trim().toLowerCase();
  return db.users.find((user) => user.username.toLowerCase() === needle);
}

export async function findUserById(id: string): Promise<User | undefined> {
  const db = await getDb();
  return db.users.find((user) => user.id === id);
}

export async function getPortfolioByUsername(
  username: string,
): Promise<Portfolio | undefined> {
  const db = await getDb();
  const needle = username.trim().toLowerCase();
  return db.portfolios.find(
    (portfolio) => portfolio.username.toLowerCase() === needle,
  );
}

export async function getPortfolioByUserId(userId: string): Promise<Portfolio | undefined> {
  const db = await getDb();
  return db.portfolios.find((portfolio) => portfolio.userId === userId);
}

export async function getDefaultPortfolio(): Promise<Portfolio | undefined> {
  const db = await getDb();
  return (
    (await getPortfolioByUsername(db.settings.defaultUsername)) ?? db.portfolios[0]
  );
}

export async function listPortfolios(): Promise<Portfolio[]> {
  const db = await getDb();
  return db.portfolios;
}

export async function createUserWithPortfolio(input: {
  name: string;
  email: string;
  username: string;
  password: string;
}): Promise<User> {
  const passwordHash = await hashPassword(input.password);
  return mutateDb((db) => {
    const user: User = {
      id: createId('usr'),
      username: input.username,
      name: input.name,
      email: input.email,
      passwordHash,
      role: 'member',
      createdAt: new Date().toISOString(),
    };
    db.users.push(user);
    db.portfolios.push(
      createBlankPortfolio(user.id, user.username, user.name, user.email),
    );
    return user;
  });
}

export async function saveContactMessage(
  message: Omit<ContactMessage, 'id' | 'createdAt' | 'read'>,
): Promise<ContactMessage> {
  return mutateDb((db) => {
    const record: ContactMessage = {
      ...message,
      id: createId('msg'),
      read: false,
      createdAt: new Date().toISOString(),
    };
    db.messages.unshift(record);
    db.messages = db.messages.slice(0, 500);
    return record;
  });
}

export async function listMessagesFor(username: string): Promise<ContactMessage[]> {
  const db = await getDb();
  return db.messages.filter((message) => message.portfolioUsername === username);
}

/** Test/dev helper: wipe the JSON store so the next read re-seeds it. */
export async function resetDb(): Promise<void> {
  state.cache = null;
  state.loading = null;
  state.mtimeMs = 0;
  await fs.rm(DB_FILE, { force: true });
}
