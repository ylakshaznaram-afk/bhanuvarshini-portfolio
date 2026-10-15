import { getSeedContent } from './content';
import type { ClientContent } from './content';
import type { Portfolio, PortfolioLayout } from './types';

/**
 * The design a portfolio renders with.
 *
 * A record that names its layout wins - that is the switch in Admin › Settings.
 * Records saved before layouts existed fall back to this deployment's own seed
 * profile, and only when the username matches it, which is what keeps one
 * client's redesign off another client's site: an account that registers
 * another client's username on this deployment does not inherit their design.
 * Anyone else (a collaborator who registered later) gets the original design.
 */
export function resolveLayout(
  portfolio: Pick<Portfolio, 'layout' | 'username'>,
): PortfolioLayout {
  if (portfolio.layout === 'classic' || portfolio.layout === 'exploded') {
    return portfolio.layout;
  }
  let seed: ClientContent;
  try {
    seed = getSeedContent();
  } catch {
    return 'classic';
  }
  return portfolio.username.toLowerCase() === seed.username.toLowerCase() ? seed.layout : 'classic';
}
