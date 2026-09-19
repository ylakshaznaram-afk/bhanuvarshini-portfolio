'use client';

import * as React from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';

import { createRandom } from '@/lib/random';
import type { VisualKind } from '@/lib/project-visual';
import { cn } from '@/lib/utils';
import {
  useCanvasMeasureKick,
  usePointerTracking,
  usePrefersReducedMotion,
  viewportPointer,
} from './pointer';

/**
 * Diagram colours. These are WebGL materials, not CSS, so they cannot read a
 * custom property and have to be handed the palette for the theme in use.
 * A context rather than props: nine components draw with them, several nested
 * inside the scenes.
 */
interface DiagramPalette {
  ink: string;
  accent: string;
  faint: string;
}

const PALETTES: Record<'light' | 'dark', DiagramPalette> = {
  light: { ink: '#111a16', accent: '#1f4d3d', faint: '#b4b9b4' },
  dark: { ink: '#eaf0fa', accent: '#22d3ee', faint: '#3c4763' },
};

const PaletteContext = React.createContext<DiagramPalette>(PALETTES.light);

function usePalette(): DiagramPalette {
  return React.useContext(PaletteContext);
}

/* ------------------------------------------------------------------ *
 * Shared primitives
 * ------------------------------------------------------------------ */

/**
 * Labels are sized from the canvas width rather than `distanceFactor`.
 *
 * `distanceFactor` derives its scale from camera distance, which depends only
 * on aspect ratio - so a phone-sized card rendered labels at exactly the same
 * pixel size as a desktop one, and the words ran together. Scaling against the
 * canvas keeps the type the same fraction of the diagram at every size.
 */
const LabelScale = React.createContext(1);

function DiagramScale({ children }: { children: React.ReactNode }) {
  const { size } = useThree();
  const scale = THREE.MathUtils.clamp(size.width / 560, 0.72, 1.05);
  return <LabelScale.Provider value={scale}>{children}</LabelScale.Provider>;
}

function Label({
  position,
  children,
  muted,
}: {
  position: [number, number, number];
  children: React.ReactNode;
  muted?: boolean;
}) {
  const scale = React.useContext(LabelScale);
  return (
    <Html position={position} center zIndexRange={[10, 0]}>
      <span
        style={{
          pointerEvents: 'none',
          fontSize: `${(10 * scale).toFixed(2)}px`,
          letterSpacing: '0.14em',
        }}
        className={cn(
          'whitespace-nowrap font-mono uppercase leading-none',
          muted ? 'text-[var(--ink-faint)]' : 'text-[var(--ink)]',
        )}
      >
        {children}
      </span>
    </Html>
  );
}

function Box({
  position,
  size = [0.9, 0.55, 0.28],
  color,
  opacity = 1,
  wireframe,
}: {
  position: [number, number, number];
  size?: [number, number, number];
  color?: string;
  opacity?: number;
  wireframe?: boolean;
}) {
  const palette = usePalette();
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshBasicMaterial
        color={color ?? palette.ink}
        transparent
        opacity={opacity}
        wireframe={wireframe}
        toneMapped={false}
      />
    </mesh>
  );
}

function Links({ points, color }: { points: THREE.Vector3[]; color?: string }) {
  const palette = usePalette();
  const geometry = React.useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setFromPoints(points);
    return g;
  }, [points]);
  React.useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <lineSegments geometry={geometry}>
      <lineBasicMaterial color={color ?? palette.faint} transparent opacity={0.55} toneMapped={false} />
    </lineSegments>
  );
}

/** A dot that walks a closed path, used to show flow through a system. */
function Packet({
  path,
  speed = 0.35,
  size = 0.1,
  color,
  offset = 0,
}: {
  path: THREE.Vector3[];
  speed?: number;
  size?: number;
  color?: string;
  offset?: number;
}) {
  const palette = usePalette();
  const ref = React.useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (!ref.current || path.length < 2) return;
    const t = (state.clock.elapsedTime * speed + offset) % 1;
    const scaled = t * (path.length - 1);
    const i = Math.floor(scaled);
    const frac = scaled - i;
    ref.current.position.lerpVectors(path[i], path[Math.min(i + 1, path.length - 1)], frac);
  });
  return (
    <mesh ref={ref}>
      <sphereGeometry args={[size, 12, 12]} />
      <meshBasicMaterial color={color ?? palette.accent} toneMapped={false} />
    </mesh>
  );
}

const DESIGN_WIDTH = 8.1;
const DESIGN_HEIGHT = 6;

/**
 * Frames the nominal design area by moving the camera rather than scaling the
 * group.
 *
 * Scaling the group shrank the geometry but not the labels: `Html` sizes itself
 * from the camera distance, so on a phone the text stayed at full size over a
 * miniature diagram and the words ran into each other. Backing the camera off
 * instead shrinks both together, so the layout holds at any card size.
 */
function FitCamera() {
  const { camera, size } = useThree();

  React.useLayoutEffect(() => {
    const perspective = camera as THREE.PerspectiveCamera;
    if (!perspective.isPerspectiveCamera) return;

    const aspect = size.width / Math.max(1, size.height);
    const halfFov = (perspective.fov * Math.PI) / 360;
    // Distance needed to fit the design area on each axis; take the larger.
    const forHeight = DESIGN_HEIGHT / 2 / Math.tan(halfFov);
    const forWidth = DESIGN_WIDTH / aspect / 2 / Math.tan(halfFov);

    perspective.position.z = Math.max(forHeight, forWidth);
    perspective.updateProjectionMatrix();
  }, [camera, size.width, size.height]);

  return null;
}

/** Gentle cursor-follow so every diagram feels alive without moving much. */
function Tilt({ children }: { children: React.ReactNode }) {
  const ref = React.useRef<THREE.Group>(null);
  useFrame(() => {
    if (!ref.current) return;
    ref.current.rotation.y = THREE.MathUtils.lerp(
      ref.current.rotation.y,
      viewportPointer.x * 0.34,
      0.05,
    );
    ref.current.rotation.x = THREE.MathUtils.lerp(
      ref.current.rotation.x,
      -viewportPointer.y * 0.22,
      0.05,
    );
  });
  return <group ref={ref}>{children}</group>;
}

/* ------------------------------------------------------------------ *
 * 1. Agentic - a planner/executor/critic loop over shared memory
 * ------------------------------------------------------------------ */
function AgenticScene() {
  const palette = usePalette();
  const planner = new THREE.Vector3(0, 1.5, 0);
  const executor = new THREE.Vector3(1.9, -0.5, 0);
  const critic = new THREE.Vector3(-1.9, -0.5, 0);
  const memory = new THREE.Vector3(0, -1.9, 0);

  const loop = [planner, executor, critic, planner];
  const linkPoints = [planner, executor, executor, critic, critic, planner];
  const memoryLinks = [memory, planner, memory, executor, memory, critic];

  return (
    <Tilt>
      <Links points={linkPoints} color={palette.ink} />
      <Links points={memoryLinks} />
      <Packet path={loop} speed={0.22} />
      <Packet path={loop} speed={0.22} offset={0.5} size={0.07} color={palette.faint} />

      <Box position={[planner.x, planner.y, 0]} />
      <Box position={[executor.x, executor.y, 0]} />
      <Box position={[critic.x, critic.y, 0]} />
      <Box position={[memory.x, memory.y, 0]} size={[1.5, 0.4, 0.28]} color={palette.accent} />

      <Label position={[planner.x, planner.y + 0.62, 0]}>Planner</Label>
      <Label position={[executor.x + 0.15, executor.y - 0.62, 0]}>Executor</Label>
      <Label position={[critic.x - 0.15, critic.y - 0.62, 0]}>Critic</Label>
      <Label position={[memory.x, memory.y - 0.55, 0]} muted>
        Shared memory
      </Label>
    </Tilt>
  );
}

/* ------------------------------------------------------------------ *
 * 2. Retrieval - a query pulling its nearest neighbours out of a cloud
 * ------------------------------------------------------------------ */
function RetrievalScene() {
  const palette = usePalette();
  const docs = React.useMemo(() => {
    const random = createRandom(0x2f6b1c);
    return Array.from({ length: 46 }, () => {
      return new THREE.Vector3(
        1.1 + random() * 2.6,
        (random() - 0.5) * 3.1,
        (random() - 0.5) * 1.6,
      );
    });
  }, []);

  const query = React.useMemo(() => new THREE.Vector3(-2.3, 0, 0), []);
  const probe = React.useMemo(() => new THREE.Vector3(), []);
  const [hits, setHits] = React.useState<number[]>([]);
  const linksRef = React.useRef<THREE.LineSegments>(null);

  const geometry = React.useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(5 * 6), 3));
    return g;
  }, []);
  React.useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((state) => {
    // The probe sweeps the cloud so the "nearest" set keeps changing.
    const t = state.clock.elapsedTime * 0.25;
    probe.set(2.3 + Math.sin(t) * 0.7, Math.cos(t * 0.8) * 1.4, Math.sin(t * 1.3) * 0.6);

    const ranked = docs
      .map((doc, index) => ({ index, d: doc.distanceTo(probe) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, 5)
      .map((entry) => entry.index);

    if (ranked.join() !== hits.join()) setHits(ranked);

    const attr = geometry.getAttribute('position') as THREE.BufferAttribute;
    ranked.forEach((docIndex, slot) => {
      attr.setXYZ(slot * 2, query.x, query.y, query.z);
      const doc = docs[docIndex];
      attr.setXYZ(slot * 2 + 1, doc.x, doc.y, doc.z);
    });
    attr.needsUpdate = true;
    if (linksRef.current) linksRef.current.visible = true;
  });

  return (
    <Tilt>
      <lineSegments ref={linksRef} geometry={geometry}>
        <lineBasicMaterial color={palette.accent} transparent opacity={0.75} toneMapped={false} />
      </lineSegments>

      {docs.map((doc, index) => {
        const hit = hits.includes(index);
        return (
          <mesh key={index} position={doc}>
            <sphereGeometry args={[hit ? 0.11 : 0.055, 10, 10]} />
            <meshBasicMaterial
              color={hit ? palette.accent : palette.faint}
              transparent
              opacity={hit ? 1 : 0.75}
              toneMapped={false}
            />
          </mesh>
        );
      })}

      <Box position={[query.x, query.y, 0]} size={[0.85, 0.5, 0.28]} />
      <Label position={[query.x, query.y + 0.6, 0]}>Query</Label>
      <Label position={[2.2, 2.3, 0]} muted>
        Vector index
      </Label>
      <Label position={[0, -2.4, 0]} muted>
        Top-5 matches
      </Label>
    </Tilt>
  );
}

/* ------------------------------------------------------------------ *
 * 3. Inference - the same request down a heavy lane and a quantised one
 * ------------------------------------------------------------------ */
function InferenceScene() {
  const palette = usePalette();
  const slow = React.useMemo(
    () => [new THREE.Vector3(-2.7, 0.85, 0), new THREE.Vector3(2.7, 0.85, 0)],
    [],
  );
  const fast = React.useMemo(
    () => [new THREE.Vector3(-2.7, -0.95, 0), new THREE.Vector3(2.7, -0.95, 0)],
    [],
  );

  return (
    <Tilt>
      {/* Full-precision lane: thick slabs, slow packet. */}
      {Array.from({ length: 6 }, (_, i) => (
        <Box
          key={`s${i}`}
          position={[-2.2 + i * 0.9, 0.85, 0]}
          size={[0.42, 0.9, 0.42]}
          color={palette.ink}
          opacity={0.9}
        />
      ))}
      <Packet path={slow} speed={0.16} size={0.13} color={palette.faint} />

      {/* Quantised lane: thinner slabs, packet moves visibly faster. */}
      {Array.from({ length: 6 }, (_, i) => (
        <Box
          key={`f${i}`}
          position={[-2.2 + i * 0.9, -0.95, 0]}
          size={[0.42, 0.42, 0.42]}
          color={palette.accent}
          opacity={0.9}
        />
      ))}
      <Packet path={fast} speed={0.42} size={0.13} color={palette.accent} />

      <Label position={[-2.2, 1.62, 0]} muted>
        FP16
      </Label>
      <Label position={[-2.2, -0.18, 0]}>INT8</Label>
      <Label position={[0, 2.5, 0]} muted>
        Two engines
      </Label>
      <Label position={[0, -2.1, 0]}>Faster, cheaper</Label>
    </Tilt>
  );
}

/* ------------------------------------------------------------------ *
 * 4. Training - a frozen base with a small trainable adapter
 * ------------------------------------------------------------------ */
function TrainingScene() {
  const palette = usePalette();
  const pulse = React.useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!pulse.current) return;
    const s = 1 + Math.sin(state.clock.elapsedTime * 2.2) * 0.09;
    pulse.current.scale.set(s, s, 1);
  });

  return (
    <Tilt>
      {/* Frozen base weights: a faint grid, deliberately inert. */}
      <group position={[-1.25, 0, 0]}>
        {Array.from({ length: 6 }, (_, row) =>
          Array.from({ length: 6 }, (_, col) => (
            <Box
              key={`${row}-${col}`}
              position={[(col - 2.5) * 0.34, (row - 2.5) * 0.34, 0]}
              size={[0.26, 0.26, 0.1]}
              color={palette.faint}
              opacity={0.8}
            />
          )),
        )}
      </group>
      <Label position={[-1.25, -1.75, 0]} muted>
        Frozen base
      </Label>

      {/* The adapter: two thin low-rank matrices that visibly train. */}
      <group ref={pulse} position={[1.55, 0, 0]}>
        <Box position={[-0.42, 0, 0]} size={[0.24, 1.7, 0.16]} color={palette.accent} />
        <Box position={[0.42, 0, 0]} size={[0.24, 1.7, 0.16]} color={palette.accent} />
      </group>
      <Label position={[1.55, 1.35, 0]}>LoRA A · B</Label>

      <Links
        points={[
          new THREE.Vector3(-0.3, 0, 0),
          new THREE.Vector3(1.05, 0, 0),
          new THREE.Vector3(1.97, 0, 0),
          new THREE.Vector3(2.6, 0, 0),
        ]}
        color={palette.ink}
      />
      <Label position={[0.5, -0.75, 0]} muted>
        merge
      </Label>
      <Label position={[0, 2.4, 0]} muted>
        Train 1% of weights
      </Label>
    </Tilt>
  );
}

/* ------------------------------------------------------------------ *
 * 5. Evaluation - candidates scored against a release threshold
 * ------------------------------------------------------------------ */
function EvaluationScene() {
  const palette = usePalette();
  const scores = [0.86, 0.62, 0.94, 0.71, 0.48];
  const threshold = 0.75;
  const groupRef = React.useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = Math.min(1, (state.clock.elapsedTime % 6) / 2.2);
    groupRef.current.children.forEach((child, index) => {
      const target = scores[index] ?? 0;
      const width = target * t * 4.4;
      child.scale.x = Math.max(0.001, width);
      child.position.x = -2.4 + width / 2;
    });
  });

  return (
    <Tilt>
      <group ref={groupRef}>
        {scores.map((score, index) => (
          <mesh key={index} position={[-2.4, 1.35 - index * 0.68, 0]}>
            <boxGeometry args={[1, 0.34, 0.2]} />
            <meshBasicMaterial
              color={score >= threshold ? palette.accent : palette.faint}
              toneMapped={false}
            />
          </mesh>
        ))}
      </group>

      {/* Release gate. */}
      <Links
        points={[
          new THREE.Vector3(-2.4 + threshold * 4.4, 1.9, 0),
          new THREE.Vector3(-2.4 + threshold * 4.4, -2.1, 0),
        ]}
        color={palette.ink}
      />
      <Label position={[-2.4 + threshold * 4.4, 2.2, 0]}>Threshold</Label>
      <Label position={[-1.55, 2.3, 0]} muted>
        Candidates
      </Label>
      <Label position={[0, -2.5, 0]} muted>
        Pass = ship
      </Label>
    </Tilt>
  );
}

/* ------------------------------------------------------------------ *
 * 6. MLOps - the promotion path from data to production
 * ------------------------------------------------------------------ */
function MlopsScene() {
  const palette = usePalette();
  // Short names: the full words overlapped at phone width.
  const stages = ['Data', 'Train', 'Reg', 'Canary', 'Prod'];
  const xs = stages.map((_, i) => -3.1 + i * 1.55);
  const main = React.useMemo(
    () => xs.map((x) => new THREE.Vector3(x, 0.2, 0)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const links = React.useMemo(() => {
    const points: THREE.Vector3[] = [];
    for (let i = 0; i < xs.length - 1; i += 1) {
      points.push(new THREE.Vector3(xs[i], 0.2, 0), new THREE.Vector3(xs[i + 1], 0.2, 0));
    }
    // Rollback arc from canary back to training.
    points.push(new THREE.Vector3(xs[3], -0.35, 0), new THREE.Vector3(xs[1], -0.35, 0));
    return points;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Tilt>
      <Links points={links} color={palette.ink} />
      <Packet path={main} speed={0.2} />

      {stages.map((stage, index) => (
        <React.Fragment key={stage}>
          <Box
            position={[xs[index], 0.2, 0]}
            size={[0.8, 0.5, 0.26]}
            color={index === 4 ? palette.accent : palette.ink}
          />
          {/* Alternate heights so neighbouring names cannot touch. */}
          <Label position={[xs[index], index % 2 === 0 ? 0.95 : -0.5, 0]}>{stage}</Label>
        </React.Fragment>
      ))}

      <Label position={[(xs[1] + xs[3]) / 2, -1.15, 0]} muted>
        Rollback on drift
      </Label>
      <Label position={[0, 2.3, 0]} muted>
        Promotion path
      </Label>
    </Tilt>
  );
}

const SCENES: Record<VisualKind, () => React.JSX.Element> = {
  agentic: AgenticScene,
  retrieval: RetrievalScene,
  inference: InferenceScene,
  training: TrainingScene,
  evaluation: EvaluationScene,
  mlops: MlopsScene,
};

export interface ProjectVisualProps {
  kind: VisualKind;
  className?: string;
  /** Diagram palette. Defaults to light so existing callers are unchanged. */
  variant?: 'dark' | 'light';
}

export default function ProjectVisual({ kind, className, variant = 'light' }: ProjectVisualProps) {
  const reduced = usePrefersReducedMotion();
  usePointerTracking();
  useCanvasMeasureKick();

  const Scene = SCENES[kind] ?? MlopsScene;

  if (reduced) {
    return <div aria-hidden className={cn('h-full w-full', className)} />;
  }

  return (
    <div aria-hidden className={cn('pointer-events-none h-full w-full', className)}>
      <Canvas
        dpr={[1, 1.6]}
        gl={{ antialias: true, alpha: true }}
        camera={{ position: [0, 0, 9.5], fov: 42 }}
        onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
      >
        <ambientLight intensity={0.8} />
        <FitCamera />
        <PaletteContext.Provider value={PALETTES[variant]}>
          <DiagramScale>
            <Scene />
          </DiagramScale>
        </PaletteContext.Provider>
      </Canvas>
    </div>
  );
}
