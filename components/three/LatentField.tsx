'use client';

import * as React from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

import { cn } from '@/lib/utils';
import {
  heroScroll,
  useCanvasMeasureKick,
  useHeroScrollTracking,
  usePointerTracking,
  usePrefersReducedMotion,
  viewportPointer,
} from './pointer';

/**
 * A latent surface: a lattice of points holding a shape that breathes, with the
 * cursor pushing a ripple through it.
 *
 * Deliberately a different object from the neural network - that one is a graph
 * of discrete nodes and edges, this is a continuous field. For an engineer who
 * works on embeddings and retrieval it also reads as the thing itself: a
 * manifold with a disturbance travelling across it.
 *
 * Every vertex is displaced on the CPU into one shared buffer, which is one
 * attribute upload per frame rather than one draw call per point.
 */

const GRID = 96;
const SPAN = 26;

type Variant = 'dark' | 'light';

const PALETTES: Record<Variant, { low: THREE.Color; high: THREE.Color }> = {
  dark: { low: new THREE.Color('#1b3a6b'), high: new THREE.Color('#5eead4') },
  light: { low: new THREE.Color('#9aa79f'), high: new THREE.Color('#1f4d3d') },
};

function Lattice({
  variant,
  intensity,
  reduced,
}: {
  variant: Variant;
  intensity: number;
  reduced: boolean;
}) {
  const pointsRef = React.useRef<THREE.Points>(null);

  // The flat lattice, kept so each frame displaces from rest rather than from
  // the previous frame, which would drift.
  const { geometry, base, colors } = React.useMemo(() => {
    const count = GRID * GRID;
    const positions = new Float32Array(count * 3);
    const rest = new Float32Array(count * 2);
    const colorArray = new Float32Array(count * 3);
    const sizes = new Float32Array(count);

    let i = 0;
    for (let row = 0; row < GRID; row += 1) {
      for (let col = 0; col < GRID; col += 1) {
        const x = (col / (GRID - 1) - 0.5) * SPAN;
        const y = (row / (GRID - 1) - 0.5) * SPAN;
        rest[i * 2] = x;
        rest[i * 2 + 1] = y;
        positions[i * 3] = x;
        positions[i * 3 + 1] = y;
        positions[i * 3 + 2] = 0;
        // Thin the lattice towards the rim so it reads as a field rather than
        // a rectangle with hard edges.
        const radial = Math.hypot(x, y) / (SPAN * 0.5);
        sizes[i] = Math.max(0, 1 - radial * 0.85) * 0.09 + 0.012;
        i += 1;
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colorArray, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    return { geometry: geo, base: rest, colors: colorArray };
  }, []);

  React.useEffect(() => () => geometry.dispose(), [geometry]);

  const palette = PALETTES[variant];
  const scratch = React.useMemo(() => new THREE.Color(), []);

  useFrame((state) => {
    const points = pointsRef.current;
    if (!points) return;

    const time = reduced ? 0 : state.clock.elapsedTime;
    const position = geometry.attributes.position as THREE.BufferAttribute;
    const colorAttr = geometry.attributes.color as THREE.BufferAttribute;

    // The cursor, projected onto the lattice plane.
    const pointerX = viewportPointer.x * (SPAN * 0.55);
    const pointerY = viewportPointer.y * (SPAN * 0.4);

    const count = GRID * GRID;
    for (let i = 0; i < count; i += 1) {
      const x = base[i * 2];
      const y = base[i * 2 + 1];

      // Two travelling waves: the surface itself.
      let z =
        Math.sin(x * 0.34 + time * 0.55) * 0.75 +
        Math.cos(y * 0.29 - time * 0.42) * 0.62 +
        Math.sin((x + y) * 0.17 + time * 0.3) * 0.4;

      // The disturbance the cursor drags across it.
      const dx = x - pointerX;
      const dy = y - pointerY;
      const falloff = Math.exp(-(dx * dx + dy * dy) * 0.012);
      z += falloff * 3.4;

      position.setZ(i, z);

      // Height drives colour, so the crests light up as the wave passes.
      const lift = THREE.MathUtils.clamp((z + 1.8) / 4.6, 0, 1);
      scratch.copy(palette.low).lerp(palette.high, lift);
      colorArray(colors, i, scratch, lift, falloff, intensity);
    }

    position.needsUpdate = true;
    colorAttr.needsUpdate = true;

    // A slow drift, plus the hero's scroll pulling the surface away.
    points.rotation.z = reduced ? 0 : Math.sin(time * 0.05) * 0.06;
    points.position.z = -heroScroll.value * 6;
  });

  return (
    <points ref={pointsRef} geometry={geometry} rotation={[-1.02, 0, 0]}>
      <pointsMaterial
        vertexColors
        size={0.085}
        sizeAttenuation
        transparent
        opacity={0.95 * intensity}
        depthWrite={false}
        blending={variant === 'dark' ? THREE.AdditiveBlending : THREE.NormalBlending}
        toneMapped={false}
      />
    </points>
  );
}

/** Writes one point's colour, brightened where the cursor is passing. */
function colorArray(
  target: Float32Array,
  index: number,
  color: THREE.Color,
  lift: number,
  falloff: number,
  intensity: number,
) {
  const boost = 1 + falloff * 1.8;
  const fade = (0.35 + lift * 0.65) * intensity * boost;
  target[index * 3] = color.r * fade;
  target[index * 3 + 1] = color.g * fade;
  target[index * 3 + 2] = color.b * fade;
}

/** Keeps the lattice framed as the canvas changes shape. */
function FitCamera() {
  const { camera, size } = useThree();
  React.useLayoutEffect(() => {
    const perspective = camera as THREE.PerspectiveCamera;
    if (!perspective.isPerspectiveCamera) return;
    const aspect = size.width / Math.max(1, size.height);
    perspective.position.set(0, 1.6, aspect < 1 ? 15 : 12.5);
    perspective.lookAt(0, 0, 0);
    perspective.updateProjectionMatrix();
  }, [camera, size.width, size.height]);
  return null;
}

export interface LatentFieldProps {
  className?: string;
  variant?: Variant;
  /** Multiplies point opacity and brightness, for calmer phone rendering. */
  intensity?: number;
}

export default function LatentField({
  className,
  variant = 'dark',
  intensity = 1,
}: LatentFieldProps) {
  const reduced = usePrefersReducedMotion();
  usePointerTracking();
  useHeroScrollTracking();
  useCanvasMeasureKick();

  return (
    <div className={cn('h-full w-full', className)}>
      <Canvas
        dpr={[1, 1.6]}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        camera={{ position: [0, 1.6, 12.5], fov: 52 }}
        onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
      >
        <FitCamera />
        <Lattice variant={variant} intensity={intensity} reduced={reduced} />
      </Canvas>
    </div>
  );
}
