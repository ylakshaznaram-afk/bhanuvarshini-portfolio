'use client';

import * as React from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

import { createRandom } from '@/lib/random';
import { viewportPointer } from '../pointer';

/**
 * The midground: a slow-moving volume of dust between the stars and the page.
 *
 * Drift is per-particle noise rather than a single shared rotation, so the
 * volume looks alive instead of turning like a record. Depth drives parallax
 * strength, which is what actually sells the space as three-dimensional: near
 * particles slide noticeably with the cursor, far ones hardly at all.
 */

const DEPTH_NEAR = 24;
const DEPTH_FAR = 120;

export function DriftField({
  count,
  tint,
  energy,
}: {
  count: number;
  tint: THREE.Color;
  /** 0..1 pointer speed, raised briefly when the cursor moves quickly. */
  energy: React.MutableRefObject<number>;
}) {
  const pointsRef = React.useRef<THREE.Points>(null);
  const groupRef = React.useRef<THREE.Group>(null);

  const { geometry, seeds, base } = React.useMemo(() => {
    const random = createRandom(0x7b1f9ac3);
    const positions = new Float32Array(count * 3);
    const origins = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    // phase, speed, amplitude, parallax
    const traits = new Float32Array(count * 4);
    const colour = new THREE.Color();

    for (let i = 0; i < count; i += 1) {
      const depth = DEPTH_NEAR + random() * (DEPTH_FAR - DEPTH_NEAR);
      const spread = 30 + depth * 0.65;

      const x = (random() - 0.5) * spread * 2;
      const y = (random() - 0.5) * spread * 1.1;
      const z = -depth;

      origins[i * 3] = x;
      origins[i * 3 + 1] = y;
      origins[i * 3 + 2] = z;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      traits[i * 4] = random() * Math.PI * 2;
      traits[i * 4 + 1] = 0.08 + random() * 0.22;
      traits[i * 4 + 2] = 0.4 + random() * 1.5;
      // Near particles react most; the far field stays almost still.
      traits[i * 4 + 3] = 1 - (depth - DEPTH_NEAR) / (DEPTH_FAR - DEPTH_NEAR);

      const nearness = traits[i * 4 + 3];
      colour.copy(tint).lerp(new THREE.Color('#ffffff'), 0.15 + random() * 0.3);
      const level = 0.18 + nearness * 0.5;
      colors[i * 3] = colour.r * level;
      colors[i * 3 + 1] = colour.g * level;
      colors[i * 3 + 2] = colour.b * level;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return { geometry: geo, seeds: traits, base: origins };
  }, [count, tint]);

  React.useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((state, delta) => {
    const points = pointsRef.current;
    const group = groupRef.current;
    if (!points || !group) return;

    const time = state.clock.elapsedTime;
    const position = geometry.attributes.position as THREE.BufferAttribute;
    const array = position.array as Float32Array;

    const boost = 1 + energy.current * 1.6;

    for (let i = 0; i < count; i += 1) {
      const ix = i * 3;
      const it = i * 4;
      const phase = seeds[it];
      const speed = seeds[it + 1];
      const amplitude = seeds[it + 2];

      // Two offset sines per axis read as organic drift without a noise texture.
      array[ix] = base[ix] + Math.sin(time * speed + phase) * amplitude;
      array[ix + 1] =
        base[ix + 1] + Math.cos(time * speed * 0.82 + phase * 1.3) * amplitude * 0.8;
      array[ix + 2] = base[ix + 2] + Math.sin(time * speed * 0.6 + phase) * amplitude * 0.5;
    }
    position.needsUpdate = true;

    // Parallax: the whole volume slides against the cursor, damped so a fast
    // flick nudges rather than throws it.
    const targetX = -viewportPointer.x * 3.4 * boost;
    const targetY = -viewportPointer.y * 2.2 * boost;
    group.position.x = THREE.MathUtils.damp(group.position.x, targetX, 2.2, delta);
    group.position.y = THREE.MathUtils.damp(group.position.y, targetY, 2.2, delta);
  });

  return (
    <group ref={groupRef}>
      <points ref={pointsRef} geometry={geometry}>
        <pointsMaterial
          vertexColors
          size={0.42}
          sizeAttenuation
          transparent
          opacity={0.85}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </points>
    </group>
  );
}
