'use client';

import * as React from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

import { createRandom } from '@/lib/random';
import { cn } from '@/lib/utils';
import { activeFormation, type Formation } from './formation';
import {
  useCanvasMeasureKick,
  usePointerTracking,
  usePrefersReducedMotion,
  viewportPointer,
} from './pointer';

/**
 * The page background, holding a different shape for whatever the reader is
 * looking at: a manifold behind the role, a graph behind an agent project, an
 * embedding cloud behind retrieval, a funnel behind evaluation.
 *
 * One particle system throughout, not one scene per section. The same points
 * are re-targeted and eased into the next shape, so the background reads as a
 * single thing rearranging itself rather than a slideshow of canvases - and
 * only one WebGL context exists for the whole page.
 */

const COUNT = 3600;

type Variant = 'dark' | 'light';

const PALETTES: Record<Variant, { low: THREE.Color; high: THREE.Color }> = {
  dark: { low: new THREE.Color('#0b5c66'), high: new THREE.Color('#00f2fe') },
  light: { low: new THREE.Color('#a8b2ab'), high: new THREE.Color('#1f4d3d') },
};

/** Shapes, each filling the same point budget so morphing is a straight lerp. */
function buildFormation(kind: Formation, out: Float32Array) {
  const random = createRandom(0x9e3779b9);
  const golden = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < COUNT; i += 1) {
    const t = i / (COUNT - 1);
    let x = 0;
    let y = 0;
    let z = 0;

    switch (kind) {
      case 'manifold': {
        // A wide surface; the frame loop adds the travelling waves.
        const side = Math.floor(Math.sqrt(COUNT));
        const col = i % side;
        const row = Math.floor(i / side);
        x = (col / (side - 1) - 0.5) * 30;
        z = (row / (side - 1) - 0.5) * 30;
        y = -3.5;
        break;
      }
      case 'graph': {
        // Hubs with members orbiting them: planner, executor, critic, memory.
        const hubs = 4;
        const hub = i % hubs;
        const angle = (hub / hubs) * Math.PI * 2;
        const hx = Math.cos(angle) * 6.5;
        const hz = Math.sin(angle) * 6.5;
        const hy = hub % 2 === 0 ? 2.2 : -2.2;
        const spread = 2.6 * Math.cbrt(random());
        const theta = random() * Math.PI * 2;
        const phi = Math.acos(2 * random() - 1);
        x = hx + spread * Math.sin(phi) * Math.cos(theta);
        y = hy + spread * Math.cos(phi);
        z = hz + spread * Math.sin(phi) * Math.sin(theta);
        break;
      }
      case 'cloud': {
        // An embedding space: dense core, sparse rim.
        const radius = 9 * Math.cbrt(random());
        const theta = golden * i;
        const phi = Math.acos(1 - 2 * ((i + 0.5) / COUNT));
        x = radius * Math.sin(phi) * Math.cos(theta);
        y = radius * Math.cos(phi) * 0.75;
        z = radius * Math.sin(phi) * Math.sin(theta);
        break;
      }
      case 'rings': {
        // Concentric shells, the shape of a forward pass radiating out.
        const ring = i % 5;
        const radius = 3 + ring * 1.85;
        const angle = golden * i;
        x = Math.cos(angle) * radius;
        z = Math.sin(angle) * radius;
        y = (random() - 0.5) * 1.2 + (ring - 2) * 0.55;
        break;
      }
      case 'helix': {
        // Two strands: a base model and the adapter trained beside it.
        const strand = i % 2 === 0 ? 0 : Math.PI;
        const turn = t * Math.PI * 9;
        x = Math.cos(turn + strand) * 4.6;
        y = (t - 0.5) * 22;
        z = Math.sin(turn + strand) * 4.6;
        break;
      }
      case 'funnel': {
        // Many candidates entering, few leaving: a cone with a throat.
        const depth = t;
        const radius = 10 * (1 - depth) + 0.6;
        const angle = golden * i;
        x = Math.cos(angle) * radius;
        y = 9 - depth * 19;
        z = Math.sin(angle) * radius;
        break;
      }
      case 'pipeline': {
        // Parallel lanes running left to right through stages.
        const lane = i % 7;
        x = (t - 0.5) * 32;
        y = (lane - 3) * 1.6;
        z = (random() - 0.5) * 5;
        break;
      }
    }

    out[i * 3] = x;
    out[i * 3 + 1] = y;
    out[i * 3 + 2] = z;
  }
}

function Field({
  variant,
  intensity,
  reduced,
}: {
  variant: Variant;
  intensity: number;
  reduced: boolean;
}) {
  const pointsRef = React.useRef<THREE.Points>(null);
  const shapeRef = React.useRef<Formation>('manifold');

  const { geometry, target, colors } = React.useMemo(() => {
    const positions = new Float32Array(COUNT * 3);
    const targets = new Float32Array(COUNT * 3);
    const colorArray = new Float32Array(COUNT * 3);

    buildFormation('manifold', targets);
    positions.set(targets);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colorArray, 3));
    return { geometry: geo, target: targets, colors: colorArray };
  }, []);

  React.useEffect(() => () => geometry.dispose(), [geometry]);

  const palette = PALETTES[variant];
  const scratch = React.useMemo(() => new THREE.Color(), []);

  useFrame((state, delta) => {
    const points = pointsRef.current;
    if (!points) return;

    // Re-target only when the section actually changes.
    if (activeFormation.value !== shapeRef.current) {
      shapeRef.current = activeFormation.value;
      buildFormation(shapeRef.current, target);
    }

    const time = reduced ? 0 : state.clock.elapsedTime;
    const position = geometry.attributes.position as THREE.BufferAttribute;
    const colorAttr = geometry.attributes.color as THREE.BufferAttribute;
    const array = position.array as Float32Array;

    // Frame-rate independent easing towards the current shape.
    const ease = 1 - Math.pow(0.0015, Math.min(delta, 0.05));

    const pointerX = viewportPointer.x * 13;
    const pointerY = viewportPointer.y * 8;
    const isManifold = shapeRef.current === 'manifold';

    for (let i = 0; i < COUNT; i += 1) {
      const ix = i * 3;
      let tx = target[ix];
      let ty = target[ix + 1];
      const tz = target[ix + 2];

      // The manifold is the one shape that keeps moving once settled.
      if (isManifold && !reduced) {
        ty +=
          Math.sin(tx * 0.3 + time * 0.55) * 0.9 +
          Math.cos(tz * 0.26 - time * 0.4) * 0.75;
      }

      // The cursor lifts whatever is near it, in every shape.
      const dx = array[ix] - pointerX;
      const dy = array[ix + 1] - pointerY;
      const falloff = Math.exp(-(dx * dx + dy * dy) * 0.02);
      ty += falloff * 2.6;
      tx += dx * falloff * 0.12;

      array[ix] += (tx - array[ix]) * ease;
      array[ix + 1] += (ty - array[ix + 1]) * ease;
      array[ix + 2] += (tz - array[ix + 2]) * ease;

      const lift = THREE.MathUtils.clamp((array[ix + 1] + 8) / 18, 0, 1);
      scratch.copy(palette.low).lerp(palette.high, lift);
      const fade = (0.32 + lift * 0.68) * intensity * (1 + falloff * 1.6);
      colors[ix] = scratch.r * fade;
      colors[ix + 1] = scratch.g * fade;
      colors[ix + 2] = scratch.b * fade;
    }

    position.needsUpdate = true;
    colorAttr.needsUpdate = true;

    if (!reduced) points.rotation.y = Math.sin(time * 0.05) * 0.16;
  });

  return (
    <points ref={pointsRef} geometry={geometry}>
      <pointsMaterial
        vertexColors
        size={0.08}
        sizeAttenuation
        transparent
        opacity={0.92 * intensity}
        depthWrite={false}
        blending={variant === 'dark' ? THREE.AdditiveBlending : THREE.NormalBlending}
        toneMapped={false}
      />
    </points>
  );
}

function FitCamera() {
  const { camera, size } = useThree();
  React.useLayoutEffect(() => {
    const perspective = camera as THREE.PerspectiveCamera;
    if (!perspective.isPerspectiveCamera) return;
    const aspect = size.width / Math.max(1, size.height);
    perspective.position.set(0, 1.2, aspect < 1 ? 30 : 23);
    perspective.lookAt(0, 0, 0);
    perspective.updateProjectionMatrix();
  }, [camera, size.width, size.height]);
  return null;
}

export interface MorphFieldProps {
  className?: string;
  variant?: Variant;
  intensity?: number;
}

export default function MorphField({
  className,
  variant = 'dark',
  intensity = 1,
}: MorphFieldProps) {
  const reduced = usePrefersReducedMotion();
  usePointerTracking();
  useCanvasMeasureKick();

  return (
    <div className={cn('h-full w-full', className)}>
      <Canvas
        dpr={[1, 1.6]}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        camera={{ position: [0, 1.2, 23], fov: 55 }}
        onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
      >
        <FitCamera />
        <Field variant={variant} intensity={intensity} reduced={reduced} />
      </Canvas>
    </div>
  );
}
