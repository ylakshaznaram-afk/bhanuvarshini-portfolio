'use client';

import * as React from 'react';

import { RetrievalSpaceScene } from '@/components/three/Scene';
import type { Hit, RetrievalMode } from '@/components/three/RetrievalSpace';
import { cn } from '@/lib/utils';
import { Reveal } from './motion-primitives';
import { useSceneVariant } from './theme';

/**
 * Search an embedding space by moving the cursor through it.
 *
 * The three modes are the substance rather than decoration: dense and sparse
 * retrieval pick different documents for the same query, and watching the
 * selection jump when you switch is the clearest way to show why her hybrid
 * platform combines them.
 */

const MODES: Array<{ id: RetrievalMode; label: string; blurb: string }> = [
  {
    id: 'dense',
    label: 'Dense',
    blurb: 'Vector proximity. Finds documents that mean the same thing, and misses exact terms.',
  },
  {
    id: 'sparse',
    label: 'Sparse (BM25)',
    blurb: 'Lexical weight. Finds exact matches anywhere in the space, and misses paraphrase.',
  },
  {
    id: 'hybrid',
    label: 'Hybrid',
    blurb: 'Both, weighted. What her retrieval platform runs — worth 24% accuracy over dense alone.',
  },
];

export function RetrievalDemo() {
  const variant = useSceneVariant();
  const [mode, setMode] = React.useState<RetrievalMode>('hybrid');
  const [hits, setHits] = React.useState<Hit[]>([]);

  // Identity is stable, so the canvas never re-mounts when the panel updates.
  const handleHits = React.useCallback((next: Hit[]) => setHits(next), []);

  const active = MODES.find((entry) => entry.id === mode) ?? MODES[2];

  return (
    <section
      id="retrieval"
      className="scroll-mt-24 py-20 sm:py-28"
      aria-labelledby="retrieval-heading"
    >
      <div className="mx-auto max-w-[1600px] px-6 sm:px-10">
        <Reveal>
          <p className="kicker">Retrieval space</p>
          <h2
            id="retrieval-heading"
            className="mt-3 text-[clamp(1.6rem,3.4vw,2.6rem)] font-medium tracking-tight"
          >
            Your cursor is the query
          </h2>
          <p className="mt-4 max-w-[62ch] text-[14.5px] leading-relaxed text-[var(--ink-soft)]">
            Nine hundred documents, clustered by topic. Move through them and the
            closest matches light up and wire back to the query. Switch the
            retrieval mode to watch the same query return different documents —
            which is the reason her platform runs both and blends them.
          </p>
        </Reveal>

        <div className="mt-9 grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="mt-4 flex flex-wrap gap-2">
              {MODES.map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setMode(entry.id)}
                  aria-pressed={mode === entry.id}
                  className={cn(
                    'rounded-full border px-4 py-2 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors duration-300',
                    mode === entry.id
                      ? 'border-[var(--accent)] text-[var(--accent)]'
                      : 'border-[var(--rule)] text-[var(--ink-faint)] hover:border-[var(--accent)] hover:text-[var(--ink)]',
                  )}
                >
                  {entry.label}
                </button>
              ))}
            </div>

            <p className="mt-3 text-[13px] leading-relaxed text-[var(--ink-faint)]">
              {active.blurb}
            </p>

            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-sm border border-[var(--rule-soft)] bg-[var(--paper-2)] sm:aspect-[2/1]">
              <RetrievalSpaceScene
                mode={mode}
                onHits={handleHits}
                variant={variant}
                className="absolute inset-0"
              />
              <p className="kicker absolute inset-x-0 bottom-4 text-center">
                Move the cursor to search
              </p>
            </div>

          </div>

          {/* Live top-k */}
          <div className="lg:col-span-4">
            <div className="rounded-sm border border-[var(--rule-soft)] bg-[rgb(var(--paper-rgb)/0.72)] p-5 backdrop-blur-sm">
              <div className="flex items-baseline justify-between gap-3">
                <span className="kicker">Top matches</span>
                <span className="kicker tabular-nums">k = {hits.length}</span>
              </div>

              <ol className="mt-4 space-y-2.5" aria-live="off">
                {hits.length === 0 ? (
                  <li className="text-[13px] text-[var(--ink-faint)]">
                    Waiting for a query…
                  </li>
                ) : (
                  hits.map((hit, index) => (
                    <li
                      key={hit.id}
                      className="flex items-baseline gap-3 font-mono text-[11.5px]"
                    >
                      <span className="w-4 shrink-0 tabular-nums text-[var(--ink-faint)]">
                        {index + 1}
                      </span>
                      <span className="shrink-0 text-[var(--ink-soft)]">{hit.id}</span>
                      <span className="truncate text-[var(--ink-faint)]">{hit.cluster}</span>
                      <span className="ml-auto shrink-0 tabular-nums text-[var(--accent)]">
                        {hit.score.toFixed(3)}
                      </span>
                    </li>
                  ))
                )}
              </ol>

              <p className="mt-5 border-t border-[var(--rule-soft)] pt-4 text-[12px] leading-relaxed text-[var(--ink-faint)]">
                A model of an index, not a live one. The scoring is real —
                proximity, lexical weight, and the blend of the two — over a
                synthetic corpus.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
