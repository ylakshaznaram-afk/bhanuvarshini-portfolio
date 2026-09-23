'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { ArrowDown } from 'lucide-react';

import { usePrefersReducedMotion } from '@/components/three/pointer';
import type { Profile } from '@/lib/types';
import { RoleDisplay } from './RoleDisplay';

/**
 * The name is the headline. A recruiter should be able to read who this is
 * before anything else, so it is the `h1` and the largest thing on the page;
 * the network supports it rather than competing with it.
 *
 * Everything sits in one column. Pinning the role to the top of the viewport
 * and the name to the bottom filled both ends but opened a gap down the middle,
 * which read as two separate cards rather than one hero.
 */
export function Hero({ profile }: { profile: Profile }) {
  const reduced = usePrefersReducedMotion();
  const nameParts = profile.name.split(/\s+/).filter(Boolean);
  const taglines = profile.heroTaglines.slice(0, 3);

  return (
    <section
      id="top"
      className="relative flex min-h-[100svh] flex-col overflow-hidden"
      aria-label="Introduction"
    >
      {/* A veil to seat the type without hiding the environment. Symmetric now
          that the copy is centred: the old one washed left to right, which was
          right for left-aligned text and wrong for this.
          One veil at every width. Phones used to get a far heavier one - solid
          paper at the bottom edge - which hid most of the background there and
          cut anything crossing into the next section off in a hard line. The
          radial scrim behind the name does the legibility work on its own. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgb(var(--paper-rgb)/0.6)_0%,rgb(var(--paper-rgb)/0.2)_42%,transparent_78%)]"
      />

      {/*
        Centred at every size. On phones the veil washes the lower half to near
        solid paper, so space left at the bottom reads emptier than space at the
        top, where the network still shows through; on desktop it sits level
        with the core on the right.
      */}
      <div className="relative z-10 mx-auto flex w-full max-w-[1600px] flex-1 flex-col justify-center px-6 pb-14 pt-24 sm:px-10 sm:pb-20 sm:pt-28">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          // A fixed measure, not `ch`: this wrapper sits at the body size, so a
          // ch-based cap resolved far narrower than the display type inside it.
          className="relative mx-auto max-w-[52rem] text-center"
        >
          {/*
            A local wash rather than a change to the veil above. On phones the
            veil is transparent at the top so the network reads full-bleed, and
            the client approved that; this keeps the type legible over it
            without touching the composition.
          */}
          <span
            aria-hidden
            className="pointer-events-none absolute -inset-x-8 -inset-y-12 bg-[radial-gradient(72%_64%_at_50%_50%,rgb(var(--paper-rgb)/0.72)_0%,rgb(var(--paper-rgb)/0.34)_58%,transparent_100%)]"
          />

          <div className="over-network relative">
            {profile.availability ? (
              // A bordered pill rather than loose text: on a dark field a bare
              // line of 10px mono reads as a stray caption. Built from tokens so
              // it holds up in either palette.
              // Aligned to the first line, not the block: the label wraps to
              // two lines on a phone and a centred dot floated between them.
              <span className="mx-auto inline-flex items-start gap-2.5 rounded-full border border-[var(--rule)] bg-[rgb(var(--paper-rgb)/0.55)] px-3.5 py-2 backdrop-blur-sm">
                <span className="relative mt-[3px] flex h-1.5 w-1.5 shrink-0">
                  {reduced ? null : (
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--accent)] opacity-60" />
                  )}
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
                </span>
                <span className="kicker">{profile.availability}</span>
              </span>
            ) : null}

            <RoleDisplay
              title={profile.title}
              className="display mt-4 text-[clamp(1.5rem,3.6vw,2.4rem)] !leading-[1.12] !text-[var(--accent)]"
            />

            {/* Capped well below the viewport-scaled size: at desktop widths the
                unclamped value ran to ~180px, which overwhelmed the page. */}
            <h1 className="display mt-5 whitespace-nowrap text-[clamp(1.55rem,7vw,4.1rem)]">
              {nameParts.map((part, index) => (
                <motion.span
                  key={`${part}-${index}`}
                  initial={{ opacity: 0, y: '40%' }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.95,
                    delay: 0.1 + index * 0.08,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="inline-block"
                >
                  {part}
                  {index < nameParts.length - 1 ? ' ' : ''}
                </motion.span>
              ))}
            </h1>

            {/* The specialisms read as an index. Run together under the name
                they were one long grey sentence. */}
            {taglines.length ? (
              <ul className="mt-8 space-y-2.5">
                {taglines.map((tagline, index) => (
                  <motion.li
                    key={tagline}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{
                      duration: 0.7,
                      delay: 0.55 + index * 0.1,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="flex items-center justify-center gap-3 text-[13px] text-[var(--ink-soft)] sm:text-[14.5px]"
                  >
                    <span
                      aria-hidden
                      className="h-px w-5 shrink-0 bg-[var(--accent)] opacity-60"
                    />
                    {tagline}
                  </motion.li>
                ))}
              </ul>
            ) : null}

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.9, duration: 0.6 }}
              className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-3"
            >
              {profile.location ? <span className="kicker">{profile.location}</span> : null}
              <a
                href="#agent-topology"
                className="group inline-flex items-center gap-2.5 text-[13px] text-[var(--ink-soft)]"
              >
                Scroll down
                <ArrowDown className="h-3.5 w-3.5 transition-transform duration-500 group-hover:translate-y-1" />
              </a>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
