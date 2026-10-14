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

export function alignTo(id: string) {
  const target = document.getElementById(id);
  if (!target) return () => {};

  let ticks = 0;
  let timer = 0;
  let cancelled = false;
  const stop = () => {
    cancelled = true;
    window.clearTimeout(timer);
    window.removeEventListener('wheel', stop);
    window.removeEventListener('touchmove', stop);
    window.removeEventListener('keydown', stop);
  };

  const tick = () => {
    if (cancelled) return;
    const margin = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    const offset = target.getBoundingClientRect().top - margin;
    if (Math.abs(offset) > 2) window.scrollBy(0, offset);
    ticks += 1;
    if (ticks < SETTLE_TICKS) timer = window.setTimeout(tick, TICK_MS);
    else stop();
  };

  window.addEventListener('wheel', stop, { passive: true });
  window.addEventListener('touchmove', stop, { passive: true });
  window.addEventListener('keydown', stop);
  requestAnimationFrame(tick);
  return stop;
}

export function AnchorAlign() {
  React.useEffect(() => {
    let stop = () => {};
    const follow = (hash: string) => {
      const id = decodeURIComponent(hash.replace(/^#/, ''));
      if (!id) return;
      stop();
      stop = alignTo(id);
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
      stop();
      document.removeEventListener('click', onClick);
      window.removeEventListener('hashchange', onHashChange);
    };
  }, []);

  return null;
}
