import * as React from 'react';

import { cn } from '@/lib/utils';
import { add, project, type Vec3 } from './iso';
import {
  balloonScreen,
  calloutOf,
  paintOrder,
  partTop,
  type Assembly,
  type Part,
} from './specs';

/**
 * An assembly drawn as SVG.
 *
 * Rendered on the server, so every drawing is on the page from the first
 * paint, and used in place of the WebGL view wherever that is unavailable.
 * Colours come from CSS variables, so the poster follows the day and night
 * prints without re-rendering.
 */

function points(list: Array<[number, number]>): string {
  return list.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');
}

function faces(part: Part, t: number) {
  const [x, y, z] = add(part.pos, part.explode, t);
  const [w, h, d] = part.size;
  const p = (point: Vec3) => project(point);
  return {
    top: points([p([x, y + h, z]), p([x + w, y + h, z]), p([x + w, y + h, z + d]), p([x, y + h, z + d])]),
    front: points([p([x, y, z + d]), p([x + w, y, z + d]), p([x + w, y + h, z + d]), p([x, y + h, z + d])]),
    side: points([p([x + w, y, z]), p([x + w, y, z + d]), p([x + w, y + h, z + d]), p([x + w, y + h, z])]),
  };
}

export interface PosterProps {
  assembly: Assembly;
  /** Callout currently highlighted; the rest of the drawing recedes. */
  active?: number | null;
  /** Explosion, 0 assembled to 1 fully exploded. */
  t?: number;
  className?: string;
  onActiveChange?: (n: number | null) => void;
  onSelect?: (n: number) => void;
}

export function Poster({
  assembly,
  active = null,
  t = 1,
  className,
  onActiveChange,
  onSelect,
}: PosterProps) {
  const { frame, radius } = assembly;
  const ordered = React.useMemo(() => paintOrder(assembly.parts, t), [assembly, t]);
  const byId = React.useMemo(
    () => new Map(assembly.parts.map((part) => [part.id, part])),
    [assembly],
  );

  const interactive = Boolean(onActiveChange || onSelect);
  const numberOf = (target: EventTarget | null) => {
    const node = (target as Element | null)?.closest?.('[data-n]');
    const value = node?.getAttribute('data-n');
    return value ? Number(value) : null;
  };

  return (
    <svg
      viewBox={`${frame.x.toFixed(2)} ${frame.y.toFixed(2)} ${frame.width.toFixed(2)} ${frame.height.toFixed(2)}`}
      className={cn('d-svg block h-full w-full', className)}
      aria-hidden
      focusable="false"
      onPointerMove={interactive ? (event) => onActiveChange?.(numberOf(event.target)) : undefined}
      onPointerLeave={interactive ? () => onActiveChange?.(null) : undefined}
      onClick={
        onSelect
          ? (event) => {
              const n = numberOf(event.target);
              if (n !== null) onSelect(n);
            }
          : undefined
      }
    >
      {ordered.map((part) => {
        const n = calloutOf(part);
        const state = active === null ? '' : n === active ? 'is-active' : 'is-dim';
        const face = faces(part, t);
        return (
          <g key={part.id} className={state} data-n={n}>
            <polygon className="f-front" points={face.front} />
            <polygon className="f-side" points={face.side} />
            <polygon className="f-top" points={face.top} />
          </g>
        );
      })}

      {assembly.links.map((link) => {
        const from = byId.get(link.from);
        const to = byId.get(link.to);
        if (!from || !to) return null;
        const [ax, ay] = project(partTop(from, t));
        const [bx, by] = project(partTop(to, t));
        return (
          <line
            key={`${link.from}-${link.to}`}
            className="d-svg-link"
            x1={ax}
            y1={ay}
            x2={bx}
            y2={by}
          />
        );
      })}

      {assembly.balloons.map((balloon) => {
        const part = byId.get(balloon.partId);
        if (!part) return null;
        const [ax, ay] = project(add(balloon.anchor, part.explode, t));
        const [bx, by] = balloonScreen(balloon, part, t);
        const edge = balloon.side === 'right' ? bx - radius : bx + radius;
        const on = active === balloon.n;
        const label = assembly.padNumbers ? String(balloon.n).padStart(2, '0') : String(balloon.n);
        return (
          <g key={balloon.partId} className={cn('d-svg-balloon', on && 'is-active')} data-n={balloon.n}>
            <polyline points={points([[ax, ay], [edge - (balloon.side === 'right' ? 4 : -4), by], [edge, by]])} />
            <circle cx={ax} cy={ay} r={1.3} className="dot" />
            <circle cx={bx} cy={by} r={radius} />
            <text x={bx} y={by} dy="0.36em" textAnchor="middle">
              {label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
