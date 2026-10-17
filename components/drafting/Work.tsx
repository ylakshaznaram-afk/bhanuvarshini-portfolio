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
    <section id="work" aria-labelledby="work-heading" className="relative">
      {/* Where the sections hand over: a cyan horizon, as at the top of the page. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgb(var(--d-cyan)/0.4)_30%,rgb(var(--d-cyan)/0.4)_70%,transparent)]"
      />
      <div className="mx-auto max-w-[1440px] px-4 pb-8 pt-16 sm:px-8 sm:pb-12 sm:pt-28 lg:px-12">
        <div className="flex items-start justify-between gap-12">
          <div className="min-w-0">
            <p className="d-kicker">
              Sheets 01–{String(total).padStart(2, '0')}
            </p>
            <h2
              id="work-heading"
              className="d-display d-glow mt-5 text-[clamp(2.6rem,6vw,5rem)]"
            >
              Selected work
            </h2>
          </div>
          {/* The control center's status readout, carried down onto the page. */}
          <p aria-hidden className="d-label hidden shrink-0 pt-1 text-right !leading-[2.1] !tracking-[0.18em] lg:block">
            Systems <span className="text-d-ink">{String(total).padStart(2, '0')}</span>
            <br />
            View <span className="text-d-ink">Exploded</span>
          </p>
        </div>
        <div aria-hidden className="d-rule mt-7 w-full max-w-[24rem]" />
        <p className="mt-6 max-w-[58ch] text-[18px] leading-[1.55] text-d-ink-2">
          Each sheet takes one system apart: what its parts are, how data moves through them,
          the stack it was built on, and the results reported for it. Drawings are schematics of
          each system type, not internal architecture, and their legends name a tool only where
          the project does.
        </p>
      </div>

      {/* The index rides under the header as a row of glass pills; the sheet
          in view lights cyan. Opaque rather than blurred: it is full width. */}
      <nav
        aria-label="Sheets"
        className="sticky top-16 z-40 border-y border-d-cyan/10 bg-d-film/95 shadow-[0_18px_32px_-24px_rgb(0_0_0/0.9)]"
      >
        <ol className="mx-auto flex max-w-[1440px] snap-x scroll-px-4 gap-2 overflow-x-auto px-4 py-2.5 [scrollbar-width:none] sm:scroll-px-8 sm:px-8 lg:scroll-px-12 lg:px-12 [&::-webkit-scrollbar]:hidden">
          {projects.map((project, index) => {
            const n = index + 1;
            const on = n === current;
            return (
              <li key={project.id} className="shrink-0 snap-start">
                <a
                  href={`#${sheetId(n)}`}
                  aria-current={on ? 'location' : undefined}
                  className={cn(
                    'flex h-9 items-center gap-2.5 rounded-full border px-3.5 text-[13.5px] transition-[color,border-color,background-color,box-shadow] duration-200',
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
                  <span className={cn('d-label', on && '!text-d-cyan')}>{String(n).padStart(2, '0')}</span>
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
