'use client';

import * as React from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';

import { cn } from '@/lib/utils';
import {
  useCanvasMeasureKick,
  usePointerTracking,
  usePrefersReducedMotion,
  viewportPointer,
} from '../pointer';
import { Core } from './Core';
import { DriftField } from './DriftField';
import { Fragments } from './Fragments';
import { Rig } from './Rig';
import { Starfield } from './Starfield';
import { useBudget, usePageVisible } from './quality';

/**
 * The page environment: four depth layers, one camera rig, one canvas.
 *
 * Composition only - every layer owns its own geometry and frame work, so this
 * file stays the place you come to understand what is on screen rather than how
 * any of it is drawn.
 *
 * Reading order, far to near:
 *   Starfield  - three shells of stars, almost still
 *   Fragments  - wireframe structures giving the volume a sense of scale
 *   DriftField - dust that parallaxes against the cursor
 *   Core       - the focal object, rim-lit and off-centre
 */

const PALETTES = {
  dark: { tint: '#2e6f88', accent: '#00f2fe', highlight: '#10b981', fog: '#030509' },
  light: { tint: '#9aa79f', accent: '#1f4d3d', highlight: '#37554a', fog: '#f2f1ec' },
} as const;

/**
 * Normalised scroll through the whole document, plus how fast the cursor is
 * moving. Both are refs: they are read every frame and must never re-render
 * the tree to change.
 */
function useEnvironmentInput(enabled: boolean) {
  const scroll = React.useRef(0);
  const energy = React.useRef(0);

  React.useEffect(() => {
    if (!enabled) return undefined;

    let frame = 0;
    let queued = false;
    let lastX = viewportPointer.x;
    let lastY = viewportPointer.y;

    const readScroll = () => {
      queued = false;
      const travel = document.documentElement.scrollHeight - window.innerHeight;
      scroll.current = travel > 0 ? Math.min(1, Math.max(0, window.scrollY / travel)) : 0;
    };

    const onScroll = () => {
      if (queued) return;
      queued = true;
      frame = requestAnimationFrame(readScroll);
    };

    // Pointer speed decays continuously, so a flick raises it and stillness
    // returns the scene to calm without any timer to cancel.
    const decay = window.setInterval(() => {
      const dx = viewportPointer.x - lastX;
      const dy = viewportPointer.y - lastY;
      lastX = viewportPointer.x;
      lastY = viewportPointer.y;
      const speed = Math.min(1, Math.hypot(dx, dy) * 9);
      energy.current = Math.max(speed, energy.current * 0.86);
    }, 60);

    readScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);

    return () => {
      cancelAnimationFrame(frame);
      window.clearInterval(decay);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [enabled]);

  return { scroll, energy };
}

export interface SpaceBackgroundProps {
  className?: string;
  variant?: 'dark' | 'light';
}

export default function SpaceBackground({
  className,
  variant = 'dark',
}: SpaceBackgroundProps) {
  const reduced = usePrefersReducedMotion();
  const budget = useBudget();
  const visible = usePageVisible();

  usePointerTracking();
  useCanvasMeasureKick();

  const { scroll, energy } = useEnvironmentInput(!reduced);

  const palette = PALETTES[variant];
  const colors = React.useMemo(
    () => ({
      tint: new THREE.Color(palette.tint),
      accent: new THREE.Color(palette.accent),
      highlight: new THREE.Color(palette.highlight),
    }),
    [palette],
  );

  return (
    <div className={cn('h-full w-full', className)}>
      <Canvas
        // Capped per device: pixel ratio is the single biggest cost on a phone.
        dpr={[1, budget.maxDpr]}
        gl={{ antialias: budget.tier !== 'low', alpha: true, powerPreference: 'high-performance' }}
        camera={{ position: [0, 0, 14], fov: 58, near: 0.1, far: 600 }}
        // Parked while the tab is hidden, and reduced motion gets a single
        // frame: the composition still renders, it simply does not animate.
        frameloop={reduced || !visible ? 'demand' : 'always'}
        // The Canvas sets pointer-events back to auto on its own container,
        // which overrides the pointer-events-none on the fixed layer around it.
        // That layer paints above any section that is not itself positioned,
        // so without this it swallowed every click and tap on those sections -
        // Run both, the retrieval modes, the certificate links. The cursor
        // tracking listens on window and never needed the canvas to be hit.
        style={{ pointerEvents: 'none' }}
        onCreated={({ gl, scene }) => {
          gl.setClearColor(0x000000, 0);
          // Fog does the atmospheric falloff that sells distance, and costs
          // nothing next to a depth-of-field pass.
          scene.fog = new THREE.Fog(palette.fog, 40, 260);
        }}
      >
        <Rig scroll={scroll} energy={energy} />

        <Starfield count={budget.stars} tint={colors.tint} />
        <Fragments count={budget.fragments} tint={colors.accent} />
        <DriftField count={budget.drift} tint={colors.tint} energy={energy} />
        <Core
          accent={colors.accent}
          highlight={colors.highlight}
          detail={budget.coreDetail}
          scroll={scroll}
        />
      </Canvas>
    </div>
  );
}
