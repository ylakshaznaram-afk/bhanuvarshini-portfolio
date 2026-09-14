'use client';

import type { Stat } from '@/lib/types';
import { CountUp, Reveal } from './motion-primitives';

/** Hairline metric row - four numbers, no cards, no glow. */
export function StatsBand({ stats }: { stats: Stat[] }) {
  if (stats.length === 0) return null;

  return (
    <section className="py-6" aria-label="Key metrics">
      <div className="mx-auto max-w-[1600px] px-6 sm:px-10">
        <div className="rule grid grid-cols-2 gap-y-10 pt-12 md:grid-cols-4">
          {stats.map((stat, index) => (
            <Reveal
              key={stat.id}
              delay={index * 0.07}
              className="border-[var(--rule-soft)] md:border-l md:first:border-l-0 md:pl-8 md:first:pl-0"
            >
              <p className="text-[clamp(2rem,4.5vw,3.5rem)] font-semibold leading-none tracking-[-0.03em]">
                <CountUp
                  value={stat.value}
                  decimals={stat.decimals}
                  prefix={stat.prefix}
                  suffix={stat.suffix}
                />
              </p>
              <p className="mt-3 max-w-[16rem] text-[13px] leading-snug text-[var(--ink-soft)]">
                {stat.label}
              </p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
