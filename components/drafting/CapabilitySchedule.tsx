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

  return (
    <section
      id="capabilities"
      aria-labelledby="capabilities-heading"
      className="d-defer border-t border-d-ink/60"
      style={{ '--d-defer-height': '2600px' } as React.CSSProperties}
    >
      <div className="mx-auto max-w-[1440px] px-4 py-16 sm:px-8 sm:py-28 lg:px-12">
        <p className="d-label">Capability schedule</p>
        <h2 id="capabilities-heading" className="d-display mt-4 text-[clamp(2.6rem,6vw,5rem)]">
          Capabilities
        </h2>
        <p className="mt-6 max-w-[60ch] text-[18px] leading-[1.55] text-d-ink-2">
          Every listed skill, marked against the projects and roles whose own descriptions name it.{' '}
          {evidenced} of {rows.length} are named in at least one. A blank row is a skill that is
          listed but not tied to a particular project or role.
        </p>

        {/* One row that scrolls sideways on phones rather than six stacked rows. */}
        <div
          role="group"
          aria-label="Filter by domain"
          className="-mx-4 mt-8 flex overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:gap-y-2 sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden"
        >
          {[{ id: 'all', name: 'All domains' }, ...categories].map((category) => (
            <button
              key={category.id}
              type="button"
              aria-pressed={filter === category.id}
              onClick={() => setFilter(category.id)}
              className={cn(
                'h-10 shrink-0 whitespace-nowrap border border-d-ink/40 px-3.5 text-[14px] transition-colors [&+&]:-ml-px',
                filter === category.id ? 'border-d-ink bg-d-ink text-d-film' : 'hover:text-d-signal',
              )}
            >
              {category.name}
            </button>
          ))}
        </div>

        <div className="relative mt-8 overflow-x-auto border-t border-d-ink/60" onMouseLeave={() => setHover({ row: null, col: null })}>
          <table className="w-auto border-collapse text-left">
            <caption className="sr-only">
              Skills by domain, marked yes where a project or role names the skill.
            </caption>
            <thead>
              <tr>
                <th scope="col" className="sticky left-0 z-10 w-[11rem] min-w-[11rem] bg-d-film pb-3 pr-4 pt-4 align-bottom sm:w-[18rem] sm:min-w-[18rem]">
                  <span className="d-label">Skill</span>
                </th>
                {columns.map((column, index) => (
                  <th
                    key={column.id}
                    scope="col"
                    className={cn(
                      'w-11 min-w-[2.75rem] px-0 pb-3 pt-4 align-bottom transition-colors sm:w-12 sm:min-w-[3rem]',
                      index === projects.length && 'border-l border-d-ink/40',
                      hover.col === column.id && 'text-d-signal',
                    )}
                  >
                    <a
                      href={column.href}
                      onMouseEnter={() => setHover({ row: null, col: column.id })}
                      className="group mx-auto flex flex-col items-center gap-2"
                    >
                      {/* Set vertically, the way a schedule's column heads are. */}
                      <span
                        aria-hidden
                        className="block max-h-[11rem] overflow-hidden text-ellipsis whitespace-nowrap text-[13px] font-medium [transform:rotate(180deg)] [writing-mode:vertical-rl] group-hover:text-d-signal md:max-h-[13rem]"
                      >
                        {column.long}
                      </span>
                      {column.short ? (
                        <span aria-hidden className="d-label">
                          {column.short}
                        </span>
                      ) : null}
                      <span className="sr-only">
                        {column.kind === 'project' ? `Sheet ${column.short}: ${column.long}` : column.long}
                      </span>
                    </a>
                  </th>
                ))}
              </tr>
            </thead>
            {visible.map((category) => (
              <tbody key={category.id}>
                <tr>
                  <th
                    scope="colgroup"
                    colSpan={columns.length + 1}
                    className="sticky left-0 border-t border-d-ink/60 bg-d-film pb-2 pt-5 text-left"
                  >
                    <span className="text-[17px] font-semibold tracking-[-0.01em]">{category.name}</span>
                  </th>
                </tr>
                {rows
                  .filter((row) => row.category.id === category.id)
                  .map((row) => {
                    const key = `${category.id}:${row.skill}`;
                    const rowOn = hover.row === key;
                    return (
                      <tr key={key} className={cn('transition-colors', rowOn && 'bg-d-film-2')}>
                        <th
                          scope="row"
                          className={cn(
                            'sticky left-0 z-10 border-t border-d-ink/15 py-2 pr-4 text-[15px] font-normal',
                            rowOn ? 'bg-d-film-2 text-d-signal' : 'bg-d-film',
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
                                'border-t border-d-ink/15 py-2 text-center',
                                index === projects.length && 'border-l border-d-ink/40',
                                hover.col === column.id && 'bg-d-film-2',
                              )}
                            >
                              {used ? (
                                <span
                                  className={cn(
                                    'mx-auto block h-3 w-3 transition-colors',
                                    lit ? 'bg-d-signal' : 'bg-d-ink',
                                  )}
                                >
                                  <span className="sr-only">Yes</span>
                                </span>
                              ) : (
                                <span aria-hidden className="mx-auto block h-px w-2 bg-d-ink/25" />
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
        <p className="d-label mt-4 md:hidden">Scroll the table sideways to see every column</p>
      </div>
    </section>
  );
}
