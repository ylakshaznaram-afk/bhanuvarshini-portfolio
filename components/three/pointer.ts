'use client';

import * as React from 'react';

/**
 * Every 3D backdrop sits under `pointer-events: none` so it never swallows
 * clicks, which also means R3F's own `state.pointer` never updates. We track
 * the cursor once at the window level instead and share it across scenes.
 */
export const viewportPointer = { x: 0, y: 0 };

let listeners = 0;
let handler: ((event: PointerEvent) => void) | null = null;

function attach() {
  if (handler) return;
  handler = (event: PointerEvent) => {
    viewportPointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    viewportPointer.y = -(event.clientY / window.innerHeight) * 2 + 1;
  };
  window.addEventListener('pointermove', handler, { passive: true });
}

function detach() {
  if (!handler) return;
  window.removeEventListener('pointermove', handler);
  handler = null;
}

export function usePointerTracking() {
  React.useEffect(() => {
    listeners += 1;
    attach();
    return () => {
      listeners -= 1;
      if (listeners <= 0) {
        listeners = 0;
        detach();
      }
    };
  }, []);
}

/**
 * React Three Fiber only builds its renderer once the container reports a
 * non-zero size, which it learns from a ResizeObserver. A handful of embedded
 * and headless browsers never deliver that first observation, leaving a blank
 * 300x150 canvas, so we nudge a measurement after mount. It is a no-op
 * everywhere the observer behaves.
 */
export function useCanvasMeasureKick() {
  React.useEffect(() => {
    const kick = () => window.dispatchEvent(new Event('resize'));
    const frame = requestAnimationFrame(kick);
    const timer = window.setTimeout(kick, 350);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, []);
}

/** Shared reduced-motion subscription for the 3D scenes. */
export function usePrefersReducedMotion() {
  const [reduced, setReduced] = React.useState(false);

  React.useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  return reduced;
}

/**
 * Normalised scroll progress through the hero (0 at the top, 1 once the hero
 * has scrolled away). Shared the same way the pointer is, so a scene can dolly
 * the camera on scroll without re-rendering React on every frame.
 */
export const heroScroll = { value: 0 };

let scrollListeners = 0;
let scrollHandler: (() => void) | null = null;

function readScroll() {
  const hero = document.getElementById('top');
  const height = hero?.offsetHeight || window.innerHeight;
  heroScroll.value = Math.min(1, Math.max(0, window.scrollY / height));
}

export function useHeroScrollTracking() {
  React.useEffect(() => {
    scrollListeners += 1;
    if (!scrollHandler) {
      scrollHandler = () => {
        // Cheap enough to run inline; it only reads two layout values.
        readScroll();
      };
      window.addEventListener('scroll', scrollHandler, { passive: true });
      readScroll();
    }
    return () => {
      scrollListeners -= 1;
      if (scrollListeners <= 0 && scrollHandler) {
        window.removeEventListener('scroll', scrollHandler);
        scrollHandler = null;
        scrollListeners = 0;
      }
    };
  }, []);
}
