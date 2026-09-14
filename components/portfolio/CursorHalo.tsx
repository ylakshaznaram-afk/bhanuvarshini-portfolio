'use client';

import * as React from 'react';
import { motion, useMotionValue, useSpring } from 'framer-motion';

import { usePrefersReducedMotion } from '@/components/three/pointer';

/**
 * A trailing ring that snaps open over anything interactive. Pointer-events are
 * off, and it only mounts for devices that actually have a fine pointer, so
 * touch users are unaffected.
 */
export function CursorHalo() {
  const reduced = usePrefersReducedMotion();
  const [enabled, setEnabled] = React.useState(false);
  const [active, setActive] = React.useState(false);
  const [visible, setVisible] = React.useState(false);

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 380, damping: 30, mass: 0.4 });
  const springY = useSpring(y, { stiffness: 380, damping: 30, mass: 0.4 });

  React.useEffect(() => {
    const media = window.matchMedia('(pointer: fine)');
    const sync = () => setEnabled(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  React.useEffect(() => {
    if (!enabled || reduced) return;

    const move = (event: PointerEvent) => {
      x.set(event.clientX);
      y.set(event.clientY);
      if (!visible) setVisible(true);

      const target = event.target as Element | null;
      setActive(Boolean(target?.closest('a, button, input, textarea, select, [role="button"]')));
    };
    const leave = () => setVisible(false);

    window.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerleave', leave);
    return () => {
      window.removeEventListener('pointermove', move);
      document.removeEventListener('pointerleave', leave);
    };
  }, [enabled, reduced, visible, x, y]);

  if (!enabled || reduced) return null;

  return (
    <motion.div
      aria-hidden
      style={{ x: springX, y: springY }}
      animate={{
        opacity: visible ? 1 : 0,
        scale: active ? 1.9 : 1,
      }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="pointer-events-none fixed left-0 top-0 z-[90] hidden -translate-x-1/2 -translate-y-1/2 md:block"
    >
      <span
        className={
          active
            ? 'block h-7 w-7 rounded-full border border-[var(--ink)] bg-[var(--ink)]/10 transition-colors duration-300'
            : 'block h-7 w-7 rounded-full border border-[var(--ink)]/35 transition-colors duration-300'
        }
      />
    </motion.div>
  );
}
