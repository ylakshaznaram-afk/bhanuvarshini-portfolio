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

/** One of the sheet's readouts: a glass panel under a HUD kicker. */
function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="d-panel p-4 sm:p-5">
      <h4 className="d-kicker">{title}</h4>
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
      className="d-defer border-b border-d-cyan/10 outline-none last:border-b-0"
      style={{ '--d-defer-height': assembly ? '2200px' : '1200px' } as React.CSSProperties}
    >
      {/* Phones read heading, drawing, body; from lg the drawing takes the
          right-hand columns beside both and stays pinned while the body scrolls.
          Without a drawing, the body takes those columns beside the heading. */}
      <div className="mx-auto grid max-w-[1440px] gap-x-12 gap-y-7 px-4 py-10 sm:px-8 sm:py-20 lg:grid-cols-12 lg:px-12">
        {/* Heading */}
        <header className="min-w-0 lg:col-span-5 lg:col-start-1 lg:row-start-1">
          {/* Labelled like a module in the control center. */}
          <p className="d-kicker flex-wrap">
            <span>
              Sheet {String(n).padStart(2, '0')} of {String(total).padStart(2, '0')}
            </span>
            {project.category ? (
              <>
                <span aria-hidden className="h-px w-5 bg-d-cyan/50" />
                <span className="text-d-ink-2">{project.category}</span>
              </>
            ) : null}
          </p>
          <h3
            id={`${id}-title`}
            className="d-display d-glow mt-4 text-[clamp(2.1rem,3.8vw,3.4rem)] !leading-[0.98]"
          >
            {project.title}
          </h3>
          <div aria-hidden className="d-rule mt-6 w-full max-w-[20rem]" />
          <p className="mt-6 max-w-[52ch] text-[18px] leading-[1.55]">{project.description}</p>
          {context || project.role ? (
            <dl className="mt-6 grid gap-x-6 gap-y-4 sm:grid-cols-2">
              {context ? (
                <div className="border-l border-d-cyan/30 pl-3">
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
                <div className="border-l border-d-cyan/30 pl-3 sm:col-span-2">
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
            <figure className="d-panel d-ticks relative p-3 sm:p-5 lg:sticky lg:top-[8.5rem]">
              {/* The scene's floor grid, brightest under the drawing and fading
                  toward the glass's edge, with the projector's glow on it. Its
                  own layer: the panel's background would replace the grid's. */}
              <div
                aria-hidden
                className="d-grid-paper pointer-events-none absolute inset-0 rounded-[inherit] [mask-image:radial-gradient(ellipse_at_50%_45%,#000_35%,transparent_80%)]"
              />
              <div
                aria-hidden
                className="pointer-events-none absolute inset-x-[10%] bottom-[12%] top-[28%] rounded-[50%] bg-[radial-gradient(closest-side,rgb(var(--d-cyan)/0.11),transparent)]"
              />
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
              {/* Captioned as the hero's figure is: a HUD kicker, then the hint. */}
              <figcaption className="relative mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-1.5 border-t border-d-cyan/15 pt-3">
                <span className="d-kicker">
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
            'min-w-0 space-y-4 sm:space-y-5',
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
            <div className="d-panel p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h4 className="d-kicker">How it fits together</h4>
                <button
                  type="button"
                  onClick={togglePlay}
                  className={cn(
                    'd-btn is-outline !min-h-9 !px-4 !text-[11px]',
                    playing && '!border-d-signal/70 !text-d-signal',
                  )}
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
              {/* A readout line. Its lamp only changes class, so the live
                  region announces nothing but the step. */}
              <p
                id={`${id}-flow-status`}
                aria-live="polite"
                className={cn(
                  'd-tech mt-3 flex min-h-[2.5rem] items-center gap-2.5 rounded-[10px] border border-d-cyan/10 bg-d-film/60 px-3 py-2 text-[13px] leading-snug',
                  stepCallout ? 'text-d-ink' : 'text-d-ink-2',
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    'h-1.5 w-1.5 shrink-0 rounded-full',
                    stepCallout ? 'bg-d-signal shadow-[0_0_8px_2px_rgb(var(--d-signal)/0.55)]' : 'bg-d-cyan/40',
                    playing && 'motion-safe:animate-pulse',
                  )}
                />
                {stepCallout
                  ? `Step ${stepNumber} of ${flow.length}: ${stepCallout.label}`
                  : 'Steps through the parts in the order data moves.'}
              </p>
              <ol className="mt-3 space-y-1.5">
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
                          'grid w-full grid-cols-[2rem_1fr] gap-x-2 rounded-xl border px-2 py-2 text-left transition-[color,background-color,border-color,box-shadow] sm:px-2.5 sm:py-2.5',
                          on
                            ? 'border-d-signal/45 bg-d-signal/[0.08] text-d-signal shadow-[0_0_24px_-10px_rgb(var(--d-signal)/0.8)]'
                            : isStep
                              ? 'border-d-signal/30 bg-d-film/40'
                              : 'border-d-cyan/10 bg-d-film/40',
                        )}
                      >
                        <span
                          aria-hidden
                          className={cn(
                            'd-tech mt-0.5 grid h-6 w-6 place-items-center rounded-full border text-[11px] transition-[color,background-color,border-color,box-shadow]',
                            on
                              ? 'border-d-signal bg-d-signal text-d-film shadow-[0_0_14px_rgb(var(--d-signal)/0.6)]'
                              : 'border-d-cyan/60 text-d-cyan shadow-[0_0_10px_rgb(var(--d-cyan)/0.2),inset_0_0_6px_rgb(var(--d-cyan)/0.15)]',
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
                    <span aria-hidden className="mt-[0.62em] h-1.5 w-1.5 rotate-45 bg-d-cyan shadow-[0_0_6px_rgb(var(--d-cyan)/0.8)]" />
                    <span>{emphasize(highlight)}</span>
                  </li>
                ))}
              </ul>
            </Block>
          ) : null}

          {project.tech.length ? (
            <Block title="Bill of materials">
              <ol className="flex flex-wrap gap-2">
                {project.tech.map((tech, index) => (
                  <li
                    key={tech}
                    className="inline-flex items-baseline gap-2 rounded-full border border-d-cyan/20 bg-d-film/50 px-3 py-1 shadow-[inset_0_1px_0_rgb(255_255_255/0.04)]"
                  >
                    <span className="d-label hidden !text-d-cyan sm:inline">{String(index + 1).padStart(2, '0')}</span>
                    <span className="text-[14px]">{tech}</span>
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
        <div className="relative bg-d-film-2/40">
          <div
            aria-hidden
            className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-d-cyan/45 to-transparent"
          />
          <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-8 sm:py-16 lg:px-12">
            {kind === 'retrieval' ? <RetrievalField reduced={reduced} /> : <InferenceRace />}
          </div>
        </div>
      ) : null}
    </article>
  );
}
