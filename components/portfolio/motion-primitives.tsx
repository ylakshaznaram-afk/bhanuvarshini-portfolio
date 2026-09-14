'use client';

import * as React from 'react';
import {
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useSpring,
  type Variants,
} from 'framer-motion';

import { cn } from '@/lib/utils';

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 26 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.65, ease: [0.21, 0.47, 0.32, 0.98] },
  },
};

export const stagger: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.05 } },
};

/** Scroll-triggered reveal that respects reduced-motion. */
export function Reveal({
  children,
  className,
  delay = 0,
  y = 26,
  once = true,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  once?: boolean;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduced ? false : { opacity: 0, y }}
      whileInView={reduced ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once, margin: '-80px' }}
      transition={{ duration: 0.65, delay, ease: [0.21, 0.47, 0.32, 0.98] }}
    >
      {children}
    </motion.div>
  );
}

/** Button/anchor wrapper that drifts toward the cursor while hovered. */
export function Magnetic({
  children,
  className,
  strength = 0.32,
}: {
  children: React.ReactNode;
  className?: string;
  strength?: number;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 260, damping: 20, mass: 0.4 });
  const springY = useSpring(y, { stiffness: 260, damping: 20, mass: 0.4 });

  const handleMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (reduced || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    x.set((event.clientX - (rect.left + rect.width / 2)) * strength);
    y.set((event.clientY - (rect.top + rect.height / 2)) * strength);
  };

  const reset = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={reset}
      style={{ x: springX, y: springY }}
      className={cn('inline-flex', className)}
    >
      {children}
    </motion.div>
  );
}

/** Counts up to `value` the first time it scrolls into view. */
export function CountUp({
  value,
  decimals = 0,
  prefix = '',
  suffix = '',
  duration = 1800,
  className,
}: {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  className?: string;
}) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });
  const reduced = useReducedMotion();
  const [animated, setAnimated] = React.useState(0);

  // With reduced motion the final value is rendered directly rather than
  // written into state from an effect.
  const display = reduced ? value : animated;

  React.useEffect(() => {
    if (!inView || reduced) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      // easeOutExpo keeps the last digits from crawling.
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      setAnimated(value * eased);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [duration, inView, reduced, value]);

  return (
    <span ref={ref} className={className}>
      {prefix}
      {display.toFixed(decimals)}
      {suffix}
    </span>
  );
}

/** Types through a list of phrases, then deletes and moves to the next. */
export function TypingText({
  phrases,
  className,
  typeSpeed = 55,
  deleteSpeed = 28,
  holdMs = 1700,
}: {
  phrases: string[];
  className?: string;
  typeSpeed?: number;
  deleteSpeed?: number;
  holdMs?: number;
}) {
  const reduced = useReducedMotion();
  const [index, setIndex] = React.useState(0);
  const [typed, setTyped] = React.useState('');
  const [deleting, setDeleting] = React.useState(false);

  const safePhrases = React.useMemo(
    () => (phrases.length ? phrases : ['']),
    [phrases],
  );

  // With reduced motion the first phrase renders in full, so the effect below
  // never has to seed state.
  const text = reduced ? safePhrases[0] : typed;

  React.useEffect(() => {
    if (reduced) return;
    const current = safePhrases[index % safePhrases.length];

    // Every transition happens inside a timer callback rather than during the
    // effect body, so no state is written while rendering.
    if (!deleting && typed === current) {
      const timer = window.setTimeout(() => setDeleting(true), holdMs);
      return () => window.clearTimeout(timer);
    }
    if (deleting && typed === '') {
      const timer = window.setTimeout(() => {
        setDeleting(false);
        setIndex((value) => (value + 1) % safePhrases.length);
      }, typeSpeed);
      return () => window.clearTimeout(timer);
    }

    const timer = window.setTimeout(
      () =>
        setTyped((value) =>
          deleting ? current.slice(0, value.length - 1) : current.slice(0, value.length + 1),
        ),
      deleting ? deleteSpeed : typeSpeed,
    );
    return () => window.clearTimeout(timer);
  }, [deleteSpeed, deleting, holdMs, index, reduced, safePhrases, typed, typeSpeed]);

  return (
    <span className={className} aria-live="polite">
      {text}
      <span className="ml-0.5 inline-block w-[2px] animate-caret bg-neural-cyan align-middle" style={{ height: '1em' }} />
    </span>
  );
}

/** Card that tilts in 3D and tracks a radial spotlight under the cursor. */
export function SpotlightCard({
  children,
  className,
  tilt = 6,
}: {
  children: React.ReactNode;
  className?: string;
  tilt?: number;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const rotateX = useSpring(useMotionValue(0), { stiffness: 220, damping: 22 });
  const rotateY = useSpring(useMotionValue(0), { stiffness: 220, damping: 22 });
  const [spot, setSpot] = React.useState({ x: 50, y: 50, active: false });

  const handleMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    setSpot({ x: px * 100, y: py * 100, active: true });
    if (reduced) return;
    rotateY.set((px - 0.5) * tilt * 2);
    rotateX.set((0.5 - py) * tilt * 2);
  };

  const reset = () => {
    setSpot((value) => ({ ...value, active: false }));
    rotateX.set(0);
    rotateY.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={reset}
      style={{ rotateX, rotateY, transformStyle: 'preserve-3d', perspective: 1000 }}
      className={cn('glass glow-border group relative overflow-hidden', className)}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: `radial-gradient(340px circle at ${spot.x}% ${spot.y}%, rgba(34,211,238,0.14), transparent 62%)`,
          opacity: spot.active ? 1 : 0,
        }}
      />
      <div className="relative" style={{ transform: 'translateZ(28px)' }}>
        {children}
      </div>
    </motion.div>
  );
}
