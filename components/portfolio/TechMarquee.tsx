'use client';

import * as React from 'react';

import type { SkillCategory } from '@/lib/types';
import { usePrefersReducedMotion } from '@/components/three/pointer';

/**
 * An endless band of the stack, drawn straight from the CMS skill categories.
 * Two identical tracks scroll side by side so the loop has no seam; hovering
 * slows it to a crawl so a name can actually be read.
 */
export function TechMarquee({ categories }: { categories: SkillCategory[] }) {
  const reduced = usePrefersReducedMotion();

  const items = React.useMemo(() => {
    const names = categories.flatMap((category) =>
      category.skills.slice(0, 5).map((skill) => skill.name),
    );
    return Array.from(new Set(names));
  }, [categories]);

  if (items.length < 4) return null;

  const track = (
    <ul className="flex shrink-0 items-center gap-10 pr-10" aria-hidden>
      {items.map((name) => (
        <li key={name} className="flex items-center gap-10 whitespace-nowrap">
          <span className="text-[clamp(1rem,1.9vw,1.5rem)] tracking-tight">{name}</span>
          <span className="h-1 w-1 rounded-full bg-[var(--ink-faint)]" />
        </li>
      ))}
    </ul>
  );

  return (
    <section className="rule overflow-hidden py-7" aria-label="Technology stack">
      <div
        className="marquee-track flex w-max"
        style={{
          animation: reduced ? undefined : 'marquee 42s linear infinite',
        }}
      >
        {track}
        {track}
      </div>
      <p className="sr-only">{items.join(', ')}</p>
    </section>
  );
}
