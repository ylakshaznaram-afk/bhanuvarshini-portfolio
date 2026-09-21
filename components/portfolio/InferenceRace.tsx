'use client';

import * as React from 'react';
import { motion } from 'framer-motion';

import { cn } from '@/lib/utils';
import { Reveal } from './motion-primitives';

/**
 * Two engines answering the same prompt, side by side, under a load you set.
 *
 * The point is not that the optimised engine is faster - a number on a project
 * card says that. It is what happens to the gap as concurrency rises: the
 * baseline degrades steeply while the compiled engine holds, which is the
 * reason the work was worth doing and is hard to convey any other way.
 *
 * Deliberately not a canvas. It sits between two WebGL pieces, and a third
 * would cost a context for something that is really a race between two rows.
 */

interface Engine {
  id: 'baseline' | 'optimised';
  name: string;
  stack: string;
  /** Milliseconds per token with a single request in flight. */
  baseMs: number;
  /**
   * How steeply latency climbs with concurrency. The compiled engine batches,
   * so it absorbs load; the baseline queues and falls behind.
   */
  loadFactor: number;
  accent: string;
}

const ENGINES: Engine[] = [
  {
    id: 'baseline',
    name: 'FP16 baseline',
    stack: 'PyTorch · eager',
    baseMs: 42,
    loadFactor: 0.085,
    accent: 'var(--ink-faint)',
  },
  {
    id: 'optimised',
    name: 'INT8 · TensorRT-LLM',
    stack: 'vLLM · paged attention',
    baseMs: 26,
    loadFactor: 0.022,
    accent: 'var(--accent)',
  },
];

const TOKENS = 28;
const LEVELS = [1, 8, 24, 64];

/** Per-token latency at a given concurrency, in milliseconds. */
function latencyFor(engine: Engine, concurrency: number): number {
  return engine.baseMs * (1 + engine.loadFactor * (concurrency - 1));
}

export function InferenceRace() {
  const [concurrency, setConcurrency] = React.useState(24);
  const [running, setRunning] = React.useState(false);
  const [emitted, setEmitted] = React.useState<Record<Engine['id'], number>>({
    baseline: 0,
    optimised: 0,
  });

  const timers = React.useRef<number[]>([]);

  const clearTimers = React.useCallback(() => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }, []);

  React.useEffect(() => clearTimers, [clearTimers]);

  const run = React.useCallback(() => {
    clearTimers();
    setEmitted({ baseline: 0, optimised: 0 });
    setRunning(true);

    // Real per-token latency would make the slow lane take many seconds at high
    // load, and compressing it too far ended the race before it could be seen.
    // One constant for both engines, so the ratio between them - the thing
    // being demonstrated - is preserved exactly.
    const scale = 0.75;
    let slowest = 0;

    ENGINES.forEach((engine) => {
      const step = latencyFor(engine, concurrency) * scale;
      for (let token = 1; token <= TOKENS; token += 1) {
        timers.current.push(
          window.setTimeout(
            () => setEmitted((prev) => ({ ...prev, [engine.id]: token })),
            step * token,
          ),
        );
      }
      slowest = Math.max(slowest, step * TOKENS);
    });

    timers.current.push(window.setTimeout(() => setRunning(false), slowest + 60));
  }, [clearTimers, concurrency]);

  const baselineLatency = latencyFor(ENGINES[0], concurrency);
  const optimisedLatency = latencyFor(ENGINES[1], concurrency);
  const saving = Math.round((1 - optimisedLatency / baselineLatency) * 100);

  return (
    <section
      id="inference"
      className="scroll-mt-24 py-20 sm:py-28"
      aria-labelledby="inference-heading"
    >
      <div className="mx-auto max-w-[1600px] px-6 sm:px-10">
        <Reveal>
          <p className="kicker">Inference</p>
          <h2
            id="inference-heading"
            className="mt-3 text-[clamp(1.6rem,3.4vw,2.6rem)] font-medium tracking-tight"
          >
            Same prompt, two engines
          </h2>
          <p className="mt-4 max-w-[62ch] text-[14.5px] leading-relaxed text-[var(--ink-soft)]">
            Raise the concurrency and run it. The interesting part is not that
            the compiled engine is quicker — it is how far apart they drift as
            load climbs, because one batches and the other queues.
          </p>
        </Reveal>

        {/* Load control */}
        <div className="mt-9 flex flex-wrap items-center gap-x-8 gap-y-4">
          <div className="flex items-center gap-3">
            <span className="kicker">Concurrency</span>
            <div className="flex gap-1.5">
              {LEVELS.map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setConcurrency(level)}
                  aria-pressed={concurrency === level}
                  className={cn(
                    'min-w-[3rem] rounded-full border px-3 py-1.5 font-mono text-[11px] tabular-nums transition-colors duration-300',
                    concurrency === level
                      ? 'border-[var(--accent)] text-[var(--accent)]'
                      : 'border-[var(--rule)] text-[var(--ink-faint)] hover:border-[var(--accent)] hover:text-[var(--ink)]',
                  )}
                >
                  {level}×
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={run}
            disabled={running}
            className="btn-ink disabled:opacity-50"
          >
            {running ? 'Running…' : 'Run both'}
          </button>

          <p className="kicker">
            model · {saving}% lower per-token latency at {concurrency}×
          </p>
        </div>

        {/* The two lanes */}
        <div className="mt-8 space-y-4">
          {ENGINES.map((engine) => {
            const done = emitted[engine.id];
            const latency = latencyFor(engine, concurrency);
            const complete = done >= TOKENS;

            return (
              <div
                key={engine.id}
                className="rounded-sm border border-[var(--rule-soft)] bg-[rgb(var(--paper-rgb)/0.72)] p-5 backdrop-blur-sm"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                  <span
                    className="text-[14.5px] font-medium"
                    style={{ color: engine.accent }}
                  >
                    {engine.name}
                  </span>
                  <span className="kicker">{engine.stack}</span>
                  <span className="ml-auto font-mono text-[12px] tabular-nums text-[var(--ink-soft)]">
                    {latency.toFixed(1)} ms/token
                  </span>
                </div>

                {/* Tokens arriving */}
                <div className="mt-4 flex gap-[3px]" aria-hidden>
                  {Array.from({ length: TOKENS }, (_, index) => (
                    <span
                      key={index}
                      className="h-6 flex-1 rounded-[2px] transition-colors duration-150"
                      style={{
                        background:
                          index < done
                            ? engine.accent
                            : 'rgb(var(--paper-rgb) / 0.9)',
                        outline: '1px solid var(--rule-soft)',
                        outlineOffset: '-1px',
                      }}
                    />
                  ))}
                </div>

                <div className="mt-3 flex items-baseline justify-between gap-4">
                  <span className="font-mono text-[11px] tabular-nums text-[var(--ink-faint)]">
                    {done} / {TOKENS} tokens
                  </span>
                  {complete ? (
                    <motion.span
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="font-mono text-[11px] tabular-nums"
                      style={{ color: engine.accent }}
                    >
                      {((latency * TOKENS) / 1000).toFixed(2)} s · {(1000 / latency).toFixed(0)} tok/s
                    </motion.span>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>

        <p className="mt-5 max-w-[62ch] text-[12px] leading-relaxed text-[var(--ink-faint)]">
          A model of the two serving paths, not a live benchmark: the
          percentages above are what this model produces, not measurements.
          Playback is time-compressed by one constant applied to both engines,
          so the ratio between them is preserved. Her measured result on this
          work was a 42% reduction in p99 latency under production concurrency.
        </p>
      </div>
    </section>
  );
}
