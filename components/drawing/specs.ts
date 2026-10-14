import { resolveVisualKind, type VisualKind } from '@/lib/project-visual';
import type { Project } from '@/lib/types';
import { add, corners, frameFor, project, type Frame, type Vec3 } from './iso';

/**
 * The exploded-view drawings, as data.
 *
 * Each system type has one assembly: boxes placed in a 0-100 footprint, an
 * offset each box travels when the drawing explodes, and numbered callouts.
 * The SVG poster and the WebGL view both draw from the same spec, so the two
 * are interchangeable.
 *
 * Callout wording describes the mechanism and is taken from her own project
 * descriptions. Results and metrics never appear here - they live in the CMS
 * and are rendered beside the drawing - so a drawing cannot state a claim she
 * has not made.
 */

export interface Part {
  id: string;
  /** Callout number this part carries. */
  n?: number;
  /** Detail belonging to another part's callout; highlights with it. */
  of?: number;
  /** Minimum corner, assembled. */
  pos: Vec3;
  size: Vec3;
  /** Travel when fully exploded. */
  explode: Vec3;
}

export interface Callout {
  n: number;
  label: string;
  note: string;
}

export interface Link {
  from: string;
  to: string;
}

export interface AssemblySpec {
  id: string;
  parts: Part[];
  callouts: Callout[];
  links: Link[];
  /** Two-digit callout numbers, for sheet indices. */
  padNumbers?: boolean;
}

export interface Balloon {
  n: number;
  /** Part the leader starts from. */
  partId: string;
  /** Leader start on that part, assembled. */
  anchor: Vec3;
  /** Which side of the drawing the balloon sits on. */
  side: 'left' | 'right';
  /** Screen x of the balloon column, in projected units. */
  columnX: number;
  /** Shift applied to the balloon's screen y so neighbours do not collide. */
  nudge: number;
}

export interface Assembly extends AssemblySpec {
  /** Pivot for tilting, at full explosion. */
  center: Vec3;
  frame: Frame;
  balloons: Balloon[];
  radius: number;
}

const box = (
  id: string,
  pos: Vec3,
  size: Vec3,
  explode: Vec3 = [0, 0, 0],
  tag: { n?: number; of?: number } = {},
): Part => ({ id, pos, size, explode, ...tag });

/** Centre of a part's top face at a given explosion. */
export function partTop(part: Part, t: number): Vec3 {
  const [x, y, z] = add(part.pos, part.explode, t);
  return [x + part.size[0] / 2, y + part.size[1], z + part.size[2] / 2];
}

export function partCenter(part: Part, t: number): Vec3 {
  const [x, y, z] = add(part.pos, part.explode, t);
  return [x + part.size[0] / 2, y + part.size[1] / 2, z + part.size[2] / 2];
}

/** Which callout a part answers to, if any. */
export function calloutOf(part: Part): number | undefined {
  return part.n ?? part.of;
}

/* ------------------------------------------------------------------ */
/* Assemblies per system type                                          */
/* ------------------------------------------------------------------ */

function agentic(): AssemblySpec {
  return {
    id: 'agentic',
    parts: [
      box('browser', [0, 0, 0], [100, 4, 100], [0, 0, 0], { n: 1 }),
      box('tab-1', [8, 4, 91], [24, 2, 7], [0, 0, 0], { of: 1 }),
      box('tab-2', [38, 4, 91], [24, 2, 7], [0, 0, 0], { of: 1 }),
      box('tab-3', [68, 4, 91], [24, 2, 7], [0, 0, 0], { of: 1 }),
      box('encoder', [10, 4, 10], [80, 5, 80], [0, 16, 0], { n: 2 }),
      box('memory', [30, 9, 30], [40, 6, 40], [0, 32, 0], { n: 3 }),
      box('planner', [6, 15, 6], [16, 12, 16], [0, 50, 0], { n: 4 }),
      box('executor', [72, 15, 12], [16, 12, 16], [0, 50, 0], { n: 5 }),
      box('critic', [12, 15, 72], [16, 12, 16], [0, 50, 0], { n: 6 }),
    ],
    callouts: [
      { n: 1, label: 'Browser session', note: 'Pages driven through tool calls, using Playwright.' },
      { n: 2, label: 'State encoder', note: "Turns the page's DOM and accessibility tree into agent state." },
      { n: 3, label: 'Shared episodic memory', note: 'One memory the planner, executor and critic all read and write.' },
      { n: 4, label: 'Planner', note: 'Breaks a long browser task into steps.' },
      { n: 5, label: 'Executor', note: 'Carries out each step with tool calls.' },
      { n: 6, label: 'Critic', note: 'Checks each result, so the system can correct itself.' },
    ],
    links: [
      { from: 'planner', to: 'executor' },
      { from: 'executor', to: 'critic' },
      { from: 'critic', to: 'planner' },
    ],
  };
}

function retrieval(): AssemblySpec {
  const stripes = Array.from({ length: 5 }, (_, i) =>
    box(`stripe-${i}`, [10, 14, 14 + i * 16], [32, 1.5, 8], [0, 16, 0], { of: 2 }),
  );
  const vectors = Array.from({ length: 15 }, (_, k) => {
    const i = k % 3;
    const j = Math.floor(k / 3);
    return box(`vector-${k}`, [60 + i * 11, 14, 14 + j * 16], [7, 4, 7], [0, 16, 0], { of: 3 });
  });
  return {
    id: 'retrieval',
    parts: [
      box('corpus', [0, 0, 0], [100, 4, 100], [0, 0, 0], { n: 1 }),
      box('bm25', [6, 4, 8], [40, 10, 84], [0, 16, 0], { n: 2 }),
      ...stripes,
      box('dense', [54, 4, 8], [40, 10, 84], [0, 16, 0], { n: 3 }),
      ...vectors,
      box('fusion', [18, 18, 18], [64, 4, 64], [0, 34, 0], { n: 4 }),
      box('reranker', [32, 22, 32], [36, 10, 36], [0, 50, 0], { n: 5 }),
      box('citations', [42, 32, 42], [16, 8, 16], [0, 64, 0], { n: 6 }),
      box('ragas', [116, 0, 30], [22, 24, 40], [12, 0, 0], { n: 7 }),
    ],
    callouts: [
      { n: 1, label: 'Document corpus', note: 'The source documents, indexed two ways.' },
      { n: 2, label: 'BM25 index', note: 'Lexical retrieval that matches exact terms.' },
      { n: 3, label: 'Vector index', note: 'Dense retrieval over embeddings, on FAISS, Milvus or Pinecone.' },
      { n: 4, label: 'Hybrid fusion', note: 'Lexical and dense results merged into one candidate list.' },
      { n: 5, label: 'Cross-encoder re-ranker', note: 'Re-scores the merged candidates.' },
      { n: 6, label: 'Grounded citations', note: 'Answers must cite what was retrieved.' },
      { n: 7, label: 'Ragas evaluation', note: 'Keeps answer quality measurable.' },
    ],
    links: [
      { from: 'bm25', to: 'fusion' },
      { from: 'dense', to: 'fusion' },
      { from: 'fusion', to: 'reranker' },
      { from: 'reranker', to: 'citations' },
    ],
  };
}

function inference(): AssemblySpec {
  const lanes = ['trt', 'vllm', 'triton'];
  const tokens = lanes.flatMap((_, lane) =>
    Array.from({ length: 5 }, (__, k) =>
      box(`token-${lane}-${k}`, [12 + k * 16, 19, 14 + lane * 30], [8, 4, 8], [0, 30, 0], {
        of: 4,
      }),
    ),
  );
  return {
    id: 'inference',
    parts: [
      box('weights', [0, 0, 0], [100, 6, 100], [0, 0, 0], { n: 1 }),
      box('quant', [0, 6, 0], [100, 3, 100], [0, 14, 0], { n: 2 }),
      box('trt', [6, 9, 6], [88, 10, 24], [0, 30, 0], { n: 3 }),
      box('vllm', [6, 9, 36], [88, 10, 24], [0, 30, 0], { of: 3 }),
      box('triton', [6, 9, 66], [88, 10, 24], [0, 30, 0], { of: 3 }),
      ...tokens.map((part, index) => (index === 0 ? { ...part, n: 4, of: undefined } : part)),
      box('router', [20, 23, 20], [60, 5, 60], [0, 72, 0], { n: 5 }),
      box('bench', [116, 0, 30], [22, 20, 40], [12, 0, 0], { n: 6 }),
    ],
    callouts: [
      { n: 1, label: 'Model weights', note: 'The model, before optimisation.' },
      { n: 2, label: 'INT8 / FP8 quantisation', note: 'Weights quantised to lower precision.' },
      { n: 3, label: 'TensorRT-LLM, vLLM, Triton', note: 'The model is compiled and benchmarked on each engine.' },
      { n: 4, label: 'Continuous batching', note: 'Requests batched continuously, with paged attention.' },
      { n: 5, label: 'SLO router', note: 'Sends traffic to the cheapest engine that still meets the latency target.' },
      { n: 6, label: 'Regression benchmarks', note: 'Run automatically on every model release.' },
    ],
    links: lanes.map((lane) => ({ from: lane, to: 'router' })),
  };
}

function training(): AssemblySpec {
  const nodes = Array.from({ length: 4 }, (_, i) =>
    box(`node-${i}`, [i * 26, 0, 0], [22, 10, 100], [0, 0, 0], i === 0 ? { n: 1 } : { of: 1 }),
  );
  const shards = Array.from({ length: 4 }, (_, i) =>
    box(`shard-${i}`, [10 + i * 22, 32, 40], [14, 6, 14], [0, 58, 0], i === 0 ? { n: 4 } : { of: 4 }),
  );
  return {
    id: 'training',
    parts: [
      ...nodes,
      box('base', [8, 10, 10], [84, 18, 80], [0, 18, 0], { n: 2 }),
      box('adapter-a', [14, 28, 16], [72, 2, 68], [0, 34, 0], { n: 3 }),
      box('adapter-b', [14, 30, 16], [72, 2, 68], [0, 40, 0], { of: 3 }),
      ...shards,
      box('mlflow', [116, 0, 14], [22, 22, 30], [12, 0, 0], { n: 5 }),
      box('promote', [116, 0, 56], [22, 12, 30], [12, 0, 0], { n: 6 }),
    ],
    callouts: [
      { n: 1, label: 'GPU cluster', note: 'Training spread across multiple nodes.' },
      { n: 2, label: 'Frozen base model', note: 'Megatron-LM and NeMo. Its weights stay fixed.' },
      { n: 3, label: 'LoRA / QLoRA adapters', note: 'Small low-rank layers, the only weights trained.' },
      { n: 4, label: 'Sharded checkpoints', note: 'Runs resume across GPU clusters.' },
      { n: 5, label: 'MLflow tracking', note: 'Every experiment recorded.' },
      { n: 6, label: 'Promotion to serving', note: 'One command, through ArgoCD.' },
    ],
    links: [{ from: 'shard-3', to: 'promote' }],
  };
}

function evaluation(): AssemblySpec {
  const scores = Array.from({ length: 4 }, (_, i) =>
    box(`score-${i}`, [28 + i * 12, 28, 44], [8, 8, 12], [0, 62, 0], i === 0 ? { n: 6 } : { of: 6 }),
  );
  return {
    id: 'evaluation',
    parts: [
      box('traffic', [0, 0, 0], [100, 4, 100], [0, 0, 0], { n: 1 }),
      box('replay', [10, 4, 10], [80, 4, 80], [0, 14, 0], { n: 2 }),
      box('candidate', [16, 8, 16], [28, 12, 68], [0, 30, 0], { n: 3 }),
      box('baseline', [56, 8, 16], [28, 12, 68], [0, 30, 0], { n: 4 }),
      box('judge', [22, 20, 22], [56, 8, 56], [0, 48, 0], { n: 5 }),
      ...scores,
      box('gate-a', [116, 0, 20], [6, 30, 6], [12, 0, 0], { n: 7 }),
      box('gate-b', [116, 0, 74], [6, 30, 6], [12, 0, 0], { of: 7 }),
      box('gate-top', [116, 30, 20], [6, 4, 60], [12, 0, 0], { of: 7 }),
    ],
    callouts: [
      { n: 1, label: 'Recorded traffic', note: 'Real requests, captured for replay.' },
      { n: 2, label: 'Shadow replay', note: 'The same traffic sent to each version before release.' },
      { n: 3, label: 'Candidate', note: 'A new model or agent.' },
      { n: 4, label: 'Baseline', note: 'The version a candidate has to match or beat.' },
      { n: 5, label: 'LLM-as-judge', note: 'Scores answers against human-calibrated rubrics.' },
      { n: 6, label: 'Scores', note: 'Correctness, groundedness, latency and cost.' },
      { n: 7, label: 'Rollout gate', note: 'Nothing rolls out before it is scored.' },
    ],
    links: [
      { from: 'candidate', to: 'judge' },
      { from: 'baseline', to: 'judge' },
      { from: 'judge', to: 'gate-top' },
    ],
  };
}

function mlops(): AssemblySpec {
  const stage = (id: string, index: number, dx: number, tag: { n?: number; of?: number }) =>
    box(id, [index * 31, 4, 30], [26, 14, 40], [dx, 16, 0], tag);
  return {
    id: 'mlops',
    parts: [
      box('cicd', [0, 0, 30], [150, 4, 40], [0, 0, 0], { n: 6 }),
      stage('features', 0, -14, { n: 1 }),
      stage('training', 1, -7, { n: 2 }),
      stage('registry', 2, 0, { n: 3 }),
      stage('canary', 3, 7, { n: 4 }),
      stage('production', 4, 14, { of: 4 }),
      box('monitoring', [0, 22, 38], [150, 3, 24], [0, 34, 0], { n: 5 }),
    ],
    callouts: [
      { n: 1, label: 'Feature pipelines', note: 'PySpark and Delta Lake over multi-terabyte datasets.' },
      { n: 2, label: 'Training orchestration', note: 'Scheduled, repeatable training runs with Airflow.' },
      { n: 3, label: 'Model registry', note: 'Versioned models, ready to deploy.' },
      { n: 4, label: 'Canary release on AWS EKS', note: 'A new model takes a slice of traffic before all of it.' },
      { n: 5, label: 'Monitoring', note: 'Drift and latency watched in Prometheus and Grafana, with alerting.' },
      { n: 6, label: 'CI/CD', note: 'GitHub Actions to ArgoCD continuous delivery for models.' },
    ],
    links: [
      { from: 'features', to: 'training' },
      { from: 'training', to: 'registry' },
      { from: 'registry', to: 'canary' },
      { from: 'canary', to: 'production' },
    ],
  };
}

const BUILDERS: Record<VisualKind, () => AssemblySpec> = {
  agentic,
  retrieval,
  inference,
  training,
  evaluation,
  mlops,
};

/* ------------------------------------------------------------------ */
/* The hero's layer map                                                */
/* ------------------------------------------------------------------ */

/** The layers of a production LLM system, bottom to top. */
export const LAYER_ORDER: VisualKind[] = [
  'mlops',
  'training',
  'inference',
  'retrieval',
  'agentic',
  'evaluation',
];

export const LAYER_NAMES: Record<VisualKind, string> = {
  mlops: 'Data and delivery',
  training: 'Model adaptation',
  inference: 'Serving',
  retrieval: 'Retrieval',
  agentic: 'Orchestration',
  evaluation: 'Evaluation',
};

const SLAB = 8;
const SLAB_GAP = 46;

/** A small motif on each slab's top face hinting at what that layer does. */
function motif(kind: VisualKind, top: number, n: number, key: string): Part[] {
  const part = (id: string, pos: Vec3, size: Vec3) =>
    box(`${key}-${id}`, [pos[0], top + pos[1], pos[2]], size, [0, 0, 0], { of: n });
  switch (kind) {
    case 'mlops':
      return [0, 1, 2, 3].map((i) => part(`stage-${i}`, [8 + i * 22, 0, 38], [16, 7, 24]));
    case 'training':
      return [
        part('base', [12, 0, 14], [60, 8, 72]),
        part('adapter-a', [78, 0, 14], [4, 12, 72]),
        part('adapter-b', [86, 0, 14], [4, 12, 72]),
      ];
    case 'inference':
      return [0, 1, 2].map((i) => part(`lane-${i}`, [10, 0, 16 + i * 27], [80, 4, 12]));
    case 'retrieval':
      return Array.from({ length: 9 }, (_, k) =>
        part(`doc-${k}`, [16 + (k % 3) * 26, 0, 16 + Math.floor(k / 3) * 26], [12, 6, 12]),
      );
    case 'agentic':
      return [
        part('planner', [8, 0, 8], [18, 10, 18]),
        part('executor', [70, 0, 14], [18, 10, 18]),
        part('critic', [14, 0, 70], [18, 10, 18]),
        part('memory', [41, 0, 41], [18, 4, 18]),
      ];
    case 'evaluation':
      return [part('gate-a', [20, 0, 30], [6, 16, 40]), part('gate-b', [74, 0, 30], [6, 16, 40])];
  }
}

export interface LayerEntry {
  /** Sheet number: the project's position in her own order. */
  n: number;
  kind: VisualKind;
  project: Project;
}

/** Her projects arranged as the layers of an LLM system, bottom to top. */
export function layerEntries(projects: Project[]): LayerEntry[] {
  return projects
    .map((project, index) => ({ n: index + 1, kind: resolveVisualKind(project), project }))
    .sort((a, b) => LAYER_ORDER.indexOf(a.kind) - LAYER_ORDER.indexOf(b.kind) || a.n - b.n)
    .slice(0, 8);
}

export function layerMapSpec(entries: LayerEntry[]): AssemblySpec {
  const parts: Part[] = [];
  entries.forEach((entry, index) => {
    const y = index * SLAB;
    const key = `layer-${entry.n}`;
    parts.push(box(key, [0, y, 0], [100, SLAB, 100], [0, index * SLAB_GAP, 0], { n: entry.n }));
    motif(entry.kind, y + SLAB, entry.n, key).forEach((detail) =>
      parts.push({ ...detail, explode: [0, index * SLAB_GAP, 0] }),
    );
  });
  return {
    id: 'layers',
    parts,
    callouts: entries.map((entry) => ({
      n: entry.n,
      label: LAYER_NAMES[entry.kind],
      note: entry.project.title,
    })),
    links: [],
    padNumbers: true,
  };
}

/* ------------------------------------------------------------------ */
/* Derived layout                                                      */
/* ------------------------------------------------------------------ */

const BALLOON_RADIUS = 7;
const COLUMN_GAP = 20;
const BALLOON_SPACING = 17;

/**
 * Lays the balloons out in two columns, one each side of the drawing, with
 * horizontal leaders - the convention on an assembly drawing. A part on the
 * left half of the picture takes the left column, so no leader crosses the
 * assembly. Balloons that would overlap are pushed apart vertically.
 */
function layoutBalloons(spec: AssemblySpec): { balloons: Balloon[]; radius: number } {
  const radius = spec.padNumbers ? BALLOON_RADIUS + 1.5 : BALLOON_RADIUS;
  const exploded = spec.parts.flatMap((part) =>
    corners(add(part.pos, part.explode), part.size),
  );
  const xs = exploded.map((point) => project(point)[0]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const midX = (minX + maxX) / 2;

  const raw = spec.parts
    .filter((part) => part.n !== undefined)
    .map((part) => {
      const [x, y, z] = part.pos;
      const [w, h, d] = part.size;
      const top = partTop(part, 1);
      const side: 'left' | 'right' = project(top)[0] < midX - 4 ? 'left' : 'right';
      // Start the leader on the face that looks toward its column.
      const anchor: Vec3 =
        side === 'right' ? [x + w, y + h / 2, z + d / 2] : [x + w / 2, y + h / 2, z + d];
      const screenY = project(add(anchor, part.explode))[1];
      return {
        n: part.n as number,
        partId: part.id,
        anchor,
        side,
        columnX: side === 'right' ? maxX + COLUMN_GAP : minX - COLUMN_GAP,
        screenY,
      };
    });

  // Separate each column's balloons top to bottom.
  const nudges = new Map<string, number>();
  for (const side of ['left', 'right'] as const) {
    const column = raw.filter((entry) => entry.side === side).sort((a, b) => a.screenY - b.screenY);
    let previous = -Infinity;
    for (const entry of column) {
      const placed = Math.max(entry.screenY, previous + BALLOON_SPACING);
      nudges.set(entry.partId, placed - entry.screenY);
      previous = placed;
    }
  }

  return {
    radius,
    balloons: raw.map(({ screenY: _ignored, ...entry }) => ({
      ...entry,
      nudge: nudges.get(entry.partId) ?? 0,
    })),
  };
}

/** Screen position of a balloon at a given explosion, in projected units. */
export function balloonScreen(balloon: Balloon, part: Part, t: number): [number, number] {
  const [, sy] = project(add(balloon.anchor, part.explode, t));
  return [balloon.columnX, sy + balloon.nudge];
}

/**
 * The world point that projects to a given screen position at height y. Used
 * to place balloons in 3D so they land exactly where the SVG puts them.
 */
export function unproject(sx: number, sy: number, y: number): Vec3 {
  const a = sx / (Math.sqrt(3) / 2); // x - z
  const b = (sy + y) / 0.5; // x + z
  return [(a + b) / 2, y, (b - a) / 2];
}

export function finishAssembly(spec: AssemblySpec): Assembly {
  const { balloons, radius } = layoutBalloons(spec);
  const points: Vec3[] = [];
  for (const part of spec.parts) {
    points.push(...corners(part.pos, part.size));
    points.push(...corners(add(part.pos, part.explode), part.size));
  }
  const partById = new Map(spec.parts.map((part) => [part.id, part]));
  for (const balloon of balloons) {
    const part = partById.get(balloon.partId);
    if (!part) continue;
    for (const t of [0, 1]) {
      const [sx, sy] = balloonScreen(balloon, part, t);
      for (const [dx, dy] of [
        [-radius, -radius],
        [radius, radius],
      ]) {
        points.push(unproject(sx + dx, sy + dy, 0));
      }
    }
  }

  const exploded = spec.parts.flatMap((part) => corners(add(part.pos, part.explode), part.size));
  const min = [0, 1, 2].map((axis) => Math.min(...exploded.map((point) => point[axis])));
  const max = [0, 1, 2].map((axis) => Math.max(...exploded.map((point) => point[axis])));
  const center: Vec3 = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];

  return { ...spec, balloons, radius, center, frame: frameFor(points, 6) };
}

const cache = new Map<VisualKind, Assembly>();

export function assemblyFor(kind: VisualKind): Assembly {
  let assembly = cache.get(kind);
  if (!assembly) {
    assembly = finishAssembly(BUILDERS[kind]());
    cache.set(kind, assembly);
  }
  return assembly;
}

export function assemblyForProject(project: Project): Assembly {
  return assemblyFor(resolveVisualKind(project));
}

/** Painter's order for the SVG: lower parts first, then back to front. */
export function paintOrder(parts: Part[], t: number): Part[] {
  return [...parts].sort((a, b) => {
    const ay = a.pos[1] + a.explode[1] * t;
    const by = b.pos[1] + b.explode[1] * t;
    const [acx, , acz] = partCenter(a, t);
    const [bcx, , bcz] = partCenter(b, t);
    return ay * 6 + (acx + acz) * 0.25 - (by * 6 + (bcx + bcz) * 0.25);
  });
}

/**
 * The order data moves through each system, as callout numbers. The sheets'
 * walk-through steps through the drawing in this order.
 */
export const FLOW: Record<VisualKind, number[]> = {
  agentic: [4, 5, 1, 2, 6, 3],
  retrieval: [1, 2, 3, 4, 5, 6, 7],
  inference: [1, 2, 3, 4, 5, 6],
  training: [1, 2, 3, 4, 5, 6],
  evaluation: [1, 2, 3, 4, 5, 6, 7],
  mlops: [1, 2, 3, 6, 4, 5],
};
