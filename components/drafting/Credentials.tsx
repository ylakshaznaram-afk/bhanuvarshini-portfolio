'use client';

import * as React from 'react';
import { ChevronDown, ExternalLink, GraduationCap } from 'lucide-react';

import type { Certification, Education } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * Certifications as a register, each title linking straight to the issuer's
 * verification page, with the courses behind a disclosure. Education follows
 * as title blocks.
 *
 * Set in the control center's look: the register is a glass panel with cyan
 * hairlines between its rows, and the open row lights amber with its courses
 * in a recessed glass well. The degrees are glass title blocks in the scene's
 * corner brackets.
 */

// One column template for the register's head and its rows, so they line up:
// number, title, issuer, date, and a fixed slot for the course toggle. Each
// row is its own grid, so every track is fixed or fractional, never sized to
// its content. The date keeps room for "Sept 6, 2026" on one line at tablet
// widths, and the toggle slot fits a two-digit "13 courses".
const COLUMNS = 'md:grid-cols-[2.5rem_minmax(0,5fr)_minmax(0,3fr)_minmax(6.75rem,2fr)_8.5rem]';
// The gutter between columns: tighter at tablet widths, where they are narrow.
const GUTTER = 'md:gap-x-4 lg:gap-x-6';

const pad = (n: number) => String(n).padStart(2, '0');

export function Credentials({
  certifications,
  education,
}: {
  certifications: Certification[];
  education: Education[];
}) {
  const [open, setOpen] = React.useState<string | null>(null);

  if (certifications.length === 0 && education.length === 0) return null;

  const courseCount = certifications.reduce((sum, certification) => sum + certification.courses.length, 0);

  return (
    <section
      id="credentials"
      aria-labelledby="credentials-heading"
      className="d-defer relative"
      style={{ '--d-defer-height': '1100px' } as React.CSSProperties}
    >
      {/* Where the sections hand over: a cyan horizon, as at the top of the page. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgb(var(--d-cyan)/0.4)_30%,rgb(var(--d-cyan)/0.4)_70%,transparent)]"
      />
      <div className="mx-auto max-w-[1440px] px-4 py-16 sm:px-8 sm:py-28 lg:px-12">
        <div className="flex items-start justify-between gap-12">
          <div className="min-w-0">
            <p className="d-kicker">Register</p>
            <h2 id="credentials-heading" className="d-display d-glow mt-5 text-[clamp(2.6rem,6vw,5rem)]">
              Credentials
            </h2>
          </div>
          {/* The control center's status readout: what the register holds. */}
          <p aria-hidden className="d-label hidden shrink-0 pt-1 text-right !leading-[2.1] !tracking-[0.18em] lg:block">
            Certificates <span className="text-d-ink">{pad(certifications.length)}</span>
            <br />
            Courses <span className="text-d-ink">{pad(courseCount)}</span>
            <br />
            Degrees <span className="text-d-ink">{pad(education.length)}</span>
          </p>
        </div>
        <div aria-hidden className="d-rule mt-7 w-full max-w-[24rem]" />

        {certifications.length ? (
          <div className="d-panel d-ticks relative mt-12">
            <div
              className={cn(
                'd-label hidden rounded-t-[17px] border-b border-d-cyan/15 bg-d-cyan/[0.03] px-6 py-3.5 !tracking-[0.14em] !text-d-cyan md:grid',
                COLUMNS,
                GUTTER,
              )}
            >
              <span>No.</span>
              <span>Certification</span>
              <span>Issuer</span>
              <span>Issued</span>
            </div>
            <ul>
              {certifications.map((certification, index) => {
                const expanded = open === certification.id;
                const panelId = `cert-${certification.id}`;
                const count = certification.courses.length;
                return (
                  <li
                    key={certification.id}
                    // The open row lights: a cyan wash and an amber bar at its
                    // edge. Its corners follow the panel's where it meets them.
                    className={cn(
                      'relative border-t border-d-cyan/10 transition-colors duration-200 first:border-t-0 last:rounded-b-[17px] max-md:first:rounded-t-[17px]',
                      expanded
                        ? 'bg-[linear-gradient(90deg,rgb(var(--d-cyan)/0.075),rgb(var(--d-cyan)/0.02))] before:absolute before:inset-y-4 before:left-0 before:w-[2px] before:rounded-full before:bg-d-signal before:shadow-[0_0_10px_1px_rgb(var(--d-signal)/0.7)]'
                        : 'hover:bg-d-cyan/[0.025]',
                    )}
                  >
                    <div
                      className={cn(
                        'grid grid-cols-[2.5rem_1fr_auto] items-start gap-x-3 gap-y-1 px-4 py-4 sm:px-6 md:items-center',
                        COLUMNS,
                        GUTTER,
                      )}
                    >
                      <span
                        className={cn(
                          'd-tech mt-px inline-flex h-6 w-8 items-center justify-center rounded-md border text-[11px] tracking-[0.04em] transition-colors md:mt-0',
                          expanded
                            ? 'border-d-signal/60 bg-d-signal/10 text-d-signal shadow-[0_0_12px_-2px_rgb(var(--d-signal)/0.6)]'
                            : 'border-d-cyan/30 bg-d-cyan/[0.06] text-d-cyan',
                        )}
                      >
                        {pad(index + 1)}
                      </span>
                      <div className="min-w-0">
                        {certification.credentialUrl ? (
                          <a
                            href={certification.credentialUrl}
                            target="_blank"
                            rel="noreferrer noopener"
                            className="d-link text-[18px] font-semibold leading-snug"
                          >
                            {/* The icon rides with the last word so it never wraps alone. */}
                            {certification.title.split(' ').slice(0, -1).join(' ')}{' '}
                            <span className="whitespace-nowrap">
                              {certification.title.split(' ').slice(-1)}
                              <ExternalLink
                                aria-hidden
                                className="ml-1.5 inline h-3.5 w-3.5 -translate-y-px text-d-cyan drop-shadow-[0_0_6px_rgb(var(--d-cyan)/0.7)]"
                              />
                            </span>
                            <span className="sr-only"> (opens the issuer&apos;s verification page)</span>
                          </a>
                        ) : (
                          <span className="text-[18px] font-semibold leading-snug">{certification.title}</span>
                        )}
                        <p className="d-tech mt-1 text-[13px] text-d-ink-2 md:hidden">
                          {[certification.issuer, certification.issueDate].filter(Boolean).join(' · ')}
                        </p>
                      </div>
                      <span className="hidden text-[15px] leading-snug md:block">{certification.issuer}</span>
                      <span className="d-tech hidden text-[13px] md:block">{certification.issueDate}</span>
                      {count ? (
                        // A glass pill, lit amber while its courses are open.
                        // The pseudo-element widens the touch target to 44px.
                        <button
                          type="button"
                          aria-expanded={expanded}
                          aria-controls={panelId}
                          onClick={() => setOpen(expanded ? null : certification.id)}
                          className={cn(
                            'd-tech relative -mt-1.5 inline-flex min-h-9 items-center gap-1.5 justify-self-end rounded-full border px-2.5 text-[11px] uppercase tracking-[0.1em] transition-[color,border-color,background-color,box-shadow] before:absolute before:-inset-1 sm:px-3 md:mt-0',
                            expanded
                              ? 'border-d-signal/60 bg-d-signal/[0.08] text-d-signal shadow-[0_0_18px_-6px_rgb(var(--d-signal)/0.8)]'
                              : 'border-d-cyan/25 bg-d-film-2/60 text-d-ink-2 hover:border-d-cyan/60 hover:text-d-ink',
                          )}
                        >
                          <span className="hidden sm:inline">{count} courses</span>
                          <span className="sr-only sm:hidden">{count} courses</span>
                          <ChevronDown
                            aria-hidden
                            className={cn('h-3.5 w-3.5 transition-transform', expanded && 'rotate-180')}
                          />
                        </button>
                      ) : null}
                    </div>
                    <div id={panelId} hidden={!expanded}>
                      {/* The courses sit in a recessed well, lined up under the titles:
                          the row's padding, the number column and the gutter. */}
                      <ol className="mx-4 mb-4 grid gap-x-8 rounded-[12px] border border-d-cyan/15 bg-d-film/55 px-4 py-3 shadow-[inset_0_2px_14px_rgb(0_0_0/0.35)] sm:mx-6 md:ml-[5rem] lg:ml-[5.5rem] lg:grid-cols-2">
                        {certification.courses.map((course, courseIndex) => (
                          <li
                            key={course}
                            className="grid grid-cols-[2rem_1fr] items-baseline gap-x-2 py-1.5 text-[15px] leading-snug text-d-ink"
                          >
                            <span className="d-label !text-d-cyan">{pad(courseIndex + 1)}</span>
                            {course}
                          </li>
                        ))}
                      </ol>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}

        {education.length ? (
          <div className="mt-16 sm:mt-20">
            <div className="flex items-center gap-5">
              <h3 className="d-kicker shrink-0">Education</h3>
              <div aria-hidden className="d-rule flex-1" />
            </div>
            <div className="mt-6 grid gap-4 sm:gap-5 md:grid-cols-2">
              {education.map((entry, index) => (
                // A title block in glass: the scene's brackets at its corners
                // and a cyan glow in the top corner, under the text (`isolate`
                // keeps it over the glass).
                <div key={entry.id} className="d-panel d-ticks relative isolate min-w-0 p-5 sm:p-7">
                  <div
                    aria-hidden
                    className="pointer-events-none absolute right-0 top-0 -z-10 h-44 w-44 rounded-tr-[18px] bg-[radial-gradient(circle_at_100%_0%,rgb(var(--d-cyan)/0.12),transparent_70%)]"
                  />
                  <div aria-hidden className="flex items-center justify-between gap-4">
                    <span className="grid h-10 w-10 place-items-center rounded-[10px] border border-d-cyan/30 bg-d-cyan/[0.07] text-d-cyan shadow-[0_0_20px_-6px_rgb(var(--d-cyan)/0.8)]">
                      <GraduationCap className="h-5 w-5" />
                    </span>
                    <span className="d-label !tracking-[0.18em]">Degree {pad(index + 1)}</span>
                  </div>
                  <p className="d-glow mt-5 text-[clamp(1.2rem,1.9vw,1.5rem)] font-semibold leading-snug tracking-[-0.015em]">
                    {[entry.degree, entry.field].filter(Boolean).join(' in ')}
                  </p>
                  <p className="mt-1.5 text-[15px]">
                    {entry.institution}
                    {entry.location ? <span className="text-d-ink-2"> · {entry.location}</span> : null}
                  </p>
                  {entry.startYear || entry.endYear ? (
                    <p className="d-tech mt-3 inline-flex rounded-full border border-d-signal/40 bg-d-signal/[0.06] px-3 py-1 text-[12px] tracking-[0.06em] text-d-signal">
                      {[entry.startYear, entry.endYear].filter(Boolean).join(' – ')}
                    </p>
                  ) : null}
                  {entry.details ? (
                    <p className="mt-5 max-w-[56ch] border-t border-d-cyan/15 pt-4 text-[15px] leading-relaxed text-d-ink-2">
                      {entry.details}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
