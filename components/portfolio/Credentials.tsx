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
 *
 * The certificate name is itself the link to the issuer's verification page, so
 * a recruiter can confirm a credential in one click. The chevron is a separate
 * control that reveals the course list - keeping the link inside the expanded
 * panel made verifying a two-step guess.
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
              const panelId = `certification-${certification.id}`;
              const courseCount = certification.courses.length;

              // Tie the link icon to the final word. Left to wrap on its own it
              // dropped onto a line by itself on narrow phones.
              const words = certification.title.split(' ');
              const lastWord = words[words.length - 1];
              const leadingWords = words.slice(0, -1).join(' ');

              return (
                <div key={certification.id} className="row">
                  <div className="grid grid-cols-12 items-baseline gap-3 py-5 sm:gap-6">
                    <span className="col-span-1 text-[13px] tabular-nums text-[var(--ink-faint)]">
                      {String(index + 1).padStart(2, '0')}
                    </span>

                    <span className="col-span-9 sm:col-span-5">
                      {certification.credentialUrl ? (
                        <a
                          href={certification.credentialUrl}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="group/link text-[15px] font-medium underline decoration-[var(--rule)] decoration-1 underline-offset-[5px] transition-colors duration-300 hover:decoration-[var(--accent)] sm:text-[17px]"
                        >
                          {leadingWords ? `${leadingWords} ` : ''}
                          <span className="whitespace-nowrap">
                            {lastWord}
                            <ExternalLink
                              aria-hidden
                              className="ml-1.5 inline-block h-3 w-3 -translate-y-px text-[var(--ink-faint)] transition-colors duration-300 group-hover/link:text-[var(--accent)]"
                            />
                          </span>
                          <span className="sr-only"> (opens the verified certificate)</span>
                        </a>
                      ) : (
                        <span className="text-[15px] font-medium sm:text-[17px]">
                          {certification.title}
                        </span>
                      )}{' '}
                      {courseCount ? (
                        // Its own line on phones: sharing one with the title
                        // left the count broken across two lines ("5" / "courses")
                        // and stranded the link icon.
                        <span className="mt-1 block whitespace-nowrap text-[13px] text-[var(--ink-faint)] sm:mt-0 sm:inline sm:text-[14px]">
                          {courseCount} course{courseCount === 1 ? '' : 's'}
                        </span>
                      ) : null}
                    </span>

                    <span className="hidden text-[13px] text-[var(--ink-soft)] sm:col-span-3 sm:block">
                      {certification.issuer}
                    </span>
                    <span className="hidden whitespace-nowrap text-[13px] text-[var(--ink-soft)] sm:col-span-2 sm:block">
                      {certification.issueDate}
                    </span>

                    {courseCount ? (
                      <button
                        type="button"
                        onClick={() => setOpenId(open ? null : certification.id)}
                        aria-expanded={open}
                        aria-controls={panelId}
                        aria-label={`${open ? 'Hide' : 'Show'} the ${courseCount} courses in ${certification.title}`}
                        // Negative margin keeps the icon optically aligned with
                        // the row while giving the tap target a comfortable size.
                        className="col-span-2 -m-3 justify-self-end p-3 sm:col-span-1"
                      >
                        <ChevronDown
                          aria-hidden
                          className={cn(
                            'h-4 w-4 text-[var(--ink-faint)] transition-transform duration-500',
                            open && 'rotate-180',
                          )}
                        />
                      </button>
                    ) : (
                      <span className="col-span-2 sm:col-span-1" />
                    )}
                  </div>

                  <AnimatePresence initial={false}>
                    {open ? (
                      <motion.div
                        id={panelId}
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
                          <div className="sm:col-span-3 sm:col-start-9">
                            {/* The issuer and date columns are hidden on phones,
                                so surface them here rather than losing them. */}
                            <p className="text-[13px] text-[var(--ink-faint)] sm:hidden">
                              {[certification.issuer, certification.issueDate]
                                .filter(Boolean)
                                .join(' · ')}
                            </p>
                            {certification.credentialUrl ? (
                              <a
                                href={certification.credentialUrl}
                                target="_blank"
                                rel="noreferrer noopener"
                                className="link-wipe mt-3 inline-flex items-center gap-1.5 text-[13px] sm:mt-0"
                              >
                                Verify credential
                                <ExternalLink aria-hidden className="h-3 w-3" />
                              </a>
                            ) : null}
                          </div>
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
