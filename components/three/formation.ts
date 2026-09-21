'use client';

import * as React from 'react';

import type { VisualKind } from '@/lib/project-visual';

/**
 * Which shape the page background is currently holding.
 *
 * Shared the same way the pointer and the hero scroll are: one module-level
 * value that sections write and the background reads every frame. A context
 * would re-render the whole tree on each change, and the background is the only
 * consumer.
 */
export type Formation =
  | 'manifold'
  | 'graph'
  | 'cloud'
  | 'rings'
  | 'helix'
  | 'funnel'
  | 'pipeline';

export const activeFormation = { value: 'manifold' as Formation };

export function setFormation(next: Formation) {
  activeFormation.value = next;
}

/** Each project diagram has a matching shape for the field behind it. */
export const FORMATION_BY_KIND: Record<VisualKind, Formation> = {
  agentic: 'graph',
  retrieval: 'cloud',
  inference: 'rings',
  training: 'helix',
  evaluation: 'funnel',
  mlops: 'pipeline',
};

/**
 * The shape each section settles on. Projects are the exception: that section
 * follows whichever project is in view, so it is resolved at scroll time.
 */
const FORMATION_BY_SECTION: Record<string, Formation> = {
  top: 'manifold',
  intro: 'rings',
  work: 'graph',
  experience: 'pipeline',
  skills: 'cloud',
  credentials: 'helix',
  contact: 'manifold',
};

/**
 * Follows the section filling the middle of the viewport and reports its shape.
 *
 * Measured against the viewport centre rather than with IntersectionObserver
 * thresholds: sections here are taller than the screen, so "is it intersecting"
 * is true for several at once and gives no single answer.
 */
export function useFormationTracking(enabled = true) {
  React.useEffect(() => {
    if (!enabled) return undefined;

    let frame = 0;
    let queued = false;

    const sync = () => {
      queued = false;
      const middle = window.innerHeight / 2;
      const sections = document.querySelectorAll<HTMLElement>('section[id]');

      let current: Formation | null = null;
      for (const section of sections) {
        const rect = section.getBoundingClientRect();
        if (rect.top <= middle && rect.bottom >= middle) {
          if (section.id === 'work') {
            // The projects rail reports its own active card.
            current = activeFormation.value;
          } else {
            current = FORMATION_BY_SECTION[section.id] ?? 'manifold';
          }
          break;
        }
      }

      if (current) activeFormation.value = current;
    };

    const onScroll = () => {
      if (queued) return;
      queued = true;
      frame = requestAnimationFrame(sync);
    };

    sync();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [enabled]);
}
