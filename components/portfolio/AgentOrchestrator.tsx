'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { Play } from 'lucide-react';

import { AgentSwarmScene } from '@/components/three/Scene';
import { cn } from '@/lib/utils';
import { Reveal } from './motion-primitives';
import { useSceneVariant } from './theme';

/**
 * A playground that runs one of her pipelines step by step and reports what it
 * produced.
 *
 * The numbers are the ones already published on her projects - a 31% latency
 * cut, 24% retrieval gain - so the widget demonstrates her work rather than
 * inventing a benchmark. It is labelled as a simulation for the same reason:
 * nothing here should read as a live measurement of a production system.
 */

interface Step {
  label: string;
  detail: string;
  /** Milliseconds this step appears to take. */
  duration: number;
}

interface Task {
  id: string;
  action: string;
  blurb: string;
  steps: Step[];
  result: Array<{ label: string; value: string }>;
}

const TASKS: Task[] = [
  {
    id: 'search',
    action: 'Execute agentic search',
    blurb: 'Planner decomposes the goal, executor drives the browser, critic verifies.',
    steps: [
      { label: 'PLAN', detail: 'Decomposing goal into 4 sub-tasks', duration: 620 },
      { label: 'ENCODE', detail: 'DOM + accessibility tree → state vector', duration: 540 },
      { label: 'EXECUTE', detail: 'Tool-calling across 3 page transitions', duration: 760 },
      { label: 'CRITIQUE', detail: 'Grounding check against retrieved sources', duration: 520 },
      { label: 'COMMIT', detail: 'Episodic memory updated', duration: 380 },
    ],
    result: [
      { label: 'Task success', value: '+21%' },
      { label: 'Task latency', value: '−31%' },
      { label: 'Status', value: 'GROUNDED' },
    ],
  },
  {
    id: 'inference',
    action: 'Optimize vLLM inference',
    blurb: 'Quantize, compile with TensorRT-LLM, then replay production concurrency.',
    steps: [
      { label: 'PROFILE', detail: 'Baseline p99 under 64-way concurrency', duration: 600 },
      { label: 'QUANTIZE', detail: 'FP16 → INT8 weight-only', duration: 700 },
      { label: 'COMPILE', detail: 'TensorRT-LLM engine build', duration: 820 },
      { label: 'REPLAY', detail: 'Shadow traffic against both engines', duration: 640 },
    ],
    result: [
      { label: 'p99 latency', value: '−42%' },
      { label: 'Throughput', value: '2.3×' },
      { label: 'Status', value: 'OPTIMIZED' },
    ],
  },
  {
    id: 'eval',
    action: 'Run Ragas eval harness',
    blurb: 'Score a challenger agent against the baseline before it ships.',
    steps: [
      { label: 'LOAD', detail: 'Frozen evaluation set, 1.2k cases', duration: 560 },
      { label: 'SCORE', detail: 'Grounding · toxicity · task completion', duration: 820 },
      { label: 'COMPARE', detail: 'Challenger vs baseline on identical data', duration: 640 },
      { label: 'GATE', detail: 'Threshold check before rollout', duration: 460 },
    ],
    result: [
      { label: 'Retrieval accuracy', value: '+24%' },
      { label: 'Regressions', value: '0' },
      { label: 'Status', value: 'PASSED — SHIP' },
    ],
  },
];

type Phase = 'idle' | 'running' | 'done';

export function AgentOrchestrator() {
  const variant = useSceneVariant();
  const [taskIndex, setTaskIndex] = React.useState(0);
  const [phase, setPhase] = React.useState<Phase>('idle');
  const [step, setStep] = React.useState(-1);

  const task = TASKS[taskIndex];
  const timers = React.useRef<number[]>([]);

  const clearTimers = React.useCallback(() => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }, []);

  React.useEffect(() => clearTimers, [clearTimers]);

  const run = (index: number) => {
    clearTimers();
    setTaskIndex(index);
    setPhase('running');
    setStep(-1);

    // Each step is scheduled from the sum of the durations before it, so the
    // sequence keeps its shape regardless of render timing.
    let elapsed = 0;
    TASKS[index].steps.forEach((entry, position) => {
      timers.current.push(
        window.setTimeout(() => setStep(position), elapsed),
      );
      elapsed += entry.duration;
    });
    timers.current.push(
      window.setTimeout(() => {
        setStep(TASKS[index].steps.length);
        setPhase('done');
      }, elapsed),
    );
  };

  return (
    <section
      id="playground"
      className="scroll-mt-24 py-20 sm:py-28"
      aria-labelledby="playground-heading"
    >
      <div className="mx-auto max-w-[1600px] px-6 sm:px-10">
        <Reveal>
          <p className="kicker">Playground</p>
          <h2
            id="playground-heading"
            className="mt-3 text-[clamp(1.6rem,3.4vw,2.6rem)] font-medium tracking-tight"
          >
            Run one of her pipelines
          </h2>
          <p className="mt-4 max-w-[60ch] text-[14.5px] leading-relaxed text-[var(--ink-soft)]">
            A simulation of the systems described below, stepped through at
            readable speed. The figures it reports are the measured results from
            that work, not a live benchmark.
          </p>
        </Reveal>

        <div className="mt-10 grid gap-8 lg:grid-cols-12">
          {/* Controls + trace */}
          <div className="lg:col-span-7">
            <div className="flex flex-wrap gap-2.5">
              {TASKS.map((entry, index) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => run(index)}
                  aria-pressed={taskIndex === index && phase !== 'idle'}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-[13px] transition-colors duration-300',
                    taskIndex === index && phase !== 'idle'
                      ? 'border-[var(--accent)] text-[var(--accent)]'
                      : 'border-[var(--rule)] text-[var(--ink-soft)] hover:border-[var(--accent)] hover:text-[var(--ink)]',
                  )}
                >
                  <Play aria-hidden className="h-3.5 w-3.5" />
                  {entry.action}
                </button>
              ))}
            </div>

            <p className="mt-5 text-[13.5px] text-[var(--ink-faint)]">{task.blurb}</p>

            {/* The page background runs behind this column, so the trace needs
                its own plate to stay readable over moving points. */}
            <ol
              className="mt-7 space-y-px rounded-sm border border-[var(--rule-soft)] bg-[rgb(var(--paper-rgb)/0.72)] p-3 backdrop-blur-sm"
              aria-live="polite"
            >
              {task.steps.map((entry, index) => {
                const state =
                  phase === 'idle' || index > step
                    ? 'pending'
                    : index === step && phase === 'running'
                      ? 'active'
                      : 'complete';

                return (
                  <li
                    key={entry.label}
                    className={cn(
                      'flex items-baseline gap-4 border-l-2 py-3 pl-4 transition-colors duration-500',
                      state === 'pending' && 'border-[var(--rule-soft)]',
                      state === 'active' && 'border-[var(--accent)]',
                      state === 'complete' && 'border-[var(--highlight)]',
                    )}
                  >
                    <span
                      className={cn(
                        'w-[4.5rem] shrink-0 font-mono text-[10px] uppercase tracking-[0.18em] transition-colors duration-500',
                        state === 'pending' ? 'text-[var(--ink-faint)]' : 'text-[var(--accent)]',
                      )}
                    >
                      {entry.label}
                    </span>
                    <span
                      className={cn(
                        'text-[13.5px] transition-colors duration-500',
                        state === 'pending' ? 'text-[var(--ink-faint)]' : 'text-[var(--ink-soft)]',
                      )}
                    >
                      {entry.detail}
                    </span>
                    {state === 'active' ? (
                      <span className="caret-blink ml-auto h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
                    ) : null}
                  </li>
                );
              })}
            </ol>

            <div className="mt-6 min-h-[4.5rem] rounded-sm border border-[var(--rule-soft)] bg-[rgb(var(--paper-rgb)/0.72)] p-5 backdrop-blur-sm">
              {phase === 'done' ? (
                <motion.dl
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  className="flex flex-wrap gap-x-10 gap-y-4"
                >
                  {task.result.map((entry) => (
                    <div key={entry.label}>
                      <dt className="kicker">{entry.label}</dt>
                      <dd className="mt-1.5 font-mono text-[17px] text-[var(--accent)]">
                        {entry.value}
                      </dd>
                    </div>
                  ))}
                </motion.dl>
              ) : (
                <p className="kicker">
                  {phase === 'running' ? 'Running…' : 'Pick a task to run'}
                </p>
              )}
            </div>
          </div>

          {/* The topology it runs on */}
          <div className="lg:col-span-5">
            <div className="relative aspect-square w-full overflow-hidden rounded-sm border border-[var(--rule-soft)] bg-[var(--paper-2)]">
              <AgentSwarmScene variant={variant} className="absolute inset-0" />
              <p className="kicker absolute inset-x-0 bottom-4 text-center">
                Planner · Executor · Critic · Memory
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
