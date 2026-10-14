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
 * hybrid weighs both. The corpus is synthetic and labelled so; the scoring is
 * the real arithmetic of each approach.
 *
 * Drawn on a 2D canvas rather than WebGL, so it costs no GPU context and works
 * everywhere. The query moves with the pointer, a tap, or the arrow keys.
 */

type Mode = 'dense' | 'sparse' | 'hybrid';

const MODES: Array<{ id: Mode; label: string; blurb: string }> = [
  { id: 'dense', label: 'Dense', blurb: 'Vector proximity: finds what means the same thing, and misses exact terms.' },
  { id: 'sparse', label: 'Sparse · BM25', blurb: 'Lexical weight: finds exact matches anywhere, and misses paraphrase.' },
  { id: 'hybrid', label: 'Hybrid', blurb: 'Both, weighted: documents that are close and match. The approach this platform takes.' },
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

interface Corpus {
  x: Float32Array;
  y: Float32Array;
  lexical: Float32Array;
  cluster: Uint8Array;
}

function buildCorpus(): Corpus {
  const random = createRandom(0x4f2b91d7);
  const corpus: Corpus = {
    x: new Float32Array(DOCS),
    y: new Float32Array(DOCS),
    lexical: new Float32Array(DOCS),
    cluster: new Uint8Array(DOCS),
  };
  for (let i = 0; i < DOCS; i += 1) {
    const which = i % CLUSTERS.length;
    const spread = 0.12;
    corpus.x[i] = Math.min(0.98, Math.max(0.02, CLUSTERS[which].x + (random() + random() + random() - 1.5) * spread));
    corpus.y[i] = Math.min(0.97, Math.max(0.03, CLUSTERS[which].y + (random() + random() + random() - 1.5) * spread));
    // Most documents match few terms; a minority match strongly. That skew is
    // why sparse retrieval picks different winners from dense.
    corpus.lexical[i] = Math.pow(random(), 2.6);
    corpus.cluster[i] = which;
  }
  return corpus;
}

interface Hit {
  index: number;
  score: number;
}

function score(corpus: Corpus, mode: Mode, qx: number, qy: number): { scores: Float32Array; hits: Hit[] } {
  const scores = new Float32Array(DOCS);
  for (let i = 0; i < DOCS; i += 1) {
    const distance = Math.hypot(corpus.x[i] - qx, corpus.y[i] - qy) * 10;
    const dense = 1 / (1 + distance * 0.55);
    const sparse = corpus.lexical[i];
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
    <section aria-labelledby="retrieval-heading" className="grid gap-8 lg:grid-cols-12">
      <div className="min-w-0 lg:col-span-5">
        <p className="d-label">Try it · a synthetic index</p>
        <h4
          id="retrieval-heading"
          className="mt-3 text-[clamp(1.5rem,2.6vw,2.1rem)] font-semibold leading-tight tracking-[-0.02em]"
        >
          One query, three ways to retrieve
        </h4>
        <p className="mt-3 max-w-[48ch] leading-relaxed text-d-ink-2">
          Nine hundred documents, clustered by topic. Place the query anywhere, then switch modes and
          watch the same query return different documents.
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
          aria-describedby="retrieval-help"
          onPointerMove={(event) => {
            if (event.pointerType === 'mouse') place(event);
          }}
          onPointerDown={place}
          onKeyDown={onKeyDown}
          className="d-ticks d-grid-paper relative aspect-[16/11] w-full cursor-crosshair touch-manipulation border border-d-ink/20 bg-d-film"
        >
          <canvas ref={canvasRef} aria-hidden className="absolute inset-0 h-full w-full" />
        </div>
        <p id="retrieval-help" className="d-label mt-3">
          {reduced ? 'Click, tap or use the arrow keys' : 'Move the pointer, tap, or use the arrow keys'}
          {' '}to place the query
        </p>
      </div>
    </section>
  );
}
