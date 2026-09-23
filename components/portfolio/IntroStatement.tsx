'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { Download, Mail } from 'lucide-react';

import { InferenceCoreScene } from '@/components/three/Scene';
import type { Experience, Profile } from '@/lib/types';
import { InferenceOutput, buildResults } from './InferenceOutput';
import { useSceneVariant } from './theme';
import { Reveal } from './motion-primitives';

/**
 * The interactive anchor of the page: the inference core, the result it
 * returns, then the summary in a quiet editorial column. Every result is a
 * highlight already held in the CMS, so the section stays in step with the CV.
 */
export function IntroStatement({
  profile,
  username,
  experiences,
}: {
  profile: Profile;
  username: string;
  experiences: Experience[];
}) {
  const resumeHref = profile.resumeUrl || `/api/resume?u=${encodeURIComponent(username)}`;

  const sceneVariant = useSceneVariant();
  const [runs, setRuns] = React.useState(0);
  const results = React.useMemo(() => buildResults(experiences), [experiences]);

  return (
    <section id="intro" className="scroll-mt-24 pt-8 pb-24 sm:pt-12 sm:pb-32" aria-labelledby="intro-heading">
      <div className="mx-auto max-w-[1600px] px-6 sm:px-10">
        {/*
          The core sits in the flow above the heading at every size. It used to
          float over the type on desktop, which worked while the heading was set
          at 9.5rem and had room to be overlapped; against the smaller heading
          it simply landed on the words.
        */}
        <div className="relative flex flex-col items-center">
          <InferenceCoreScene
            onRun={setRuns}
            variant={sceneVariant}
            className="pointer-events-auto relative z-10 mb-2 h-[9rem] w-[9rem] md:mb-4 md:h-[clamp(11rem,18vw,15rem)] md:w-[clamp(11rem,18vw,15rem)]"
          />

          {/* The role is set at full size in the hero, with the decode
              treatment. Repeating it here one scroll later was the same two
              words twice, so this heading names the interaction instead. */}
          <h2
            id="intro-heading"
            className="display relative text-center text-[clamp(1.75rem,5vw,3.25rem)]"
          >
            {'Run an inference'.split(' ').map((word, index) => (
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
                className="inline-block"
              >
                {word}&nbsp;
              </motion.span>
            ))}
          </h2>
        </div>

        <InferenceOutput results={results} runs={runs} />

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
