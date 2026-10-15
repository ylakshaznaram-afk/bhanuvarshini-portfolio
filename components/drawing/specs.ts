import { matchVisualKind, type VisualKind } from '@/lib/project-visual';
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
 * Callout wording describes only the mechanism, in words that hold for any
 * system of that type. A tool is named only when the project's own record
 * names it (see `Callout.tools`). Results, metrics and scale never appear
 * here - they live in the CMS and are rendered beside the drawing - so a
 * drawing cannot state a claim she has not made.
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
  /**
   * Tools this part is often built with. Each is added to the note, after
   * `lead`, only when the project's stack, description or highlights name it.
   * `or` lists them as alternatives rather than together.
   */
  tools?: { lead: string; terms: string[]; or?: boolean };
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
  /**
   * Shift applied to the balloon's screen y so neighbours do not collide, at
   * each of NUDGE_STEPS + 1 even steps of the explosion from 0 to 1.
   */
  nudges: number[];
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
      {
        n: 1,
        label: 'Browser session',
        note: 'Pages driven through tool calls.',
        tools: { lead: 'using', terms: ['Playwright'] },
      },
      {
        n: 2,
        label: 'State encoder',
        note: 'Turns the page into state the agents can reason over.',
        tools: { lead: 'from its', terms: ['DOM', 'accessibility tree'] },
      },
      { n: 3, label: 'Shared memory', note: 'One memory the planner, executor and critic all read and write.' },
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
      {
        n: 2,
        label: 'Lexical index',
        note: 'Lexical retrieval that matches exact terms.',
        tools: { lead: 'scored with', terms: ['BM25'] },
      },
      {
        n: 3,
        label: 'Vector index',
        note: 'Dense retrieval over embeddings.',
        tools: { lead: 'on', terms: ['FAISS', 'Milvus', 'Pinecone'], or: true },
      },
      { n: 4, label: 'Hybrid fusion', note: 'Lexical and dense results merged into one candidate list.' },
      {
        n: 5,
        label: 'Re-ranker',
        note: 'Re-scores the merged candidates.',
        tools: { lead: 'with a', terms: ['cross-encoder'] },
      },
      { n: 6, label: 'Grounded citations', note: 'Answers must cite what was retrieved.' },
      { n: 7, label: 'Evaluation', note: 'Keeps answer quality measurable.', tools: { lead: 'with', terms: ['Ragas'] } },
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
      {
        n: 2,
        label: 'Quantisation',
        note: 'Weights stored at lower precision.',
        tools: { lead: 'as', terms: ['INT8', 'FP8'], or: true },
      },
      {
        n: 3,
        label: 'Serving engines',
        note: 'The same model, benchmarked on each engine.',
        tools: { lead: 'here', terms: ['TensorRT-LLM', 'vLLM', 'Triton'] },
      },
      {
        n: 4,
        label: 'Continuous batching',
        note: 'Requests batched as they arrive.',
        tools: { lead: 'with', terms: ['paged attention'] },
      },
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
      {
        n: 1,
        label: 'GPU cluster',
        note: 'Training spread across multiple nodes.',
        tools: { lead: 'using', terms: ['Megatron-LM', 'NeMo'] },
      },
      { n: 2, label: 'Frozen base model', note: 'The pretrained model. Its weights stay fixed.' },
      {
        n: 3,
        label: 'Adapters',
        note: 'Small low-rank layers, the only weights trained.',
        tools: { lead: 'using', terms: ['LoRA', 'QLoRA'], or: true },
      },
      { n: 4, label: 'Sharded checkpoints', note: 'Saved in shards, so a run can resume where it stopped.' },
      {
        n: 5,
        label: 'Experiment tracking',
        note: 'Every experiment recorded.',
        tools: { lead: 'in', terms: ['MLflow'] },
      },
      {
        n: 6,
        label: 'Promotion to serving',
        note: 'The trained model moved into serving.',
        tools: { lead: 'through', terms: ['ArgoCD'] },
      },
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
      { n: 5, label: 'LLM-as-judge', note: 'A model scores each answer against a rubric.' },
      { n: 6, label: 'Scores', note: 'The measures a release is judged on.' },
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
      {
        n: 1,
        label: 'Feature pipelines',
        note: 'Features built from the raw data.',
        tools: { lead: 'with', terms: ['PySpark', 'Delta Lake'] },
      },
      {
        n: 2,
        label: 'Training orchestration',
        note: 'Scheduled, repeatable training runs.',
        tools: { lead: 'with', terms: ['Airflow'] },
      },
      { n: 3, label: 'Model registry', note: 'Versioned models, ready to deploy.' },
      {
        n: 4,
        label: 'Canary release',
        note: 'A new model takes a slice of traffic before all of it.',
        tools: { lead: 'deployed on', terms: ['AWS EKS'] },
      },
      {
        n: 5,
        label: 'Monitoring',
        note: 'Drift and latency watched and alerted on.',
        tools: { lead: 'in', terms: ['Prometheus', 'Grafana'] },
      },
      {
        n: 6,
        label: 'CI/CD',
        note: 'Models delivered continuously from source control.',
        tools: { lead: 'through', terms: ['GitHub Actions', 'ArgoCD'] },
      },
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

/** The layers of an LLM stack, bottom to top. */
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

/**
 * Her projects placed in the layers of an LLM stack, bottom to top. A
 * project with no drawing is left out. The first eight in her own order are
 * kept, so the cap never drops a layer because of where it sorts.
 */
export function layerEntries(projects: Project[]): LayerEntry[] {
  return projects
    .map((project, index) => ({ n: index + 1, kind: matchVisualKind(project), project }))
    .filter((entry): entry is LayerEntry => entry.kind !== null)
    .slice(0, 8)
    .sort((a, b) => LAYER_ORDER.indexOf(a.kind) - LAYER_ORDER.indexOf(b.kind) || a.n - b.n);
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
/** Explosion steps at which balloon offsets are worked out. */
const NUDGE_STEPS = 8;

/**
 * Moves a column of screen positions, already in order, as little as possible
 * (least squares) so that neighbours end up at least `gap` apart.
 */
function separate(ys: number[], gap: number): number[] {
  // Taking k gaps off the k-th position turns "at least a gap apart" into
  // "never decreasing", which pooling adjacent violators solves exactly.
  const blocks: Array<{ sum: number; count: number }> = [];
  ys.forEach((y, k) => {
    blocks.push({ sum: y - k * gap, count: 1 });
    while (blocks.length > 1) {
      const last = blocks[blocks.length - 1];
      const before = blocks[blocks.length - 2];
      if (before.sum / before.count <= last.sum / last.count) break;
      before.sum += last.sum;
      before.count += last.count;
      blocks.pop();
    }
  });
  const placed: number[] = [];
  for (const block of blocks) {
    for (let i = 0; i < block.count; i += 1) placed.push(block.sum / block.count + placed.length * gap);
  }
  return placed;
}

/**
 * Lays the balloons out in two columns, one each side of the drawing, with
 * horizontal leaders - the convention on an assembly drawing. A part on the
 * left half of the picture takes the left column, so no leader crosses the
 * assembly. Balloons that would overlap are pushed apart vertically.
 *
 * Parts in one column explode by different amounts, so their balloons drift
 * together or cross as the drawing explodes. Each column keeps the order it
 * has fully exploded and is separated again at every step of the explosion.
 * Screen positions move linearly with t, so offsets interpolated between the
 * steps keep the gap everywhere in between.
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
      return {
        n: part.n as number,
        partId: part.id,
        anchor,
        side,
        columnX: side === 'right' ? maxX + COLUMN_GAP : minX - COLUMN_GAP,
        screenY: (t: number) => project(add(anchor, part.explode, t))[1],
      };
    });

  // Separate each column's balloons at every step, in their exploded order.
  const nudges = new Map<string, number[]>(raw.map((entry) => [entry.partId, []]));
  for (const side of ['left', 'right'] as const) {
    const column = raw
      .filter((entry) => entry.side === side)
      .sort((a, b) => a.screenY(1) - b.screenY(1));
    for (let step = 0; step <= NUDGE_STEPS; step += 1) {
      const ys = column.map((entry) => entry.screenY(step / NUDGE_STEPS));
      separate(ys, BALLOON_SPACING).forEach((placed, index) => {
        nudges.get(column[index].partId)?.push(placed - ys[index]);
      });
    }
  }

  return {
    radius,
    balloons: raw.map(({ screenY: _ignored, ...entry }) => ({
      ...entry,
      nudges: nudges.get(entry.partId) ?? [],
    })),
  };
}

/** Screen position of a balloon at a given explosion, in projected units. */
export function balloonScreen(balloon: Balloon, part: Part, t: number): [number, number] {
  const [, sy] = project(add(balloon.anchor, part.explode, t));
  const at = Math.min(1, Math.max(0, t)) * NUDGE_STEPS;
  const step = Math.min(NUDGE_STEPS - 1, Math.floor(at));
  const from = balloon.nudges[step] ?? 0;
  const to = balloon.nudges[step + 1] ?? from;
  return [balloon.columnX, sy + from + (to - from) * (at - step)];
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
    // Every step, so the frame holds each balloon throughout the explosion.
    for (let step = 0; step <= NUDGE_STEPS; step += 1) {
      const [sx, sy] = balloonScreen(balloon, part, step / NUDGE_STEPS);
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

/** Lower case, with hyphens read as spaces, so "accessibility-tree" finds "accessibility tree". */
function plain(text: string): string {
  return text.toLowerCase().replace(/[\s-]+/g, ' ');
}

/** "a", "a and b", "a, b and c". */
function list(items: string[], word: string): string {
  if (items.length < 2) return items.join('');
  return `${items.slice(0, -1).join(', ')} ${word} ${items[items.length - 1]}`;
}

/** The callouts with each tool named only where the project's record names it. */
function calloutsFor(callouts: Callout[], project: Project): Callout[] {
  const record = [project.description, ...project.tech, ...project.highlights].map(plain).join(' | ');
  const names = (term: string) => {
    const escaped = plain(term).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^a-z0-9])${escaped}(?![a-z0-9])`).test(record);
  };
  return callouts.map(({ tools, ...callout }) => {
    const found = tools ? tools.terms.filter(names) : [];
    if (!tools || !found.length) return callout;
    const stem = callout.note.replace(/\.$/, '');
    return { ...callout, note: `${stem}, ${tools.lead} ${list(found, tools.or ? 'or' : 'and')}.` };
  });
}

const cache = new Map<VisualKind, Assembly>();

/** The drawing for a system type, with its legend worded for one project. */
export function assemblyFor(kind: VisualKind, project: Project): Assembly {
  let assembly = cache.get(kind);
  if (!assembly) {
    assembly = finishAssembly(BUILDERS[kind]());
    cache.set(kind, assembly);
  }
  return { ...assembly, callouts: calloutsFor(assembly.callouts, project) };
}

/** A project's drawing, or null when nothing in it names a system type. */
export function assemblyForProject(project: Project): Assembly | null {
  const kind = matchVisualKind(project);
  return kind ? assemblyFor(kind, project) : null;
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
