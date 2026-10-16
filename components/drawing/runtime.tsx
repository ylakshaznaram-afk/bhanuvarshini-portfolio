'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';

import { usePrefersReducedMotion } from '@/components/three/pointer';
import { usePortfolioTheme } from '@/components/portfolio/theme';
import type { Print } from './palette';

/**
 * Decides whether the drawings get a WebGL canvas, and loads it.
 *
 * Every drawing is server-rendered as SVG first, so the page is complete
 * before any 3D code arrives. The canvas - one for the whole page, drawing
 * every view through scissored viewports - is fetched only once the browser is
 * idle after load, and never on a device that asks to save data or reports
 * very little memory. If it fails to start, the SVG drawings simply stay.
 */

interface RuntimeState {
  /** The canvas is mounted, has produced its renderer, and has its context. */
  live: boolean;
  print: Print;
  reduced: boolean;
  /** Font family name the balloons are lettered in. */
  techFamily: string;
}

const RuntimeContext = React.createContext<RuntimeState>({
  live: false,
  print: 'whiteprint',
  reduced: false,
  techFamily: 'monospace',
});

export function useDrawingRuntime(): RuntimeState {
  return React.useContext(RuntimeContext);
}

/**
 * A request for one more frame. The canvas only draws when something changes,
 * so the DOM side calls this when the pointer moves over a drawing.
 */
export const drawingBridge: { invalidate: () => void } = { invalidate: () => {} };

const DrawingCanvas = dynamic(() => import('./DrawingCanvas'), { ssr: false });

class CanvasBoundary extends React.Component<
  { children: React.ReactNode; onFail: () => void },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    this.props.onFail();
    if (process.env.NODE_ENV !== 'production') {
      console.warn('[drawing] WebGL canvas failed to start; keeping the SVG drawings', error);
    }
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function deviceCanDraw(): boolean {
  if (typeof window === 'undefined' || !('WebGLRenderingContext' in window)) return false;
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  if (nav.connection?.saveData) return false;
  if (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 2) return false;
  return true;
}

function maxPixelRatio(): number {
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  return Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2);
}

export function DrawingRuntime({
  children,
  techFamily,
  after,
}: {
  children: React.ReactNode;
  techFamily: string;
  /**
   * The id of a section with its own 3D scene at the top of the page. The
   * canvas waits until less than 15% of that section is in view, where its
   * scene pauses, so the two never draw at once; until then the posters stand
   * in. A jump to a section leaves a sliver of it under the header, so "out
   * of view" cannot mean entirely gone.
   */
  after?: string;
}) {
  const theme = usePortfolioTheme();
  const reduced = usePrefersReducedMotion();
  const [mount, setMount] = React.useState<{ dpr: number } | null>(null);
  const [live, setLive] = React.useState(false);

  React.useEffect(() => {
    if (!deviceCanDraw()) return undefined;

    let idle = 0;
    let timer = 0;
    // Safari has no requestIdleCallback; a short timeout stands in for it.
    const hasIdle = typeof (window as Partial<Window>).requestIdleCallback === 'function';
    const start = () => {
      const run = () => setMount({ dpr: maxPixelRatio() });
      if (hasIdle) {
        idle = window.requestIdleCallback(run, { timeout: 1500 });
      } else {
        timer = window.setTimeout(run, 300);
      }
    };

    // Start once the page has loaded and, when another scene opens the page,
    // once it has been scrolled past.
    let loaded = document.readyState === 'complete';
    let clear = !after;
    let started = false;
    const maybeStart = () => {
      if (started || !loaded || !clear) return;
      started = true;
      start();
    };
    const onLoad = () => {
      loaded = true;
      maybeStart();
    };
    const scene = after ? document.getElementById(after) : null;
    const observer = scene
      ? new IntersectionObserver(
          (entries) => {
            if (entries.some((entry) => entry.intersectionRatio < 0.15)) {
              clear = true;
              observer?.disconnect();
              maybeStart();
            }
          },
          { threshold: [0, 0.15] },
        )
      : null;
    if (scene) observer?.observe(scene);
    else clear = true;
    if (!loaded) window.addEventListener('load', onLoad, { once: true });
    maybeStart();

    return () => {
      observer?.disconnect();
      window.removeEventListener('load', onLoad);
      if (idle && hasIdle) window.cancelIdleCallback(idle);
      window.clearTimeout(timer);
    };
  }, [after]);

  const value = React.useMemo<RuntimeState>(
    () => ({
      live,
      print: theme === 'nebula' ? 'cyanotype' : 'whiteprint',
      reduced,
      techFamily,
    }),
    [live, reduced, techFamily, theme],
  );

  const handleReady = React.useCallback(() => setLive(true), []);
  const handleLost = React.useCallback(() => setLive(false), []);
  const handleFail = React.useCallback(() => {
    setLive(false);
    setMount(null);
  }, []);

  return (
    <RuntimeContext.Provider value={value}>
      {children}
      {mount ? (
        <CanvasBoundary onFail={handleFail}>
          <DrawingCanvas maxDpr={mount.dpr} onReady={handleReady} onLost={handleLost} />
        </CanvasBoundary>
      ) : null}
    </RuntimeContext.Provider>
  );
}
