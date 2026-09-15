import { ImageResponse } from 'next/og';

import { getDefaultPortfolio } from '@/lib/db';

/**
 * The card shown when the portfolio link is shared on LinkedIn, WhatsApp, X or
 * in a message preview. Without it the link renders as a bare blank rectangle,
 * which is the first thing a recruiter sees.
 *
 * Drawn in the same editorial palette as the site. The database lookup is
 * guarded because this route is prerendered during the build, when the database
 * is not guaranteed to be reachable - an unguarded read here would fail the
 * whole deployment.
 */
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

export default async function OpengraphImage() {
  let name = 'Bhanu Varshini';
  let title = 'AI/ML Engineer';
  let taglines: string[] = [];

  try {
    const portfolio = await getDefaultPortfolio();
    if (portfolio) {
      name = portfolio.profile.name || name;
      title = portfolio.profile.title || title;
      taglines = portfolio.profile.heroTaglines?.slice(0, 3) ?? [];
    }
  } catch {
    // Fall back to the static copy above rather than failing the build.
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
