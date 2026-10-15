import { ImageResponse } from 'next/og';

import { add, project } from '@/components/drawing/iso';
import {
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
 * Drawn in the same editorial palette as the site. The database lookup is
 * guarded because this route is prerendered during the build, when the database
 * is not guaranteed to be reachable - an unguarded read here would fail the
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

const FILM = '#f1f2ee';
const NAVY = '#132845';
const PENCIL = '#4a576e';
const SIGNAL = '#b93d0b';

function mix(ink: string, ground: string, amount: number): string {
  const a = parseInt(ink.slice(1), 16);
  const b = parseInt(ground.slice(1), 16);
  const channel = (shift: number) =>
    Math.round(((a >> shift) & 255) * amount + ((b >> shift) & 255) * (1 - amount));
  return `rgb(${channel(16)},${channel(8)},${channel(0)})`;
}

/** The hero's layer stack, drawn with the same projection as the site. */
function LayerStack({ entries }: { entries: LayerEntry[] }) {
  const assembly = finishAssembly(layerMapSpec(entries));
  const { frame } = assembly;
  const height = 540;
  const width = Math.round((height * frame.width) / frame.height);
  const points = (list: Array<[number, number]>) =>
    list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

  return (
    <svg
      width={width}
      height={height}
      viewBox={`${frame.x} ${frame.y} ${frame.width} ${frame.height}`}
    >
      {paintOrder(assembly.parts, 1).map((part) => {
        const [x, y, z] = add(part.pos, part.explode, 1);
        const [w, h, d] = part.size;
        const p = (vx: number, vy: number, vz: number) => project([vx, vy, vz]);
        return (
          <g key={part.id}>
            <polygon
              points={points([p(x, y, z + d), p(x + w, y, z + d), p(x + w, y + h, z + d), p(x, y + h, z + d)])}
              fill={mix(NAVY, FILM, 0.085)}
              stroke={NAVY}
              strokeWidth={0.6}
            />
            <polygon
              points={points([p(x + w, y, z), p(x + w, y, z + d), p(x + w, y + h, z + d), p(x + w, y + h, z)])}
              fill={mix(NAVY, FILM, 0.14)}
              stroke={NAVY}
              strokeWidth={0.6}
            />
            <polygon
              points={points([p(x, y + h, z), p(x + w, y + h, z), p(x + w, y + h, z + d), p(x, y + h, z + d)])}
              fill={mix(NAVY, FILM, 0.035)}
              stroke={NAVY}
              strokeWidth={0.6}
            />
          </g>
        );
      })}
    </svg>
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
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        background: FILM,
        backgroundImage: `linear-gradient(${mix(NAVY, FILM, 0.07)} 1px, transparent 1px), linear-gradient(90deg, ${mix(NAVY, FILM, 0.07)} 1px, transparent 1px)`,
        backgroundSize: '40px 40px',
        color: NAVY,
        padding: '56px 72px',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', maxWidth: 640 }}>
        {availability ? (
          <div style={{ display: 'flex', alignItems: 'center', fontSize: 19, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
            <div style={{ display: 'flex', width: 12, height: 12, background: SIGNAL, marginRight: 14 }} />
            {availability}
          </div>
        ) : null}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            marginTop: 28,
            fontSize: 112,
            fontWeight: 700,
            letterSpacing: '-0.045em',
            lineHeight: 0.92,
          }}
        >
          {name.split(/\s+/).map((part) => (
            <span key={part}>{part}</span>
          ))}
        </div>
        <div style={{ display: 'flex', marginTop: 30, fontSize: 28, fontWeight: 600, textTransform: 'uppercase' }}>
          {title}
        </div>
        {projects.length ? (
          <div style={{ display: 'flex', marginTop: 18, fontSize: 21, color: PENCIL }}>
            {entries.length === projects.length ? `${count}, drawn as exploded views` : `${count}, one sheet each`}
          </div>
        ) : null}
      </div>
      {entries.length ? <LayerStack entries={entries} /> : null}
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
