'use client';

import * as React from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

import { createRandom } from '@/lib/random';

/**
 * The deepest layer: stars across three depth shells.
 *
 * Size and brightness both fall off with distance, so the field reads as depth
 * rather than as a flat sprinkle of dots. It barely moves - a very slow yaw is
 * enough to stop it looking like a printed texture, and anything faster reads
 * as the page itself drifting.
 */

const SHELLS = [
  { radius: 150, size: 2.6, brightness: 1.0, share: 0.24 },
  { radius: 260, size: 1.7, brightness: 0.62, share: 0.34 },
  { radius: 400, size: 1.1, brightness: 0.36, share: 0.42 },
];

export function Starfield({ count, tint }: { count: number; tint: THREE.Color }) {
  const groupRef = React.useRef<THREE.Group>(null);

  const shells = React.useMemo(() => {
    const random = createRandom(0x2f6b3d11);

    return SHELLS.map((shell, shellIndex) => {
      const total = Math.max(1, Math.round(count * shell.share));
      const positions = new Float32Array(total * 3);
      const colors = new Float32Array(total * 3);
      const colour = new THREE.Color();

      for (let i = 0; i < total; i += 1) {
        // Even distribution over a sphere; clustering in Z looks artificial.
        const theta = random() * Math.PI * 2;
        const phi = Math.acos(2 * random() - 1);
        const radius = shell.radius * (0.82 + random() * 0.35);

        positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = radius * Math.cos(phi) * 0.7;
        positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);

        // Most stars near-white, a minority carrying the scene tint, so the
        // field has temperature variation instead of one flat colour.
        const warmth = random();
        colour.copy(tint).lerp(new THREE.Color('#ffffff'), 0.45 + warmth * 0.5);
        const level = shell.brightness * (0.55 + random() * 0.45);
        colors[i * 3] = colour.r * level;
        colors[i * 3 + 1] = colour.g * level;
        colors[i * 3 + 2] = colour.b * level;
      }

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      return { geometry, size: shell.size, key: shellIndex };
    });
  }, [count, tint]);

  React.useEffect(
    () => () => shells.forEach((shell) => shell.geometry.dispose()),
    [shells],
  );

  useFrame((_state, delta) => {
    if (groupRef.current) groupRef.current.rotation.y += delta * 0.004;
  });

  return (
    <group ref={groupRef}>
      {shells.map((shell) => (
        <points key={shell.key} geometry={shell.geometry}>
          <pointsMaterial
            vertexColors
            size={shell.size}
            sizeAttenuation={false}
            transparent
            opacity={0.9}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </points>
      ))}
    </group>
  );
}
