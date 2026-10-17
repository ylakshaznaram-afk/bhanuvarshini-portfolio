'use client';

import * as React from 'react';

import { capabilityRows } from '@/lib/capabilities';
import type { Experience, Project, SkillCategory } from '@/lib/types';
import { cn } from '@/lib/utils';
import { sheetId } from './sheet-id';

/**
 * Skills as a schedule - the table on a drawing set that lists every item and
 * where it is used. Each listed skill is marked against the projects and roles
 * whose own descriptions name it, so the marks are evidence rather than
 * self-ratings. It is a real table, which makes it its own accessible version:
 * headers are announced with every cell.
 */
export function CapabilitySchedule({
  categories,
  projects,
  experiences,
}: {
  categories: SkillCategory[];
  projects: Project[];
  experiences: Experience[];
}) {
  const rows = React.useMemo(
    () => capabilityRows(categories, projects, experiences),
    [categories, projects, experiences],
  );
  const [filter, setFilter] = React.useState<string>('all');
  const [hover, setHover] = React.useState<{ row: string | null; col: string | null }>({
    row: null,
    col: null,
  });

  if (categories.length === 0) return null;

  const columns = [
    ...projects.map((project, index) => ({
      id: project.id,
      kind: 'project' as const,
      short: String(index + 1).padStart(2, '0'),
      long: project.title,
      href: `#${sheetId(index + 1)}`,
    })),
    ...experiences.map((experience) => ({
      id: experience.id,
      kind: 'role' as const,
      short: '',
      long: experience.company,
      href: '#experience',
    })),
  ];

  const visible = categories.filter((category) => filter === 'all' || category.id === filter);
  const evidenced = rows.filter((row) => row.usage.projects.length + row.usage.experiences.length > 0).length;

  const pad = (value: number) => String(value).padStart(2, '0');

  return (
    <section
      id="capabilities"
      aria-labelledby="capabilities-heading"
      className="d-defer relative"
      style={{ '--d-defer-height': '2600px' } as React.CSSProperties}
    >
      {/* Where the sections hand over: a cyan horizon, as at the top of the page. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgb(var(--d-cyan)/0.4)_30%,rgb(var(--d-cyan)/0.4)_70%,transparent)]"
      />
      <div className="mx-auto max-w-[1440px] px-4 py-16 sm:px-8 sm:py-28 lg:px-12">
        <div className="flex items-start justify-between gap-12">
          <div className="min-w-0">
            <p className="d-kicker">Capability schedule</p>
            <h2 id="capabilities-heading" className="d-display d-glow mt-5 text-[clamp(2.6rem,6vw,5rem)]">
              Capabilities
            </h2>
          </div>
          {/* The control center's status readout. */}
          <p aria-hidden className="d-label hidden shrink-0 pt-1 text-right !leading-[2.1] !tracking-[0.18em] lg:block">
            Domains <span className="text-d-ink">{pad(categories.length)}</span>
            <br />
            Skills <span className="text-d-ink">{pad(rows.length)}</span>
          </p>
        </div>
        <div aria-hidden className="d-rule mt-7 w-full max-w-[24rem]" />
        <p className="mt-6 max-w-[60ch] text-[18px] leading-[1.55] text-d-ink-2">
          Every listed skill, marked against the projects and roles whose own descriptions name it.{' '}
          {evidenced} of {rows.length} are named in at least one. A blank row means no project or
          role description names that skill.
        </p>

        {/* Glass pills, the chosen domain lit cyan. One row that scrolls
            sideways on phones rather than six stacked rows; the vertical
            padding keeps the glow and the focus outline inside the scroller. */}
        <div
          role="group"
          aria-label="Filter by domain"
          className="-mx-4 mt-8 flex gap-2 overflow-x-auto px-4 py-1.5 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden"
        >
          {[{ id: 'all', name: 'All domains' }, ...categories].map((category) => {
            const on = filter === category.id;
            return (
              <button
                key={category.id}
                type="button"
                aria-pressed={on}
                onClick={() => setFilter(category.id)}
                className={cn(
                  'inline-flex h-10 shrink-0 items-center gap-2.5 whitespace-nowrap rounded-full border px-4 text-[14px] transition-[color,border-color,background-color,box-shadow] duration-200',
                  on
                    ? 'border-d-cyan/70 bg-d-cyan/10 text-d-ink shadow-[0_0_12px_-2px_rgb(var(--d-cyan)/0.55),inset_0_0_12px_rgb(var(--d-cyan)/0.12)]'
                    : 'border-d-cyan/15 bg-d-film-2/70 text-d-ink-2 hover:border-d-cyan/45 hover:text-d-ink',
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    'h-1.5 w-1.5 shrink-0 rounded-full transition-[background-color,box-shadow] duration-200',
                    on ? 'bg-d-cyan shadow-[0_0_8px_2px_rgb(var(--d-cyan)/0.7)]' : 'bg-d-cyan/30',
                  )}
                />
                {category.name}
              </button>
            );
          })}
        </div>

        <div className="mt-8 flex flex-col gap-6 xl:flex-row xl:items-start xl:gap-8">
          {/* The schedule on a glass panel that fits the table, scrolling
              inside its rounded edge on narrow screens. The panel's ground is
              solid under the table so the frozen skill column matches it top
              to bottom, set apart only by a cyan hairline; under the pointer,
              the row and column light faint cyan and their marks amber. */}
          <div className="d-panel d-ticks relative w-fit min-w-0 max-w-full">
            <div
              className="overflow-x-auto rounded-[17px] bg-d-film-2 shadow-[inset_0_1px_0_rgb(255_255_255/0.05)]"
              onMouseLeave={() => setHover({ row: null, col: null })}
            >
              <div className="w-max min-w-full pb-4 pr-3 pt-2 sm:pb-6 sm:pr-6 sm:pt-4">
                <table className="w-auto border-collapse text-left">
                  <caption className="sr-only">
                    Skills by domain, marked yes where a project or role names the skill.
                  </caption>
                  <thead>
                    <tr>
                      <th
                        scope="col"
                        className="sticky left-0 z-10 w-[11.75rem] min-w-[11.75rem] bg-d-film-2 pb-3 pl-3 pr-4 pt-4 align-bottom after:absolute after:inset-y-0 after:right-0 after:w-px after:bg-d-cyan/15 sm:w-[19.5rem] sm:min-w-[19.5rem] sm:pl-6"
                      >
                        <span className="d-label !tracking-[0.14em] !text-d-cyan">Skill</span>
                      </th>
                      {columns.map((column, index) => {
                        const colOn = hover.col === column.id;
                        return (
                          <th
                            key={column.id}
                            scope="col"
                            className={cn(
                              'w-11 min-w-[2.75rem] px-0 pb-3 pt-4 align-bottom transition-colors sm:w-12 sm:min-w-[3rem] xl:w-14 xl:min-w-[3.5rem]',
                              index === projects.length && 'border-l border-d-cyan/25',
                              colOn && 'bg-d-cyan/[0.05]',
                            )}
                          >
                            <a
                              href={column.href}
                              onMouseEnter={() => setHover({ row: null, col: column.id })}
                              className="group mx-auto flex flex-col items-center gap-2"
                            >
                              {/* Set vertically in the drawing's mono capitals, the way a schedule's column heads are. */}
                              <span
                                aria-hidden
                                className={cn(
                                  'd-label block max-h-[12rem] overflow-hidden text-ellipsis whitespace-nowrap !text-[10.5px] transition-colors [transform:rotate(180deg)] [writing-mode:vertical-rl] group-hover:!text-d-signal md:max-h-[15rem]',
                                  colOn && '!text-d-signal',
                                )}
                              >
                                {column.long}
                              </span>
                              {column.short ? (
                                <span
                                  aria-hidden
                                  className={cn(
                                    'd-label !text-d-cyan transition-colors group-hover:!text-d-signal',
                                    colOn && '!text-d-signal',
                                  )}
                                >
                                  {column.short}
                                </span>
                              ) : null}
                              <span className="sr-only">
                                {column.kind === 'project' ? `Sheet ${column.short}: ${column.long}` : column.long}
                              </span>
                            </a>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  {visible.map((category) => (
                    <tbody key={category.id}>
                      <tr>
                        <th
                          scope="colgroup"
                          colSpan={columns.length + 1}
                          className="sticky left-0 border-t border-d-cyan/25 pb-2 pl-3 pt-6 text-left sm:pl-6"
                        >
                          {/* Held at the panel's edge while the table scrolls sideways. */}
                          <span className="sticky left-3 inline-flex items-center gap-2.5 text-[17px] font-semibold tracking-[-0.01em] sm:left-6">
                            <span
                              aria-hidden
                              className="h-1.5 w-1.5 shrink-0 rotate-45 bg-d-cyan shadow-[0_0_6px_rgb(var(--d-cyan)/0.8)]"
                            />
                            {category.name}
                          </span>
                        </th>
                      </tr>
                      {rows
                        .filter((row) => row.category.id === category.id)
                        .map((row) => {
                          const key = `${category.id}:${row.skill}`;
                          const rowOn = hover.row === key;
                          return (
                            <tr key={key} className={cn('transition-colors', rowOn && 'bg-d-cyan/[0.05]')}>
                              <th
                                scope="row"
                                className={cn(
                                  'sticky left-0 z-10 border-t border-d-cyan/10 bg-d-film-2 py-2 pl-3 pr-4 text-[15px] font-normal transition-colors sm:pl-6',
                                  'after:absolute after:inset-y-0 after:right-0 after:w-px after:bg-d-cyan/15',
                                  // Opaque, so the marks scrolling under it never show through.
                                  rowOn &&
                                    'bg-[linear-gradient(rgb(var(--d-cyan)/0.08),rgb(var(--d-cyan)/0.08))] text-d-signal',
                                )}
                                onMouseEnter={() => setHover({ row: key, col: null })}
                              >
                                {row.skill}
                              </th>
                              {columns.map((column, index) => {
                                const used =
                                  column.kind === 'project'
                                    ? row.usage.projects.includes(column.id)
                                    : row.usage.experiences.includes(column.id);
                                const lit = used && (rowOn || hover.col === column.id);
                                return (
                                  <td
                                    key={column.id}
                                    onMouseEnter={() => setHover({ row: key, col: column.id })}
                                    className={cn(
                                      'border-t border-d-cyan/10 py-2 text-center transition-colors',
                                      index === projects.length && 'border-l border-d-cyan/25',
                                      hover.col === column.id && 'bg-d-cyan/[0.05]',
                                    )}
                                  >
                                    {used ? (
                                      // A lit pixel of the hologram.
                                      <span
                                        className={cn(
                                          'mx-auto block h-2.5 w-2.5 rounded-[2px] transition-[background-color,box-shadow,transform] duration-200',
                                          lit
                                            ? 'bg-d-signal shadow-[0_0_10px_2px_rgb(var(--d-signal)/0.6)] motion-safe:scale-125'
                                            : 'bg-d-cyan shadow-[0_0_8px_rgb(var(--d-cyan)/0.6),inset_0_0_2px_rgb(255_255_255/0.55)]',
                                        )}
                                      >
                                        <span className="sr-only">Yes</span>
                                      </span>
                                    ) : (
                                      <span aria-hidden className="mx-auto block h-px w-2 bg-d-cyan/30" />
                                    )}
                                  </td>
                                );
                              })}
                            </tr>
                          );
                        })}
                    </tbody>
                  ))}
                </table>
              </div>
            </div>
          </div>

          {/* The key, beside the schedule where there is room, held in view
              while the table scrolls past. Visual only: the paragraph above
              says the same, and every marked cell reads "Yes". */}
          <div
            aria-hidden
            className="d-panel hidden min-w-[18rem] max-w-[24rem] flex-1 p-6 xl:sticky xl:top-24 xl:block"
          >
            <p className="d-kicker">Key</p>
            <ul className="mt-5 space-y-3 text-[14px] text-d-ink-2">
              <li className="flex items-center gap-3">
                <span className="h-2.5 w-2.5 shrink-0 rounded-[2px] bg-d-cyan shadow-[0_0_8px_rgb(var(--d-cyan)/0.6),inset_0_0_2px_rgb(255_255_255/0.55)]" />
                Named in its description
              </li>
              <li className="flex items-center gap-3">
                <span className="flex w-2.5 shrink-0 justify-center">
                  <span className="h-px w-2 bg-d-cyan/30" />
                </span>
                Not named
              </li>
              <li className="flex items-center gap-3">
                <span className="h-2.5 w-2.5 shrink-0 rounded-[2px] bg-d-signal shadow-[0_0_10px_2px_rgb(var(--d-signal)/0.6)]" />
                Row and column under the pointer
              </li>
            </ul>
            <div className="d-rule mt-6 w-full" />
            <p className="d-label mt-6">Named in at least one</p>
            <p className="d-glow mt-2 flex items-baseline gap-2 text-[2.6rem] font-semibold leading-none tracking-[-0.04em]">
              {evidenced}
              <span className="d-tech text-[14px] font-normal tracking-normal text-d-ink-2">/ {rows.length}</span>
            </p>
            <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-d-cyan/10">
              <div
                className="h-full rounded-full bg-d-cyan shadow-[0_0_10px_rgb(var(--d-cyan)/0.7)]"
                style={{ width: `${rows.length ? (evidenced / rows.length) * 100 : 0}%` }}
              />
            </div>
            <dl className="mt-6 grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-d-cyan/10 bg-d-film/50 px-3 py-2.5">
                <dt className="d-label">Sheets</dt>
                <dd className="d-tech mt-0.5 text-[15px] text-d-ink">{pad(projects.length)}</dd>
              </div>
              <div className="rounded-xl border border-d-cyan/10 bg-d-film/50 px-3 py-2.5">
                <dt className="d-label">Roles</dt>
                <dd className="d-tech mt-0.5 text-[15px] text-d-ink">{pad(experiences.length)}</dd>
              </div>
            </dl>
          </div>
        </div>
        {/* Shown wherever the table can be wider than the page: up to lg. */}
        <p className="d-label mt-4 lg:hidden">Scroll the table sideways to see every column</p>
      </div>
    </section>
  );
}
