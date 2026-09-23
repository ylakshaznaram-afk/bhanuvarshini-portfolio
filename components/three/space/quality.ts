'use client';

import * as React from 'react';
import { useThree } from '@react-three/fiber';

/**
 * Device budget for the background.
 *
 * The environment is the first thing painted and the last thing that should
 * cost anything, so counts are chosen per device rather than drawn once and
 * hoped for. A phone gets the same composition at a fraction of the geometry -
 * simplified, not switched off.
 */

export type Tier = 'high' | 'medium' | 'phone' | 'low';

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
  // A phone looks through a frame about a quarter as wide as a desktop's, so it
  // sees only a fraction of whatever is drawn. With the old low budget that left
  // a few stray specks and one wireframe, where the desktop has a full field.
  // These counts give it the desktop's density on its own screen; the cost that
  // actually matters on a phone is pixel ratio, and that stays capped.
  phone: { tier: 'phone', stars: 3800, drift: 1900, fragments: 9, maxDpr: 1.5, coreDetail: true },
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

  // Only a phone that reports genuinely little memory drops to the low budget.
  // iOS reports neither figure, so an iPhone is judged a phone, not a weak one.
  if (coarse || narrow) return memory <= 2 ? 'low' : 'phone';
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
 * How far to draw the side-placed objects in towards the centre: 1 on any
 * desktop or laptop frame, down to about 0.35 on a portrait phone.
 *
 * The camera's field of view is vertical, so a narrower screen crops the sides
 * away: anything placed out beside the copy on a desktop sits off-screen on a
 * phone. Multiplying x by this holds each object at a steady fraction of the
 * frame's width, so the phone gets the desktop's composition. Frames 1.3:1 and
 * wider - every desktop and laptop - keep the original placement untouched.
 */
const DESKTOP_ASPECT = 1.3;

export function usePortraitFactor(): number {
  const aspect = useThree((state) => state.size.width / Math.max(1, state.size.height));
  return Math.min(1, aspect / DESKTOP_ASPECT);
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
