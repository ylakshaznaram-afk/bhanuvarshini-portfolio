'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { ArrowDown } from 'lucide-react';

import { NeuralScene } from '@/components/three/Scene';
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
 * The name is the headline. A recruiter should be able to read who this is
 * before anything else, so it is the `h1` and the largest thing on the page;
 * the network supports it rather than competing with it.
 */
export function Hero({ profile }: { profile: Profile }) {
  const narrow = useIsNarrow();
  const nameParts = profile.name.split(/\s+/).filter(Boolean);
  const taglines = profile.heroTaglines.slice(0, 3);

  return (
    <section
      id="top"
      className="relative flex min-h-[100svh] flex-col justify-end overflow-hidden"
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

      <div className="relative z-10 mx-auto w-full max-w-[1600px] px-6 pb-14 sm:px-10 sm:pb-20">
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6 }}
          className="kicker mb-5"
        >
          {profile.title}
        </motion.p>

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

        {taglines.length ? (
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.42, ease: [0.22, 1, 0.36, 1] }}
            className="mt-7 max-w-2xl text-[15px] leading-relaxed text-[var(--ink-soft)] sm:text-[19px]"
          >
            {taglines.join(' · ')}
          </motion.p>
        ) : null}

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
    </section>
  );
}
