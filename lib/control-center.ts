import { getSeedContent } from './content';

export const CONTROL_CENTER_PATH = '/control-center';

/**
 * Where a portfolio's 3D control center lives, or null when it has none.
 *
 * Only the deployment's own client has one, and only on their own record:
 * the page is static and personal, so another account on the same deployment
 * must not be pointed at it.
 */
export function controlCenterFor(username: string): string | null {
  try {
    const seed = getSeedContent();
    return seed.controlCenter && seed.username.toLowerCase() === username.toLowerCase() ? CONTROL_CENTER_PATH : null;
  } catch {
    return null;
  }
}
