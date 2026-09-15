'use client';

import * as React from 'react';
import { motion } from 'framer-motion';

import { usePrefersReducedMotion } from '@/components/three/pointer';
import { createRandom } from '@/lib/random';
import type { Experience } from '@/lib/types';

/**
 * The payoff for clicking the inference core.
 *
 * The core used to increment a counter and nothing else, so "3 inferences run"
 * was the entire result of interacting with the centrepiece of the section.
 * Each run now returns a real, sourced line of her work - the model produces an
 * output, and the output happens to be evidence.
 *
 * Nothing here is written copy: every line is a highlight already in the CMS,
 * so anything she adds to a role becomes part of the rotation.
 */

export interface InferenceResult {
  text: string;
  company: string;
  role: string;
  period: string;
}

/** Flattens the CV into results, preferring lines that carry a number. */
export function buildResults(experiences: Experience[]): InferenceResult[] {
  const results = experiences.flatMap((experience) =>
    experience.highlights.map((text) => ({
      text,
      company: experience.company,
      role: experience.role,
      period: experience.current
        ? `${experience.startDate} — Present`
        : [experience.startDate, experience.endDate].filter(Boolean).join(' — '),
    })),
  );

  // A quantified line is the more convincing output, so those come first; the
  // shuffle within each group keeps consecutive runs from reading as one role.
  //
  // Matching any digit is not enough: "S3", "EKS" and "vLLM" would all read as
  // metrics. This wants a percentage, a figure with a thousands separator or a
  // trailing plus, or a number of three digits or more.
  const metric = /\d[\d,.]*\s*%|\d[\d,]*\+|\b\d{3,}\b/;
  const quantified = results.filter((result) => metric.test(result.text));
  const rest = results.filter((result) => !metric.test(result.text));
  return [...shuffle(quantified), ...shuffle(rest)];
}

/** Seeded so the order is identical on the server and the client. */
function shuffle<T>(items: T[]): T[] {
  const random = createRandom(0x9e3779b9);
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Words appear one at a time, the way generated text arrives. Every word is
 * rendered from the start and only faded in, so the block never changes height
 * mid-stream and the page below it cannot jump.
 */
function StreamedText({ text, reduced }: { text: string; reduced: boolean }) {
  const words = React.useMemo(() => text.split(/\s+/).filter(Boolean), [text]);
  const [shown, setShown] = React.useState(reduced ? words.length : 0);

  React.useEffect(() => {
    if (reduced) return undefined;

    let count = 0;
    const timer = window.setInterval(() => {
      count += 1;
      setShown(count);
      if (count >= words.length) window.clearInterval(timer);
    }, 42);

    return () => window.clearInterval(timer);
  }, [words.length, reduced]);

  return (
    <>
      {words.map((word, index) => (
        <span
          key={`${word}-${index}`}
          className="transition-opacity duration-300"
          style={{ opacity: index < shown ? 1 : 0 }}
        >
          {word}
          {index < words.length - 1 ? ' ' : ''}
        </span>
      ))}
      {shown < words.length ? (
        <span className="caret-blink ml-0.5 inline-block h-[0.8em] w-[0.06em] translate-y-[0.04em] bg-[var(--accent)]" />
      ) : null}
    </>
  );
}

export function InferenceOutput({
  results,
  runs,
}: {
  results: InferenceResult[];
  runs: number;
}) {
  const reduced = usePrefersReducedMotion();

  if (results.length === 0) return null;

  const idle = runs === 0;
  const result = results[(Math.max(1, runs) - 1) % results.length];

  return (
    <div className="mx-auto mt-10 w-full max-w-[52rem]">
      <div className="flex items-baseline justify-between gap-4 border-t border-[var(--rule)] pt-4">
        <span className="kicker">{idle ? 'Awaiting input' : 'Output'}</span>
        <span className="kicker tabular-nums">
          {idle
            ? `${results.length} results indexed`
            : `run ${String(runs).padStart(3, '0')} / ${results.length}`}
        </span>
      </div>

      <div className="min-h-[7.5rem] pt-6 sm:min-h-[8.5rem]">
        {idle ? (
          <p className="text-[clamp(1.1rem,2.4vw,1.6rem)] leading-[1.35] tracking-tight text-[var(--ink-faint)]">
            Click the core above to return a result from her work.
          </p>
        ) : (
          // Keyed on the run so each result mounts fresh and streams from the
          // first word, rather than resetting state from inside an effect.
          <motion.div
            key={runs}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="text-[clamp(1.1rem,2.4vw,1.6rem)] leading-[1.35] tracking-tight">
              <StreamedText text={result.text} reduced={reduced} />
            </p>
            <p className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[var(--ink-faint)]">
              <span
                aria-hidden
                className="h-px w-5 shrink-0 bg-[var(--accent)] opacity-60"
              />
              <span className="font-medium text-[var(--ink-soft)]">{result.company}</span>
              <span>{result.role}</span>
              {result.period ? <span>{result.period}</span> : null}
            </p>
          </motion.div>
        )}
      </div>
    </div>
  );
}
