'use client';

import * as React from 'react';

import type { Experience, Project } from '@/lib/types';
import { cn } from '@/lib/utils';
import { CaseStudy } from './CaseStudy';
import { sheetId } from './sheet-id';

/** The experience a project was built in, when its "where" names a company. */
function experienceFor(project: Project, experiences: Experience[]): Experience | undefined {
  const context = project.context?.trim().toLowerCase();
  if (!context) return undefined;
  return experiences.find((experience) => experience.company.trim().toLowerCase() === context);
}

/**
 * The case studies, one sheet per project, with an index that stays in reach
 * while they are read and marks the sheet in view.
 */
export function Work({ projects, experiences }: { projects: Project[]; experiences: Experience[] }) {
  const [current, setCurrent] = React.useState(1);

  React.useEffect(() => {
    const sheets = projects
      .map((_, index) => document.getElementById(sheetId(index + 1)))
      .filter((node): node is HTMLElement => Boolean(node));
    if (!sheets.length) return undefined;

    // A band across the middle of the screen: the sheet crossing it is current.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const n = Number(entry.target.getAttribute('data-sheet'));
            if (n) setCurrent(n);
          }
        }
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    sheets.forEach((sheet) => observer.observe(sheet));
    return () => observer.disconnect();
  }, [projects]);

  if (projects.length === 0) return null;
  const total = projects.length;

  return (
    <section id="work" aria-labelledby="work-heading">
      <div className="mx-auto max-w-[1440px] px-4 pb-8 pt-16 sm:px-8 sm:pb-10 sm:pt-28 lg:px-12">
        <p className="d-label">
          Sheets 01–{String(total).padStart(2, '0')}
        </p>
        <h2
          id="work-heading"
          className="d-display mt-4 text-[clamp(2.6rem,6vw,5rem)]"
        >
          Selected work
        </h2>
        <p className="mt-6 max-w-[58ch] text-[18px] leading-[1.55] text-d-ink-2">
          Each sheet takes one system apart: what its parts are, how data moves through them,
          the stack it was built on, and the results reported for it. Drawings are schematics of
          each system type, not internal architecture, and their legends name a tool only where
          the project does.
        </p>
      </div>

      <nav
        aria-label="Sheets"
        className="sticky top-16 z-40 border-y border-d-ink/60 bg-d-film"
      >
        <ol className="mx-auto flex max-w-[1440px] snap-x gap-0 overflow-x-auto px-4 [scrollbar-width:none] sm:px-8 lg:px-12 [&::-webkit-scrollbar]:hidden">
          {projects.map((project, index) => {
            const n = index + 1;
            const on = n === current;
            return (
              <li key={project.id} className="shrink-0 snap-start">
                <a
                  href={`#${sheetId(n)}`}
                  aria-current={on ? 'location' : undefined}
                  className={cn(
                    'flex h-12 items-center gap-2 border-r border-d-ink/20 px-3 text-[14px] transition-colors first:border-l sm:px-4',
                    on ? 'bg-d-ink text-d-film' : 'hover:text-d-signal',
                  )}
                >
                  <span className={cn('d-label', on && '!text-d-film')}>{String(n).padStart(2, '0')}</span>
                  <span className="max-w-[16rem] truncate font-medium">{project.title}</span>
                </a>
              </li>
            );
          })}
        </ol>
      </nav>

      {projects.map((project, index) => (
        <CaseStudy
          key={project.id}
          project={project}
          n={index + 1}
          total={total}
          experience={experienceFor(project, experiences)}
        />
      ))}
    </section>
  );
}
