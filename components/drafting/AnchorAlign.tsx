'use client';

import * as React from 'react';

/**
 * Keeps an in-page jump on its target while the page settles.
 *
 * Sections below the fold render only when they come into view
 * (`content-visibility: auto`), so a jump to one makes its neighbour render
 * too, and that neighbour's height changes after the scroll has happened.
 * Chrome re-runs the jump when that happens, but the second pass can drop
 * `scroll-margin-top` and leave the section under the fixed header. For about
 * a second after a jump this re-aligns the target below the header, and it
 * stops the moment the visitor scrolls themselves.
 */

const SETTLE_TICKS = 9;
const TICK_MS = 110;

// The visitor taking over. A press covers grabbing the scrollbar and
// middle-click autoscroll, neither of which sends a wheel event.
const STOP_EVENTS = ['wheel', 'touchmove', 'keydown', 'pointerdown', 'mousedown'] as const;

// The jump being held, if any. A new one, from a link or from the hero,
// replaces it, so two never pull the page in different directions.
let active: (() => void) | null = null;

export function alignTo(id: string) {
  active?.();
  const target = document.getElementById(id);
  if (!target) return () => {};

  let ticks = 0;
  let timer = 0;
  let cancelled = false;
  const margin = () => parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
  // Where the page and the target stood when this last looked.
  let lastY = 0;
  let lastTop = 0;
  const note = () => {
    lastY = window.scrollY;
    lastTop = target.getBoundingClientRect().top + lastY;
  };
  // The page moved while the target stayed put within it, and the target was
  // not left where a jump puts it (at its margin, or flush with the top when
  // the margin is dropped): the visitor scrolled, by dragging the scrollbar,
  // say. A section settling moves the target as well, and is left alone.
  const visitorScrolled = () => {
    const top = target.getBoundingClientRect().top;
    return (
      Math.abs(window.scrollY - lastY) > 2 &&
      Math.abs(top + window.scrollY - lastTop) <= 2 &&
      Math.abs(top) > 2 &&
      Math.abs(top - margin()) > 2
    );
  };

  const onScroll = () => {
    // A move too small to judge is left to add up, so a slow drag still shows.
    if (Math.abs(window.scrollY - lastY) <= 2) return;
    if (visitorScrolled()) stop();
    else note();
  };
  const stop = () => {
    cancelled = true;
    if (active === stop) active = null;
    window.clearTimeout(timer);
    for (const type of STOP_EVENTS) window.removeEventListener(type, stop);
    window.removeEventListener('scroll', onScroll);
  };

  const tick = () => {
    if (cancelled) return;
    if (visitorScrolled()) {
      stop();
      return;
    }
    const offset = target.getBoundingClientRect().top - margin();
    // Instant, so the position noted next is where the page really is.
    if (Math.abs(offset) > 2) window.scrollBy({ top: offset, behavior: 'instant' });
    note();
    ticks += 1;
    if (ticks < SETTLE_TICKS) timer = window.setTimeout(tick, TICK_MS);
    else stop();
  };

  note();
  for (const type of STOP_EVENTS) window.addEventListener(type, stop, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  active = stop;
  requestAnimationFrame(tick);
  return stop;
}

/** The id a hash names. A stray "%" is not valid escaping, so it is kept as typed. */
function idFrom(hash: string) {
  const raw = hash.replace(/^#/, '');
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export function AnchorAlign() {
  React.useEffect(() => {
    const follow = (hash: string) => {
      const id = idFrom(hash);
      if (id) alignTo(id);
    };

    // A link to the hash already in the address bar fires no hashchange, so
    // clicks are watched as well.
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.('a[href^="#"]');
      const href = link?.getAttribute('href');
      if (href && href.length > 1) window.setTimeout(() => follow(href), 0);
    };
    const onHashChange = () => follow(window.location.hash);

    document.addEventListener('click', onClick);
    window.addEventListener('hashchange', onHashChange);
    if (window.location.hash) follow(window.location.hash);

    return () => {
      active?.();
      document.removeEventListener('click', onClick);
      window.removeEventListener('hashchange', onHashChange);
    };
  }, []);

  return null;
}
