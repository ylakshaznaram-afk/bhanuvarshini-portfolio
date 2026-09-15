'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { ArrowDown } from 'lucide-react';

import { NeuralScene } from '@/components/three/Scene';
import { usePrefersReducedMotion } from '@/components/three/pointer';
import type { Profile } from '@/lib/types';

/** Narrow screens get a smaller, contained network so the copy stays dominant. */
function useIsNarrow() {
  const [narrow, setNarrow] = React.useState(false);
  React.useEffect(() => {
    const media = window.matchMedia('(max-width: 767px)');
    const sync = () => setNarrow(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);
  return narrow;
}

/**
 * The role in display type, each letter drifting on its own slow cycle so the
 * line breathes rather than sits. The text is exposed once to assistive
 * technology and the per-letter spans are hidden, so it is read as one phrase.
 */
function FloatingRole({ title, reduced }: { title: string; reduced: boolean }) {
  // Grouped by word, with a running letter index for the stagger. Letters are
  // inline-block so they can be animated individually, which also lets the
  // browser break a line between any two of them - "ENGINEER" split across
  // lines. Each word is a nowrap box, so breaks only happen at real spaces.
  const words = React.useMemo(() => {
    let cursor = 0;
    return title
      .split(/\s+/)
      .filter(Boolean)
      .map((word) => ({
        word,
        letters: Array.from(word).map((character) => ({
          character,
          index: cursor++,
        })),
      }));
  }, [title]);

  return (
    <p className="display mt-4 text-[clamp(1.75rem,5vw,3.4rem)] leading-[0.92]">
      <span className="sr-only">{title}</span>
      <span aria-hidden>
        {words.map(({ word, letters }, wordIndex) => (
          <React.Fragment key={`${word}-${wordIndex}`}>
            {wordIndex > 0 ? ' ' : null}
            <span className="inline-block whitespace-nowrap">
              {letters.map(({ character, index }) =>
                reduced ? (
                  <span key={index}>{character}</span>
                ) : (
                  <motion.span
                    key={index}
                    className="inline-block"
                    animate={{ y: [0, -5, 0] }}
                    transition={{
                      duration: 3.6,
                      repeat: Infinity,
                      ease: 'easeInOut',
                      delay: index * 0.085,
                    }}
                  >
                    {character}
                  </motion.span>
                ),
              )}
            </span>
          </React.Fragment>
        ))}
      </span>
    </p>
  );
}

/**
 * The name is the headline. A recruiter should be able to read who this is
 * before anything else, so it is the `h1` and the largest thing on the page;
 * the network supports it rather than competing with it.
 *
 * The hero fills the full height from both ends: the role and availability sit
 * under the bar, the name sits on the baseline. Anchoring everything to the
 * bottom left the upper two thirds of the screen empty on every device.
 */
export function Hero({ profile }: { profile: Profile }) {
  const narrow = useIsNarrow();
  const reduced = usePrefersReducedMotion();
  const nameParts = profile.name.split(/\s+/).filter(Boolean);
  const taglines = profile.heroTaglines.slice(0, 3);

  return (
    <section
      id="top"
      className="relative flex min-h-[100svh] flex-col overflow-hidden"
      aria-label="Introduction"
    >
      {/*
        Full-bleed on phones, as it was originally. Legibility comes from
        drawing the network much fainter there rather than moving it out of the
        way. On desktop it sits to the right of the copy.
      */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 md:left-auto md:right-0 md:w-[66%]"
      >
        <NeuralScene
          nodeCount={narrow ? 70 : 150}
          radius={narrow ? 5 : 5.6}
          intensity={narrow ? 0.3 : 1}
          variant="light"
          scrollDolly
        />
      </div>

      {/* A light veil, enough to seat the type without hiding the network. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,var(--paper)_4%,rgba(242,241,236,0.74)_34%,rgba(242,241,236,0.34)_64%,transparent_100%)] md:bg-[linear-gradient(95deg,var(--paper)_6%,rgba(242,241,236,0.94)_30%,rgba(242,241,236,0.45)_52%,transparent_76%)]"
      />

      <div className="relative z-10 mx-auto flex w-full max-w-[1600px] flex-1 flex-col justify-between px-6 pb-14 pt-24 sm:px-10 sm:pb-20 sm:pt-28">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
          // A fixed measure, not `ch`: this wrapper sits at the body size, so a
          // ch-based cap resolved far narrower than the display type inside it.
          className="relative max-w-[34rem]"
        >
          {/*
            A local wash rather than a change to the veil above. On phones the
            veil is transparent at the top so the network reads full-bleed, and
            the client approved that; this keeps the type legible over it
            without touching the composition.
          */}
          <span
            aria-hidden
            className="pointer-events-none absolute -inset-x-8 -inset-y-10 bg-[radial-gradient(65%_65%_at_25%_50%,var(--paper)_0%,rgba(242,241,236,0.78)_45%,transparent_100%)]"
          />

          <div className="relative">
            {profile.availability ? (
              // Aligned to the first line, not the block: the label wraps to
              // two lines on a phone and a centred dot floated between them.
              <span className="flex items-start gap-2.5">
                <span className="relative mt-[5px] flex h-1.5 w-1.5 shrink-0">
                  {reduced ? null : (
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--accent)] opacity-60" />
                  )}
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
                </span>
                <span className="kicker">{profile.availability}</span>
              </span>
            ) : null}

            <FloatingRole title={profile.title} reduced={reduced} />

            {/* The specialisms read as an index here. Run together under the
                name they were one grey sentence, and left the upper half of
                the screen empty on every size. */}
            {taglines.length ? (
              <ul className="mt-7 space-y-2.5">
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
                    className="flex items-center gap-3 text-[13px] text-[var(--ink-soft)] sm:text-[14.5px]"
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
          </div>
        </motion.div>

        <div>
          {profile.location ? (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="kicker mb-5"
            >
              {profile.location}
            </motion.p>
          ) : null}

          {/* Capped well below the viewport-scaled size: at desktop widths the
              unclamped value ran to ~180px, which overwhelmed the page. */}
          <h1 className="display text-[clamp(2.5rem,10vw,4.75rem)]">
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
                className="block"
              >
                {part}
              </motion.span>
            ))}
          </h1>

          <motion.a
            href="#intro"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.9, duration: 0.6 }}
            className="group mt-9 inline-flex items-center gap-2.5 text-[13px] text-[var(--ink-soft)]"
          >
            Scroll down
            <ArrowDown className="h-3.5 w-3.5 transition-transform duration-500 group-hover:translate-y-1" />
          </motion.a>
        </div>
      </div>
    </section>
  );
}
