'use client';

import * as React from 'react';

import { SpaceBackgroundScene } from '@/components/three/Scene';
import { useFormationTracking } from '@/components/three/formation';
import { useSceneVariant } from './theme';

/**
 * The page-wide background and the scroll watch that drives it.
 *
 * Kept as its own client component so `PortfolioView` can stay a server
 * component: the tracking is a hook, and a hook cannot run there. Making the
 * whole view a client component would have worked too, and cost the server
 * rendering of every section to add one listener.
 */
export function PageBackground() {
  // Read, not received: the visitor can change the theme after this page was
  // rendered, and a prop fixed on the server would keep the old palette.
  const variant = useSceneVariant();
  useFormationTracking();

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0">
      <SpaceBackgroundScene variant={variant} />
    </div>
  );
}
