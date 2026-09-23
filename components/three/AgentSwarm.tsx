'use client';

import * as React from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';

import { createRandom } from '@/lib/random';
import { cn } from '@/lib/utils';
import {
  useCanvasMeasureKick,
  usePointerTracking,
  usePrefersReducedMotion,
  viewportPointer,
} from './pointer';

/**
 * The multi-agent swarm: the four hubs of the orchestration topology she
 * builds - planner, executor, critic, memory - with traffic running between
 * them.
 *
 * Moving the cursor fires a pulse along whichever edge is nearest, so the graph
 * responds to attention the way the real system responds to a task: work is
 * dispatched down an edge and a result comes back.
 */

type Variant = 'dark' | 'light';

/**
 * Colours per theme. The swarm was drawn for night only; on cream its pale
 * cyan packets - the traffic that is the whole point of the picture - were
 * close to invisible.
 */
const PALETTES = {
  dark: { primary: '#00f2fe', secondary: '#10b981', edge: '#00f2fe', edgeOpacity: 0.22, packet: '#7dfcff' },
  light: { primary: '#1f4d3d', secondary: '#4f7a68', edge: '#1f4d3d', edgeOpacity: 0.34, packet: '#1f4d3d' },
} as const;

interface Hub {
  name: string;
  role: string;
  position: THREE.Vector3;
}

const HUBS: Hub[] = [
  { name: 'Planner', role: 'decomposes the task', position: new THREE.Vector3(0, 2.5, 0) },
  { name: 'Executor', role: 'calls the tools', position: new THREE.Vector3(2.9, -0.6, 0.7) },
  { name: 'Critic', role: 'checks the result', position: new THREE.Vector3(-2.9, -0.6, -0.7) },
  { name: 'Memory', role: 'keeps the context', position: new THREE.Vector3(0, -2.6, 0.4) },
];

/** Every ordered pair, so traffic can run both ways around the loop. */
const EDGES: Array<[number, number]> = [
  [0, 1],
  [1, 2],
  [2, 0],
  [0, 3],
  [1, 3],
  [2, 3],
];

/** A packet travelling one edge; restarts from the far end when it arrives. */
interface Pulse {
  edge: number;
  offset: number;
  speed: number;
  reverse: boolean;
}

function Swarm({ reduced, variant }: { reduced: boolean; variant: Variant }) {
  const palette = PALETTES[variant];
  const groupRef = React.useRef<THREE.Group>(null);
  const pulsesRef = React.useRef<THREE.InstancedMesh>(null);
  const haloRefs = React.useRef<Array<THREE.Mesh | null>>([]);

  const pulses = React.useMemo<Pulse[]>(() => {
    const random = createRandom(0x51ed270b);
    return Array.from({ length: 26 }, (_, i) => ({
      edge: i % EDGES.length,
      offset: random(),
      speed: 0.22 + random() * 0.3,
      reverse: random() > 0.5,
    }));
  }, []);

  const dummy = React.useMemo(() => new THREE.Object3D(), []);
  const scratch = React.useMemo(() => new THREE.Vector3(), []);

  // The static edges, drawn once.
  const edgeGeometry = React.useMemo(() => {
    const points: THREE.Vector3[] = [];
    for (const [a, b] of EDGES) {
      points.push(HUBS[a].position, HUBS[b].position);
    }
    const geo = new THREE.BufferGeometry();
    geo.setFromPoints(points);
    return geo;
  }, []);

  React.useEffect(() => () => edgeGeometry.dispose(), [edgeGeometry]);

  useFrame((state, delta) => {
    const time = reduced ? 0 : state.clock.elapsedTime;
    const group = groupRef.current;

    if (group) {
      // The whole topology leans towards the cursor.
      group.rotation.y = THREE.MathUtils.lerp(group.rotation.y, viewportPointer.x * 0.5, 0.05);
      group.rotation.x = THREE.MathUtils.lerp(group.rotation.x, -viewportPointer.y * 0.3, 0.05);
    }

    // Hubs breathe out of phase so the graph never looks frozen.
    haloRefs.current.forEach((halo, index) => {
      if (!halo) return;
      const pulse = 1 + Math.sin(time * 1.3 + index * 1.7) * 0.07;
      halo.scale.setScalar(pulse);
      const material = halo.material as THREE.MeshBasicMaterial;
      material.opacity = 0.1 + Math.sin(time * 1.3 + index * 1.7) * 0.04;
    });

    const mesh = pulsesRef.current;
    if (!mesh) return;

    for (let i = 0; i < pulses.length; i += 1) {
      const pulse = pulses[i];
      if (!reduced) {
        pulse.offset += delta * pulse.speed;
        if (pulse.offset > 1) pulse.offset -= 1;
      }

      const [a, b] = EDGES[pulse.edge];
      const from = pulse.reverse ? HUBS[b].position : HUBS[a].position;
      const to = pulse.reverse ? HUBS[a].position : HUBS[b].position;

      scratch.copy(from).lerp(to, pulse.offset);
      dummy.position.copy(scratch);

      // Brightest mid-flight, so packets fade in and out of their endpoints.
      const travel = Math.sin(pulse.offset * Math.PI);
      dummy.scale.setScalar(0.035 + travel * 0.055);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <group ref={groupRef}>
      <lineSegments geometry={edgeGeometry}>
        <lineBasicMaterial
          color={palette.edge}
          transparent
          opacity={palette.edgeOpacity}
          toneMapped={false}
        />
      </lineSegments>

      <instancedMesh
        ref={pulsesRef}
        args={[
          null as unknown as THREE.BufferGeometry,
          null as unknown as THREE.Material,
          pulses.length,
        ]}
        frustumCulled={false}
      >
        <sphereGeometry args={[1, 8, 8]} />
        <meshBasicMaterial color={palette.packet} toneMapped={false} />
      </instancedMesh>

      {HUBS.map((hub, index) => (
        <group key={hub.name} position={hub.position}>
          <mesh>
            <icosahedronGeometry args={[0.42, 1]} />
            <meshBasicMaterial
              color={index % 2 === 0 ? palette.primary : palette.secondary}
              wireframe
              transparent
              opacity={0.85}
              toneMapped={false}
            />
          </mesh>
          <mesh
            ref={(node) => {
              haloRefs.current[index] = node;
            }}
          >
            <sphereGeometry args={[0.78, 24, 24]} />
            <meshBasicMaterial
              color={index % 2 === 0 ? palette.primary : palette.secondary}
              transparent
              opacity={0.1}
              toneMapped={false}
            />
          </mesh>

          <Html center position={[0, 0.98, 0]} zIndexRange={[8, 0]}>
            <span
              style={{ pointerEvents: 'none' }}
              className="whitespace-nowrap font-mono text-[9px] uppercase tracking-[0.22em] text-[var(--ink)]"
            >
              {hub.name}
            </span>
          </Html>
        </group>
      ))}
    </group>
  );
}

function FitCamera() {
  const { camera, size } = useThree();
  React.useLayoutEffect(() => {
    const perspective = camera as THREE.PerspectiveCamera;
    if (!perspective.isPerspectiveCamera) return;
    const aspect = size.width / Math.max(1, size.height);
    perspective.position.set(0, 0, aspect < 1 ? 11.5 : 8.6);
    perspective.lookAt(0, 0, 0);
    perspective.updateProjectionMatrix();
  }, [camera, size.width, size.height]);
  return null;
}

export interface AgentSwarmProps {
  className?: string;
  /** Defaults to dark, which is what the swarm was first drawn for. */
  variant?: Variant;
}

export default function AgentSwarm({ className, variant = 'dark' }: AgentSwarmProps) {
  const reduced = usePrefersReducedMotion();
  usePointerTracking();
  useCanvasMeasureKick();

  return (
    <div className={cn('h-full w-full', className)}>
      <Canvas
        dpr={[1, 1.7]}
        gl={{ antialias: true, alpha: true }}
        camera={{ position: [0, 0, 8.6], fov: 50 }}
        onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
      >
        <FitCamera />
        <Swarm reduced={reduced} variant={variant} />
      </Canvas>
    </div>
  );
}
