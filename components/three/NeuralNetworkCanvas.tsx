'use client';

import * as React from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { AdaptiveDpr, Float, Preload } from '@react-three/drei';
import * as THREE from 'three';

import { createRandom } from '@/lib/random';
import { cn } from '@/lib/utils';
import {
  heroScroll,
  useCanvasMeasureKick,
  useHeroScrollTracking,
  usePointerTracking,
  usePrefersReducedMotion,
  viewportPointer,
} from './pointer';

export type SceneVariant = 'dark' | 'light';

/**
 * The dark palette glows against the near-black auth pages. The light palette
 * draws the same network as ink on the editorial portfolio's bone paper, where
 * additive blending would simply wash out to nothing.
 */
const PALETTES: Record<SceneVariant, THREE.Color[]> = {
  dark: [
    new THREE.Color('#22d3ee'),
    new THREE.Color('#8b5cf6'),
    new THREE.Color('#e879f9'),
    new THREE.Color('#5eead4'),
  ],
  light: [
    new THREE.Color('#111a16'),
    new THREE.Color('#1f4d3d'),
    new THREE.Color('#37554a'),
    new THREE.Color('#6b7a70'),
  ],
};

interface NodeSpec {
  base: THREE.Vector3;
  drift: THREE.Vector3;
  phase: number;
  speed: number;
  scale: number;
  color: THREE.Color;
}

function buildNodes(count: number, radius: number, palette: THREE.Color[]): NodeSpec[] {
  const random = createRandom(0x85ebca6b ^ count ^ Math.round(radius * 1000));
  const nodes: NodeSpec[] = [];
  // Fibonacci sphere keeps the shell evenly covered, then we jitter the radius
  // so the cloud reads as a volume rather than a hollow ball.
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i += 1) {
    const y = 1 - (i / (count - 1)) * 2;
    const ring = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = golden * i;
    const jitter = 0.55 + random() * 0.45;
    const r = radius * jitter;
    nodes.push({
      base: new THREE.Vector3(Math.cos(theta) * ring * r, y * r, Math.sin(theta) * ring * r),
      drift: new THREE.Vector3(
        (random() - 0.5) * 0.6,
        (random() - 0.5) * 0.6,
        (random() - 0.5) * 0.6,
      ),
      phase: random() * Math.PI * 2,
      speed: 0.25 + random() * 0.45,
      scale: 0.055 + random() * 0.075,
      color: palette[i % palette.length].clone(),
    });
  }
  return nodes;
}

function buildEdges(nodes: NodeSpec[], maxDistance: number, maxPerNode: number) {
  const edges: Array<[number, number]> = [];
  const degree = new Array(nodes.length).fill(0);
  for (let i = 0; i < nodes.length; i += 1) {
    for (let j = i + 1; j < nodes.length; j += 1) {
      if (degree[i] >= maxPerNode || degree[j] >= maxPerNode) continue;
      if (nodes[i].base.distanceTo(nodes[j].base) < maxDistance) {
        edges.push([i, j]);
        degree[i] += 1;
        degree[j] += 1;
      }
    }
  }
  return edges;
}

function NeuralCloud({
  nodeCount,
  radius,
  intensity,
  variant,
}: {
  nodeCount: number;
  radius: number;
  intensity: number;
  variant: SceneVariant;
}) {
  const light = variant === 'light';
  const groupRef = React.useRef<THREE.Group>(null);
  const meshRef = React.useRef<THREE.InstancedMesh>(null);
  const linesRef = React.useRef<THREE.LineSegments>(null);

  const nodes = React.useMemo(
    () => buildNodes(nodeCount, radius, PALETTES[variant]),
    [nodeCount, radius, variant],
  );
  const edges = React.useMemo(() => buildEdges(nodes, radius * 0.62, 3), [nodes, radius]);

  const dummy = React.useMemo(() => new THREE.Object3D(), []);
  const live = React.useMemo(
    () => nodes.map((node) => node.base.clone()),
    [nodes],
  );
  const pointer3d = React.useMemo(() => new THREE.Vector3(), []);

  const lineGeometry = React.useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(edges.length * 6);
    const colors = new Float32Array(edges.length * 6);
    edges.forEach(([a, b], index) => {
      const ca = nodes[a].color;
      const cb = nodes[b].color;
      colors.set([ca.r, ca.g, ca.b, cb.r, cb.g, cb.b], index * 6);
    });
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geometry;
  }, [edges, nodes]);

  React.useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    nodes.forEach((node, index) => {
      mesh.setColorAt(index, node.color);
    });
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [nodes]);

  React.useEffect(() => () => lineGeometry.dispose(), [lineGeometry]);

  useFrame((state, delta) => {
    const mesh = meshRef.current;
    const group = groupRef.current;
    if (!mesh || !group) return;

    const time = state.clock.elapsedTime;
    const px = viewportPointer.x;
    const py = viewportPointer.y;

    // Whole cloud tilts toward the cursor, eased so it never snaps.
    group.rotation.y += delta * 0.055;
    group.rotation.x = THREE.MathUtils.lerp(group.rotation.x, -py * 0.32, 0.05);
    group.rotation.z = THREE.MathUtils.lerp(group.rotation.z, px * 0.12, 0.05);

    // Cursor projected into the cloud's local space so nodes can dodge it.
    pointer3d.set(px * radius * 1.15, py * radius * 0.82, radius * 0.35);
    group.worldToLocal(pointer3d.applyMatrix4(state.camera.matrixWorld));

    for (let i = 0; i < nodes.length; i += 1) {
      const node = nodes[i];
      const target = live[i];
      const wobble = Math.sin(time * node.speed + node.phase);

      target.set(
        node.base.x + node.drift.x * wobble,
        node.base.y + node.drift.y * Math.cos(time * node.speed * 0.8 + node.phase),
        node.base.z + node.drift.z * wobble,
      );

      const toPointer = target.distanceTo(pointer3d);
      const influence = Math.max(0, 1 - toPointer / (radius * 0.55));
      if (influence > 0) {
        const push = influence * influence * radius * 0.42;
        target.addScaledVector(target.clone().sub(pointer3d).normalize(), push);
      }

      const pulse = 1 + influence * 1.9 + Math.sin(time * 2.1 + node.phase) * 0.12;
      dummy.position.copy(target);
      dummy.scale.setScalar(node.scale * pulse);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;

    const positions = lineGeometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < edges.length; i += 1) {
      const [a, b] = edges[i];
      positions.setXYZ(i * 2, live[a].x, live[a].y, live[a].z);
      positions.setXYZ(i * 2 + 1, live[b].x, live[b].y, live[b].z);
    }
    positions.needsUpdate = true;

    if (linesRef.current) {
      const material = linesRef.current.material as THREE.LineBasicMaterial;
      const base = light ? 0.3 : 0.17;
      material.opacity = (base + Math.sin(time * 0.7) * 0.045) * intensity;
    }
  });

  return (
    <group ref={groupRef}>
      <instancedMesh
        ref={meshRef}
        args={[null as unknown as THREE.BufferGeometry, null as unknown as THREE.Material, nodes.length]}
        frustumCulled={false}
      >
        <sphereGeometry args={[1, 12, 12]} />
        <meshBasicMaterial toneMapped={false} transparent opacity={(light ? 0.9 : 0.95) * intensity} />
      </instancedMesh>
      <lineSegments ref={linesRef} geometry={lineGeometry} frustumCulled={false}>
        <lineBasicMaterial
          vertexColors
          transparent
          opacity={light ? 0.3 : 0.18}
          blending={light ? THREE.NormalBlending : THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </lineSegments>
    </group>
  );
}

function DataCore({ radius, variant }: { radius: number; variant: SceneVariant }) {
  const light = variant === 'light';
  const coreRef = React.useRef<THREE.Mesh>(null);
  const haloRef = React.useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    if (coreRef.current) {
      coreRef.current.rotation.y += delta * 0.28;
      coreRef.current.rotation.x += delta * 0.12;
    }
    if (haloRef.current) {
      const pulse = 1 + Math.sin(state.clock.elapsedTime * 1.15) * 0.06;
      haloRef.current.scale.setScalar(pulse);
      const material = haloRef.current.material as THREE.MeshBasicMaterial;
      material.opacity = 0.1 + Math.sin(state.clock.elapsedTime * 1.15) * 0.035;
    }
  });

  return (
    <Float speed={1.4} rotationIntensity={0.35} floatIntensity={0.75}>
      <mesh ref={coreRef}>
        <icosahedronGeometry args={[radius * 0.3, 1]} />
        <meshBasicMaterial
          color={light ? '#1f4d3d' : '#22d3ee'}
          wireframe
          transparent
          opacity={light ? 0.34 : 0.42}
          toneMapped={false}
        />
      </mesh>
      <mesh ref={haloRef}>
        <sphereGeometry args={[radius * 0.33, 32, 32]} />
        <meshBasicMaterial
          color={light ? '#111a16' : '#8b5cf6'}
          transparent
          opacity={light ? 0.05 : 0.12}
          blending={light ? THREE.NormalBlending : THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      {light ? null : <pointLight color="#22d3ee" intensity={18} distance={radius * 3} />}
    </Float>
  );
}

/** Slowly slides the camera with the cursor for a parallax sense of depth. */
function CameraRig({ distance, dolly }: { distance: number; dolly: boolean }) {
  const { camera } = useThree();
  useFrame((_state, delta) => {
    const damp = 1 - Math.pow(0.0015, delta);
    camera.position.x +=
      (viewportPointer.x * distance * 0.09 - camera.position.x) * damp;
    camera.position.y +=
      (viewportPointer.y * distance * 0.06 - camera.position.y) * damp;

    // Scrolling pulls the camera through the cloud, so the network opens up
    // around the viewer instead of just sliding away.
    const target = dolly ? distance - heroScroll.value * distance * 0.62 : distance;
    camera.position.z += (target - camera.position.z) * damp;
    camera.lookAt(0, 0, 0);
  });
  return null;
}

export interface NeuralNetworkCanvasProps {
  className?: string;
  nodeCount?: number;
  radius?: number;
  intensity?: number;
  showCore?: boolean;
  /** 'light' draws the network as ink for the editorial portfolio. */
  variant?: SceneVariant;
  /** Dolly the camera through the cloud as the hero scrolls away. */
  scrollDolly?: boolean;
}

export default function NeuralNetworkCanvas({
  className,
  nodeCount = 120,
  radius = 5.2,
  intensity = 1,
  showCore = true,
  variant = 'dark',
  scrollDolly = false,
}: NeuralNetworkCanvasProps) {
  const reduced = usePrefersReducedMotion();
  usePointerTracking();
  useHeroScrollTracking();
  useCanvasMeasureKick();

  if (reduced) {
    return (
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute inset-0',
          variant === 'light'
            ? 'bg-[radial-gradient(circle_at_50%_45%,rgba(31,77,61,0.1),transparent_58%)]'
            : 'bg-[radial-gradient(circle_at_50%_45%,rgba(34,211,238,0.22),transparent_58%)]',
          className,
        )}
      />
    );
  }

  return (
    <div aria-hidden className={cn('pointer-events-none absolute inset-0', className)}>
      <Canvas
        dpr={[1, 1.75]}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        camera={{ position: [0, 0, 13.5], fov: 52 }}
        onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
      >
        <AdaptiveDpr pixelated />
        <ambientLight intensity={0.45} />
        <CameraRig distance={13.5} dolly={scrollDolly} />
        <NeuralCloud
          nodeCount={nodeCount}
          radius={radius}
          intensity={intensity}
          variant={variant}
        />
        {showCore ? <DataCore radius={radius} variant={variant} /> : null}
        <Preload all />
      </Canvas>
    </div>
  );
}
