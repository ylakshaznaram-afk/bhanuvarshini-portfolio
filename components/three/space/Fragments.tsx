'use client';

import * as React from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

import { createRandom } from '@/lib/random';
import { usePortraitFactor } from './quality';

/**
 * Wireframe structures suspended at different depths.
 *
 * These give the volume a sense of scale: without something of known shape
 * between the camera and the stars, a particle field has no readable distance.
 * Each one rotates on its own axis and at its own rate, so they never parade in
 * step, and all of them are dim enough to sit behind the copy.
 */

const SHAPES = ['icosa', 'octa', 'torus'] as const;
type Shape = (typeof SHAPES)[number];

interface Fragment {
  shape: Shape;
  position: [number, number, number];
  scale: number;
  spin: THREE.Vector3;
  opacity: number;
}

function geometryFor(shape: Shape) {
  switch (shape) {
    case 'icosa':
      return <icosahedronGeometry args={[1, 0]} />;
    case 'octa':
      return <octahedronGeometry args={[1, 0]} />;
    case 'torus':
      return <torusGeometry args={[1, 0.32, 8, 22]} />;
  }
}

export function Fragments({ count, tint }: { count: number; tint: THREE.Color }) {
  const groupRef = React.useRef<THREE.Group>(null);
  const meshRefs = React.useRef<Array<THREE.Mesh | null>>([]);
  const portrait = usePortraitFactor();

  const fragments = React.useMemo<Fragment[]>(() => {
    const random = createRandom(0x3ad57e19);

    return Array.from({ length: count }, (_, i) => {
      // Pushed out to the sides: the middle of the screen belongs to the copy.
      const side = i % 2 === 0 ? 1 : -1;
      const depth = -26 - random() * 55;

      return {
        shape: SHAPES[i % SHAPES.length],
        position: [
          // Drawn in on a narrow screen, so they stay in view beside the copy
          // rather than off past the edges (see usePortraitFactor).
          side * (11 + random() * 16) * portrait,
          (random() - 0.5) * 22,
          depth,
        ] as [number, number, number],
        // A little smaller on a phone: the same shape takes a far larger share
        // of a narrow frame's width.
        scale: (1.1 + random() * 2.9) * (0.55 + 0.45 * portrait),
        spin: new THREE.Vector3(
          (random() - 0.5) * 0.08,
          (random() - 0.5) * 0.1,
          (random() - 0.5) * 0.05,
        ),
        // Further away means fainter, which is what creates the depth read.
        opacity: 0.1 + (1 - Math.min(1, Math.abs(depth) / 80)) * 0.16,
      };
    });
  }, [count, portrait]);

  useFrame((_state, delta) => {
    meshRefs.current.forEach((mesh, index) => {
      if (!mesh) return;
      const spin = fragments[index].spin;
      mesh.rotation.x += spin.x * delta;
      mesh.rotation.y += spin.y * delta;
      mesh.rotation.z += spin.z * delta;
    });
  });

  return (
    <group ref={groupRef}>
      {fragments.map((fragment, index) => (
        <mesh
          key={`${fragment.shape}-${index}`}
          ref={(node) => {
            meshRefs.current[index] = node;
          }}
          position={fragment.position}
          scale={fragment.scale}
        >
          {geometryFor(fragment.shape)}
          <meshBasicMaterial
            color={tint}
            wireframe
            transparent
            opacity={fragment.opacity}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}
