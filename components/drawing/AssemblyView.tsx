'use client';

import * as React from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { Edges, Line, View } from '@react-three/drei';

import { CAMERA_SCALE, add, mixHex, type Vec3 } from './iso';
import { FACE_INK, FACE_SIGNAL, PRINTS, type Print } from './palette';
import {
  balloonScreen,
  calloutOf,
  partTop,
  unproject,
  type Assembly,
  type Part,
} from './specs';

/**
 * One drawing, rendered in WebGL through the page's shared canvas.
 *
 * The orthographic camera looks down the same isometric diagonal the SVG
 * poster is projected along, and is framed on the same rectangle, so this view
 * replaces the poster without the picture moving. What it adds is depth:
 * the drawing explodes as its section scrolls into view, tilts a few degrees
 * toward the pointer, and lifts the part under discussion.
 */

export interface PointerState {
  /** Normalised device coordinates within the drawing, -1..1. */
  x: number;
  y: number;
  inside: boolean;
  /** Bumped by the slot on every pointer change; the scene hit-tests when it moves. */
  seq: number;
  /**
   * Bumped on every click. A tap fires its click before the scene has drawn a
   * frame for it, so the slot cannot know what was tapped; the scene resolves
   * the click after its own hit-test instead.
   */
  clicks: number;
  /**
   * The last press came from a finger or pen. Nothing is left hovering once
   * it lifts, so the scene lets go of the pointer after resolving its click.
   */
  touch: boolean;
}

/** scroll: explodes as the drawing enters view. intro: parts drop in once. */
export type ExplodeMode = 'scroll' | 'static' | 'intro';

export interface AssemblyViewProps {
  assembly: Assembly;
  active: number | null;
  print: Print;
  reduced: boolean;
  techFamily: string;
  mode: ExplodeMode;
  /** Lift the highlighted part off the drawing. */
  lift?: boolean;
  slotRef: React.RefObject<HTMLDivElement | null>;
  pointer: React.RefObject<PointerState>;
  onHover: (n: number | null) => void;
  /** A click or tap landed on a numbered part. */
  onPick?: (n: number) => void;
  onFirstFrame: () => void;
}

const VERTEX = /* glsl */ `
  varying vec3 vNormal;
  void main() {
    vNormal = normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Colours arrive as sRGB and are mixed in sRGB, the way CSS color-mix() does
// for the SVG version, then written straight out. No lighting: each face takes
// a fixed share of ink by orientation, like a technical illustration.
const FRAGMENT = /* glsl */ `
  uniform vec3 uGround;
  uniform vec3 uInk;
  uniform vec3 uShare;
  varying vec3 vNormal;
  void main() {
    vec3 n = abs(normalize(vNormal));
    float share = n.y * uShare.x + n.z * uShare.y + n.x * uShare.z;
    gl_FragColor = vec4(mix(uGround, uInk, share), 1.0);
  }
`;

function srgb(hex: string): THREE.Vector3 {
  const value = parseInt(hex.slice(1), 16);
  return new THREE.Vector3(((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255);
}

function faceMaterial(ground: string, ink: string, share: { top: number; front: number; side: number }) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uGround: { value: srgb(ground) },
      uInk: { value: srgb(ink) },
      uShare: { value: new THREE.Vector3(share.top, share.front, share.side) },
    },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    // Faces sit a hair behind their own edges, so outlines never flicker.
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
}

const DIM_SHARE = { top: 0.02, front: 0.045, side: 0.075 };

function balloonTexture(label: string, fill: string, stroke: string, text: string, family: string) {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (context) {
    context.beginPath();
    context.arc(size / 2, size / 2, size / 2 - 6, 0, Math.PI * 2);
    context.fillStyle = fill;
    context.fill();
    context.lineWidth = 5;
    context.strokeStyle = stroke;
    context.stroke();
    context.fillStyle = text;
    context.font = `500 ${label.length > 1 ? 50 : 60}px ${family}, ui-monospace, monospace`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(label, size / 2, size / 2 + 3);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/**
 * drei's Line, as far as this file uses it. Its points are rewritten from the
 * explosion, so the props only seed the geometry.
 */
interface LineLike {
  geometry: THREE.BufferGeometry;
}

/**
 * Moves a line to new points by writing into the buffers it already has, so
 * a frame allocates nothing, and uploads them only if a point moved. The
 * number of points is fixed by the placeholder the line was made with.
 */
function placeLine(line: LineLike, points: Vec3[], dashed = false) {
  const { geometry } = line;
  const segments = (geometry.attributes.instanceStart as THREE.InterleavedBufferAttribute).data;
  const count = Math.min(points.length - 1, segments.count);
  let moved = false;
  for (let i = 0; i < count; i += 1) {
    for (let k = 0; k < 6; k += 1) {
      const value = Math.fround(k < 3 ? points[i][k] : points[i + 1][k - 3]);
      if (segments.array[i * 6 + k] !== value) {
        segments.array[i * 6 + k] = value;
        moved = true;
      }
    }
  }
  if (!moved) return;
  segments.needsUpdate = true;
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  if (dashed) {
    const distances = (geometry.attributes.instanceDistanceStart as THREE.InterleavedBufferAttribute).data;
    let total = 0;
    for (let i = 0; i < count; i += 1) {
      const [ax, ay, az] = points[i];
      const [bx, by, bz] = points[i + 1];
      distances.array[i * 2] = total;
      total += Math.hypot(bx - ax, by - ay, bz - az);
      distances.array[i * 2 + 1] = total;
    }
    distances.needsUpdate = true;
  }
}

const PLACEHOLDER_2: Vec3[] = [
  [0, 0, 0],
  [0, 1, 0],
];
const PLACEHOLDER_3: Vec3[] = [
  [0, 0, 0],
  [0, 1, 0],
  [0, 2, 0],
];

const damp = (current: number, target: number, rate: number, dt: number) =>
  current + (target - current) * (1 - Math.exp(-rate * dt));

const INTRO_DROP = 110;
const INTRO_STAGGER = 0.11;
const INTRO_EACH = 0.75;

function Scene({
  assembly,
  active,
  print,
  reduced,
  techFamily,
  mode,
  lift = false,
  slotRef,
  pointer,
  onHover,
  onPick,
  onFirstFrame,
}: AssemblyViewProps) {
  const palette = PRINTS[print];
  const set = useThree((state) => state.set);
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);

  const cameraRef = React.useRef<THREE.OrthographicCamera>(null);
  const tiltRef = React.useRef<THREE.Group>(null);
  const meshes = React.useRef(new Map<string, THREE.Mesh>());
  const leaders = React.useRef(new Map<string, { line: LineLike | null; sprite: THREE.Sprite | null }>());
  const links = React.useRef(new Map<string, LineLike>());

  const partById = React.useMemo(
    () => new Map(assembly.parts.map((part) => [part.id, part])),
    [assembly],
  );

  // Order callouts bottom to top, for the intro's stagger.
  const introIndex = React.useMemo(() => {
    const order = new Map<number, number>();
    assembly.callouts.forEach((callout, index) => order.set(callout.n, index));
    return order;
  }, [assembly]);

  // The camera: the poster's frame, fitted inside this view without distortion.
  React.useLayoutEffect(() => {
    const camera = cameraRef.current;
    if (!camera) return undefined;
    const { frame } = assembly;
    let left = frame.x * CAMERA_SCALE;
    let right = (frame.x + frame.width) * CAMERA_SCALE;
    let top = -frame.y * CAMERA_SCALE;
    let bottom = -(frame.y + frame.height) * CAMERA_SCALE;
    const width = right - left;
    const height = top - bottom;
    const viewAspect = size.width / Math.max(1, size.height);
    if (viewAspect > width / height) {
      const extra = (height * viewAspect - width) / 2;
      left -= extra;
      right += extra;
    } else {
      const extra = (width / viewAspect - height) / 2;
      top += extra;
      bottom -= extra;
    }
    // Manual, so neither R3F nor drei's View resets the frustum to pixel units.
    Object.assign(camera, { manual: true, left, right, top, bottom, near: 1, far: 5000 });
    camera.position.set(1200, 1200, 1200);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    // This view's portal gets its own default camera; the page's other views
    // keep theirs.
    set({ camera });
    invalidate();
  }, [assembly, invalidate, set, size.height, size.width]);

  const materials = React.useMemo(
    () => ({
      base: faceMaterial(palette.ground, palette.ink, palette.faces ?? FACE_INK),
      active: faceMaterial(palette.ground, palette.signal, FACE_SIGNAL),
      dim: faceMaterial(palette.ground, palette.ink, DIM_SHARE),
    }),
    [palette],
  );
  React.useEffect(
    () => () => {
      materials.base.dispose();
      materials.active.dispose();
      materials.dim.dispose();
    },
    [materials],
  );

  const geometries = React.useMemo(
    () =>
      new Map(
        assembly.parts.map((part) => [part.id, new THREE.BoxGeometry(...part.size)] as const),
      ),
    [assembly],
  );
  React.useEffect(() => () => geometries.forEach((geometry) => geometry.dispose()), [geometries]);

  // Balloon lettering waits for the drawing face, so it is not set in a fallback.
  const [textures, setTextures] = React.useState<Map<string, THREE.CanvasTexture> | null>(null);
  React.useEffect(() => {
    let cancelled = false;
    const made = new Map<string, THREE.CanvasTexture>();
    const build = () => {
      if (cancelled) return;
      for (const balloon of assembly.balloons) {
        const label = assembly.padNumbers ? String(balloon.n).padStart(2, '0') : String(balloon.n);
        made.set(`${balloon.n}:off`, balloonTexture(label, palette.ground, palette.ink, palette.text ?? palette.ink, techFamily));
        made.set(`${balloon.n}:on`, balloonTexture(label, palette.signal, palette.signal, palette.ground, techFamily));
      }
      setTextures(made);
      invalidate();
    };
    const fonts = (document as Document & { fonts?: FontFaceSet }).fonts;
    if (fonts?.load) {
      fonts.load(`500 50px ${techFamily}`).then(build, build);
    } else {
      build();
    }
    return () => {
      cancelled = true;
      made.forEach((texture) => texture.dispose());
    };
  }, [assembly, invalidate, palette, techFamily]);

  const motion = React.useRef({
    t: mode === 'scroll' && !reduced ? 0 : 1,
    // Seconds into the intro; -1 until its first frame, Infinity once done.
    introClock: mode === 'intro' && !reduced ? -1 : Infinity,
    introStart: 0,
    tiltX: 0,
    tiltY: 0,
    lifts: new Map<string, number>(),
    /** Each part's vertical offset this frame: lift plus any intro drop. */
    raised: new Map<string, number>(),
    hover: null as number | null,
    seenSeq: 0,
    seenClicks: 0,
    /** Pointer change a tap was resolved at; nothing is under the finger until the next. */
    letGo: -1,
    first: true,
  });

  const raycaster = React.useMemo(() => new THREE.Raycaster(), []);
  const ndc = React.useMemo(() => new THREE.Vector2(), []);
  const axisScreenRight = React.useMemo(() => new THREE.Vector3(1, 0, -1).normalize(), []);
  const quatA = React.useMemo(() => new THREE.Quaternion(), []);
  const quatB = React.useMemo(() => new THREE.Quaternion(), []);
  const yAxis = React.useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const balloonAt = React.useMemo(() => new THREE.Vector3(), []);

  useFrame((state, rawDelta) => {
    const m = motion.current;
    const slot = slotRef.current;
    if (!slot) return;
    const rect = slot.getBoundingClientRect();
    const viewport = window.innerHeight;
    const onScreen = rect.bottom > 0 && rect.top < viewport;
    if (!onScreen && !m.first) return;
    let animating = false;

    // drei's View gives this view the slot's size from when it mounted, and
    // does not always follow a resize or a rotation. Keep it in step, or the
    // lines draw at the wrong width.
    if (rect.width > 0 && rect.height > 0 && (rect.width !== state.size.width || rect.height !== state.size.height)) {
      set({ size: { ...state.size, width: rect.width, height: rect.height } });
      animating = true;
    }

    // Capped so the first frame after a long idle does not snap, but loose
    // enough that a slow device still converges in a few frames.
    const dt = Math.min(rawDelta, 0.1);

    // Explosion follows the drawing's position in the viewport.
    let target = 1;
    if (mode === 'scroll' && !reduced) {
      const centre = rect.top + rect.height / 2;
      const progress = Math.min(1, Math.max(0, (viewport - centre) / (viewport * 0.42)));
      target = progress * progress * (3 - 2 * progress);
    }
    // The first frame starts where the drawing should be, so the poster
    // hands over without the picture moving.
    m.t = m.first ? target : damp(m.t, target, 7, dt);
    if (Math.abs(m.t - target) > 0.001) animating = true;
    else m.t = target;

    if (m.introClock !== Infinity) {
      // Wall-clock time, not summed frame steps: frame steps are capped to
      // keep motion smooth, which on a slow device would stretch the intro.
      const now = performance.now();
      if (m.introClock < 0) m.introStart = now;
      m.introClock = (now - m.introStart) / 1000;
      const total = INTRO_EACH + INTRO_STAGGER * assembly.callouts.length;
      if (m.introClock >= total) m.introClock = Infinity;
      else animating = true;
    }

    // Tilt toward the pointer, a few degrees at most.
    const p = pointer.current;
    const inside = Boolean(p && p.inside && p.seq !== m.letGo);
    const tiltXTarget = inside && !reduced ? p.x * 0.085 : 0;
    const tiltYTarget = inside && !reduced ? -p.y * 0.05 : 0;
    m.tiltX = damp(m.tiltX, tiltXTarget, 6, dt);
    m.tiltY = damp(m.tiltY, tiltYTarget, 6, dt);
    if (Math.abs(m.tiltX - tiltXTarget) > 0.0005 || Math.abs(m.tiltY - tiltYTarget) > 0.0005) {
      animating = true;
    }
    const tilt = tiltRef.current;
    if (tilt) {
      quatA.setFromAxisAngle(yAxis, m.tiltX);
      quatB.setFromAxisAngle(axisScreenRight, m.tiltY);
      tilt.quaternion.copy(quatA).multiply(quatB);
    }

    // Place every part.
    for (const part of assembly.parts) {
      const mesh = meshes.current.get(part.id);
      if (!mesh) continue;
      const n = calloutOf(part);
      const liftTarget = lift && !reduced && active !== null && n === active ? 7 : 0;
      const liftNow = damp(m.lifts.get(part.id) ?? 0, liftTarget, 9, dt);
      if (Math.abs(liftNow - liftTarget) > 0.01) animating = true;
      m.lifts.set(part.id, liftNow);

      let drop = 0;
      if (m.introClock !== Infinity && n !== undefined) {
        const start = (introIndex.get(n) ?? 0) * INTRO_STAGGER;
        const local = Math.min(1, Math.max(0, (m.introClock - start) / INTRO_EACH));
        const eased = 1 - Math.pow(1 - local, 3);
        drop = (1 - eased) * INTRO_DROP;
      }

      const [x, y, z] = add(part.pos, part.explode, m.t);
      m.raised.set(part.id, liftNow + drop);
      mesh.position.set(
        x + part.size[0] / 2,
        y + part.size[1] / 2 + liftNow + drop,
        z + part.size[2] / 2,
      );
    }

    // Leaders and balloons follow their parts.
    for (const balloon of assembly.balloons) {
      const part = partById.get(balloon.partId);
      const entry = leaders.current.get(balloon.partId);
      if (!part || !entry) continue;
      const raise = m.raised.get(part.id) ?? 0;
      const anchor = add(balloon.anchor, part.explode, m.t);
      anchor[1] += raise;
      const [bx, by] = balloonScreen(balloon, part, m.t);
      // Raising a part moves it up the screen; its balloon goes with it.
      const balloonY = by - raise;
      const edge = balloon.side === 'right' ? bx - assembly.radius : bx + assembly.radius;
      const kink = balloon.side === 'right' ? edge - 4 : edge + 4;
      const world = (sx: number, sy: number): Vec3 => unproject(sx, sy, anchor[1]);
      if (entry.line) placeLine(entry.line, [anchor, world(kink, balloonY), world(edge, balloonY)]);
      if (entry.sprite) {
        const [wx, wy, wz] = world(bx, balloonY);
        entry.sprite.position.set(wx, wy, wz);
      }
    }

    for (const link of assembly.links) {
      const from = partById.get(link.from);
      const to = partById.get(link.to);
      const line = links.current.get(`${link.from}-${link.to}`);
      if (!from || !to || !line) continue;
      const a = partTop(from, m.t);
      const b = partTop(to, m.t);
      a[1] += m.raised.get(from.id) ?? 0;
      b[1] += m.raised.get(to.id) ?? 0;
      placeLine(line, [a, b], true);
    }

    // Hit-test the pointer against the balloons and the numbered parts.
    if (p && p.seq !== m.seenSeq) {
      m.seenSeq = p.seq;
      let hit: number | null = null;
      const camera = cameraRef.current;
      if (inside && camera) {
        tilt?.updateMatrixWorld(true);
        camera.updateMatrixWorld();
        // Balloons are drawn over the parts, so they answer first, as they do
        // on the poster. The frustum is fitted without distortion, so one
        // camera unit is the same on both axes.
        const reach = assembly.radius * CAMERA_SCALE;
        const halfWidth = (camera.right - camera.left) / 2;
        const halfHeight = (camera.top - camera.bottom) / 2;
        for (const balloon of assembly.balloons) {
          const sprite = leaders.current.get(balloon.partId)?.sprite;
          if (!sprite) continue;
          sprite.getWorldPosition(balloonAt).project(camera);
          const dx = (p.x - balloonAt.x) * halfWidth;
          const dy = (p.y - balloonAt.y) * halfHeight;
          if (dx * dx + dy * dy <= reach * reach) {
            hit = balloon.n;
            break;
          }
        }
        if (hit === null) {
          ndc.set(p.x, p.y);
          raycaster.setFromCamera(ndc, camera);
          const targets: THREE.Object3D[] = [];
          meshes.current.forEach((mesh) => targets.push(mesh));
          const hits = raycaster.intersectObjects(targets, false);
          for (const entry of hits) {
            const value = (entry.object.userData as { n?: number }).n;
            if (typeof value === 'number') {
              hit = value;
              break;
            }
          }
        }
      }
      if (hit !== m.hover) {
        // Leaving is only seen on the next frame, by when the legend may have
        // set a hover of its own. Only clear the one this scene set.
        if (hit !== null || active === m.hover) onHover(hit);
        m.hover = hit;
      }
    }

    if (p && p.clicks !== m.seenClicks) {
      m.seenClicks = p.clicks;
      if (m.hover !== null) onPick?.(m.hover);
      // A finger leaves nothing hovering once it lifts.
      if (p.touch) {
        m.letGo = p.seq;
        if (m.hover !== null) {
          m.hover = null;
          onHover(null);
        }
      }
    }

    if (m.first) {
      m.first = false;
      onFirstFrame();
    }
    if (animating) state.invalidate();
  });

  const pivot = assembly.center;
  const edgeBase = palette.ink;
  const edgeDim = mixHex(palette.ink, palette.ground, 0.45);

  return (
    <>
      <orthographicCamera ref={cameraRef} />
      <group position={pivot}>
        <group ref={tiltRef}>
          <group position={[-pivot[0], -pivot[1], -pivot[2]]}>
            {assembly.parts.map((part: Part) => {
              const n = calloutOf(part);
              const state = active === null ? 'base' : n === active ? 'active' : 'dim';
              return (
                <mesh
                  key={part.id}
                  ref={(node) => {
                    if (node) meshes.current.set(part.id, node);
                    else meshes.current.delete(part.id);
                  }}
                  geometry={geometries.get(part.id)}
                  material={materials[state]}
                  userData={{ n }}
                >
                  <Edges
                    lineWidth={state === 'active' ? 1.6 : 1.1}
                    color={state === 'active' ? palette.signal : state === 'dim' ? edgeDim : edgeBase}
                  />
                </mesh>
              );
            })}

            {assembly.links.map((link) => (
              <Line
                key={`${link.from}-${link.to}`}
                ref={(node: unknown) => {
                  if (node) links.current.set(`${link.from}-${link.to}`, node as LineLike);
                  else links.current.delete(`${link.from}-${link.to}`);
                }}
                points={PLACEHOLDER_2}
                color={palette.ink2}
                lineWidth={1}
                dashed
                dashSize={3}
                gapSize={3}
                // Over the parts and under the leaders, as the poster paints them.
                depthTest={false}
                renderOrder={5}
              />
            ))}

            {assembly.balloons.map((balloon) => {
              const on = active === balloon.n;
              const texture = textures?.get(`${balloon.n}:${on ? 'on' : 'off'}`);
              const register = (key: 'line' | 'sprite', node: unknown) => {
                const entry = leaders.current.get(balloon.partId) ?? { line: null, sprite: null };
                if (key === 'line') entry.line = (node as LineLike) ?? null;
                else entry.sprite = (node as THREE.Sprite) ?? null;
                leaders.current.set(balloon.partId, entry);
              };
              return (
                <group key={balloon.partId}>
                  <Line
                    ref={(node: unknown) => register('line', node)}
                    points={PLACEHOLDER_3}
                    color={on ? palette.signal : palette.ink}
                    lineWidth={0.9}
                    depthTest={false}
                    renderOrder={10}
                  />
                  {texture ? (
                    <sprite
                      ref={(node) => register('sprite', node)}
                      scale={[assembly.radius * 2 * CAMERA_SCALE, assembly.radius * 2 * CAMERA_SCALE, 1]}
                      renderOrder={11}
                    >
                      <spriteMaterial map={texture} depthTest={false} transparent />
                    </sprite>
                  ) : null}
                </group>
              );
            })}
          </group>
        </group>
      </group>
    </>
  );
}

export default function AssemblyView(props: AssemblyViewProps) {
  return (
    <View className="pointer-events-none absolute inset-0">
      <Scene {...props} />
    </View>
  );
}
