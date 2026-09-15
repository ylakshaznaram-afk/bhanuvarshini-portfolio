/**
 * Kept apart from `lib/auth.ts` so the Edge proxy can read the signing secret
 * without pulling in `next/headers` and the database layer, which cannot run
 * there. `lib/auth.ts` re-exports this, so callers see no difference.
 */
export function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (secret && secret.length >= 16) return secret;
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'AUTH_SECRET must be set to a random string of at least 16 characters in production.',
    );
  }
  // Deterministic development fallback so a zero-config preview still works.
  return 'neural-portfolio-development-secret-do-not-use-in-production';
}
