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
  const pointer = React.useRef<PointerState>({ x: 0, y: 0, inside: false, seq: 0 });
  const [drawn, setDrawn] = React.useState(false);
  const hovered = React.useRef<number | null>(null);

  const live = runtime.live;
  // If the canvas goes away, the poster has to come back.
  const posterVisible = !(live && drawn);

  const handleHover = React.useCallback(
    (n: number | null) => {
      hovered.current = n;
      onActiveChange(n);
    },
    [onActiveChange],
  );
  const handleFirstFrame = React.useCallback(() => setDrawn(true), []);

  const track = (event: React.PointerEvent<HTMLDivElement>, inside: boolean) => {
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
      onPointerMove={(event) => track(event, true)}
      onPointerLeave={(event) => track(event, false)}
      onClick={
        live && onSelect
          ? () => {
              if (hovered.current !== null) onSelect(hovered.current);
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
          onFirstFrame={handleFirstFrame}
        />
      ) : null}
    </div>
  );
}
