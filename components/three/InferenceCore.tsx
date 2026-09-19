'use client';

import * as React from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

import { createRandom } from '@/lib/random';
import { cn } from '@/lib/utils';
import {
  useCanvasMeasureKick,
  usePointerTracking,
  usePrefersReducedMotion,
  viewportPointer,
} from './pointer';

const TOKEN_COUNT = 18;

interface TokenSpec {
  axis: THREE.Vector3;
  radius: number;
  speed: number;
  phase: number;
  scale: number;
  spin: number;
}

function buildTokens(): TokenSpec[] {
  const random = createRandom(0x5bd1e995);
  const golden = Math.PI * (3 - Math.sqrt(5));
  return Array.from({ length: TOKEN_COUNT }, (_, i) => {
    const y = 1 - (i / (TOKEN_COUNT - 1)) * 2;
    const ring = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = golden * i;
    return {
      axis: new THREE.Vector3(Math.cos(theta) * ring, y, Math.sin(theta) * ring).normalize(),
      radius: 1.5 + random() * 0.85,
      speed: 0.35 + random() * 0.5,
      phase: random() * Math.PI * 2,
      scale: 0.08 + random() * 0.08,
      spin: 0.6 + random() * 1.4,
    };
  });
}

/**
 * A neural core wrapped in orbiting tokens. Clicking fires a burst: the tokens
 * scatter outward and spring back while the core flashes - the visual sketch of
 * a forward pass.
 */
/** Materials are WebGL, not CSS, so the theme has to arrive as a value. */
const CORE_PALETTES = {
  light: { wire: '#111a16', glow: '#1f4d3d', token: '#1f4d3d' },
  dark: { wire: '#22d3ee', glow: '#8b5cf6', token: '#22d3ee' },
} as const;

function Core({
  burstAt,
  variant,
}: {
  burstAt: React.MutableRefObject<number>;
  variant: 'dark' | 'light';
}) {
  const colors = CORE_PALETTES[variant];
  const groupRef = React.useRef<THREE.Group>(null);
  const coreRef = React.useRef<THREE.Mesh>(null);
  const shellRef = React.useRef<THREE.Mesh>(null);
  const tokensRef = React.useRef<THREE.InstancedMesh>(null);

  const tokens = React.useMemo(() => buildTokens(), []);
  const dummy = React.useMemo(() => new THREE.Object3D(), []);
  const position = React.useMemo(() => new THREE.Vector3(), []);

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;
    const group = groupRef.current;
    const mesh = tokensRef.current;
    if (!group || !mesh) return;

    // Tilt toward the cursor.
    group.rotation.y += delta * 0.25;
    group.rotation.x = THREE.MathUtils.lerp(group.rotation.x, -viewportPointer.y * 0.4, 0.06);

    // Burst envelope: a fast rise, then a settle back to rest.
    const since = burstAt.current > 0 ? time - burstAt.current : Infinity;
    const burst = since < 1.6 ? Math.sin(Math.min(1, since / 1.6) * Math.PI) * (1 - since / 1.6) : 0;

    for (let i = 0; i < tokens.length; i += 1) {
      const token = tokens[i];
      const wobble = Math.sin(time * token.speed + token.phase) * 0.12;
      const radius = token.radius + wobble + burst * 1.5;

      position
        .copy(token.axis)
        .multiplyScalar(radius)
        .applyAxisAngle(new THREE.Vector3(0, 1, 0), time * token.speed * 0.4);

      dummy.position.copy(position);
      dummy.rotation.set(time * token.spin, time * token.spin * 0.7, 0);
      dummy.scale.setScalar(token.scale * (1 + burst * 0.8));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;

    if (coreRef.current) {
      const pulse = 1 + Math.sin(time * 1.6) * 0.04 + burst * 0.45;
      coreRef.current.scale.setScalar(pulse);
      coreRef.current.rotation.y -= delta * 0.5;
      coreRef.current.rotation.z += delta * 0.18;
    }

    if (shellRef.current) {
      shellRef.current.rotation.y += delta * 0.12;
      const material = shellRef.current.material as THREE.MeshBasicMaterial;
      material.opacity = 0.08 + burst * 0.3;
      shellRef.current.scale.setScalar(1 + burst * 0.7);
    }
  });

  return (
    <group ref={groupRef}>
      <mesh ref={coreRef}>
        <icosahedronGeometry args={[0.85, 1]} />
        <meshBasicMaterial color={colors.wire} wireframe transparent opacity={0.85} toneMapped={false} />
      </mesh>

      <mesh ref={shellRef}>
        <icosahedronGeometry args={[1.15, 1]} />
        <meshBasicMaterial color={colors.glow} transparent opacity={0.08} toneMapped={false} />
      </mesh>

      <instancedMesh
        ref={tokensRef}
        args={[null as unknown as THREE.BufferGeometry, null as unknown as THREE.Material, TOKEN_COUNT]}
        frustumCulled={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color={colors.token} toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

export interface InferenceCoreProps {
  className?: string;
  onRun?: (total: number) => void;
  /** Defaults to light so existing callers are unchanged. */
  variant?: 'dark' | 'light';
}

export default function InferenceCore({ className, onRun, variant = 'light' }: InferenceCoreProps) {
  const burstAt = React.useRef(0);
  const clockRef = React.useRef<THREE.Clock | null>(null);
  const [runs, setRuns] = React.useState(0);
  const reduced = usePrefersReducedMotion();

  usePointerTracking();
  useCanvasMeasureKick();

  const trigger = React.useCallback(() => {
    burstAt.current = clockRef.current?.elapsedTime ?? 0;
    setRuns((value) => value + 1);
  }, []);

  // Notifying the parent from inside the state updater ran a setState on
  // another component during render. React may call an updater more than once,
  // so it has to stay pure; the callback belongs in an effect.
  React.useEffect(() => {
    if (runs > 0) onRun?.(runs);
  }, [runs, onRun]);

  if (reduced) {
    return (
      <div aria-hidden className={cn('grid place-items-center', className)}>
        <div className="h-24 w-24 rounded-full border border-[var(--rule)]" />
      </div>
    );
  }

  return (
    <div className={cn('relative', className)}>
      <button
        type="button"
        onClick={trigger}
        aria-label={`Run an inference. ${runs} run so far.`}
        className="block h-full w-full cursor-pointer"
      >
        <Canvas
          dpr={[1, 1.7]}
          gl={{ antialias: true, alpha: true }}
          camera={{ position: [0, 0, 6.2], fov: 48 }}
          onCreated={({ gl, clock }) => {
            gl.setClearColor(0x000000, 0);
            clockRef.current = clock;
          }}
        >
          <ambientLight intensity={0.7} />
          <Core burstAt={burstAt} variant={variant} />
        </Canvas>
      </button>
    </div>
  );
}
