'use client';

import * as React from 'react';

/**
 * Device budget for the background.
 *
 * The environment is the first thing painted and the last thing that should
 * cost anything, so counts are chosen per device rather than drawn once and
 * hoped for. A phone gets the same composition at a fraction of the geometry -
 * simplified, not switched off.
 */

export type Tier = 'high' | 'medium' | 'low';

export interface Budget {
  tier: Tier;
  stars: number;
  drift: number;
  fragments: number;
  /** Upper device-pixel-ratio bound; the single biggest cost on retina phones. */
  maxDpr: number;
  /** Whether the focal object carries its inner detail geometry. */
  coreDetail: boolean;
}

const BUDGETS: Record<Tier, Budget> = {
  high: { tier: 'high', stars: 5200, drift: 2600, fragments: 9, maxDpr: 1.75, coreDetail: true },
  medium: { tier: 'medium', stars: 2800, drift: 1300, fragments: 6, maxDpr: 1.5, coreDetail: true },
  low: { tier: 'low', stars: 1400, drift: 600, fragments: 3, maxDpr: 1.25, coreDetail: false },
};

/**
 * Best-effort device classification.
 *
 * `deviceMemory` and `hardwareConcurrency` are advisory and absent in some
 * browsers, so every check falls back to the safer tier rather than assuming
 * the machine is fast.
 */
function classify(): Tier {
  if (typeof window === 'undefined') return 'medium';

  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const narrow = window.innerWidth < 768;
  const cores = navigator.hardwareConcurrency ?? 4;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;

  if (coarse || narrow) return cores >= 8 && memory >= 6 ? 'medium' : 'low';
  if (cores <= 4 || memory <= 4) return 'medium';
  return 'high';
}

export function useBudget(): Budget {
  // Starts at medium so the first paint is identical on server and client, then
  // settles once the device can actually be measured.
  const [tier, setTier] = React.useState<Tier>('medium');

  React.useEffect(() => {
    const sync = () => setTier(classify());
    sync();
    window.addEventListener('resize', sync);
    return () => window.removeEventListener('resize', sync);
  }, []);

  return BUDGETS[tier];
}

/**
 * True while the tab is hidden, so the render loop can be parked.
 *
 * A background animating in a tab nobody is looking at is pure battery cost.
 */
export function usePageVisible(): boolean {
  const [visible, setVisible] = React.useState(true);

  React.useEffect(() => {
    const sync = () => setVisible(document.visibilityState === 'visible');
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, []);

  return visible;
}
