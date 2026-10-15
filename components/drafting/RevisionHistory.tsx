'use client';

import * as React from 'react';

import type { Experience, Project } from '@/lib/types';
import { cn } from '@/lib/utils';
import { emphasize } from './emphasize';
import { sheetId } from './sheet-id';

/**
 * Experience as a drawing's revision history: each role is a revision,
 * lettered oldest first, placed on a time axis drawn to scale so tenure and
 * gaps read at a glance. Dates and titles are exactly as stored in the CMS.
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
      className="d-defer border-t border-d-ink/60"
      style={{ '--d-defer-height': '1500px' } as React.CSSProperties}
    >
      <div className="mx-auto max-w-[1440px] px-4 py-16 sm:px-8 sm:py-28 lg:px-12">
        <p className="d-label">Revision history</p>
        <h2 id="experience-heading" className="d-display mt-4 text-[clamp(2.6rem,6vw,5rem)]">
          Experience
        </h2>

        {axisRevisions.length ? (
          <div aria-hidden className="relative mt-12 h-24 select-none">
            <div className="absolute inset-x-0 top-12 border-t border-d-ink/60" />
            {years.map((year) => (
              <div
                key={year}
                className="absolute top-12 h-3 border-l border-d-ink/60"
                style={{ left: at(year * 12) }}
              >
                <span className="d-label absolute left-1 top-3">{year}</span>
              </div>
            ))}
            {axisRevisions.map((entry) => {
              const on = entry.experience.id === selected.experience.id;
              return (
                <button
                  key={entry.experience.id}
                  type="button"
                  tabIndex={-1}
                  onClick={() => setSelectedId(entry.experience.id)}
                  className={cn(
                    'absolute top-6 flex h-6 items-center overflow-hidden border px-2 text-left transition-colors',
                    on ? 'border-d-signal bg-d-signal text-d-film' : 'border-d-ink bg-d-film-2 hover:border-d-signal',
                  )}
                  style={{
                    left: at(entry.start as number),
                    width: `calc(${(((entry.end as number) - (entry.start as number) + 1) / span) * 100}% - 3px)`,
                  }}
                >
                  <span className={cn('d-label truncate !text-[10px]', on && '!text-d-film')}>
                    Rev {entry.letter} · {entry.experience.company}
                  </span>
                </button>
              );
            })}
          </div>
        ) : null}

        <div
          role="tablist"
          aria-label="Roles"
          aria-orientation="horizontal"
          className="mt-6 grid border-l border-t border-d-ink/60 sm:grid-cols-3"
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
                  'grid grid-cols-[3.25rem_1fr] items-baseline gap-x-2 border-b border-r border-d-ink/60 px-4 py-4 text-left transition-colors',
                  on ? 'bg-d-ink text-d-film' : 'hover:bg-d-film-2',
                )}
              >
                <span className={cn('d-label', on && '!text-d-film')}>Rev {entry.letter}</span>
                <span className="min-w-0">
                  <span className="block text-[18px] font-semibold leading-tight">{entry.experience.company}</span>
                  <span className={cn('mt-0.5 block text-[14px]', on ? 'text-d-film/80' : 'text-d-ink-2')}>
                    {entry.experience.role}
                  </span>
                  <span className={cn('d-tech mt-1 block text-[12px]', on ? 'text-d-film/80' : 'text-d-ink-2')}>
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
          className="grid gap-10 border-b border-d-ink/20 pb-4 pt-10 lg:grid-cols-12"
        >
          <div className="min-w-0 lg:col-span-7">
            <h3 className="text-[clamp(1.8rem,3vw,2.5rem)] font-semibold leading-tight tracking-[-0.02em]">
              {experience.role}, {experience.company}
            </h3>
            <p className="d-label mt-2 flex flex-wrap gap-x-4">
              <span>{range}</span>
              {months ? <span>{duration(months)}</span> : null}
              {experience.location ? <span>{experience.location}</span> : null}
            </p>
            {experience.summary ? (
              <p className="mt-6 max-w-[60ch] text-[18px] leading-[1.55]">{experience.summary}</p>
            ) : null}
            {experience.highlights.length ? (
              <ul className="mt-6 space-y-3">
                {experience.highlights.map((highlight) => (
                  <li key={highlight} className="grid grid-cols-[1.25rem_1fr] text-[16px] leading-relaxed">
                    <span aria-hidden className="mt-[0.62em] h-1.5 w-1.5 bg-d-ink" />
                    <span>{emphasize(highlight)}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          <div className="min-w-0 space-y-8 lg:col-span-4 lg:col-start-9">
            {experience.tech.length ? (
              <div>
                <h4 className="d-label">Stack</h4>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {experience.tech.map((tech) => (
                    <li key={tech} className="border border-d-ink/40 px-2.5 py-1 text-[14px]">
                      {tech}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {builtHere.length ? (
              <div>
                <h4 className="d-label">Sheets built here</h4>
                <ul className="mt-3">
                  {builtHere.map(({ project, n }) => (
                    <li key={project.id} className="border-b border-d-ink/15 py-2">
                      <a href={`#${sheetId(n)}`} className="d-link text-[15px]">
                        <span className="d-label mr-2">{String(n).padStart(2, '0')}</span>
                        {project.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
