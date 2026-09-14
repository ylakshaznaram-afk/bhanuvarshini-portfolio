'use client';

import * as React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, ExternalLink } from 'lucide-react';

import type { Certification, Education } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Reveal } from './motion-primitives';

/**
 * Certifications as an expandable register, with education alongside. Both are
 * reference material, so they share one quiet section rather than two.
 */
export function Credentials({
  certifications,
  education,
}: {
  certifications: Certification[];
  education: Education[];
}) {
  const [openId, setOpenId] = React.useState<string | null>(null);

  if (certifications.length === 0 && education.length === 0) return null;

  return (
    <section
      id="credentials"
      className="scroll-mt-24 py-20 sm:py-28"
      aria-labelledby="credentials-heading"
    >
      <div className="mx-auto max-w-[1600px] px-6 sm:px-10">
        <Reveal>
          <p className="kicker">Verified</p>
          <h2
            id="credentials-heading"
            className="mt-3 text-[clamp(1.6rem,3.4vw,2.6rem)] font-medium tracking-tight"
          >
            Credentials
          </h2>
        </Reveal>

        {certifications.length ? (
          <div className="mt-10">
            {certifications.map((certification, index) => {
              const open = openId === certification.id;
              return (
                <div key={certification.id} className="row">
                  <button
                    type="button"
                    onClick={() => setOpenId(open ? null : certification.id)}
                    aria-expanded={open}
                    className="grid w-full grid-cols-12 items-baseline gap-3 py-5 text-left sm:gap-6"
                  >
                    <span className="col-span-1 text-[13px] tabular-nums text-[var(--ink-faint)]">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className="col-span-10 sm:col-span-5">
                      <span className="text-[15px] font-medium sm:text-[17px]">
                        {certification.title}
                      </span>{' '}
                      <span className="text-[14px] text-[var(--ink-faint)]">
                        {certification.courses.length} courses
                      </span>
                    </span>
                    <span className="hidden text-[13px] text-[var(--ink-soft)] sm:block sm:col-span-3">
                      {certification.issuer}
                    </span>
                    <span className="hidden whitespace-nowrap text-[13px] text-[var(--ink-soft)] sm:block sm:col-span-2">
                      {certification.issueDate}
                    </span>
                    <span className="col-span-1 justify-self-end">
                      <ChevronDown
                        className={cn(
                          'h-4 w-4 text-[var(--ink-faint)] transition-transform duration-500',
                          open && 'rotate-180',
                        )}
                      />
                    </span>
                  </button>

                  <AnimatePresence initial={false}>
                    {open ? (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="grid gap-6 pb-9 sm:grid-cols-12">
                          <div className="sm:col-span-1" />
                          <ol className="space-y-2.5 sm:col-span-7">
                            {certification.courses.map((course, courseIndex) => (
                              <li
                                key={course}
                                className="flex gap-3 text-[13.5px] leading-relaxed text-[var(--ink-soft)]"
                              >
                                <span className="tabular-nums text-[var(--ink-faint)]">
                                  {String(courseIndex + 1).padStart(2, '0')}
                                </span>
                                <span>{course}</span>
                              </li>
                            ))}
                          </ol>
                          {certification.credentialUrl ? (
                            <div className="sm:col-span-3 sm:col-start-9">
                              <a
                                href={certification.credentialUrl}
                                target="_blank"
                                rel="noreferrer noopener"
                                className="link-wipe inline-flex items-center gap-1.5 text-[13px]"
                              >
                                Verify credential <ExternalLink className="h-3 w-3" />
                              </a>
                            </div>
                          ) : null}
                        </div>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        ) : null}

        {education.length ? (
          <div className="mt-20">
            <p className="kicker">Education</p>
            <div className="mt-6 grid gap-x-10 gap-y-8 sm:grid-cols-2">
              {education.map((entry, index) => (
                <Reveal key={entry.id} delay={index * 0.06}>
                  <div className="rule pt-5">
                    <h3 className="text-[17px] font-medium tracking-tight">
                      {[entry.degree, entry.field].filter(Boolean).join(' in ')}
                    </h3>
                    <p className="mt-1.5 text-[14px] text-[var(--ink-soft)]">
                      {entry.institution}
                      {entry.location ? ` — ${entry.location}` : ''}
                    </p>
                    {entry.details ? (
                      <p className="mt-3 max-w-[48ch] text-[13.5px] leading-relaxed text-[var(--ink-soft)]">
                        {entry.details}
                      </p>
                    ) : null}
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
