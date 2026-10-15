/**
 * Isometric projection shared by the SVG drawings and the WebGL ones.
 *
 * World axes: x runs to the right and toward the viewer, z to the left and
 * toward the viewer, y up. A point's screen position (y down, in drawing units)
 * is the classic isometric mapping below. An orthographic camera looking down
 * the (1, 1, 1) diagonal produces exactly the same picture scaled by
 * `CAMERA_SCALE`, which is what lets the SVG poster and the 3D view sit on top
 * of each other without a visible jump when one replaces the other.
 */

export type Vec3 = [number, number, number];

const COS30 = Math.sqrt(3) / 2;
const SIN30 = 0.5;

/** Ratio between camera-space units and `project()` units: sqrt(2/3). */
export const CAMERA_SCALE = Math.sqrt(2 / 3);

export function project([x, y, z]: Vec3): [number, number] {
  return [(x - z) * COS30, (x + z) * SIN30 - y];
}

export interface Frame {
  /** Left edge, in projected units. */
  x: number;
  /** Top edge, in projected units (y grows downward). */
  y: number;
  width: number;
  height: number;
}

/** The smallest frame holding every point, plus a margin on each side. */
export function frameFor(points: Vec3[], pad: number): Frame {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const point of points) {
    const [sx, sy] = project(point);
    if (sx < minX) minX = sx;
    if (sx > maxX) maxX = sx;
    if (sy < minY) minY = sy;
    if (sy > maxY) maxY = sy;
  }
  return { x: minX - pad, y: minY - pad, width: maxX - minX + pad * 2, height: maxY - minY + pad * 2 };
}

/** The eight corners of a box given by its minimum corner and size. */
export function corners([x, y, z]: Vec3, [w, h, d]: Vec3): Vec3[] {
  return [
    [x, y, z],
    [x + w, y, z],
    [x, y + h, z],
    [x + w, y + h, z],
    [x, y, z + d],
    [x + w, y, z + d],
    [x, y + h, z + d],
    [x + w, y + h, z + d],
  ];
}

export function add(a: Vec3, b: Vec3, scale = 1): Vec3 {
  return [a[0] + b[0] * scale, a[1] + b[1] * scale, a[2] + b[2] * scale];
}

/** Mixes two #rrggbb colours; `amount` is the share of the first. */
export function mixHex(a: string, b: string, amount: number): string {
  const ca = parseInt(a.slice(1), 16);
  const cb = parseInt(b.slice(1), 16);
  const channel = (shift: number) => {
    const va = (ca >> shift) & 255;
    const vb = (cb >> shift) & 255;
    return Math.round(va * amount + vb * (1 - amount));
  };
  const value = (channel(16) << 16) | (channel(8) << 8) | channel(0);
  return `#${value.toString(16).padStart(6, '0')}`;
}
