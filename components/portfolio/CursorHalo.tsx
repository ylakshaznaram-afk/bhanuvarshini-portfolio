'use client';

import * as React from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';

import { usePrefersReducedMotion } from '@/components/three/pointer';

/**
 * A two-part cursor: a dot that tracks exactly, and a ring that trails it.
 *
 * The split is what makes it feel weighted rather than laggy - the dot is where
 * you are, the ring is where you were a moment ago, so quick movement stretches
 * the pair apart and stillness closes it up.
 *
 * It reads what is under the pointer and changes state accordingly: a ring that
 * opens over anything clickable, and a label over elements that say what they
 * do via `data-cursor`. Pointer-events are off throughout, and it only mounts
 * for devices with a fine pointer, so touch is untouched.
 */

type Mode = 'default' | 'interactive';

const INTERACTIVE = 'a, button, input, textarea, select, [role="button"], [data-cursor]';

export function CursorHalo() {
  const reduced = usePrefersReducedMotion();
  const [enabled, setEnabled] = React.useState(false);
  const [mode, setMode] = React.useState<Mode>('default');
  const [label, setLabel] = React.useState<string | null>(null);
  const [visible, setVisible] = React.useState(false);
  const [pressed, setPressed] = React.useState(false);

  const x = useMotionValue(0);
  const y = useMotionValue(0);

  // The dot is stiff enough to read as exact; the ring is deliberately softer.
  const dotX = useSpring(x, { stiffness: 1100, damping: 48, mass: 0.22 });
  const dotY = useSpring(y, { stiffness: 1100, damping: 48, mass: 0.22 });
  const ringX = useSpring(x, { stiffness: 230, damping: 26, mass: 0.6 });
  const ringY = useSpring(y, { stiffness: 230, damping: 26, mass: 0.6 });

  React.useEffect(() => {
    const media = window.matchMedia('(pointer: fine)');
    const sync = () => setEnabled(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  React.useEffect(() => {
    if (!enabled || reduced) return undefined;

    const move = (event: PointerEvent) => {
      x.set(event.clientX);
      y.set(event.clientY);
      setVisible(true);

      const target = event.target as Element | null;
      const hit = target?.closest(INTERACTIVE) ?? null;
      setMode(hit ? 'interactive' : 'default');
      setLabel(hit?.getAttribute('data-cursor') ?? null);
    };

    const leave = () => setVisible(false);
    const down = () => setPressed(true);
    const up = () => setPressed(false);

    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerdown', down, { passive: true });
    window.addEventListener('pointerup', up, { passive: true });
    document.addEventListener('pointerleave', leave);

    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
      document.removeEventListener('pointerleave', leave);
    };
  }, [enabled, reduced, x, y]);

  if (!enabled || reduced) return null;

  const interactive = mode === 'interactive';

  return (
    <>
      {/* Trailing ring */}
      <motion.div
        aria-hidden
        style={{ x: ringX, y: ringY }}
        animate={{
          opacity: visible ? 1 : 0,
          scale: pressed ? 0.82 : interactive ? 1.85 : 1,
        }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-none fixed left-0 top-0 z-[95] hidden -translate-x-1/2 -translate-y-1/2 md:block"
      >
        <span
          className={
            interactive
              ? 'block h-8 w-8 rounded-full border border-[var(--accent)] bg-[var(--accent)]/10 shadow-[0_0_24px_-4px_var(--accent)] transition-colors duration-300'
              : 'block h-8 w-8 rounded-full border border-[var(--ink)]/30 transition-colors duration-300'
          }
        />
      </motion.div>

      {/* Exact dot */}
      <motion.div
        aria-hidden
        style={{ x: dotX, y: dotY }}
        animate={{ opacity: visible && !interactive ? 1 : 0 }}
        transition={{ duration: 0.2 }}
        className="pointer-events-none fixed left-0 top-0 z-[96] hidden -translate-x-1/2 -translate-y-1/2 md:block"
      >
        <span className="block h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
      </motion.div>

      {/* Optional label, for elements that declare one */}
      {label ? (
        <motion.div
          aria-hidden
          style={{ x: ringX, y: ringY }}
          initial={{ opacity: 0 }}
          animate={{ opacity: visible ? 1 : 0 }}
          transition={{ duration: 0.22 }}
          className="pointer-events-none fixed left-0 top-0 z-[96] hidden -translate-x-1/2 translate-y-5 md:block"
        >
          <span className="whitespace-nowrap font-mono text-[9px] uppercase tracking-[0.2em] text-[var(--accent)]">
            {label}
          </span>
        </motion.div>
      ) : null}
    </>
  );
}
