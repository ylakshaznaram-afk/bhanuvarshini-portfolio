import { ImageResponse } from 'next/og';
import type { ReactElement } from 'react';

import { add, project } from '@/components/drawing/iso';
import {
  balloonScreen,
  calloutOf,
  finishAssembly,
  layerEntries,
  layerMapSpec,
  paintOrder,
  type LayerEntry,
} from '@/components/drawing/specs';
import { getSeedContent } from '@/lib/content';
import { getDefaultPortfolio } from '@/lib/db';
import { resolveLayout } from '@/lib/layout';
import type { PortfolioLayout, Project } from '@/lib/types';

/**
 * The card shown when the portfolio link is shared on LinkedIn, WhatsApp, X or
 * in a message preview. Without it the link renders as a bare blank rectangle,
 * which is the first thing a recruiter sees.
 *
 * Each design gets its own card: the classic one in its editorial palette,
 * the exploded one in the dark print of the control center that opens it, so
 * the preview and the page read as one thing. The database lookup is guarded
 * because this route is prerendered during the build, when the database is
 * not guaranteed to be reachable - an unguarded read here would fail the
 * whole deployment.
 *
 * The card is regenerated at most an hour after a change, so a layout switch
 * or a project added in the dashboard reaches it without a redeploy.
 */
export const revalidate = 3600;
export const alt = 'Bhanu Varshini — AI/ML Engineer';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

const PAPER = '#f2f1ec';
const INK = '#111a16';
const INK_SOFT = '#4a544e';
const ACCENT = '#1f4d3d';

/** Node positions for the small network motif, in percentages of the panel. */
const NODES = [
  { x: 50, y: 12, r: 15 },
  { x: 16, y: 44, r: 11 },
  { x: 84, y: 40, r: 11 },
  { x: 33, y: 82, r: 9 },
  { x: 72, y: 78, r: 9 },
];
const EDGES: Array<[number, number]> = [
  [0, 1],
  [0, 2],
  [1, 3],
  [2, 4],
  [3, 4],
  [1, 2],
];

/** Panel is square-ish, so percentage coordinates map onto a fixed pixel box. */
const PANEL = 420;

function Motif() {
  return (
    <div style={{ position: 'relative', display: 'flex', width: PANEL, height: PANEL }}>
      {EDGES.map(([from, to], index) => {
        const a = NODES[from];
        const b = NODES[to];
        const ax = (a.x / 100) * PANEL;
        const ay = (a.y / 100) * PANEL;
        const bx = (b.x / 100) * PANEL;
        const by = (b.y / 100) * PANEL;
        const length = Math.hypot(bx - ax, by - ay);
        const angle = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
        // Satori rotates around an element's centre and ignores
        // `transform-origin`, so the edge is placed by its midpoint rather than
        // its start. Anchoring at the start point sent every line off-panel.
        return (
          <div
            key={`edge-${index}`}
            style={{
              position: 'absolute',
              left: (ax + bx) / 2 - length / 2,
              top: (ay + by) / 2,
              width: length,
              height: 1,
              background: ACCENT,
              opacity: 0.35,
              transform: `rotate(${angle}deg)`,
            }}
          />
        );
      })}
      {NODES.map((node, index) => (
        <div
          key={`node-${index}`}
          style={{
            position: 'absolute',
            left: (node.x / 100) * PANEL - node.r,
            top: (node.y / 100) * PANEL - node.r,
            width: node.r * 2,
            height: node.r * 2,
            borderRadius: node.r * 2,
            background: index === 0 ? ACCENT : PAPER,
            border: `1px solid ${ACCENT}`,
          }}
        />
      ))}
    </div>
  );
}

/* ---------- the exploded design's card ---------- */

// The control center's print. These mirror the tokens in app/drafting.css and
// the hologram palette in components/drawing/palette.ts; change one and change
// the others.
const FILM = '#040810';
const LIGHT = '#eaf1fa';
const LIGHT_2 = '#96aac6';
const CYAN = '#5cd6ff';
const SIGNAL = '#ffa04f';

function mix(ink: string, ground: string, amount: number): string {
  const a = parseInt(ink.slice(1), 16);
  const b = parseInt(ground.slice(1), 16);
  const channel = (shift: number) =>
    Math.round(((a >> shift) & 255) * amount + ((b >> shift) & 255) * (1 - amount));
  return `rgb(${channel(16)},${channel(8)},${channel(0)})`;
}

function alpha(hex: string, amount: number): string {
  const value = parseInt(hex.slice(1), 16);
  return `rgba(${(value >> 16) & 255},${(value >> 8) & 255},${value & 255},${amount})`;
}

/**
 * The room behind the card: the floor grid, a glow from above and the
 * corner brackets of the control center's viewport. One SVG, because Satori
 * draws gradients and thin lines more predictably there than in CSS.
 */
function ControlRoom({ stage }: { stage: boolean }) {
  const { width, height } = size;
  const grid: ReactElement[] = [];
  for (let x = 40; x < width; x += 40) {
    grid.push(<line key={`x-${x}`} x1={x + 0.5} y1={0} x2={x + 0.5} y2={height} />);
  }
  for (let y = 40; y < height; y += 40) {
    grid.push(<line key={`y-${y}`} x1={0} y1={y + 0.5} x2={width} y2={y + 0.5} />);
  }
  const inset = 26;
  const arm = 30;
  const brackets = [
    `M${inset} ${inset + arm}V${inset}H${inset + arm}`,
    `M${width - inset - arm} ${inset}H${width - inset}V${inset + arm}`,
    `M${width - inset} ${height - inset - arm}V${height - inset}H${width - inset - arm}`,
    `M${inset + arm} ${height - inset}H${inset}V${height - inset - arm}`,
  ];

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ position: 'absolute', left: 0, top: 0 }}
    >
      <defs>
        <radialGradient id="sky">
          <stop offset="0%" stopColor={CYAN} stopOpacity={0.2} />
          <stop offset="100%" stopColor={CYAN} stopOpacity={0} />
        </radialGradient>
        <radialGradient id="stage">
          <stop offset="0%" stopColor={CYAN} stopOpacity={0.12} />
          <stop offset="100%" stopColor={CYAN} stopOpacity={0} />
        </radialGradient>
        <radialGradient id="warm">
          <stop offset="0%" stopColor={SIGNAL} stopOpacity={0.05} />
          <stop offset="100%" stopColor={SIGNAL} stopOpacity={0} />
        </radialGradient>
      </defs>
      <ellipse cx={width / 2} cy={-60} rx={820} ry={400} fill="url(#sky)" />
      {/* Behind the stack, which sits against the right-hand edge. */}
      {stage ? (
        <ellipse
          cx={width - 240}
          cy={height * 0.52}
          rx={360}
          ry={330}
          fill="url(#stage)"
        />
      ) : null}
      <ellipse cx={width} cy={height * 0.55} rx={480} ry={340} fill="url(#warm)" />
      <g stroke={CYAN} strokeOpacity={0.06} strokeWidth={1}>
        {grid}
      </g>
      <g fill="none" stroke={CYAN} strokeOpacity={0.6} strokeWidth={1.5}>
        {brackets.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
    </svg>
  );
}

/** How far below the bottom slab the pedestal sits, in drawing units. */
const PEDESTAL_DROP = 14;
/** The pedestal's two rings, as radii in drawing units. */
const RINGS = [82, 98];
/** How far the light rises above the top slab, in drawing units. */
const BEAM_RISE = 70;

/**
 * The hero's layer stack, drawn with the same projection as the site, set on
 * the control center's pedestal with its light running up the middle. Her
 * first project is the part under discussion, in amber.
 */
function LayerStack({
  entries,
  maxWidth,
  maxHeight,
}: {
  entries: LayerEntry[];
  maxWidth: number;
  maxHeight: number;
}) {
  const assembly = finishAssembly(layerMapSpec(entries));
  const { frame } = assembly;
  const byId = new Map(assembly.parts.map((part) => [part.id, part]));
  const active = Math.min(...entries.map((entry) => entry.n));
  // The slabs carry the callout numbers; the motifs on them only answer to one.
  const decks = assembly.parts
    .filter((part) => part.n !== undefined)
    .map((part) => part.pos[1] + part.explode[1] + part.size[1]);
  const floor = Math.min(...decks);
  const roof = Math.max(...decks);

  // An isometric circle is an upright ellipse: these are its half-axes per unit radius.
  const ellipseX = Math.SQRT2 * (Math.sqrt(3) / 2);
  const ellipseY = Math.SQRT2 / 2;
  const [cx, cy] = project([50, -PEDESTAL_DROP, 50]);
  // The light rises from the bottom slab, faint through the glass, bright above it.
  const [, beamFoot] = project([50, floor, 50]);
  const [, beamClear] = project([50, roof, 50]);
  const [, beamTop] = project([50, roof + BEAM_RISE, 50]);
  const clear = (beamFoot - beamClear) / (beamFoot - beamTop);
  const outer = RINGS[RINGS.length - 1];

  const minX = Math.min(frame.x, cx - outer * ellipseX - 4);
  const maxX = Math.max(frame.x + frame.width, cx + outer * ellipseX + 4);
  const minY = Math.min(frame.y, beamTop - 16);
  const maxY = Math.max(frame.y + frame.height, cy + outer * ellipseY + 4);
  // A tall stack is held by the height, a short one by the width.
  const scale = Math.min(maxHeight / (maxY - minY), maxWidth / (maxX - minX));
  const width = Math.round((maxX - minX) * scale);
  const height = Math.round((maxY - minY) * scale);
  // Line weights in pixels, whatever the drawing's scale.
  const px = (value: number) => value / scale;
  const ball = 13;

  const points = (list: Array<[number, number]>) =>
    list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

  return (
    <div style={{ position: 'relative', display: 'flex', width, height }}>
      <svg
        width={width}
        height={height}
        viewBox={`${minX.toFixed(1)} ${minY.toFixed(1)} ${(maxX - minX).toFixed(1)} ${(maxY - minY).toFixed(1)}`}
      >
        <defs>
          <radialGradient id="pedestal">
            <stop offset="0%" stopColor={CYAN} stopOpacity={0.42} />
            <stop offset="100%" stopColor={CYAN} stopOpacity={0} />
          </radialGradient>
          <radialGradient id="node">
            <stop offset="0%" stopColor={LIGHT} stopOpacity={1} />
            <stop offset="30%" stopColor={CYAN} stopOpacity={0.7} />
            <stop offset="100%" stopColor={CYAN} stopOpacity={0} />
          </radialGradient>
          <linearGradient
            id="beam"
            gradientUnits="userSpaceOnUse"
            x1={0}
            y1={beamFoot}
            x2={0}
            y2={beamTop}
          >
            <stop offset="0%" stopColor={CYAN} stopOpacity={0.2} />
            <stop
              offset={`${(clear * 100).toFixed(1)}%`}
              stopColor={CYAN}
              stopOpacity={0.45}
            />
            <stop offset="100%" stopColor={LIGHT} stopOpacity={1} />
          </linearGradient>
          <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur in="SourceGraphic" stdDeviation={px(3)} result="soft" />
            <feMerge>
              <feMergeNode in="soft" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <ellipse
          cx={cx}
          cy={cy}
          rx={outer * ellipseX}
          ry={outer * ellipseY}
          fill="url(#pedestal)"
        />
        <g fill="none" stroke={CYAN}>
          <ellipse
            cx={cx}
            cy={cy}
            rx={RINGS[0] * ellipseX}
            ry={RINGS[0] * ellipseY}
            strokeWidth={px(1.6)}
          />
          <ellipse
            cx={cx}
            cy={cy}
            rx={outer * ellipseX}
            ry={outer * ellipseY}
            strokeWidth={px(1.2)}
            strokeOpacity={0.55}
            strokeDasharray={`${px(10)} ${px(7)}`}
          />
        </g>

        <g filter="url(#glow)">
          {paintOrder(assembly.parts, 1).map((part) => {
            const [x, y, z] = add(part.pos, part.explode, 1);
            const [w, h, d] = part.size;
            const p = (vx: number, vy: number, vz: number) => project([vx, vy, vz]);
            const on = calloutOf(part) === active;
            const ink = on ? SIGNAL : CYAN;
            const shade = on
              ? { top: 0.12, front: 0.22, side: 0.32 }
              : { top: 0.07, front: 0.12, side: 0.18 };
            const line = {
              stroke: ink,
              strokeWidth: px(on ? 1.6 : 1.1),
              strokeLinejoin: 'round' as const,
            };
            return (
              <g key={part.id}>
                <polygon
                  points={points([
                    p(x, y, z + d),
                    p(x + w, y, z + d),
                    p(x + w, y + h, z + d),
                    p(x, y + h, z + d),
                  ])}
                  fill={mix(ink, FILM, shade.front)}
                  {...line}
                />
                <polygon
                  points={points([
                    p(x + w, y, z),
                    p(x + w, y, z + d),
                    p(x + w, y + h, z + d),
                    p(x + w, y + h, z),
                  ])}
                  fill={mix(ink, FILM, shade.side)}
                  {...line}
                />
                <polygon
                  points={points([
                    p(x, y + h, z),
                    p(x + w, y + h, z),
                    p(x + w, y + h, z + d),
                    p(x, y + h, z + d),
                  ])}
                  fill={mix(ink, FILM, shade.top)}
                  {...line}
                />
              </g>
            );
          })}
        </g>

        <line
          x1={0}
          y1={beamFoot}
          x2={0}
          y2={beamTop}
          stroke="url(#beam)"
          strokeOpacity={0.3}
          strokeWidth={px(9)}
        />
        <line
          x1={0}
          y1={beamFoot}
          x2={0}
          y2={beamTop}
          stroke="url(#beam)"
          strokeWidth={px(1.6)}
        />
        <circle cx={0} cy={beamTop} r={px(26)} fill="url(#node)" />

        {assembly.balloons.map((balloon) => {
          const part = byId.get(balloon.partId);
          if (!part) return null;
          const [ax, ay] = project(add(balloon.anchor, part.explode, 1));
          const [bx, by] = balloonScreen(balloon, part, 1);
          const edge = balloon.side === 'right' ? bx - px(ball) : bx + px(ball);
          const ink = balloon.n === active ? SIGNAL : CYAN;
          return (
            <g key={balloon.partId}>
              <polyline
                points={points([
                  [ax, ay],
                  [edge - (balloon.side === 'right' ? 4 : -4), by],
                  [edge, by],
                ])}
                fill="none"
                stroke={ink}
                strokeOpacity={0.75}
                strokeWidth={px(1)}
              />
              <circle cx={ax} cy={ay} r={px(2.4)} fill={ink} />
            </g>
          );
        })}
      </svg>

      {assembly.balloons.map((balloon) => {
        const part = byId.get(balloon.partId);
        if (!part) return null;
        const [bx, by] = balloonScreen(balloon, part, 1);
        const on = balloon.n === active;
        return (
          <div
            key={balloon.partId}
            style={{
              position: 'absolute',
              left: (bx - minX) * scale - ball,
              top: (by - minY) * scale - ball,
              width: ball * 2,
              height: ball * 2,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: ball,
              border: `1.5px solid ${on ? SIGNAL : CYAN}`,
              background: on ? SIGNAL : FILM,
              boxShadow: `0 0 12px ${alpha(on ? SIGNAL : CYAN, on ? 0.6 : 0.35)}`,
              color: on ? FILM : LIGHT,
              fontSize: 12,
              letterSpacing: '0.04em',
            }}
          >
            {String(balloon.n).padStart(2, '0')}
          </div>
        );
      })}
    </div>
  );
}

function ExplodedCard({
  name,
  title,
  availability,
  projects,
}: {
  name: string;
  title: string;
  availability: string;
  projects: Project[];
}) {
  // Only projects with a drawing appear in the stack, as in the hero.
  const entries = layerEntries(projects);
  const count = `${projects.length} ${projects.length === 1 ? 'system' : 'systems'}`;
  // One word per line. The card has no vertical padding, so a name edited to
  // three or more words, or one long word, is set smaller rather than pushing
  // the kicker off the top or running into the stack. Two short words keep 112.
  const words = name.split(/\s+/).filter(Boolean);
  const longest = Math.max(1, ...words.map((word) => word.length));
  const nameSize = Math.min(
    112,
    Math.floor(316 / (0.94 * Math.max(1, words.length))),
    Math.floor(620 / (0.56 * longest)),
  );
  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        background: FILM,
        color: LIGHT,
        padding: '0 76px 0 84px',
      }}
    >
      <ControlRoom stage={entries.length > 0} />
      <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 640 }}>
        {availability ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              fontSize: 17,
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              color: CYAN,
            }}
          >
            <div
              style={{
                display: 'flex',
                width: 9,
                height: 9,
                borderRadius: 9,
                background: CYAN,
                boxShadow: `0 0 10px 2px ${alpha(CYAN, 0.75)}`,
                marginRight: 16,
              }}
            />
            {availability}
          </div>
        ) : null}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            marginTop: 26,
            fontSize: nameSize,
            fontWeight: 700,
            letterSpacing: '-0.04em',
            lineHeight: 0.94,
            textShadow: `0 0 34px ${alpha(CYAN, 0.45)}`,
          }}
        >
          {words.map((part, index) => (
            <span key={`${index}-${part}`}>{part}</span>
          ))}
        </div>
        <div
          style={{
            display: 'flex',
            marginTop: 34,
            width: 460,
            height: 1,
            backgroundImage: `linear-gradient(90deg, ${alpha(CYAN, 0.9)}, ${alpha(CYAN, 0)})`,
          }}
        />
        <div
          style={{
            display: 'flex',
            marginTop: 26,
            fontSize: 24,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
          }}
        >
          {title}
        </div>
        {projects.length ? (
          <div style={{ display: 'flex', marginTop: 14, fontSize: 21, color: LIGHT_2 }}>
            {entries.length === projects.length
              ? `${count}, drawn as exploded views`
              : `${count}, one sheet each`}
          </div>
        ) : null}
        {entries.length ? (
          // The hero's caption for the same drawing, as a HUD readout.
          <div
            style={{
              display: 'flex',
              marginTop: 44,
              fontSize: 14,
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              color: LIGHT_2,
            }}
          >
            <span style={{ color: CYAN, marginRight: 14 }}>Fig. 0</span>
            Where each project sits in an LLM stack
          </div>
        ) : null}
      </div>
      {entries.length ? (
        <LayerStack entries={entries} maxWidth={400} maxHeight={578} />
      ) : null}
    </div>
  );
}

export default async function OpengraphImage() {
  let name = 'Bhanu Varshini';
  let title = 'AI/ML Engineer';
  let taglines: string[] = [];
  let availability = '';
  let layout: PortfolioLayout = 'classic';
  let projects: Project[] = [];

  try {
    const portfolio = await getDefaultPortfolio();
    if (portfolio) {
      name = portfolio.profile.name || name;
      title = portfolio.profile.title || title;
      taglines = portfolio.profile.heroTaglines?.slice(0, 3) ?? [];
      availability = portfolio.profile.availability ?? '';
      layout = resolveLayout(portfolio);
      projects = [...portfolio.projects].sort((a, b) => a.order - b.order);
    }
  } catch {
    // The database is not guaranteed during a build: use the seed profile.
    try {
      const seed = getSeedContent();
      name = seed.profile.name;
      title = seed.profile.title;
      taglines = seed.profile.heroTaglines.slice(0, 3);
      availability = seed.profile.availability;
      layout = seed.layout;
      projects = seed.projects;
    } catch {
      // Fall back to the static copy above rather than failing the build.
    }
  }

  if (layout === 'exploded') {
    return new ImageResponse(
      <ExplodedCard name={name} title={title} availability={availability} projects={projects} />,
      { ...size },
    );
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: PAPER,
          color: INK,
          padding: '72px 80px',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            maxWidth: 640,
          }}
        >
          <div
            style={{
              display: 'flex',
              fontSize: 20,
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
              color: INK_SOFT,
            }}
          >
            {title}
          </div>
          <div
            style={{
              display: 'flex',
              marginTop: 24,
              fontSize: 92,
              fontWeight: 700,
              letterSpacing: '-0.035em',
              lineHeight: 1.02,
            }}
          >
            {name}
          </div>
          {taglines.length ? (
            <div
              style={{
                display: 'flex',
                marginTop: 30,
                fontSize: 25,
                lineHeight: 1.45,
                color: INK_SOFT,
              }}
            >
              {taglines.join(' · ')}
            </div>
          ) : null}
          <div
            style={{
              display: 'flex',
              marginTop: 40,
              width: 96,
              height: 3,
              background: ACCENT,
            }}
          />
        </div>

        <Motif />
      </div>
    ),
    { ...size },
  );
}
