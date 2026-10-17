'use client';

import * as React from 'react';
import { ArrowUpRight } from 'lucide-react';

import type { Experience, Project } from '@/lib/types';
import { cn } from '@/lib/utils';
import { emphasize } from './emphasize';
import { sheetId } from './sheet-id';

/**
 * Experience as a drawing's revision history: each role is a revision,
 * lettered oldest first, placed on a time axis drawn to scale so tenure and
 * gaps read at a glance. Dates and titles are exactly as stored in the CMS.
 * Set in the control center's look: a lit cyan track, glass role cards, and
 * the open revision in amber wherever it appears.
 */

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/**
 * "Jul 2025", "July 2025", "2025-07", "07/2025" or "2025" as a month count.
 * Parsed by hand: Safari's Date.parse rejects "Jul 2025", which would quietly
 * drop the axis there.
 */
function toMonth(value: string): number | null {
  const text = value.trim().toLowerCase();
  const named = text.match(/^([a-z]{3})[a-z]*\.?\s+(\d{4})$/);
  if (named) {
    const month = MONTHS.indexOf(named[1]);
    if (month >= 0) return Number(named[2]) * 12 + month;
  }
  const numeric = (year: string, month: string) =>
    Number(month) >= 1 && Number(month) <= 12 ? Number(year) * 12 + Number(month) - 1 : null;
  const iso = text.match(/^(\d{4})-(\d{1,2})$/);
  if (iso) return numeric(iso[1], iso[2]);
  const slashed = text.match(/^(\d{1,2})\/(\d{4})$/);
  if (slashed) return numeric(slashed[2], slashed[1]);
  const year = text.match(/^(\d{4})$/);
  if (year) return Number(year[1]) * 12;
  return null;
}

function duration(months: number): string {
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const parts = [years ? `${years} yr` : '', rest ? `${rest} mo` : ''].filter(Boolean);
  return parts.join(' ') || '1 mo';
}

interface Revision {
  experience: Experience;
  letter: string;
  start: number | null;
  end: number | null;
}

export function RevisionHistory({
  experiences,
  projects,
  currentMonth,
}: {
  experiences: Experience[];
  projects: Project[];
  /** The month "Present" runs to, from the server's clock so hydration agrees. */
  currentMonth: number;
}) {
  const revisions = React.useMemo<Revision[]>(() => {
    const dated = experiences.map((experience) => ({
      experience,
      start: toMonth(experience.startDate),
      end: experience.current || !experience.endDate ? currentMonth : toMonth(experience.endDate),
    }));
    // Lettered oldest first, the way revisions accumulate. A role whose start
    // cannot be read goes last, keeping the order the CMS gives it.
    const chronological = [...dated].sort((a, b) =>
      a.start === null || b.start === null
        ? Number(a.start === null) - Number(b.start === null)
        : a.start - b.start,
    );
    const letters = new Map(chronological.map((entry, index) => [entry.experience.id, String.fromCharCode(65 + index)]));
    return dated.map((entry) => ({ ...entry, letter: letters.get(entry.experience.id) ?? '' }));
  }, [experiences, currentMonth]);

  const [selectedId, setSelectedId] = React.useState(
    () => (experiences.find((experience) => experience.current) ?? experiences[0])?.id ?? '',
  );
  const tabRefs = React.useRef<Array<HTMLButtonElement | null>>([]);

  if (revisions.length === 0) return null;

  const selected = revisions.find((entry) => entry.experience.id === selectedId) ?? revisions[0];
  const builtHere = projects
    .map((project, index) => ({ project, n: index + 1 }))
    .filter(
      ({ project }) =>
        project.context?.trim().toLowerCase() === selected.experience.company.trim().toLowerCase(),
    );

  const axisRevisions = revisions.filter((entry) => entry.start !== null && entry.end !== null);
  const axisStart = Math.min(...axisRevisions.map((entry) => entry.start as number));
  const axisEnd = Math.max(...axisRevisions.map((entry) => entry.end as number)) + 1;
  const span = Math.max(1, axisEnd - axisStart);
  const firstYear = Math.ceil(axisStart / 12);
  const lastYear = Math.floor(axisEnd / 12);
  const years = Array.from({ length: Math.max(0, lastYear - firstYear + 1) }, (_, i) => firstYear + i);
  const at = (month: number) => `${((month - axisStart) / span) * 100}%`;

  const onKeyDown = (event: React.KeyboardEvent, index: number) => {
    const keys: Record<string, number> = {
      ArrowRight: index + 1,
      ArrowDown: index + 1,
      ArrowLeft: index - 1,
      ArrowUp: index - 1,
      Home: 0,
      End: revisions.length - 1,
    };
    if (!(event.key in keys)) return;
    event.preventDefault();
    const next = (keys[event.key] + revisions.length) % revisions.length;
    setSelectedId(revisions[next].experience.id);
    tabRefs.current[next]?.focus();
  };

  const { experience } = selected;
  const months =
    selected.start !== null && selected.end !== null ? selected.end - selected.start + 1 : null;
  const range = `${experience.startDate} – ${experience.current ? 'Present' : experience.endDate || 'Present'}`;

  return (
    <section
      id="experience"
      aria-labelledby="experience-heading"
      className="d-defer relative"
      style={{ '--d-defer-height': '1500px' } as React.CSSProperties}
    >
      {/* Where the sheets hand over: a cyan horizon, as at the top of the page. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgb(var(--d-cyan)/0.4)_30%,rgb(var(--d-cyan)/0.4)_70%,transparent)]"
      />
      <div className="mx-auto max-w-[1440px] px-4 py-16 sm:px-8 sm:py-28 lg:px-12">
        <div className="flex items-start justify-between gap-12">
          <div className="min-w-0">
            <p className="d-kicker">Revision history</p>
            <h2 id="experience-heading" className="d-display d-glow mt-5 text-[clamp(2.6rem,6vw,5rem)]">
              Experience
            </h2>
          </div>
          {/* The control center's status readout: how many revisions, and which is open. */}
          <p aria-hidden className="d-label hidden shrink-0 pt-1 text-right !leading-[2.1] !tracking-[0.18em] lg:block">
            Revisions <span className="text-d-ink">{String(revisions.length).padStart(2, '0')}</span>
            <br />
            View <span className="text-d-signal">Rev {selected.letter}</span>
          </p>
        </div>
        <div aria-hidden className="d-rule mt-7 w-full max-w-[24rem]" />

        {axisRevisions.length ? (
          // The tenure track: a lit cyan line ticked by year, a node where each
          // role began, and the open role's span lit amber end to end. Each bar
          // flies like a flag from a line dropped to its start node, so its
          // square corner sits on the month the role began.
          <div aria-hidden className="relative mt-12 h-24 select-none">
            <div className="absolute inset-x-0 top-[52px] h-px bg-d-cyan/45 shadow-[0_0_10px_1px_rgb(var(--d-cyan)/0.35)]" />
            {years.map((year) => (
              <div
                key={year}
                className="absolute top-[52px] h-2.5 w-px bg-d-cyan/40"
                style={{ left: at(year * 12) }}
              >
                <span className="d-label absolute left-1.5 top-2">{year}</span>
              </div>
            ))}
            {axisRevisions.map((entry) => {
              const on = entry.experience.id === selected.experience.id;
              const start = at(entry.start as number);
              const width = `calc(${(((entry.end as number) - (entry.start as number) + 1) / span) * 100}% - 3px)`;
              return (
                <React.Fragment key={entry.experience.id}>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setSelectedId(entry.experience.id)}
                    className={cn(
                      'absolute top-3 flex h-7 items-center overflow-hidden rounded-[6px] rounded-bl-none border px-2.5 text-left transition-[border-color,background-color,box-shadow] duration-200',
                      on
                        ? 'border-d-signal/70 bg-d-signal/10 shadow-[0_0_16px_-2px_rgb(var(--d-signal)/0.55)]'
                        : 'border-d-cyan/35 bg-d-film-2/80 hover:border-d-cyan/70 hover:shadow-[0_0_14px_-4px_rgb(var(--d-cyan)/0.6)]',
                    )}
                    style={{ left: start, width }}
                  >
                    <span className={cn('d-label truncate !text-[10px]', on && '!text-d-signal')}>
                      Rev {entry.letter} · {entry.experience.company}
                    </span>
                  </button>
                  <span
                    className={cn('absolute top-10 h-3 w-px', on ? 'z-10 bg-d-signal/70' : 'bg-d-cyan/35')}
                    style={{ left: start }}
                  />
                  {on ? (
                    <>
                      <span
                        className="absolute top-[51px] z-10 h-[3px] rounded-full bg-d-signal shadow-[0_0_12px_2px_rgb(var(--d-signal)/0.55)]"
                        style={{ left: start, width }}
                      />
                      <span
                        className="absolute top-[52px] z-20 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-d-signal shadow-[0_0_8px_2px_rgb(var(--d-signal)/0.6)]"
                        style={{ left: `calc(${at((entry.end as number) + 1)} - 3px)` }}
                      />
                    </>
                  ) : null}
                  <span
                    className={cn(
                      'absolute top-[52px] -translate-x-1/2 -translate-y-1/2 rounded-full',
                      on
                        ? 'z-20 h-2.5 w-2.5 bg-d-signal shadow-[0_0_10px_3px_rgb(var(--d-signal)/0.6)]'
                        : 'h-2 w-2 bg-d-cyan shadow-[0_0_8px_1px_rgb(var(--d-cyan)/0.7)]',
                    )}
                    style={{ left: start }}
                  />
                </React.Fragment>
              );
            })}
          </div>
        ) : null}

        {/* The roles as glass cards; the open one lit amber, as on the track. */}
        <div
          role="tablist"
          aria-label="Roles"
          aria-orientation="horizontal"
          className="mt-8 grid gap-3 sm:grid-cols-3"
        >
          {revisions.map((entry, index) => {
            const on = entry.experience.id === selected.experience.id;
            return (
              <button
                key={entry.experience.id}
                ref={(node) => {
                  tabRefs.current[index] = node;
                }}
                id={`rev-tab-${entry.experience.id}`}
                type="button"
                role="tab"
                aria-selected={on}
                aria-controls="rev-panel"
                tabIndex={on ? 0 : -1}
                onClick={() => setSelectedId(entry.experience.id)}
                onKeyDown={(event) => onKeyDown(event, index)}
                className={cn(
                  // Three abreast from sm, a card is too narrow for the label
                  // beside its text until lg, so there the label sits above.
                  'relative grid grid-cols-[3.25rem_1fr] items-baseline gap-x-2 gap-y-1.5 rounded-2xl border px-4 py-4 text-left transition-[border-color,background-color,box-shadow] duration-200 sm:grid-cols-1 lg:grid-cols-[3.25rem_1fr]',
                  on
                    ? 'border-d-signal/60 bg-d-signal/[0.07] shadow-[0_0_28px_-10px_rgb(var(--d-signal)/0.7),inset_0_1px_0_rgb(255_255_255/0.05)]'
                    : 'border-d-cyan/15 bg-d-film-2/70 shadow-[inset_0_1px_0_rgb(255_255_255/0.04)] hover:border-d-cyan/45 hover:bg-d-film-2',
                )}
              >
                {/* Its status lamp. */}
                <span
                  aria-hidden
                  className={cn(
                    'absolute right-4 top-4 h-1.5 w-1.5 rounded-full transition-[background-color,box-shadow] duration-200',
                    on ? 'bg-d-signal shadow-[0_0_8px_2px_rgb(var(--d-signal)/0.6)]' : 'bg-d-cyan/30',
                  )}
                />
                <span className={cn('d-label', on ? '!text-d-signal' : '!text-d-cyan')}>Rev {entry.letter}</span>
                <span className="min-w-0 pr-3">
                  <span className="block text-[18px] font-semibold leading-tight">{entry.experience.company}</span>
                  <span className="mt-0.5 block text-[14px] text-d-ink-2">{entry.experience.role}</span>
                  <span className={cn('d-tech mt-1 block text-[12px]', on ? 'text-d-signal' : 'text-d-ink-2')}>
                    {entry.experience.startDate} – {entry.experience.current ? 'Present' : entry.experience.endDate || 'Present'}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        <div
          id="rev-panel"
          role="tabpanel"
          aria-labelledby={`rev-tab-${experience.id}`}
          tabIndex={0}
          className="d-panel d-ticks relative mt-4 grid gap-10 p-5 sm:p-8 lg:grid-cols-12 lg:p-10"
        >
          <div className="min-w-0 lg:col-span-7">
            <h3 className="d-glow text-[clamp(1.8rem,3vw,2.5rem)] font-semibold leading-tight tracking-[-0.02em]">
              {experience.role}, {experience.company}
            </h3>
            <p className="d-label mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-d-cyan">{range}</span>
              {months ? (
                <>
                  <span aria-hidden className="h-1 w-1 rounded-full bg-d-cyan/50" />
                  <span>{duration(months)}</span>
                </>
              ) : null}
              {experience.location ? (
                <>
                  <span aria-hidden className="h-1 w-1 rounded-full bg-d-cyan/50" />
                  <span>{experience.location}</span>
                </>
              ) : null}
            </p>
            <div aria-hidden className="d-rule mt-6 w-full max-w-[20rem]" />
            {experience.summary ? (
              <p className="mt-6 max-w-[60ch] text-[18px] leading-[1.55]">{experience.summary}</p>
            ) : null}
            {experience.highlights.length ? (
              <ul className="mt-6 space-y-3">
                {experience.highlights.map((highlight) => (
                  <li key={highlight} className="grid grid-cols-[1.25rem_1fr] text-[16px] leading-relaxed">
                    <span aria-hidden className="mt-[0.62em] h-1.5 w-1.5 rotate-45 bg-d-cyan shadow-[0_0_6px_rgb(var(--d-cyan)/0.8)]" />
                    <span>{emphasize(highlight)}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          {experience.tech.length || builtHere.length ? (
            <div className="min-w-0 space-y-8 lg:col-span-4 lg:col-start-9 lg:border-l lg:border-d-cyan/10 lg:pl-8">
              {experience.tech.length ? (
                <div>
                  <h4 className="d-kicker">Stack</h4>
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {experience.tech.map((tech) => (
                      <li
                        key={tech}
                        className="rounded-full border border-d-cyan/20 bg-d-film/50 px-3 py-1 text-[14px] shadow-[inset_0_1px_0_rgb(255_255_255/0.04)]"
                      >
                        {tech}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {builtHere.length ? (
                <div>
                  <h4 className="d-kicker">Sheets built here</h4>
                  {/* Lit cyan chips, each jumping to its sheet above. */}
                  <ul className="mt-4 flex flex-wrap gap-2">
                    {builtHere.map(({ project, n }) => (
                      <li key={project.id} className="max-w-full">
                        <a
                          href={`#${sheetId(n)}`}
                          className="inline-flex max-w-full items-center gap-2 rounded-full border border-d-cyan/35 bg-d-cyan/[0.06] py-1 pl-1 pr-3 text-[14px] leading-snug text-d-ink shadow-[0_0_14px_-6px_rgb(var(--d-cyan)/0.6)] transition-[border-color,background-color,box-shadow] duration-200 hover:border-d-cyan hover:bg-d-cyan/[0.12] hover:shadow-[0_0_18px_-4px_rgb(var(--d-cyan)/0.8)]"
                        >
                          <span className="d-tech grid h-6 min-w-[1.5rem] shrink-0 place-items-center rounded-full border border-d-cyan/60 px-1 text-[10.5px] text-d-cyan">
                            {String(n).padStart(2, '0')}
                          </span>
                          <span className="min-w-0">{project.title}</span>
                          <ArrowUpRight aria-hidden className="h-3.5 w-3.5 shrink-0 text-d-cyan" />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
