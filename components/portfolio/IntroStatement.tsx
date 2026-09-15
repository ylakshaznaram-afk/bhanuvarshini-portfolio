'use client';

import * as React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Download, Mail } from 'lucide-react';

import { InferenceCoreScene } from '@/components/three/Scene';
import type { Profile } from '@/lib/types';
import { Reveal } from './motion-primitives';

/**
 * The typographic anchor of the page: the role set in oversized display caps,
 * then the summary in a quiet editorial column. Both come from the CMS.
 */
export function IntroStatement({
  profile,
  username,
}: {
  profile: Profile;
  username: string;
}) {
  const resumeHref = profile.resumeUrl || `/api/resume?u=${encodeURIComponent(username)}`;

  // "AI/ML Engineer" sets as two stacked lines; a longer title wraps naturally.
  const words = profile.title.split(/\s+/).filter(Boolean);
  const [runs, setRuns] = React.useState(0);

  return (
    <section id="intro" className="scroll-mt-24 py-24 sm:py-32" aria-labelledby="intro-heading">
      <div className="mx-auto max-w-[1600px] px-6 sm:px-10">
        {/*
          On phones the core sits in the flow above the heading: overlapping it
          there buried the words under the orbiting tokens. From `md` up there
          is room for it to float over the type the way a mascot would.
        */}
        <div className="relative">
          <InferenceCoreScene
            onRun={setRuns}
            className="pointer-events-auto relative z-10 mx-auto mb-2 h-[9rem] w-[9rem] md:absolute md:left-1/2 md:top-[-5rem] md:mb-0 md:h-[clamp(13rem,24vw,20rem)] md:w-[clamp(13rem,24vw,20rem)] md:-translate-x-1/2"
          />

          <h2
            id="intro-heading"
            className="display relative text-center text-[clamp(2.75rem,11vw,9.5rem)]"
          >
            {words.map((word, index) => (
              <motion.span
                key={`${word}-${index}`}
                initial={{ opacity: 0, y: '38%' }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-80px' }}
                transition={{
                  duration: 0.95,
                  delay: index * 0.07,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="block"
              >
                {word}
              </motion.span>
            ))}
          </h2>
        </div>

        <p className="mt-6 text-center text-[13px] text-[var(--ink-faint)]">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={runs}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25 }}
              className="inline-block"
            >
              {runs === 0
                ? '(Click the core to run an inference)'
                : `${runs.toLocaleString()} ${runs === 1 ? 'inference' : 'inferences'} run`}
            </motion.span>
          </AnimatePresence>
        </p>

        <div className="mt-20 grid gap-12 md:grid-cols-12">
          <Reveal className="md:col-span-7 lg:col-span-6">
            <p className="text-[19px] leading-[1.45] tracking-tight sm:text-[22px]">
              {profile.summary}
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3">
              <a href={resumeHref} download className="btn-ink">
                <Download className="h-4 w-4" />
                Download CV
              </a>
              <a href="#contact" className="btn-outline">
                <Mail className="h-4 w-4" />
                Get in touch
              </a>
            </div>
          </Reveal>

          <Reveal delay={0.12} className="md:col-span-4 md:col-start-9">
            <dl className="space-y-6">
              {profile.location ? (
                <div>
                  <dt className="kicker">Based in</dt>
                  <dd className="mt-2 text-[15px]">{profile.location}</dd>
                </div>
              ) : null}
              {profile.availability ? (
                <div>
                  <dt className="kicker">Availability</dt>
                  <dd className="mt-2 text-[15px]">{profile.availability}</dd>
                </div>
              ) : null}
              {profile.email ? (
                <div>
                  <dt className="kicker">Email</dt>
                  <dd className="mt-2 text-[15px]">
                    <a href={`mailto:${profile.email}`} className="link-wipe">
                      {profile.email}
                    </a>
                  </dd>
                </div>
              ) : null}
              {profile.linkedin ? (
                <div>
                  <dt className="kicker">LinkedIn</dt>
                  <dd className="mt-2 text-[15px]">
                    <a
                      href={profile.linkedin}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="link-wipe"
                    >
                      {profile.linkedin.replace(/^https?:\/\/(www\.)?/, '')}
                    </a>
                  </dd>
                </div>
              ) : null}
            </dl>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
