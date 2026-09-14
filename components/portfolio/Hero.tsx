'use client';

import * as React from 'react';
import { motion } from 'framer-motion';
import { ArrowDown } from 'lucide-react';

import { NeuralScene } from '@/components/three/Scene';
import type { Profile } from '@/lib/types';

/**
 * Full-bleed 3D scene with a short statement anchored bottom-left. The network
 * is the visual, so the copy stays deliberately small.
 */
export function Hero({ profile }: { profile: Profile }) {
  const statement = profile.heroTaglines.slice(0, 3);

  return (
    <section
      id="top"
      className="relative flex min-h-[100svh] flex-col justify-end overflow-hidden"
      aria-label="Introduction"
    >
      <NeuralScene nodeCount={150} radius={5.6} variant="light" scrollDolly />

      {/* Keeps the statement legible where the network drifts behind it. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,var(--paper)_2%,rgba(242,241,236,0.72)_26%,transparent_58%)]"
      />

      <div className="relative z-10 mx-auto w-full max-w-[1600px] px-6 pb-16 sm:px-10 sm:pb-20">
        <motion.h1
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-3xl text-[28px] font-medium leading-[1.15] tracking-tight sm:text-[38px]"
        >
          {statement.map((line, index) => (
            <motion.span
              key={line}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.8,
                delay: 0.15 + index * 0.09,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="block"
            >
              {line}.
            </motion.span>
          ))}
        </motion.h1>

        <motion.a
          href="#intro"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.9, duration: 0.6 }}
          className="group mt-10 inline-flex items-center gap-2.5 text-[13px] text-[var(--ink-soft)]"
        >
          Scroll down
          <ArrowDown className="h-3.5 w-3.5 transition-transform duration-500 group-hover:translate-y-1" />
        </motion.a>
      </div>
    </section>
  );
}
