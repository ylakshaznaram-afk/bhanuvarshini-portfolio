'use client';

import * as React from 'react';
import { Play } from 'lucide-react';

import { cn } from '@/lib/utils';

/**
 * Two serving paths answering the same prompt under a load you choose.
 *
 * What it shows is the shape of the problem rather than a result: as
 * concurrency rises, an engine that queues falls further behind one that
 * batches. The milliseconds come from a simple model and are labelled as such;
 * the reported results for the project are the ones listed on its sheet.
 */

interface Engine {
  id: 'baseline' | 'optimised';
  name: string;
  stack: string;
  /** Model milliseconds per token with one request in flight. */
  baseMs: number;
  /** How steeply per-token latency climbs with concurrency in the model. */
  loadFactor: number;
}

const ENGINES: Engine[] = [
  { id: 'baseline', name: 'FP16, eager', stack: 'PyTorch', baseMs: 42, loadFactor: 0.085 },
  {
    id: 'optimised',
    name: 'INT8, compiled',
    stack: 'TensorRT-LLM · continuous batching',
    baseMs: 26,
    loadFactor: 0.022,
  },
];

const TOKENS = 28;
const LEVELS = [1, 8, 24, 64];

function latencyFor(engine: Engine, concurrency: number): number {
  return engine.baseMs * (1 + engine.loadFactor * (concurrency - 1));
}

export function InferenceRace() {
  const headingId = React.useId();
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

  const run = () => {
    clearTimers();
    setEmitted({ baseline: 0, optimised: 0 });
    setRunning(true);
    // Real per-token latency would leave the slow lane running for seconds at
    // high load. One constant compresses both lanes, so their ratio holds.
    const scale = 0.75;
    let slowest = 0;
    ENGINES.forEach((engine) => {
      const step = latencyFor(engine, concurrency) * scale;
      for (let token = 1; token <= TOKENS; token += 1) {
        timers.current.push(
          window.setTimeout(() => setEmitted((prev) => ({ ...prev, [engine.id]: token })), step * token),
        );
      }
      slowest = Math.max(slowest, step * TOKENS);
    });
    timers.current.push(window.setTimeout(() => setRunning(false), slowest + 60));
  };

  // Lanes only ever show the level they ran at, so choosing another level
  // stops any run and clears them rather than relabelling old results.
  const choose = (level: number) => {
    if (level === concurrency) return;
    clearTimers();
    setRunning(false);
    setEmitted({ baseline: 0, optimised: 0 });
    setConcurrency(level);
  };

  const baseline = latencyFor(ENGINES[0], concurrency);
  const optimised = latencyFor(ENGINES[1], concurrency);
  const gap = Math.round((1 - optimised / baseline) * 100);

  const finished = !running && emitted.baseline >= TOKENS && emitted.optimised >= TOKENS;

  return (
    <section aria-labelledby={headingId}>
      <div className="grid gap-8 lg:grid-cols-12 lg:gap-x-12">
        <div className="lg:col-span-5">
          <p className="d-kicker">Try it · a model, not a benchmark</p>
          <h4 id={headingId} className="d-glow mt-4 text-[clamp(1.5rem,2.6vw,2.1rem)] font-semibold leading-tight tracking-[-0.02em]">
            Same prompt, two serving paths
          </h4>
          <div aria-hidden className="d-rule mt-5 w-full max-w-[16rem]" />
          <p className="mt-5 max-w-[48ch] leading-relaxed text-d-ink-2">
            Raise the concurrency and run both. The gap is the point: one path batches requests,
            the other queues them, and the difference grows with load.
          </p>
        </div>

        <div className="min-w-0 lg:col-span-7">
          {/* The race as one of the control center's monitors: a glass panel
              in corner brackets, with the controls on top and a lane each. */}
          <div className="d-panel d-ticks relative p-4 sm:p-6">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
              <div role="group" aria-label="Concurrent requests" className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <span className="d-label">Concurrency</span>
                <div className="flex rounded-full border border-d-cyan/20 bg-d-film/60 p-1 shadow-[inset_0_1px_0_rgb(255_255_255/0.04)]">
                  {LEVELS.map((level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => choose(level)}
                      aria-pressed={concurrency === level}
                      className={cn(
                        'd-tech h-9 min-w-[3rem] rounded-full border px-3 text-[13px] tabular-nums transition-[color,background-color,border-color,box-shadow] duration-200',
                        concurrency === level
                          ? 'border-d-cyan/70 bg-d-cyan/10 text-d-cyan shadow-[0_0_12px_-2px_rgb(var(--d-cyan)/0.55),inset_0_0_12px_rgb(var(--d-cyan)/0.12)]'
                          : 'border-transparent text-d-ink-2 hover:text-d-ink',
                      )}
                    >
                      {level}×
                    </button>
                  ))}
                </div>
              </div>
              <button type="button" onClick={run} disabled={running} className="d-btn">
                <Play aria-hidden className="h-4 w-4" />
                {running ? 'Running…' : 'Run both'}
              </button>
            </div>

            {/* A readout line with a lamp: amber while the lanes run and once
                they have, cyan at rest. Only its class changes. */}
            <p className="d-label mt-5 flex items-center gap-2.5 rounded-[10px] border border-d-cyan/10 bg-d-film/60 px-3 py-2.5">
              <span
                aria-hidden
                className={cn(
                  'h-1.5 w-1.5 shrink-0 rounded-full',
                  running || finished
                    ? 'bg-d-signal shadow-[0_0_8px_2px_rgb(var(--d-signal)/0.55)]'
                    : 'bg-d-cyan/60 shadow-[0_0_6px_rgb(var(--d-cyan)/0.5)]',
                  running && 'motion-safe:animate-pulse',
                )}
              />
              <span>
                In this model: <span className="text-d-signal">{gap}% lower</span> per-token latency at{' '}
                {concurrency}×
              </span>
            </p>

            <p className="sr-only" aria-live="polite">
              {finished
                ? `Finished at ${concurrency} concurrent requests: ${ENGINES.map(
                    (engine) => `${engine.name} took ${((latencyFor(engine, concurrency) * TOKENS) / 1000).toFixed(2)} seconds`,
                  ).join(', ')}.`
                : ''}
            </p>
            <div className="mt-6 space-y-6">
              {ENGINES.map((engine) => {
                const done = emitted[engine.id];
                const latency = latencyFor(engine, concurrency);
                const fast = engine.id === 'optimised';
                return (
                  <div key={engine.id}>
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <span className={cn('text-[16px] font-semibold', fast && 'text-d-signal')}>
                        {/* The lane's colour, as its tokens light. */}
                        <span
                          aria-hidden
                          className={cn(
                            'mr-2.5 inline-block h-2 w-2 -translate-y-px rounded-full',
                            fast
                              ? 'bg-d-signal shadow-[0_0_8px_2px_rgb(var(--d-signal)/0.5)]'
                              : 'bg-d-ink-2 shadow-[0_0_6px_rgb(var(--d-ink-2)/0.5)]',
                          )}
                        />
                        {engine.name}
                        <span className="d-label ml-3 !normal-case !tracking-normal">{engine.stack}</span>
                      </span>
                      <span className="d-tech text-[13px] tabular-nums text-d-ink-2">
                        <span
                          className={cn(
                            'text-[20px] font-medium',
                            fast
                              ? 'text-d-signal [text-shadow:0_0_20px_rgb(var(--d-signal)/0.45)]'
                              : 'd-glow text-d-ink',
                          )}
                        >
                          {latency.toFixed(1)}
                        </span>{' '}
                        ms per token
                      </span>
                    </div>
                    {/* The lane: a glass track of token cells. Emitted tokens
                        light in the lane's colour; the newest is white, like a
                        write head, until the lane completes. */}
                    <div
                      aria-hidden
                      className="mt-2.5 flex gap-[2px] rounded-[10px] border border-d-cyan/15 bg-d-film/70 p-1.5 shadow-[inset_0_1px_0_rgb(255_255_255/0.03)] sm:gap-[3px]"
                    >
                      {Array.from({ length: TOKENS }, (_, index) => (
                        <span
                          key={index}
                          className={cn(
                            'h-5 flex-1 rounded-[3px] border transition-[background-color,border-color,box-shadow] duration-150',
                            index < done
                              ? running && index === done - 1 && done < TOKENS
                                ? 'border-d-ink bg-d-ink shadow-[0_0_12px_rgb(var(--d-ink)/0.7)]'
                                : fast
                                  ? 'border-d-signal bg-d-signal shadow-[0_0_10px_rgb(var(--d-signal)/0.55)]'
                                  : 'border-d-ink-2/80 bg-d-ink-2/80 shadow-[0_0_8px_rgb(var(--d-ink-2)/0.35)]'
                              : 'border-d-cyan/10 bg-d-cyan/[0.04]',
                          )}
                        />
                      ))}
                    </div>
                    <p className="d-tech mt-2 text-[12px] tabular-nums text-d-ink-2">
                      {done} of {TOKENS} tokens
                      {done >= TOKENS
                        ? ` · ${((latency * TOKENS) / 1000).toFixed(2)} s · ${(1000 / latency).toFixed(0)} tokens/s`
                        : ''}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <p className="mt-5 max-w-[64ch] text-[14px] leading-relaxed text-d-ink-2">
            The latencies come from a simple model of the two paths, and playback is
            time-compressed by one constant for both, so the ratio between them holds. They are
            not measurements of the system on this sheet.
          </p>
        </div>
      </div>
    </section>
  );
}
