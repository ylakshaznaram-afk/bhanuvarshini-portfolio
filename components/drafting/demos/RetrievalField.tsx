'use client';

import * as React from 'react';

import { usePortfolioTheme } from '@/components/portfolio/theme';
import { createRandom } from '@/lib/random';
import { cn } from '@/lib/utils';

/**
 * A small retrieval index you query by placing a point.
 *
 * The three modes change the scoring function, not the picture, which is the
 * lesson: dense and sparse retrieval disagree about what is relevant, and a
 * hybrid weighs both. The corpus is synthetic and labelled so: each document
 * is a point and a few term ids. Dense scores closeness in the plane, sparse
 * is BM25 over the terms the query's position gives it, and hybrid is a fixed
 * weighted sum of the two.
 *
 * Drawn on a 2D canvas rather than WebGL, so it costs no GPU context and works
 * everywhere. The query moves with the pointer, a tap, or the arrow keys.
 */

type Mode = 'dense' | 'sparse' | 'hybrid';

const MODES: Array<{ id: Mode; label: string; blurb: string }> = [
  { id: 'dense', label: 'Dense', blurb: 'Vector proximity: finds what means the same thing, and misses exact terms.' },
  { id: 'sparse', label: 'Sparse · BM25', blurb: 'Lexical weight: finds exact matches anywhere, and misses paraphrase.' },
  { id: 'hybrid', label: 'Hybrid', blurb: 'Both, weighted: documents that are close and match.' },
];

const DOCS = 900;
const TOP_K = 6;
const CLUSTERS = [
  { name: 'agent-memory', x: 0.2, y: 0.28 },
  { name: 'browser-state', x: 0.76, y: 0.22 },
  { name: 'vector-index', x: 0.52, y: 0.62 },
  { name: 'inference-serving', x: 0.84, y: 0.74 },
  { name: 'eval-harness', x: 0.18, y: 0.76 },
];

// Each topic has its own small vocabulary of term ids, ranked from common to
// rare. A query uses the top few terms of the topics it sits nearest.
const TERMS_PER_CLUSTER = 8;
const VOCABULARY = CLUSTERS.length * TERMS_PER_CLUSTER;
const QUERY_TERMS = 3;
// BM25's usual constants: k1 saturates term frequency, b sets how much
// document length counts against a match.
const K1 = 1.2;
const B = 0.75;
// How much further than the nearest topic another topic can be and still lend
// the query its terms.
const REACH = 0.3;

interface Corpus {
  x: Float32Array;
  y: Float32Array;
  cluster: Uint8Array;
  /** Where each document's entries start in `term` and `weight`. */
  start: Uint16Array;
  term: Uint8Array;
  /** BM25 weight of the term in that document; the query only scales it. */
  weight: Float32Array;
}

function buildCorpus(): Corpus {
  const random = createRandom(0x4f2b91d7);
  const x = new Float32Array(DOCS);
  const y = new Float32Array(DOCS);
  const cluster = new Uint8Array(DOCS);
  const length = new Float32Array(DOCS);
  const counts: Array<Map<number, number>> = [];
  const docFrequency = new Uint16Array(VOCABULARY);
  for (let i = 0; i < DOCS; i += 1) {
    const which = i % CLUSTERS.length;
    const spread = 0.12;
    x[i] = Math.min(0.98, Math.max(0.02, CLUSTERS[which].x + (random() + random() + random() - 1.5) * spread));
    y[i] = Math.min(0.97, Math.max(0.03, CLUSTERS[which].y + (random() + random() + random() - 1.5) * spread));
    cluster[i] = which;
    // Lengths in words: mostly short, a few long.
    length[i] = 40 + Math.floor(random() * random() * 260);
    // Two to four draws of a term, mostly a common one from the document's
    // own topic; one draw in five is from any topic.
    const terms = new Map<number, number>();
    const draws = 2 + Math.floor(random() * 3);
    for (let n = 0; n < draws; n += 1) {
      const topic = random() < 0.8 ? which : Math.floor(random() * CLUSTERS.length);
      const id = topic * TERMS_PER_CLUSTER + Math.floor(TERMS_PER_CLUSTER * random() ** 2);
      terms.set(id, (terms.get(id) ?? 0) + 1 + Math.floor(random() * random() * 5));
    }
    terms.forEach((_, id) => {
      docFrequency[id] += 1;
    });
    counts.push(terms);
  }

  // The part of BM25 that does not depend on the query, per document and
  // term: idf from how many documents hold the term, times its saturated,
  // length-normalised frequency.
  const average = length.reduce((sum, value) => sum + value, 0) / DOCS;
  const start = new Uint16Array(DOCS + 1);
  const term: number[] = [];
  const weight: number[] = [];
  counts.forEach((terms, i) => {
    start[i] = term.length;
    terms.forEach((frequency, id) => {
      const holders = docFrequency[id];
      const idf = Math.log(1 + (DOCS - holders + 0.5) / (holders + 0.5));
      const norm = K1 * (1 - B + (B * length[i]) / average);
      term.push(id);
      weight.push((idf * frequency * (K1 + 1)) / (frequency + norm));
    });
  });
  start[DOCS] = term.length;
  return { x, y, cluster, start, term: Uint8Array.from(term), weight: Float32Array.from(weight) };
}

/**
 * The query's terms, read from its position: the nearest topic's top terms at
 * full weight, and those of any topic within REACH of that distance at a
 * weight falling to zero. The weights act as query-term boosts, so moving
 * between topics changes the query gradually rather than in a jump.
 */
function queryWeights(qx: number, qy: number): Float32Array {
  const weights = new Float32Array(VOCABULARY);
  const distances = CLUSTERS.map((entry) => Math.hypot(entry.x - qx, entry.y - qy));
  const nearest = Math.min(...distances);
  distances.forEach((distance, topic) => {
    const boost = Math.max(0, 1 - (distance - nearest) / REACH);
    for (let rank = 0; rank < QUERY_TERMS; rank += 1) weights[topic * TERMS_PER_CLUSTER + rank] = boost;
  });
  return weights;
}

interface Hit {
  index: number;
  score: number;
}

function score(corpus: Corpus, mode: Mode, qx: number, qy: number): { scores: Float32Array; hits: Hit[] } {
  const query = queryWeights(qx, qy);
  const bm25 = new Float32Array(DOCS);
  let best = 0;
  for (let i = 0; i < DOCS; i += 1) {
    let sum = 0;
    for (let entry = corpus.start[i]; entry < corpus.start[i + 1]; entry += 1) {
      sum += query[corpus.term[entry]] * corpus.weight[entry];
    }
    bm25[i] = sum;
    best = Math.max(best, sum);
  }

  const scores = new Float32Array(DOCS);
  for (let i = 0; i < DOCS; i += 1) {
    const distance = Math.hypot(corpus.x[i] - qx, corpus.y[i] - qy) * 10;
    const dense = 1 / (1 + distance * 0.55);
    // BM25 has no fixed ceiling, so it is scaled to this query's best match
    // before it is shown or blended.
    const sparse = best > 0 ? bm25[i] / best : 0;
    scores[i] = mode === 'dense' ? dense : mode === 'sparse' ? sparse : dense * 0.62 + sparse * 0.38;
  }
  const hits: Hit[] = [];
  for (let i = 0; i < DOCS; i += 1) {
    if (hits.length < TOP_K || scores[i] > hits[hits.length - 1].score) {
      hits.push({ index: i, score: scores[i] });
      hits.sort((a, b) => b.score - a.score);
      if (hits.length > TOP_K) hits.pop();
    }
  }
  return { scores, hits };
}

const docId = (index: number) => `doc_${String(index).padStart(4, '0')}`;

export function RetrievalField({ reduced }: { reduced: boolean }) {
  const id = React.useId();
  const headingId = `${id}-heading`;
  const helpId = `${id}-help`;
  const theme = usePortfolioTheme();
  const corpus = React.useMemo(() => buildCorpus(), []);
  const [mode, setMode] = React.useState<Mode>('hybrid');
  const [query, setQuery] = React.useState({ x: 0.5, y: 0.45 });
  const [announce, setAnnounce] = React.useState('');
  const wrapRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const [size, setSize] = React.useState({ width: 0, height: 0 });

  const result = React.useMemo(() => score(corpus, mode, query.x, query.y), [corpus, mode, query]);

  React.useEffect(() => {
    const node = wrapRef.current;
    if (!node) return undefined;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ width: Math.round(width), height: Math.round(height) });
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Draw whenever the query, the mode, the size or the print changes; never
  // on a loop.
  React.useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap || !size.width) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size.width * dpr;
    canvas.height = size.height * dpr;
    const context = canvas.getContext('2d');
    if (!context) return;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, size.width, size.height);

    const css = getComputedStyle(wrap);
    const ink = css.getPropertyValue('--d-ink').trim();
    const ink2 = css.getPropertyValue('--d-ink-2').trim();
    const signal = css.getPropertyValue('--d-signal').trim();
    const font = css.getPropertyValue('--font-tech').trim() || 'monospace';
    const rgb = (channels: string, alpha = 1) => `rgb(${channels} / ${alpha})`;

    const { width, height } = size;
    const qx = query.x * width;
    const qy = query.y * height;
    const hitSet = new Set(result.hits.map((hit) => hit.index));

    // Cluster names.
    context.font = `500 10px ${font}, ui-monospace, monospace`;
    context.fillStyle = rgb(ink2);
    for (const cluster of CLUSTERS) {
      context.fillText(cluster.name.toUpperCase(), cluster.x * width - 40, cluster.y * height - height * 0.17);
    }

    for (let i = 0; i < DOCS; i += 1) {
      if (hitSet.has(i)) continue;
      const alpha = 0.18 + result.scores[i] * 0.55;
      context.fillStyle = rgb(ink, Math.min(0.85, alpha));
      context.fillRect(corpus.x[i] * width - 1.25, corpus.y[i] * height - 1.25, 2.5, 2.5);
    }

    context.strokeStyle = rgb(signal, 0.7);
    context.lineWidth = 1;
    for (const hit of result.hits) {
      context.beginPath();
      context.moveTo(qx, qy);
      context.lineTo(corpus.x[hit.index] * width, corpus.y[hit.index] * height);
      context.stroke();
    }
    result.hits.forEach((hit, rank) => {
      const x = corpus.x[hit.index] * width;
      const y = corpus.y[hit.index] * height;
      context.fillStyle = rgb(signal);
      context.fillRect(x - 3.5, y - 3.5, 7, 7);
      context.fillStyle = rgb(signal);
      context.font = `500 10px ${font}, ui-monospace, monospace`;
      context.fillText(String(rank + 1), x + 6, y - 5);
    });

    // The query: a crosshair, the way a point is marked on a drawing.
    context.strokeStyle = rgb(ink);
    context.lineWidth = 1.25;
    context.beginPath();
    context.arc(qx, qy, 7, 0, Math.PI * 2);
    context.moveTo(qx - 14, qy);
    context.lineTo(qx + 14, qy);
    context.moveTo(qx, qy - 14);
    context.lineTo(qx, qy + 14);
    context.stroke();
  }, [corpus, query, result, size, theme]);

  // A short, settled summary for screen readers, not one per pointer move.
  React.useEffect(() => {
    const top = result.hits[0];
    if (!top) return undefined;
    const timer = window.setTimeout(() => {
      setAnnounce(
        `${MODES.find((entry) => entry.id === mode)?.label} retrieval. Top match ${docId(top.index)} in ${CLUSTERS[corpus.cluster[top.index]].name}, score ${top.score.toFixed(3)}.`,
      );
    }, 700);
    return () => window.clearTimeout(timer);
  }, [corpus, mode, result]);

  const place = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setQuery({
      x: Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height)),
    });
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 0.1 : 0.03;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    setQuery((value) => ({
      x: Math.min(1, Math.max(0, value.x + move[0])),
      y: Math.min(1, Math.max(0, value.y + move[1])),
    }));
  };

  const active = MODES.find((entry) => entry.id === mode) ?? MODES[2];

  return (
    <section aria-labelledby={headingId} className="grid gap-8 lg:grid-cols-12">
      <div className="min-w-0 lg:col-span-5">
        <p className="d-label">Try it · a synthetic index</p>
        <h4
          id={headingId}
          className="mt-3 text-[clamp(1.5rem,2.6vw,2.1rem)] font-semibold leading-tight tracking-[-0.02em]"
        >
          One query, three ways to retrieve
        </h4>
        <p className="mt-3 max-w-[48ch] leading-relaxed text-d-ink-2">
          Nine hundred synthetic documents, clustered by topic. Place the query anywhere; its
          terms come from the topics nearest to it. Then switch modes and watch the same query return
          different documents.
        </p>

        <div role="group" aria-label="Retrieval mode" className="mt-6 flex flex-wrap">
          {MODES.map((entry) => (
            <button
              key={entry.id}
              type="button"
              aria-pressed={mode === entry.id}
              onClick={() => setMode(entry.id)}
              className={cn(
                'd-tech h-10 border border-d-ink/40 px-3.5 text-[12px] uppercase tracking-[0.06em] transition-colors [&+&]:-ml-px',
                mode === entry.id ? 'border-d-ink bg-d-ink text-d-film' : 'hover:text-d-signal',
              )}
            >
              {entry.label}
            </button>
          ))}
        </div>
        <p className="mt-3 min-h-[3em] max-w-[48ch] text-[15px] leading-snug">{active.blurb}</p>

        <div className="mt-4 border-t border-d-ink/60">
          <div className="flex items-baseline justify-between py-2">
            <span className="d-label">Top {TOP_K} matches</span>
            <span className="d-label">Score</span>
          </div>
          <ol>
            {result.hits.map((hit, rank) => (
              <li
                key={hit.index}
                className="d-tech grid grid-cols-[1.5rem_5.5rem_1fr_auto] items-baseline gap-2 border-t border-d-ink/15 py-1.5 text-[12.5px]"
              >
                <span className="text-d-signal">{rank + 1}</span>
                <span>{docId(hit.index)}</span>
                <span className="truncate text-d-ink-2">{CLUSTERS[corpus.cluster[hit.index]].name}</span>
                <span className="tabular-nums">{hit.score.toFixed(3)}</span>
              </li>
            ))}
          </ol>
        </div>
        <p className="sr-only" aria-live="polite">
          {announce}
        </p>
      </div>

      <div className="min-w-0 lg:col-span-7">
        <div
          ref={wrapRef}
          tabIndex={0}
          role="application"
          aria-label="Query position. Use the arrow keys to move the query; hold Shift to move further."
          aria-describedby={helpId}
          onPointerMove={(event) => {
            if (event.pointerType === 'mouse') place(event);
          }}
          onPointerDown={place}
          onKeyDown={onKeyDown}
          className="d-ticks d-grid-paper relative aspect-[16/11] w-full cursor-crosshair touch-manipulation border border-d-ink/20 bg-d-film"
        >
          <canvas ref={canvasRef} aria-hidden className="absolute inset-0 h-full w-full" />
        </div>
        <p id={helpId} className="d-label mt-3">
          {reduced ? 'Click, tap or use the arrow keys' : 'Move the pointer, tap, or use the arrow keys'}
          {' '}to place the query
        </p>
      </div>
    </section>
  );
}
