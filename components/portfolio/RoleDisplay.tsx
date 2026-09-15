'use client';

import * as React from 'react';

import {
  usePointerTracking,
  usePrefersReducedMotion,
  viewportPointer,
} from '@/components/three/pointer';

/**
 * The role, resolving the way a model settles on an output: every glyph churns
 * through candidates and locks left to right, a caret trailing behind it. Once
 * settled the line keeps a slow wave, and letters lift and darken as the cursor
 * passes over them.
 *
 * Two details make it safe to run on a headline:
 *
 * - Each slot renders the final character invisibly and paints the churning
 *   glyph over the top of it. A wider stand-in can never re-measure the line,
 *   so the name below it never jumps while the effect plays.
 * - The wave and the cursor response are written straight onto the nodes from
 *   one animation frame loop. Driving fourteen letters through React state at
 *   60fps would re-render the hero on every frame.
 */

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/#*<>';

const FIRST_LOCK_MS = 260;
const STAGGER_MS = 58;
const CHURN_MS = 45;

/** Radius over which the cursor pulls on a letter. */
const PULL_RADIUS = 180;

interface Slot {
  character: string;
  index: number;
}

function toWords(title: string): Array<{ word: string; slots: Slot[] }> {
  let cursor = 0;
  return title
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => ({
      word,
      slots: Array.from(word).map((character) => ({ character, index: cursor++ })),
    }));
}

export function RoleDisplay({ title, className }: { title: string; className?: string }) {
  const reduced = usePrefersReducedMotion();
  usePointerTracking();

  const words = React.useMemo(() => toWords(title), [title]);
  const characters = React.useMemo(
    () => words.flatMap((entry) => entry.slots.map((slot) => slot.character)),
    [words],
  );

  // null until the decode produces a frame. Derived rather than synchronised in
  // an effect, so flipping to reduced motion falls straight back to the final
  // text without a state write.
  const [decoded, setDecoded] = React.useState<string[] | null>(null);
  const rendered = reduced ? characters : (decoded ?? characters);
  const lineRef = React.useRef<HTMLSpanElement>(null);
  const letterRefs = React.useRef<Array<HTMLSpanElement | null>>([]);

  // The decode. Runs once per title and stops the moment every glyph is locked.
  React.useEffect(() => {
    if (reduced) return undefined;

    const started = performance.now();
    const timer = window.setInterval(() => {
      const elapsed = performance.now() - started;
      let settled = true;

      const next = characters.map((character, index) => {
        if (elapsed >= FIRST_LOCK_MS + index * STAGGER_MS) return character;
        settled = false;
        return GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      });

      setDecoded(next);
      if (settled) window.clearInterval(timer);
    }, CHURN_MS);

    return () => window.clearInterval(timer);
  }, [characters, reduced]);

  // The wave and the cursor response, written straight to the DOM.
  React.useEffect(() => {
    if (reduced) return undefined;

    const line = lineRef.current;
    if (!line) return undefined;

    let frame = 0;
    let running = false;
    let bounds: DOMRect | null = null;

    const measure = () => {
      bounds = line.getBoundingClientRect();
    };

    const loop = () => {
      const seconds = performance.now() / 1000;
      const nodes = letterRefs.current;
      const count = nodes.length;

      // `viewportPointer` is normalised to -1..1; bring it back to page pixels.
      const pointerX = ((viewportPointer.x + 1) / 2) * window.innerWidth;
      const pointerY = ((1 - viewportPointer.y) / 2) * window.innerHeight;

      for (let index = 0; index < count; index += 1) {
        const node = nodes[index];
        if (!node) continue;

        const wave = Math.sin(seconds * 1.15 + index * 0.4) * 2.2;

        let pull = 0;
        if (bounds && bounds.width > 0) {
          // Letter centres are approximated from the line box rather than
          // measured per node, which would force a layout read every frame.
          const centreX = bounds.left + (bounds.width * (index + 0.5)) / count;
          const centreY = bounds.top + bounds.height / 2;
          const distance = Math.hypot(pointerX - centreX, pointerY - centreY);
          pull = Math.max(0, 1 - distance / PULL_RADIUS) ** 2;
        }

        node.style.transform = `translate3d(0, ${(wave - pull * 13).toFixed(2)}px, 0) scale(${(1 + pull * 0.07).toFixed(3)})`;
        node.style.color = pull > 0.02 ? `color-mix(in srgb, var(--ink) ${(pull * 100).toFixed(0)}%, var(--accent))` : '';
      }

      frame = requestAnimationFrame(loop);
    };

    // The hero is one screen of a long page. Left unguarded this loop would
    // keep running for as long as the visitor read the rest of it, so it only
    // runs while the line is actually on screen.
    const start = () => {
      if (running) return;
      running = true;
      measure();
      frame = requestAnimationFrame(loop);
    };

    const stop = () => {
      if (!running) return;
      running = false;
      cancelAnimationFrame(frame);
    };

    const observer = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting) start();
      else stop();
    });
    observer.observe(line);

    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, { passive: true });

    return () => {
      observer.disconnect();
      stop();
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure);
    };
  }, [reduced]);

  return (
    <p className={className}>
      <span className="sr-only">{title}</span>
      <span ref={lineRef} aria-hidden className="inline">
        {words.map((entry, wordIndex) => (
          <React.Fragment key={`${entry.word}-${wordIndex}`}>
            {wordIndex > 0 ? ' ' : null}
            {/* Letters are inline-block so each can be transformed, which also
                lets a line break land between any two of them. Each word is its
                own nowrap box so breaks happen only at real spaces. */}
            <span className="inline-block whitespace-nowrap">
              {entry.slots.map((slot) => (
                  <span
                    key={slot.index}
                    ref={(node) => {
                      letterRefs.current[slot.index] = node;
                    }}
                    className="relative inline-block will-change-transform"
                  >
                    {/* Holds the slot at the final glyph's width. */}
                    <span className="invisible">{slot.character}</span>
                    <span className="absolute left-0 top-0 w-full text-center">
                      {rendered[slot.index] ?? slot.character}
                    </span>
                  </span>
              ))}
            </span>
          </React.Fragment>
        ))}
        {reduced ? null : (
          <span className="caret-blink ml-2 inline-block h-[0.72em] w-[0.09em] translate-y-[0.02em] bg-[var(--accent)] align-baseline" />
        )}
      </span>
    </p>
  );
}
