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
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="d-label">Try it · a model, not a benchmark</p>
          <h4 id={headingId} className="mt-3 text-[clamp(1.5rem,2.6vw,2.1rem)] font-semibold leading-tight tracking-[-0.02em]">
            Same prompt, two serving paths
          </h4>
          <p className="mt-3 max-w-[48ch] leading-relaxed text-d-ink-2">
            Raise the concurrency and run both. The gap is the point: one path batches requests,
            the other queues them, and the difference grows with load.
          </p>
        </div>

        <div className="lg:col-span-7">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
            <div role="group" aria-label="Concurrent requests" className="flex items-center gap-3">
              <span className="d-label">Concurrency</span>
              <div className="flex">
                {LEVELS.map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => choose(level)}
                    aria-pressed={concurrency === level}
                    className={cn(
                      'd-tech h-10 min-w-[3.25rem] border border-d-ink/40 px-3 text-[13px] tabular-nums transition-colors [&+&]:-ml-px',
                      concurrency === level ? 'border-d-ink bg-d-ink text-d-film' : 'hover:text-d-signal',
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
          <p className="d-label mt-4">
            In this model: {gap}% lower per-token latency at {concurrency}×
          </p>

          <p className="sr-only" aria-live="polite">
            {finished
              ? `Finished at ${concurrency} concurrent requests: ${ENGINES.map(
                  (engine) => `${engine.name} took ${((latencyFor(engine, concurrency) * TOKENS) / 1000).toFixed(2)} seconds`,
                ).join(', ')}.`
              : ''}
          </p>
          <div className="mt-6 space-y-5">
            {ENGINES.map((engine) => {
              const done = emitted[engine.id];
              const latency = latencyFor(engine, concurrency);
              const fast = engine.id === 'optimised';
              return (
                <div key={engine.id}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <span className={cn('text-[16px] font-semibold', fast && 'text-d-signal')}>
                      {engine.name}
                      <span className="d-label ml-3 !normal-case !tracking-normal">{engine.stack}</span>
                    </span>
                    <span className="d-tech text-[13px] tabular-nums text-d-ink-2">
                      {latency.toFixed(1)} ms per token
                    </span>
                  </div>
                  <div aria-hidden className="mt-2 flex gap-[3px]">
                    {Array.from({ length: TOKENS }, (_, index) => (
                      <span
                        key={index}
                        className={cn(
                          'h-6 flex-1 border transition-colors duration-150',
                          index < done
                            ? fast
                              ? 'border-d-signal bg-d-signal'
                              : 'border-d-ink bg-d-ink'
                            : 'border-d-ink/25',
                        )}
                      />
                    ))}
                  </div>
                  <p className="d-tech mt-1.5 text-[12px] tabular-nums text-d-ink-2">
                    {done} of {TOKENS} tokens
                    {done >= TOKENS
                      ? ` · ${((latency * TOKENS) / 1000).toFixed(2)} s · ${(1000 / latency).toFixed(0)} tokens/s`
                      : ''}
                  </p>
                </div>
              );
            })}
          </div>

          <p className="mt-6 max-w-[64ch] text-[14px] leading-relaxed text-d-ink-2">
            The latencies come from a simple model of the two paths, and playback is
            time-compressed by one constant for both, so the ratio between them holds. They are
            not measurements of the system on this sheet.
          </p>
        </div>
      </div>
    </section>
  );
}
