import 'server-only';

import { neon } from '@neondatabase/serverless';

import type { DatabaseShape } from './types';

/**
 * Postgres backend for the portfolio store.
 *
 * The whole store is one JSON document, so it lives in a single row rather than
 * a wide relational schema. That keeps the swap from the JSON file honest: the
 * shape the rest of the app sees is identical, and `lib/db.ts` is still the
 * only module that knows where data comes from.
 *
 * Writes use optimistic concurrency. Two admins saving at the same moment would
 * otherwise read the same document and the slower write would silently discard
 * the faster one; instead the UPDATE is guarded on the revision it read, and a
 * losing write retries against fresh data.
 */

const ROW_ID = 'main';
const MAX_WRITE_ATTEMPTS = 5;

function sql() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set.');
  return neon(url);
}

let schemaReady: Promise<void> | null = null;

async function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = (async () => {
      const db = sql();
      await db`
        CREATE TABLE IF NOT EXISTS portfolio_state (
          id text PRIMARY KEY,
          doc jsonb NOT NULL,
          revision bigint NOT NULL DEFAULT 1,
          updated_at timestamptz NOT NULL DEFAULT now()
        )
      `;
    })().catch((error) => {
      // Let a later call retry rather than caching the failure forever.
      schemaReady = null;
      throw error;
    });
  }
  return schemaReady;
}

export async function pgRead(): Promise<{ doc: DatabaseShape; revision: number } | null> {
  await ensureSchema();
  const db = sql();
  const rows = (await db`
    SELECT doc, revision FROM portfolio_state WHERE id = ${ROW_ID}
  `) as Array<{ doc: DatabaseShape; revision: string | number }>;

  if (!rows.length) return null;
  return { doc: rows[0].doc, revision: Number(rows[0].revision) };
}

/** Creates the first row. Returns false if another instance won the race. */
export async function pgSeed(doc: DatabaseShape): Promise<boolean> {
  await ensureSchema();
  const db = sql();
  const rows = (await db`
    INSERT INTO portfolio_state (id, doc, revision)
    VALUES (${ROW_ID}, ${JSON.stringify(doc)}::jsonb, 1)
    ON CONFLICT (id) DO NOTHING
    RETURNING id
  `) as unknown[];
  return rows.length > 0;
}

/**
 * Applies `mutator` to the current document and stores the result, retrying if
 * someone else committed in between.
 */
export async function pgMutate<T>(
  mutator: (doc: DatabaseShape) => T | Promise<T>,
  seed: () => Promise<DatabaseShape>,
): Promise<T> {
  await ensureSchema();
  const db = sql();

  for (let attempt = 0; attempt < MAX_WRITE_ATTEMPTS; attempt += 1) {
    let current = await pgRead();
    if (!current) {
      await pgSeed(await seed());
      current = await pgRead();
      if (!current) throw new Error('Could not initialise the portfolio store.');
    }

    const result = await mutator(current.doc);

    const updated = (await db`
      UPDATE portfolio_state
      SET doc = ${JSON.stringify(current.doc)}::jsonb,
          revision = revision + 1,
          updated_at = now()
      WHERE id = ${ROW_ID} AND revision = ${current.revision}
      RETURNING revision
    `) as unknown[];

    if (updated.length > 0) return result;
    // Someone else wrote first - loop and re-apply against their version.
  }

  throw new Error('The portfolio store is busy. Please try that change again.');
}
