'use client';

import * as React from 'react';
import { ArrowUpRight, Github, Pause, Play, RotateCcw } from 'lucide-react';

import { DrawingSlot } from '@/components/drawing/DrawingSlot';
import { useDrawingRuntime } from '@/components/drawing/runtime';
import { FLOW, assemblyFor } from '@/components/drawing/specs';
import { matchVisualKind } from '@/lib/project-visual';
import type { Experience, Project } from '@/lib/types';
import { cn } from '@/lib/utils';
import { InferenceRace } from './demos/InferenceRace';
import { RetrievalField } from './demos/RetrievalField';
import { emphasize } from './emphasize';
import { sheetId } from './sheet-id';

const STEP_MS = 1900;
const NO_FLOW: number[] = [];

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-d-ink/20 pt-4">
      <h4 className="d-label">{title}</h4>
      <div className="mt-3">{children}</div>
    </div>
  );
}

/**
 * One project as an engineering sheet.
 *
 * The drawing and its legend share one highlighted callout: pointing at a part
 * in the drawing lights its line in the legend, and focusing a legend line
 * lights the part, so the legend is the drawing's keyboard and screen-reader
 * equivalent. "Play the flow" steps through the parts in the order data
 * moves through them.
 *
 * Optional case-study fields render only when she has written them. A project
 * whose record names no system type gets a text-only sheet: no drawing, no
 * legend and no demo, rather than a drawing of a system it never mentions.
 */
export function CaseStudy({
  project,
  n,
  total,
  experience,
}: {
  project: Project;
  n: number;
  total: number;
  experience?: Experience;
}) {
  const kind = matchVisualKind(project);
  const assembly = React.useMemo(() => (kind ? assemblyFor(kind, project) : null), [kind, project]);
  const flow = kind ? FLOW[kind] : NO_FLOW;
  const { reduced } = useDrawingRuntime();

  const [hover, setHover] = React.useState<number | null>(null);
  const [step, setStep] = React.useState<number | null>(null);
  const [playing, setPlaying] = React.useState(false);
  const active = hover ?? (step !== null ? flow[step] : null);

  // Advance the walk-through while playing. The last step holds for a full
  // beat before playback stops on it.
  React.useEffect(() => {
    if (!playing) return undefined;
    const next = step === null ? 0 : step + 1;
    const timer = window.setTimeout(
      () => {
        if (next >= flow.length) setPlaying(false);
        else setStep(next);
      },
      step === null ? 0 : STEP_MS,
    );
    return () => window.clearTimeout(timer);
  }, [flow.length, playing, step]);

  const finished = step === flow.length - 1 && !playing;
  const togglePlay = () => {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (finished) setStep(null);
    setPlaying(true);
  };

  const id = sheetId(n);
  const callout = (value: number) => assembly?.callouts.find((entry) => entry.n === value);
  const stepCallout = step !== null ? callout(flow[step]) : undefined;
  const stepNumber = step === null ? 0 : step + 1;
  const context = project.context?.trim();

  return (
    <article
      id={id}
      data-sheet={n}
      tabIndex={-1}
      aria-labelledby={`${id}-title`}
      className="d-defer border-b border-d-ink/60 outline-none last:border-b-0"
      style={{ '--d-defer-height': assembly ? '2200px' : '1200px' } as React.CSSProperties}
    >
      {/* Phones read heading, drawing, body; from lg the drawing takes the
          right-hand columns beside both and stays pinned while the body scrolls.
          Without a drawing, the body takes those columns beside the heading. */}
      <div className="mx-auto grid max-w-[1440px] gap-x-12 gap-y-7 px-4 py-10 sm:px-8 sm:py-20 lg:grid-cols-12 lg:px-12">
        {/* Heading */}
        <header className="min-w-0 lg:col-span-5 lg:col-start-1 lg:row-start-1">
          <p className="d-label flex flex-wrap gap-x-4 gap-y-1">
            <span>
              Sheet {String(n).padStart(2, '0')} of {String(total).padStart(2, '0')}
            </span>
            {project.category ? <span>{project.category}</span> : null}
          </p>
          <h3
            id={`${id}-title`}
            className="d-display mt-4 text-[clamp(2.1rem,3.8vw,3.4rem)] !leading-[0.98]"
          >
            {project.title}
          </h3>
          <p className="mt-5 max-w-[52ch] text-[18px] leading-[1.55]">{project.description}</p>
          {context || project.role ? (
            <dl className="mt-6 grid gap-3 sm:grid-cols-2">
              {context ? (
                <div>
                  <dt className="d-label">Built at</dt>
                  <dd className="mt-1 text-[15px]">
                    {experience ? (
                      <a href="#experience" className="d-link">
                        {context}
                      </a>
                    ) : (
                      context
                    )}
                  </dd>
                </div>
              ) : null}
              {project.role ? (
                <div className="sm:col-span-2">
                  <dt className="d-label">Role</dt>
                  <dd className="mt-1 text-[15px] leading-relaxed">{project.role}</dd>
                </div>
              ) : null}
            </dl>
          ) : null}
        </header>

        {/* Drawing */}
        {assembly ? (
          <div className="min-w-0 lg:col-span-7 lg:col-start-6 lg:row-span-2 lg:row-start-1">
            <figure className="d-ticks d-grid-paper relative border border-d-ink/20 bg-d-film-2/40 p-3 sm:p-5 lg:sticky lg:top-[8.5rem]">
              <DrawingSlot
                assembly={assembly}
                active={active}
                onActiveChange={setHover}
                label={`Exploded schematic of the ${project.title}, with ${assembly.callouts.length} numbered parts listed under "How it fits together".`}
                className="mx-auto max-h-[calc(100vh-13rem)]"
                style={{
                  maxWidth: `calc((100vh - 13rem) * ${assembly.frame.width / assembly.frame.height})`,
                }}
              />
              <figcaption className="mt-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-t border-d-ink/20 pt-3">
                <span className="d-label">
                  Fig. {n} · Exploded schematic
                </span>
                <span className="d-label">Point at a part, or use the legend</span>
              </figcaption>
            </figure>
          </div>
        ) : null}

        {/* Body */}
        <div
          className={cn(
            'min-w-0 space-y-7 lg:space-y-8',
            assembly
              ? 'lg:col-span-5 lg:col-start-1 lg:row-start-2'
              : 'lg:col-span-6 lg:col-start-7 lg:row-start-1',
          )}
        >
          {project.problem ? (
            <Block title="The problem">
              <p className="max-w-[56ch] leading-relaxed">{project.problem}</p>
            </Block>
          ) : null}

          {assembly ? (
            <div className="border-t border-d-ink/20 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h4 className="d-label">How it fits together</h4>
                <button
                  type="button"
                  onClick={togglePlay}
                  className="d-btn is-outline !min-h-9 !px-3 !text-[13px]"
                  aria-describedby={`${id}-flow-status`}
                >
                  {playing ? (
                    <Pause aria-hidden className="h-3.5 w-3.5" />
                  ) : finished ? (
                    <RotateCcw aria-hidden className="h-3.5 w-3.5" />
                  ) : (
                    <Play aria-hidden className="h-3.5 w-3.5" />
                  )}
                  {playing ? 'Pause' : finished ? 'Play again' : step !== null ? 'Resume' : 'Play the flow'}
                </button>
              </div>
              <p id={`${id}-flow-status`} aria-live="polite" className="d-label mt-2 min-h-[1.5em] !normal-case !tracking-normal">
                {stepCallout
                  ? `Step ${stepNumber} of ${flow.length}: ${stepCallout.label}`
                  : 'Steps through the parts in the order data moves.'}
              </p>
              <ol className="mt-3">
                {assembly.callouts.map((entry) => {
                  const on = active === entry.n;
                  const isStep = step !== null && flow[step] === entry.n;
                  return (
                    <li key={entry.n}>
                      <button
                        type="button"
                        aria-current={isStep ? 'step' : undefined}
                        onMouseEnter={() => setHover(entry.n)}
                        onMouseLeave={() => setHover(null)}
                        onFocus={() => setHover(entry.n)}
                        onBlur={() => setHover(null)}
                        onClick={() => {
                          setPlaying(false);
                          setStep(flow.indexOf(entry.n));
                        }}
                        className={cn(
                          'grid w-full grid-cols-[2rem_1fr] gap-x-2 border-b border-d-ink/10 py-2 text-left transition-colors sm:py-2.5',
                          on && 'text-d-signal',
                        )}
                      >
                        <span
                          aria-hidden
                          className={cn(
                            'd-tech mt-0.5 grid h-6 w-6 place-items-center rounded-full border text-[11px] transition-colors',
                            on ? 'border-d-signal bg-d-signal text-d-film' : 'border-d-ink/70',
                          )}
                        >
                          {entry.n}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[15.5px] font-semibold leading-snug">{entry.label}</span>
                          <span className={cn('block text-[14px] leading-snug sm:text-[14.5px]', on ? 'text-d-signal' : 'text-d-ink-2')}>
                            {entry.note}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          ) : null}

          {project.approach ? (
            <Block title="Approach">
              <p className="max-w-[56ch] whitespace-pre-line leading-relaxed">{project.approach}</p>
            </Block>
          ) : null}

          {project.highlights.length ? (
            <Block title="Highlights">
              <ul className="space-y-3">
                {project.highlights.map((highlight) => (
                  <li key={highlight} className="grid grid-cols-[1.25rem_1fr] text-[16px] leading-relaxed">
                    <span aria-hidden className="mt-[0.62em] h-1.5 w-1.5 bg-d-ink" />
                    <span>{emphasize(highlight)}</span>
                  </li>
                ))}
              </ul>
            </Block>
          ) : null}

          {project.tech.length ? (
            <Block title="Bill of materials">
              <ol className="flex flex-wrap gap-2 sm:grid sm:grid-cols-2 sm:gap-0 sm:border-t sm:border-d-ink/15">
                {project.tech.map((tech, index) => (
                  <li
                    key={tech}
                    className="border border-d-ink/30 px-2.5 py-1 sm:grid sm:grid-cols-[2.5rem_1fr] sm:items-baseline sm:border-0 sm:border-b sm:border-d-ink/15 sm:px-0 sm:py-1.5 sm:odd:border-r sm:odd:pr-3 sm:even:pl-3"
                  >
                    <span className="d-label hidden sm:inline">{String(index + 1).padStart(2, '0')}</span>
                    <span className="text-[14px] sm:text-[15px]">{tech}</span>
                  </li>
                ))}
              </ol>
            </Block>
          ) : null}

          {project.impact ? (
            <Block title="Why it mattered">
              <p className="max-w-[56ch] leading-relaxed">{project.impact}</p>
            </Block>
          ) : null}

          {project.link || project.repo ? (
            <div className="flex flex-wrap gap-3">
              {project.link ? (
                <a href={project.link} target="_blank" rel="noreferrer noopener" className="d-btn is-outline">
                  Project link <ArrowUpRight aria-hidden className="h-4 w-4" />
                </a>
              ) : null}
              {project.repo ? (
                <a href={project.repo} target="_blank" rel="noreferrer noopener" className="d-btn is-outline">
                  <Github aria-hidden className="h-4 w-4" /> Code
                </a>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      {kind === 'retrieval' || kind === 'inference' ? (
        <div className="border-t border-d-ink/20 bg-d-film-2/50">
          <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-8 sm:py-16 lg:px-12">
            {kind === 'retrieval' ? <RetrievalField reduced={reduced} /> : <InferenceRace />}
          </div>
        </div>
      ) : null}
    </article>
  );
}
