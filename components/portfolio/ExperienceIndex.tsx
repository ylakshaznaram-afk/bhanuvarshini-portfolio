'use client';

import * as React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';

import type { Experience } from '@/lib/types';
import { cn, formatDateRange } from '@/lib/utils';
import { Reveal } from './motion-primitives';

/**
 * An indexed register of roles. Each row opens in place to reveal the
 * achievements and stack, so the page stays quiet until asked.
 */
export function ExperienceIndex({ experiences }: { experiences: Experience[] }) {
  const [openId, setOpenId] = React.useState<string | null>(experiences[0]?.id ?? null);

  if (experiences.length === 0) return null;

  return (
    <section
      id="experience"
      className="scroll-mt-24 py-20 sm:py-28"
      aria-labelledby="experience-heading"
    >
      <div className="mx-auto max-w-[1600px] px-6 sm:px-10">
        <Reveal>
          <p className="kicker">Where I have built</p>
          <h2
            id="experience-heading"
            className="mt-3 text-[clamp(1.6rem,3.4vw,2.6rem)] font-medium tracking-tight"
          >
            Experience
          </h2>
        </Reveal>

        <div className="mt-10">
          {experiences.map((experience, index) => {
            const open = openId === experience.id;
            return (
              <div key={experience.id} className="row">
                <button
                  type="button"
                  onClick={() => setOpenId(open ? null : experience.id)}
                  aria-expanded={open}
                  className="grid w-full grid-cols-12 items-baseline gap-3 py-5 text-left sm:gap-6"
                >
                  <span className="col-span-1 text-[13px] tabular-nums text-[var(--ink-faint)]">
                    {String(index + 1).padStart(2, '0')}
                  </span>

                  <span className="col-span-10 sm:col-span-5">
                    <span className="text-[15px] font-medium sm:text-[17px]">
                      {experience.company}
                    </span>{' '}
                    <span className="text-[14px] text-[var(--ink-faint)]">{experience.role}</span>
                    {experience.current ? (
                      <span className="ml-2 inline-block rounded-full bg-[var(--highlight)] px-2 py-0.5 align-middle text-[10px] font-medium uppercase tracking-wider">
                        Now
                      </span>
                    ) : null}
                  </span>

                  <span className="col-span-5 hidden text-[13px] text-[var(--ink-soft)] sm:block sm:col-span-3">
                    {formatDateRange(
                      experience.startDate,
                      experience.endDate,
                      experience.current,
                    )}
                  </span>

                  <span className="hidden text-[13px] text-[var(--ink-soft)] sm:block sm:col-span-2">
                    {experience.location}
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
                      <div className="grid gap-8 pb-9 sm:grid-cols-12 sm:gap-6">
                        <div className="sm:col-span-1" />
                        <div className="sm:col-span-6">
                          {experience.summary ? (
                            <p className="max-w-[54ch] text-[15px] leading-relaxed">
                              {experience.summary}
                            </p>
                          ) : null}
                          <ul className="mt-5 space-y-2.5">
                            {experience.highlights.map((highlight) => (
                              <li
                                key={highlight}
                                className="flex gap-3 text-[13.5px] leading-relaxed text-[var(--ink-soft)]"
                              >
                                <span
                                  aria-hidden
                                  className="mt-[0.6em] h-px w-3 shrink-0 bg-[var(--ink-faint)]"
                                />
                                <span>{highlight}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div className="sm:col-span-4 sm:col-start-9">
                          <p className="kicker">Stack</p>
                          <p className="mt-2.5 text-[13.5px] leading-relaxed text-[var(--ink-soft)]">
                            {experience.tech.join(', ')}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
