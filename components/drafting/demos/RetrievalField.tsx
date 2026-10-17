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

// Each mode's colour, shared by the switch, the list and the field: dense is
// the hologram's cyan, sparse the amber, and hybrid, both at once, white
// light. `channel` is the print's variable the canvas reads, with its value as
// a fallback; `text` is the class the page's marks take it from (they paint
// with currentColor).
const TONES: Record<Mode, { channel: string; fallback: string; text: string }> = {
  dense: { channel: '--d-cyan', fallback: '92 214 255', text: 'text-d-cyan' },
  sparse: { channel: '--d-signal', fallback: '255 160 79', text: 'text-d-signal' },
  hybrid: { channel: '--d-ink', fallback: '234 241 250', text: 'text-d-ink' },
};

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

    // The hologram print, read from the page so the field and the page stay
    // one palette; the fallbacks are the same values, for a field drawn
    // before the stylesheet has applied.
    const css = getComputedStyle(wrap);
    const read = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
    const ink = read('--d-ink', '234 241 250');
    const ink2 = read('--d-ink-2', '150 170 198');
    const cyan = read('--d-cyan', '92 214 255');
    const film = read('--d-film', '4 8 16');
    const tone = read(TONES[mode].channel, TONES[mode].fallback);
    const font = css.getPropertyValue('--font-tech').trim() || 'monospace';
    const rgb = (channels: string, alpha = 1) => `rgb(${channels} / ${alpha})`;
    // Canvas shadows are measured in device pixels, not in the transform's.
    const glow = (channels: string, blur: number, alpha = 0.9) => {
      context.shadowColor = rgb(channels, alpha);
      context.shadowBlur = blur * dpr;
    };
    const noGlow = () => {
      context.shadowColor = 'transparent';
      context.shadowBlur = 0;
    };

    const { width, height } = size;
    const qx = query.x * width;
    const qy = query.y * height;
    const hitSet = new Set(result.hits.map((hit) => hit.index));

    // The query's light on the floor.
    const reach = Math.max(width, height) * 0.28;
    const pool = context.createRadialGradient(qx, qy, 0, qx, qy, reach);
    pool.addColorStop(0, rgb(cyan, 0.16));
    pool.addColorStop(1, rgb(cyan, 0));
    context.fillStyle = pool;
    context.fillRect(0, 0, width, height);

    // Range rings: where dense similarity falls to two thirds and to a half,
    // the inverse of `score`'s dense term. Distance is measured in the unit
    // square, so on a wide field they are ellipses. Sparse scoring ignores
    // distance, so in that mode there are none.
    context.lineWidth = 1;
    if (mode !== 'sparse') {
      context.strokeStyle = rgb(cyan, 0.2);
      context.setLineDash([2, 5]);
      for (const similarity of [2 / 3, 1 / 2]) {
        const radius = (1 / similarity - 1) / 5.5;
        context.beginPath();
        context.ellipse(qx, qy, radius * width, radius * height, 0, 0, Math.PI * 2);
        context.stroke();
      }
      context.setLineDash([]);
    }

    // Cluster names, as the control center labels its modules: a lit dot and
    // mono capitals, kept inside the field.
    context.font = `500 10px ${font}, ui-monospace, monospace`;
    context.letterSpacing = '0.12em';
    for (const cluster of CLUSTERS) {
      const label = cluster.name.toUpperCase();
      const labelWidth = context.measureText(label).width;
      const x = Math.min(width - labelWidth - 6, Math.max(16, cluster.x * width - 40));
      const y = Math.max(14, cluster.y * height - height * 0.17);
      glow(cyan, 6);
      context.fillStyle = rgb(cyan);
      context.beginPath();
      context.arc(x - 8, y - 3.5, 2, 0, Math.PI * 2);
      context.fill();
      noGlow();
      context.fillStyle = rgb(ink2);
      context.fillText(label, x, y);
    }
    context.letterSpacing = '0px';

    // The corpus: soft cyan points, brighter the better they score. Added
    // rather than painted over, so dense clusters glow where points crowd.
    context.globalCompositeOperation = 'lighter';
    for (let i = 0; i < DOCS; i += 1) {
      if (hitSet.has(i)) continue;
      context.fillStyle = rgb(cyan, Math.min(0.8, 0.12 + result.scores[i] * 0.6));
      context.fillRect(corpus.x[i] * width - 1.25, corpus.y[i] * height - 1.25, 2.5, 2.5);
    }
    context.globalCompositeOperation = 'source-over';

    // Beams from the query to its matches, in the mode's colour, brightening
    // toward the match.
    context.lineWidth = 1;
    glow(tone, 6, 0.7);
    for (const hit of result.hits) {
      const x = corpus.x[hit.index] * width;
      const y = corpus.y[hit.index] * height;
      const beam = context.createLinearGradient(qx, qy, x, y);
      beam.addColorStop(0, rgb(tone, 0.15));
      beam.addColorStop(1, rgb(tone, 0.85));
      context.strokeStyle = beam;
      context.beginPath();
      context.moveTo(qx, qy);
      context.lineTo(x, y);
      context.stroke();
    }
    noGlow();

    // The matches: a lit diamond in a ring, and its rank beside it.
    context.font = `600 10px ${font}, ui-monospace, monospace`;
    result.hits.forEach((hit, rank) => {
      const x = corpus.x[hit.index] * width;
      const y = corpus.y[hit.index] * height;
      context.strokeStyle = rgb(tone, 0.45);
      context.beginPath();
      context.arc(x, y, 7.5, 0, Math.PI * 2);
      context.stroke();
      glow(tone, 10);
      context.fillStyle = rgb(tone);
      context.beginPath();
      context.moveTo(x, y - 4);
      context.lineTo(x + 4, y);
      context.lineTo(x, y + 4);
      context.lineTo(x - 4, y);
      context.closePath();
      context.fill();
      // The rank sits right of its match unless that would leave the field;
      // a dark halo keeps it legible over the points.
      glow(film, 4, 1);
      context.fillText(String(rank + 1), x + 18 > width ? x - 16 : x + 10, Math.max(10, y - 7));
      noGlow();
    });

    // The query: a white point in a cyan glow, ringed, with a crosshair that
    // stops short of it, the way the control center marks its target.
    context.strokeStyle = rgb(cyan, 0.75);
    context.lineWidth = 1.25;
    context.beginPath();
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      context.moveTo(qx + dx * 11, qy + dy * 11);
      context.lineTo(qx + dx * 20, qy + dy * 20);
    }
    context.stroke();
    glow(cyan, 12);
    context.strokeStyle = rgb(ink);
    context.beginPath();
    context.arc(qx, qy, 7, 0, Math.PI * 2);
    context.stroke();
    context.fillStyle = rgb(ink);
    context.beginPath();
    context.arc(qx, qy, 2.5, 0, Math.PI * 2);
    context.fill();
    noGlow();
  }, [corpus, mode, query, result, size, theme]);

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
    <section aria-labelledby={headingId} className="grid gap-8 lg:grid-cols-12 lg:gap-x-12">
      <div className="min-w-0 lg:col-span-5">
        <p className="d-kicker">Try it · a synthetic index</p>
        <h4
          id={headingId}
          className="d-glow mt-4 text-[clamp(1.5rem,2.6vw,2.1rem)] font-semibold leading-tight tracking-[-0.02em]"
        >
          One query, three ways to retrieve
        </h4>
        <div aria-hidden className="d-rule mt-5 w-full max-w-[16rem]" />
        <p className="mt-5 max-w-[48ch] leading-relaxed text-d-ink-2">
          Nine hundred synthetic documents, clustered by topic. Place the query anywhere; its
          terms come from the topics nearest to it. Then switch modes and watch the same query return
          different documents.
        </p>

        {/* The mode switch: the control center's pills on one glass track.
            Each carries its mode's colour, as the field and the list draw it.
            Sized so the three fit one track from a 320px phone up, and in the
            narrow left column at lg. */}
        <div
          role="group"
          aria-label="Retrieval mode"
          className="mt-6 flex w-full rounded-full border border-d-cyan/20 bg-d-film/60 p-1 shadow-[inset_0_1px_0_rgb(255_255_255/0.04)] sm:inline-flex sm:w-auto"
        >
          {MODES.map((entry) => {
            const on = mode === entry.id;
            return (
              <button
                key={entry.id}
                type="button"
                aria-pressed={on}
                onClick={() => setMode(entry.id)}
                className={cn(
                  'd-tech inline-flex h-9 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border px-1.5 text-[11px] uppercase tracking-[0.06em] transition-[color,background-color,border-color,box-shadow] duration-200 sm:flex-none sm:gap-2 sm:px-3.5 sm:tracking-[0.1em]',
                  on
                    ? 'border-d-cyan/70 bg-d-cyan/10 text-d-cyan shadow-[0_0_12px_-2px_rgb(var(--d-cyan)/0.55),inset_0_0_12px_rgb(var(--d-cyan)/0.12)]'
                    : 'border-transparent text-d-ink-2 hover:text-d-ink',
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    'h-1.5 w-1.5 shrink-0 rounded-full bg-current shadow-[0_0_6px_currentColor] transition-opacity',
                    TONES[entry.id].text,
                    !on && 'opacity-50',
                  )}
                />
                {entry.label}
              </button>
            );
          })}
        </div>
        <p className="mt-4 flex min-h-[3em] max-w-[48ch] gap-3 text-[15px] leading-snug">
          <span
            aria-hidden
            className={cn(
              'mt-[0.45em] h-2 w-2 shrink-0 rounded-full bg-current shadow-[0_0_10px_currentColor]',
              TONES[mode].text,
            )}
          />
          {active.blurb}
        </p>

        {/* The matches as a readout panel. Each row's rule doubles as a meter
            of its score, lit in the mode's colour. */}
        <div className="d-panel mt-5 px-4 pb-2 pt-3 sm:px-5">
          <div className="flex items-baseline justify-between pb-2">
            <span className="d-label !text-d-cyan">Top {TOP_K} matches</span>
            <span className="d-label">Score</span>
          </div>
          <ol>
            {result.hits.map((hit, rank) => (
              <li
                key={hit.index}
                className="d-tech relative grid grid-cols-[1.5rem_5rem_1fr_auto] items-center gap-2 border-t border-d-cyan/10 py-2 text-[12.5px]"
              >
                <span
                  aria-hidden
                  className={cn('absolute -top-px left-0 h-px bg-current shadow-[0_0_6px_currentColor]', TONES[mode].text)}
                  style={{ width: `${Math.min(1, Math.max(0, hit.score)) * 100}%` }}
                />
                <span
                  className={cn(
                    'grid h-5 w-5 place-items-center rounded-full border border-current text-[10.5px] leading-none',
                    TONES[mode].text,
                  )}
                >
                  {rank + 1}
                </span>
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
        <div aria-hidden className="mb-3 flex items-baseline justify-between gap-4">
          <span className="d-label !text-d-cyan">Query space</span>
          <span className="d-label">
            {DOCS} docs · {CLUSTERS.length} topics
          </span>
        </div>
        {/* The field: a dark screen inside the control center's corner
            brackets, its floor grid fading toward the edge. */}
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
          className="d-ticks relative aspect-[16/11] w-full cursor-crosshair touch-manipulation rounded-[18px] border border-d-cyan/20 bg-d-film shadow-[inset_0_0_80px_rgb(var(--d-cyan)/0.05),0_40px_80px_-48px_rgb(0_0_0/0.85)] transition-colors hover:border-d-cyan/35 focus-visible:border-d-cyan/50"
        >
          <div
            aria-hidden
            className="d-grid-paper pointer-events-none absolute inset-0 rounded-[inherit] [mask-image:radial-gradient(ellipse_at_50%_50%,#000_45%,transparent_100%)]"
          />
          <canvas ref={canvasRef} aria-hidden className="absolute inset-0 h-full w-full rounded-[inherit]" />
        </div>
        <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <p id={helpId} className="d-label">
            {reduced ? 'Click, tap or use the arrow keys' : 'Move the pointer, tap, or use the arrow keys'}
            {' '}to place the query
          </p>
          <span aria-hidden className="d-label tabular-nums">
            X {query.x.toFixed(2)} · Y {query.y.toFixed(2)}
          </span>
        </div>
      </div>
    </section>
  );
}
