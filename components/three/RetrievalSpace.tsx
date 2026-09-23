'use client';

import * as React from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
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
 * An embedding space you search by moving the cursor.
 *
 * The pointer is the query vector. Every frame each document is scored against
 * it, the best few are lit and wired back to the query, and the rest dim. The
 * retrieval mode changes the scoring function, not the picture - which is the
 * point of the demonstration: dense and sparse disagree about what is relevant,
 * and hybrid is what you get for combining them.
 *
 *   dense   cosine proximity in the space, so near neighbours win
 *   sparse  a per-document lexical weight, independent of position
 *   hybrid  both, weighted - documents that are near AND match
 *
 * Nothing here is a live index. It is a model of one, sized to stay honest:
 * 900 documents scored on the CPU costs far less than one frame's budget.
 */

export type RetrievalMode = 'dense' | 'sparse' | 'hybrid';

export interface Hit {
  id: string;
  cluster: string;
  score: number;
}

const DOC_COUNT = 900;

type Variant = 'dark' | 'light';

/**
 * Colours per theme. On cream, the dark palette's white query point vanished
 * outright, and additive blending summed overlapping points towards white, so
 * the densest clusters bleached out. The light palette draws in ink and uses
 * normal blending instead.
 */
const PALETTES = {
  dark: {
    dim: '#3b7f9e',
    hot: '#00f2fe',
    warm: '#10b981',
    query: '#ffffff',
    denseLink: '#00f2fe',
    sparseLink: '#10b981',
    blending: THREE.AdditiveBlending,
  },
  light: {
    dim: '#9aaba3',
    hot: '#1f4d3d',
    warm: '#b5651d',
    query: '#111a16',
    denseLink: '#1f4d3d',
    sparseLink: '#b5651d',
    blending: THREE.NormalBlending,
  },
} as const;
const TOP_K = 6;

/** Clusters named for the areas her own systems cover. */
const CLUSTERS = [
  { name: 'agent-memory', centre: new THREE.Vector3(-5.2, 1.8, -1.2) },
  { name: 'browser-state', centre: new THREE.Vector3(4.6, 2.4, 0.8) },
  { name: 'vector-index', centre: new THREE.Vector3(0.4, -2.6, 1.6) },
  { name: 'inference-serving', centre: new THREE.Vector3(5.4, -2.2, -2.4) },
  { name: 'eval-harness', centre: new THREE.Vector3(-4.8, -2.8, 1.4) },
];

interface Corpus {
  geometry: THREE.BufferGeometry;
  positions: Float32Array;
  colors: Float32Array;
  /** Lexical weight per document; what the sparse leg scores on. */
  lexical: Float32Array;
  cluster: Uint8Array;
}

function buildCorpus(): Corpus {
  const random = createRandom(0x4f2b91d7);
  const positions = new Float32Array(DOC_COUNT * 3);
  const colors = new Float32Array(DOC_COUNT * 3);
  const lexical = new Float32Array(DOC_COUNT);
  const cluster = new Uint8Array(DOC_COUNT);

  for (let i = 0; i < DOC_COUNT; i += 1) {
    const which = i % CLUSTERS.length;
    const centre = CLUSTERS[which].centre;

    // Gaussian-ish spread around the cluster centre, so the space has density
    // rather than evenly scattered noise.
    const spread = 1.9;
    const x = centre.x + (random() + random() + random() - 1.5) * spread;
    const y = centre.y + (random() + random() + random() - 1.5) * spread;
    const z = centre.z + (random() + random() + random() - 1.5) * spread;

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    // Most documents match few terms; a minority match strongly. That skew is
    // what makes sparse retrieval pick different winners from dense.
    lexical[i] = Math.pow(random(), 2.6);
    cluster[i] = which;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return { geometry, positions, colors, lexical, cluster };
}

function Space({
  mode,
  onHits,
  reduced,
  variant,
}: {
  mode: RetrievalMode;
  onHits: (hits: Hit[]) => void;
  reduced: boolean;
  variant: Variant;
}) {
  const palette = PALETTES[variant];
  const corpus = React.useMemo(() => buildCorpus(), []);
  const linkGeometry = React.useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TOP_K * 6), 3));
    return geo;
  }, []);

  React.useEffect(
    () => () => {
      corpus.geometry.dispose();
      linkGeometry.dispose();
    },
    [corpus, linkGeometry],
  );

  const groupRef = React.useRef<THREE.Group>(null);
  const queryRef = React.useRef<THREE.Mesh>(null);

  // Scratch buffers, allocated once: this runs every frame.
  const scored = React.useMemo(
    () => new Float64Array(DOC_COUNT),
    [],
  );
  const best = React.useMemo(() => new Int32Array(TOP_K), []);
  const query = React.useMemo(() => new THREE.Vector3(), []);
  const dim = React.useMemo(() => new THREE.Color(palette.dim), [palette]);
  const hot = React.useMemo(() => new THREE.Color(palette.hot), [palette]);
  const warm = React.useMemo(() => new THREE.Color(palette.warm), [palette]);
  const scratch = React.useMemo(() => new THREE.Color(), []);

  const lastReport = React.useRef(0);

  useFrame((state) => {
    const group = groupRef.current;
    if (!group) return;

    const time = state.clock.elapsedTime;
    if (!reduced) group.rotation.y = Math.sin(time * 0.12) * 0.22;

    // The cursor, placed into the space. Reduced motion parks the query at the
    // origin so the scene is still readable without pointer input.
    query.set(
      reduced ? 0 : viewportPointer.x * 7.5,
      reduced ? 0 : viewportPointer.y * 4.6,
      0,
    );
    if (queryRef.current) queryRef.current.position.copy(query);

    // Score every document under the current mode.
    for (let i = 0; i < DOC_COUNT; i += 1) {
      const ix = i * 3;
      const dx = corpus.positions[ix] - query.x;
      const dy = corpus.positions[ix + 1] - query.y;
      const dz = corpus.positions[ix + 2] - query.z;
      const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);

      // Proximity in 0..1, falling away smoothly.
      const denseScore = 1 / (1 + distance * 0.55);
      const sparseScore = corpus.lexical[i];

      scored[i] =
        mode === 'dense'
          ? denseScore
          : mode === 'sparse'
            ? sparseScore
            : denseScore * 0.62 + sparseScore * 0.38;
    }

    // Top-K by partial selection: cheaper and steadier than sorting 900 every
    // frame, and K is tiny.
    best.fill(-1);
    for (let i = 0; i < DOC_COUNT; i += 1) {
      const value = scored[i];
      for (let slot = 0; slot < TOP_K; slot += 1) {
        const held = best[slot];
        if (held === -1 || value > scored[held]) {
          for (let shift = TOP_K - 1; shift > slot; shift -= 1) {
            best[shift] = best[shift - 1];
          }
          best[slot] = i;
          break;
        }
      }
    }

    // Paint: hits burn, everything else recedes.
    const isHit = new Set<number>();
    for (let slot = 0; slot < TOP_K; slot += 1) {
      if (best[slot] >= 0) isHit.add(best[slot]);
    }

    for (let i = 0; i < DOC_COUNT; i += 1) {
      const ix = i * 3;
      if (isHit.has(i)) {
        scratch.copy(mode === 'sparse' ? warm : hot);
        corpus.colors[ix] = scratch.r;
        corpus.colors[ix + 1] = scratch.g;
        corpus.colors[ix + 2] = scratch.b;
      } else {
        const level = 0.42 + scored[i] * 0.5;
        corpus.colors[ix] = dim.r * level;
        corpus.colors[ix + 1] = dim.g * level;
        corpus.colors[ix + 2] = dim.b * level;
      }
    }
    (corpus.geometry.attributes.color as THREE.BufferAttribute).needsUpdate = true;

    // Wire the query to each hit.
    const links = linkGeometry.attributes.position as THREE.BufferAttribute;
    const linkArray = links.array as Float32Array;
    for (let slot = 0; slot < TOP_K; slot += 1) {
      const doc = best[slot];
      const base = slot * 6;
      if (doc < 0) {
        linkArray.fill(0, base, base + 6);
        continue;
      }
      linkArray[base] = query.x;
      linkArray[base + 1] = query.y;
      linkArray[base + 2] = query.z;
      linkArray[base + 3] = corpus.positions[doc * 3];
      linkArray[base + 4] = corpus.positions[doc * 3 + 1];
      linkArray[base + 5] = corpus.positions[doc * 3 + 2];
    }
    links.needsUpdate = true;

    // The readout is React state, so it updates a few times a second rather
    // than sixty: the panel would otherwise re-render the section every frame.
    if (time - lastReport.current > 0.12) {
      lastReport.current = time;
      const hits: Hit[] = [];
      for (let slot = 0; slot < TOP_K; slot += 1) {
        const doc = best[slot];
        if (doc < 0) continue;
        hits.push({
          id: `doc_${String(doc).padStart(4, '0')}`,
          cluster: CLUSTERS[corpus.cluster[doc]].name,
          score: scored[doc],
        });
      }
      onHits(hits);
    }
  });

  return (
    <group ref={groupRef}>
      <points geometry={corpus.geometry}>
        <pointsMaterial
          vertexColors
          size={0.14}
          sizeAttenuation
          transparent
          opacity={0.95}
          depthWrite={false}
          blending={palette.blending}
          toneMapped={false}
        />
      </points>

      <lineSegments geometry={linkGeometry}>
        <lineBasicMaterial
          color={mode === 'sparse' ? palette.sparseLink : palette.denseLink}
          transparent
          opacity={0.5}
          toneMapped={false}
        />
      </lineSegments>

      {/* The query vector itself */}
      <mesh ref={queryRef}>
        <sphereGeometry args={[0.16, 16, 16]} />
        <meshBasicMaterial color={palette.query} toneMapped={false} />
      </mesh>
    </group>
  );
}

function FitCamera() {
  const { camera, size } = useThree();
  React.useLayoutEffect(() => {
    const perspective = camera as THREE.PerspectiveCamera;
    if (!perspective.isPerspectiveCamera) return;
    const aspect = size.width / Math.max(1, size.height);
    perspective.position.set(0, 0, aspect < 1 ? 19 : 14);
    perspective.lookAt(0, 0, 0);
    perspective.updateProjectionMatrix();
  }, [camera, size.width, size.height]);
  return null;
}

export interface RetrievalSpaceProps {
  className?: string;
  mode: RetrievalMode;
  onHits: (hits: Hit[]) => void;
  /** Defaults to dark, which is what the scene was first drawn for. */
  variant?: Variant;
}

export default function RetrievalSpace({
  className,
  mode,
  onHits,
  variant = 'dark',
}: RetrievalSpaceProps) {
  const reduced = usePrefersReducedMotion();
  usePointerTracking();
  useCanvasMeasureKick();

  return (
    <div className={cn('h-full w-full', className)}>
      <Canvas
        dpr={[1, 1.6]}
        gl={{ antialias: true, alpha: true }}
        camera={{ position: [0, 0, 14], fov: 52 }}
        onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
      >
        <FitCamera />
        <Space mode={mode} onHits={onHits} reduced={reduced} variant={variant} />
      </Canvas>
    </div>
  );
}
