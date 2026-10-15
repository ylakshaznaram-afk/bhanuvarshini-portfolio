'use client';

import * as React from 'react';
import dynamic from 'next/dynamic';

import { cn } from '@/lib/utils';
import type { ExplodeMode, PointerState } from './AssemblyView';
import { Poster } from './Poster';
import { drawingBridge, useDrawingRuntime } from './runtime';
import type { Assembly } from './specs';

const AssemblyView = dynamic(() => import('./AssemblyView'), { ssr: false });

/**
 * If the view's code fails to load (a dropped request, or a deploy that has
 * replaced the chunk), the poster simply stays. Whenever the view goes, for
 * that or because the canvas lost its context, the poster waits for the next
 * view's first frame before it fades again.
 */
class ViewBoundary extends React.Component<
  { children: React.ReactNode; onGone: () => void },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    this.props.onGone();
    if (process.env.NODE_ENV !== 'production') {
      console.warn('[drawing] WebGL view failed to load; keeping the SVG drawing', error);
    }
  }

  componentWillUnmount() {
    this.props.onGone();
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * A place on the page where a drawing appears.
 *
 * It always holds the SVG poster, rendered on the server. Once the shared
 * canvas is running, a WebGL view takes over the same rectangle and the poster
 * fades out after the first frame lands, so the swap cannot flash empty.
 *
 * The drawing is a pointer convenience. Its accessible equivalent is the
 * legend each section renders beside it, which drives the same `active`
 * state, so keyboard and screen reader users get every callout.
 */
export function DrawingSlot({
  assembly,
  active,
  onActiveChange,
  onSelect,
  mode = 'scroll',
  lift = false,
  label,
  className,
  style,
}: {
  assembly: Assembly;
  active: number | null;
  onActiveChange: (n: number | null) => void;
  onSelect?: (n: number) => void;
  mode?: ExplodeMode;
  lift?: boolean;
  /** What the drawing shows, for assistive technology. */
  label: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const runtime = useDrawingRuntime();
  const slotRef = React.useRef<HTMLDivElement>(null);
  const pointer = React.useRef<PointerState>({ x: 0, y: 0, inside: false, seq: 0, clicks: 0, touch: false });
  const [drawn, setDrawn] = React.useState(false);
  const [near, setNear] = React.useState(false);

  // Each view's scene is built the first time its slot comes within a screen
  // of the viewport, so the canvas's start-up work is spread across the
  // scroll instead of paid for every drawing at once. Once built it stays.
  React.useEffect(() => {
    const node = slotRef.current;
    if (!node || near) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setNear(true);
      },
      { rootMargin: '100% 0px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [near]);

  const live = runtime.live && near;
  // If the canvas goes away, the poster has to come back.
  const posterVisible = !(live && drawn);

  const handleHover = React.useCallback(
    (n: number | null) => onActiveChange(n),
    [onActiveChange],
  );
  const handleFirstFrame = React.useCallback(() => setDrawn(true), []);
  const handleViewGone = React.useCallback(() => setDrawn(false), []);
  const handlePick = React.useCallback((n: number) => onSelect?.(n), [onSelect]);

  const track = (event: React.PointerEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>, inside: boolean) => {
    if (!live) return;
    const rect = event.currentTarget.getBoundingClientRect();
    pointer.current.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.current.y = -(((event.clientY - rect.top) / rect.height) * 2 - 1);
    pointer.current.inside = inside;
    pointer.current.seq += 1;
    drawingBridge.invalidate();
  };

  return (
    <div
      ref={slotRef}
      role="img"
      aria-label={label}
      className={cn('relative w-full select-none', onSelect && active !== null && 'cursor-pointer', className)}
      style={{ aspectRatio: `${assembly.frame.width} / ${assembly.frame.height}`, ...style }}
      onPointerDown={(event) => {
        pointer.current.touch = event.pointerType !== 'mouse';
      }}
      onPointerMove={(event) => track(event, true)}
      onPointerLeave={(event) => track(event, false)}
      onClick={
        live && onSelect
          ? (event) => {
              // Resolved by the scene after it hit-tests this position, which
              // also covers taps that never sent a pointer move.
              pointer.current.clicks += 1;
              track(event, true);
            }
          : undefined
      }
    >
      <Poster
        assembly={assembly}
        active={active}
        className={cn(
          'absolute inset-0 transition-opacity duration-300',
          posterVisible ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
        onActiveChange={posterVisible ? onActiveChange : undefined}
        onSelect={posterVisible ? onSelect : undefined}
      />
      {live ? (
        <ViewBoundary onGone={handleViewGone}>
          <AssemblyView
            assembly={assembly}
            active={active}
            print={runtime.print}
            reduced={runtime.reduced}
            techFamily={runtime.techFamily}
            mode={mode}
            lift={lift}
            slotRef={slotRef}
            pointer={pointer}
            onHover={handleHover}
            onPick={onSelect ? handlePick : undefined}
            onFirstFrame={handleFirstFrame}
          />
        </ViewBoundary>
      ) : null}
    </div>
  );
}
