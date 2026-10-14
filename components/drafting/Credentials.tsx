'use client';

import * as React from 'react';
import { ChevronDown, ExternalLink } from 'lucide-react';

import type { Certification, Education } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * Certifications as a register, each title linking straight to the issuer's
 * verification page, with the courses behind a disclosure. Education follows
 * as title blocks.
 */
export function Credentials({
  certifications,
  education,
}: {
  certifications: Certification[];
  education: Education[];
}) {
  const [open, setOpen] = React.useState<string | null>(null);

  if (certifications.length === 0 && education.length === 0) return null;

  return (
    <section
      id="credentials"
      aria-labelledby="credentials-heading"
      className="d-defer border-t border-d-ink/60"
      style={{ '--d-defer-height': '1100px' } as React.CSSProperties}
    >
      <div className="mx-auto max-w-[1440px] px-4 py-16 sm:px-8 sm:py-28 lg:px-12">
        <p className="d-label">Register</p>
        <h2 id="credentials-heading" className="d-display mt-4 text-[clamp(2.6rem,6vw,5rem)]">
          Credentials
        </h2>

        {certifications.length ? (
          <div className="mt-12">
            <div className="d-label hidden grid-cols-12 gap-6 border-b border-d-ink/60 pb-2 md:grid">
              <span className="col-span-1">No.</span>
              <span className="col-span-5">Certification</span>
              <span className="col-span-3">Issuer</span>
              <span className="col-span-2">Issued</span>
            </div>
            <ul>
              {certifications.map((certification, index) => {
                const expanded = open === certification.id;
                const panelId = `cert-${certification.id}`;
                const count = certification.courses.length;
                return (
                  <li key={certification.id} className="border-b border-d-ink/20">
                    <div className="grid grid-cols-[2.5rem_1fr_auto] items-baseline gap-x-3 gap-y-1 py-4 md:grid-cols-12 md:gap-6">
                      <span className="d-label md:col-span-1">{String(index + 1).padStart(2, '0')}</span>
                      <div className="min-w-0 md:col-span-5">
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
                              <ExternalLink aria-hidden className="ml-1.5 inline h-3.5 w-3.5 -translate-y-px" />
                            </span>
                            <span className="sr-only"> (opens the issuer&apos;s verification page)</span>
                          </a>
                        ) : (
                          <span className="text-[18px] font-semibold leading-snug">{certification.title}</span>
                        )}
                        <p className="mt-1 text-[14px] text-d-ink-2 md:hidden">
                          {[certification.issuer, certification.issueDate].filter(Boolean).join(' · ')}
                        </p>
                      </div>
                      <span className="hidden text-[15px] md:col-span-3 md:block">{certification.issuer}</span>
                      <span className="d-tech hidden text-[13px] md:col-span-2 md:block">{certification.issueDate}</span>
                      {count ? (
                        <button
                          type="button"
                          aria-expanded={expanded}
                          aria-controls={panelId}
                          onClick={() => setOpen(expanded ? null : certification.id)}
                          className="-my-2 inline-flex min-h-11 items-center gap-1.5 justify-self-end text-[14px] text-d-ink-2 hover:text-d-signal md:col-span-1"
                        >
                          <span className="hidden sm:inline">{count} courses</span>
                          <span className="sr-only sm:hidden">{count} courses</span>
                          <ChevronDown
                            aria-hidden
                            className={cn('h-4 w-4 transition-transform', expanded && 'rotate-180')}
                          />
                        </button>
                      ) : null}
                    </div>
                    <div id={panelId} hidden={!expanded}>
                      <ol className="grid gap-x-6 pb-5 md:grid-cols-12">
                        {certification.courses.map((course, courseIndex) => (
                          <li
                            key={course}
                            className="grid grid-cols-[2.5rem_1fr] gap-x-3 py-1 text-[15px] text-d-ink-2 md:col-span-11 md:col-start-2 md:grid-cols-[3rem_1fr]"
                          >
                            <span className="d-label">{String(courseIndex + 1).padStart(2, '0')}</span>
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
          <div className="mt-16">
            <h3 className="d-label">Education</h3>
            <div className="mt-4 grid border-l border-t border-d-ink/60 md:grid-cols-2">
              {education.map((entry) => (
                <div key={entry.id} className="min-w-0 border-b border-r border-d-ink/60 p-5">
                  <p className="text-[19px] font-semibold leading-snug tracking-[-0.01em]">
                    {[entry.degree, entry.field].filter(Boolean).join(' in ')}
                  </p>
                  <p className="mt-1 text-[15px]">
                    {entry.institution}
                    {entry.location ? <span className="text-d-ink-2"> · {entry.location}</span> : null}
                  </p>
                  {entry.startYear || entry.endYear ? (
                    <p className="d-tech mt-1 text-[12px] text-d-ink-2">
                      {[entry.startYear, entry.endYear].filter(Boolean).join(' – ')}
                    </p>
                  ) : null}
                  {entry.details ? (
                    <p className="mt-3 max-w-[56ch] text-[15px] leading-relaxed text-d-ink-2">{entry.details}</p>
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
