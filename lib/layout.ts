import { PROFILES } from './content';
import type { Portfolio, PortfolioLayout } from './types';

/**
 * The design a portfolio renders with.
 *
 * A record that names its layout wins - that is the switch in Admin › Settings.
 * Records saved before layouts existed fall back to the seed profile with the
 * same username, which is what keeps one client's redesign off another
 * client's site: each deployment's live record is matched to its own profile.
 * Anyone else (a collaborator who registered later) gets the original design.
 */
export function resolveLayout(
  portfolio: Pick<Portfolio, 'layout' | 'username'>,
): PortfolioLayout {
  if (portfolio.layout === 'classic' || portfolio.layout === 'exploded') {
    return portfolio.layout;
  }
  return PROFILES[portfolio.username.toLowerCase()]?.layout ?? 'classic';
}
