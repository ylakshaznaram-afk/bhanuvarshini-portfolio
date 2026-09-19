import { bhanuVarshini } from './bhanuvarshini';
import { chetanAnand } from './chetananand';
import type { ClientContent } from './types';

export type { ClientContent } from './types';

/**
 * Every client this codebase can seed, keyed by the value of SEED_PROFILE.
 *
 * One repository serves all of them. Each deployment points at its own database
 * and names its profile here, so a fix to the app reaches every client without
 * the content being copied alongside the code.
 */
export const PROFILES: Record<string, ClientContent> = {
  bhanuvarshini: bhanuVarshini,
  chetananand: chetanAnand,
};

const FALLBACK_PROFILE = 'bhanuvarshini';

/**
 * Resolves the profile this deployment should seed.
 *
 * An unrecognised name throws rather than quietly falling back: seeding one
 * client's database with another client's CV is the one failure here that
 * nobody would notice until the site was already public.
 */
export function getSeedContent(): ClientContent {
  const requested = process.env.SEED_PROFILE?.trim().toLowerCase();
  if (!requested) return PROFILES[FALLBACK_PROFILE];

  const content = PROFILES[requested];
  if (!content) {
    throw new Error(
      `SEED_PROFILE is set to "${requested}", which is not a known profile. ` +
        `Available profiles: ${Object.keys(PROFILES).join(', ')}.`,
    );
  }
  return content;
}
