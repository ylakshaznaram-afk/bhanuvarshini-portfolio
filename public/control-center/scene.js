import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/*
 * A concept render of Bhanu Varshini's portfolio as a 3D control center.
 *
 * Every module is one of her six CV projects, stacked in FIG. 0 by where it
 * sits in an LLM stack. The three headline figures are the ones her CV
 * reports; everything inside the modules is an illustration of how each
 * system works, not live data.
 *
 * ?render puts the page in render mode: time stops, and window.renderFrame(t)
 * draws the scene at t seconds, so stills and video frames are repeatable.
 */

const params = new URLSearchParams(location.search);
const RENDER = params.has('render');
// Framed as the portfolio's first screen: the page must still scroll past it.
const EMBED = params.has('embed');
const LOOP = 8; // seconds; every periodic motion completes a whole number of cycles in it
// The posters are drawn at this moment, and the live view starts from it: the
// charts have grown in and the camera's sway passes the centre, so the still
// and the first live frame are the same picture.
const T0 = LOOP / 2;
// ?tile=x,y,w,h,fullW,fullH renders one window of a larger frame, for stills
// bigger than the software rasteriser can draw in one pass.
const TILE = params.get('tile')?.split(',').map(Number) ?? null;
const COARSE = matchMedia('(pointer: coarse)').matches;
// Phones and tablets get a lighter pipeline: glass that reflects without
// refracting, half the RAG documents, a steady 30 frames a second. ?quality=lite
// asks for it anywhere, so stills of the phone view can be rendered.
const LITE = params.get('quality') === 'lite' || (COARSE && !RENDER);

const TAU = Math.PI * 2;
const C = {
  cyan: 0x5cd6ff, ice: 0xd8e8ff, amber: 0xffa04f, mint: 0x6cf0c2, white: 0xf4f8ff, blue: 0x6f8dff,
};
const SANS = '"Instrument Sans", Inter, sans-serif';
const MONO = '"Martian Mono", "DejaVu Sans Mono", monospace';
const css = (hex) => `#${new THREE.Color(hex).getHexString()}`;

function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261016);
const gauss = () => {
  let u = 0, v = 0;
  while (!u) u = rand();
  while (!v) v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v);
};
const fract = (x) => x - Math.floor(x);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const ease = (x) => 1 - Math.pow(1 - clamp01(x), 3);

await Promise.all([
  document.fonts.load(`600 64px ${SANS}`),
  document.fonts.load(`500 64px ${SANS}`),
  document.fonts.load(`400 32px ${MONO}`),
  document.fonts.load(`600 32px ${MONO}`),
]);

/* ---------------------------------------------------------------- renderer */

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: RENDER, powerPreference: 'high-performance' });
} catch (error) {
  // No WebGL: the poster stays, with a line saying why.
  document.body.classList.add('no-webgl');
  throw error;
}
const view = { w: 0, h: 0 };
function measure() {
  view.w = innerWidth;
  view.h = innerHeight;
}
measure();

// Phones, tablets and the framed first screen draw at most 1.5 device pixels
// per CSS pixel: the glass and bloom passes are fill-rate bound, and the
// difference is hard to see.
const DPR = Math.min(window.devicePixelRatio, RENDER ? 4 : LITE || EMBED ? 1.5 : 2);
renderer.setPixelRatio(DPR);
renderer.setSize(view.w, view.h);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
// Kept low: the scene is a dim studio lit by its screens.
renderer.toneMappingExposure = 0.8;
document.body.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x03060c);
scene.fog = new THREE.Fog(0x03060c, 48, 135);
const pmrem = new THREE.PMREMGenerator(renderer);

// A dark studio with softbox strips, so glass and metal reflect light, not grey.
function studioEnvironment() {
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x04070d);
  const light = (w, h, pos, rot, hex, k) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.copy(pos);
    m.rotation.copy(rot);
    env.add(m);
  };
  for (const x of [-13, -4.5, 4.5, 13]) light(1.1, 46, new THREE.Vector3(x, 15, 0), new THREE.Euler(Math.PI / 2, 0, 0), 0xe2ecff, 7);
  light(9, 16, new THREE.Vector3(-29, 7, -6), new THREE.Euler(0, Math.PI / 2, 0), 0x78cfff, 2.6);
  light(9, 16, new THREE.Vector3(29, 6, 8), new THREE.Euler(0, -Math.PI / 2, 0), 0xffad6a, 3.4);
  light(56, 9, new THREE.Vector3(0, 4, -29), new THREE.Euler(0, 0, 0), 0x22345e, 2.2);
  light(18, 3, new THREE.Vector3(0, 2, 29), new THREE.Euler(0, Math.PI, 0), 0x9fb8e0, 1.2);
  return pmrem.fromScene(env, 0.02).texture;
}
scene.environment = studioEnvironment();
scene.environmentIntensity = 1.0;

const camera = new THREE.PerspectiveCamera(34, view.w / view.h, 0.1, 400);
const TARGET = new THREE.Vector3(0, 7.9, 0);
const ORBIT = { radius: 34.5, elevation: 0.19 };

// The scene is composed for 16:9. Narrower screens widen the lens and step
// back, so the foundation and the nearer modules stay in view; orbiting
// reaches the rest.
function fitView() {
  const aspect = view.w / view.h;
  const narrow = Math.max(1, 16 / 9 / aspect);
  camera.fov = 34 + Math.min(12, (narrow - 1) * 8);
  camera.aspect = aspect;
  camera.updateProjectionMatrix();
  ORBIT.radius = 34.5 * Math.min(1.75, Math.pow(narrow, 0.5));
}
// ?fit frames a still the way the live view frames the same screen.
if (!RENDER || params.has('fit')) fitView();
// Framed under the portfolio's header, the scene sits a little lower and
// further off, leaving room for the bar and the buttons.
if (EMBED) {
  TARGET.y += 0.5;
  ORBIT.radius *= 1.06;
}

const size = renderer.getDrawingBufferSize(new THREE.Vector2());
// Four samples wherever pixels are large: at a phone's lower pixel ratio, thin
// lines and edges shimmer as they move without them.
const target = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: DPR >= 2 ? 2 : 4 });
const composer = new EffectComposer(renderer, target);
composer.addPass(new RenderPass(scene, camera));
// A mirror-sharp highlight on moving glass can exceed half-float range; the
// resulting Inf turns to NaN in the bloom blur and blanks the whole frame.
// Clamp before anything blurs.
const sanitize = new ShaderPass({
  uniforms: { tDiffuse: { value: null } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      if (any(isnan(c))) c = vec4(0.0);
      gl_FragColor = vec4(clamp(c.rgb, 0.0, 64.0), clamp(c.a, 0.0, 1.0));
    }`,
});
composer.addPass(sanitize);
const bloom = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.5, 0.5, 1.18);
// Bloom works on its own buffers at one pixel per CSS pixel (the 1080p size for
// stills) whatever the output size: at 4K the software rasteriser drops part
// of the frame, and the glow is soft enough that upscaling it costs nothing.
const setBloomSize = bloom.setSize.bind(bloom);
bloom.setSize = (w, h) => {
  const s = 1 / Math.max(1, TILE ? TILE[5] / 1080 : renderer.getPixelRatio());
  setBloomSize(Math.round(w * s), Math.round(h * s));
};
// Tiles add bloom computed once from the whole frame (see renderFrame), so
// every tile carries the same glow and the seams between them disappear.
const tileBloom = TILE ? new ShaderPass({
  uniforms: { tDiffuse: { value: null }, tBloom: { value: null }, offset: { value: new THREE.Vector2() }, scale: { value: new THREE.Vector2(1, 1) } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform sampler2D tBloom; uniform vec2 offset; uniform vec2 scale; varying vec2 vUv;
    void main() {
      vec4 base = texture2D(tDiffuse, vUv);
      gl_FragColor = vec4(base.rgb + texture2D(tBloom, offset + vUv * scale).rgb, base.a);
    }`,
}) : null;
composer.addPass(tileBloom ?? bloom);
composer.addPass(new OutputPass());
composer.setSize(view.w, view.h);

/* --------------------------------------------------------------- materials */

function brushedTexture() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 512;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#9a9a9a';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5200; i += 1) {
    const g = 110 + Math.floor(rand() * 120);
    ctx.strokeStyle = `rgba(${g},${g},${g},${0.06 + rand() * 0.1})`;
    ctx.lineWidth = 0.5 + rand();
    const y = rand() * 512, x = rand() * 512;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 40 + rand() * 220, y); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}
const BRUSHED = brushedTexture();

// Brushed through the roughness map only: anisotropy and bump mapping on thin
// tori produced NaN pixels, which bloom spreads into flares.
const metal = (color = 0xa4adb8, roughness = 0.62) => new THREE.MeshPhysicalMaterial({
  color, metalness: 1, roughness, roughnessMap: BRUSHED, clearcoat: 0.35, clearcoatRoughness: 0.18, envMapIntensity: 1.3,
});
// The lighter pipeline's glass reflects but does not refract: refraction draws
// the scene a second time every frame, which a phone cannot spare. Its body is
// dark, so the lights inside the assembly do not turn it milky.
const glassLite = ({ roughness = 0.06, attenuationColor = new THREE.Color(0xb9d6ff) }) => new THREE.MeshPhysicalMaterial({
  color: attenuationColor.clone().multiplyScalar(0.22), emissive: attenuationColor.clone().multiplyScalar(0.05),
  metalness: 0, roughness, transparent: true, opacity: 0.42, depthWrite: false,
  clearcoat: 1, clearcoatRoughness: 0.03, specularIntensity: 1, envMapIntensity: 1.5,
});
const glass = (o = {}) => (LITE ? glassLite(o) : new THREE.MeshPhysicalMaterial({
  color: 0xffffff, metalness: 0, roughness: 0.06, transmission: 1, thickness: 0.45, ior: 1.46,
  clearcoat: 1, clearcoatRoughness: 0.03, specularIntensity: 1, envMapIntensity: 1.7,
  attenuationColor: new THREE.Color(0xb9d6ff), attenuationDistance: 2.4, ...o,
}));
const frost = (o = {}) => glass({ roughness: 0.34, thickness: 0.18, ...o });
const glow = (hex, k = 2.4, o = {}) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), toneMapped: false, ...o });

const lineMats = [];
function lineMat(hex, width = 1.4, opacity = 1, k = 1.6) {
  const m = new LineMaterial({
    color: new THREE.Color(hex).multiplyScalar(k), linewidth: width, worldUnits: false,
    transparent: true, opacity, depthWrite: false,
  });
  m.resolution.set(view.w, view.h);
  lineMats.push(m);
  return m;
}
function segments(pairs, mat) {
  const g = new LineSegmentsGeometry();
  g.setPositions(pairs.flatMap((v) => [v.x, v.y, v.z]));
  return new LineSegments2(g, mat);
}
function polyline(points, mat) {
  const g = new LineGeometry();
  g.setPositions(points.flatMap((v) => [v.x, v.y, v.z]));
  return new Line2(g, mat);
}
function boxEdges(w, h, d, mat) {
  const e = new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d));
  const g = new LineSegmentsGeometry().fromEdgesGeometry(e);
  return new LineSegments2(g, mat);
}

function radialTexture(stops, n = 256) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = n;
  const ctx = cv.getContext('2d');
  const g = ctx.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
  for (const [at, color] of stops) g.addColorStop(at, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, n, n);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const DOT = radialTexture([[0, 'rgba(255,255,255,1)'], [0.22, 'rgba(255,255,255,0.85)'], [0.5, 'rgba(255,255,255,0.18)'], [1, 'rgba(255,255,255,0)']], 128);
const POOL = radialTexture([[0, 'rgba(255,255,255,0.55)'], [0.35, 'rgba(255,255,255,0.18)'], [1, 'rgba(255,255,255,0)']]);
const BOKEH = radialTexture([[0, 'rgba(255,255,255,0.35)'], [0.78, 'rgba(255,255,255,0.42)'], [0.9, 'rgba(255,255,255,0.6)'], [1, 'rgba(255,255,255,0)']]);

const pointsMat = (hex, sizeW, k = 2.2, opacity = 1) => new THREE.PointsMaterial({
  color: new THREE.Color(hex).multiplyScalar(k), size: sizeW, map: DOT, transparent: true, opacity,
  depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, sizeAttenuation: true,
});

/* ------------------------------------------------------------------ labels */

const billboards = [];
const dynamicPlates = [];
function plate(w, h, draw, worldW, { billboard = true, k = 1.12, opacity = 1 } = {}) {
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  draw(ctx, w, h, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = new THREE.MeshBasicMaterial({
    map: tex, transparent: true, depthWrite: false, toneMapped: false, opacity, fog: false,
    color: new THREE.Color(1, 1, 1).multiplyScalar(k),
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(worldW, (worldW * h) / w), mat);
  mesh.renderOrder = 30;
  mesh.userData = { ctx, tex, draw, w, h };
  if (billboard) billboards.push(mesh);
  return mesh;
}
function tag(text, color = C.ice, worldH = 0.2, weight = 500) {
  const font = `${weight} 40px ${MONO}`;
  const probe = document.createElement('canvas').getContext('2d');
  probe.font = font;
  probe.letterSpacing = '6px';
  const w = Math.ceil(probe.measureText(text).width + 24);
  return plate(w, 64, (ctx) => {
    ctx.font = font; ctx.letterSpacing = '6px'; ctx.fillStyle = css(color); ctx.textBaseline = 'middle';
    ctx.fillText(text, 12, 34);
  }, (worldH * w) / 64);
}
function fitLines(ctx, text, maxW) {
  if (ctx.measureText(text).width <= maxW) return [text];
  const words = text.split(' ');
  let best = [text], bestScore = Infinity;
  for (let i = 1; i < words.length; i += 1) {
    const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
    const score = Math.max(ctx.measureText(a).width, ctx.measureText(b).width);
    if (score < bestScore) { bestScore = score; best = [a, b]; }
  }
  return best;
}

/* ------------------------------------------------------------------ motion */

const updaters = [];
class Flow {
  constructor(parent, curve, { count = 14, color = C.cyan, size = 0.11, speed = 0.25, k = 2.6, trail = 0.22 } = {}) {
    this.curve = curve; this.count = count; this.speed = speed; this.offset = rand();
    this.positions = new Float32Array(count * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.points = new THREE.Points(geo, pointsMat(color, size, k));
    this.points.frustumCulled = false;
    parent.add(this.points);
    if (trail > 0) parent.add(polyline(curve.getPoints(64), lineMat(color, 1.1, trail, 1.3)));
    updaters.push((t) => this.update(t));
  }
  update(t) {
    const p = new THREE.Vector3();
    for (let i = 0; i < this.count; i += 1) {
      const u = fract(i / this.count + t * this.speed + this.offset);
      this.curve.getPointAt(u, p);
      this.positions.set([p.x, p.y, p.z], i * 3);
    }
    this.points.geometry.attributes.position.needsUpdate = true;
  }
}
const bez = (a, b, lift = 0.6, bend = new THREE.Vector3()) => {
  const mid = a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, lift, 0)).add(bend);
  return new THREE.QuadraticBezierCurve3(a, mid, b);
};
const v3 = (x, y, z = 0) => new THREE.Vector3(x, y, z);
// Object3D's position and rotation are read-only properties, so copy into them.
const placed = (obj, pos, rot) => { obj.position.copy(pos); if (rot) obj.rotation.copy(rot); return obj; };

/* ----------------------------------------------------------------- studio */

function skylineTexture() {
  const w = 4096, h = 1400;
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#03060d');
  sky.addColorStop(0.45, '#081329');
  sky.addColorStop(0.72, '#13254a');
  sky.addColorStop(0.83, '#2a2b52');
  sky.addColorStop(0.9, '#0b1226');
  sky.addColorStop(1, '#04070e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  const ground = h - 170;
  // The bay, with the bridge's lights on it.
  const bay = ctx.createLinearGradient(0, ground, 0, h);
  bay.addColorStop(0, '#0a1430'); bay.addColorStop(1, '#03060d');
  ctx.fillStyle = bay; ctx.fillRect(0, ground, w, h - ground);

  // Golden Gate Bridge, far left.
  ctx.save();
  ctx.strokeStyle = 'rgba(214, 88, 52, 0.55)'; ctx.fillStyle = 'rgba(190, 70, 42, 0.6)';
  const deckY = ground - 46, top = ground - 300, towers = [700, 1180];
  for (const x of towers) { ctx.fillRect(x - 7, top, 14, ground - top); ctx.fillRect(x - 18, top + 30, 36, 6); ctx.fillRect(x - 18, top + 120, 36, 6); }
  ctx.fillRect(380, deckY, 1150, 7);
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(380, deckY - 10);
  ctx.quadraticCurveTo(towers[0] - 120, deckY - 30, towers[0], top + 4);
  ctx.quadraticCurveTo((towers[0] + towers[1]) / 2, deckY + 30, towers[1], top + 4);
  ctx.quadraticCurveTo(towers[1] + 140, deckY - 30, 1530, deckY - 12);
  ctx.stroke();
  ctx.lineWidth = 1;
  for (let x = towers[0] + 18; x < towers[1]; x += 18) {
    const u = (x - towers[0]) / (towers[1] - towers[0]);
    const cy = top + 4 + (deckY + 30 - (top + 4)) * 4 * u * (1 - u) * 0.98;
    ctx.beginPath(); ctx.moveTo(x, cy); ctx.lineTo(x, deckY); ctx.stroke();
  }
  for (let x = 380; x < 1530; x += 26) { ctx.fillStyle = 'rgba(255, 196, 120, 0.8)'; ctx.fillRect(x, deckY - 3, 4, 4); }
  ctx.restore();

  // The city.
  const city = (x0, x1, minH, maxH, shade) => {
    let x = x0;
    while (x < x1) {
      const bw = 34 + rand() * 96, bh = minH + Math.pow(rand(), 1.6) * (maxH - minH);
      ctx.fillStyle = shade;
      ctx.fillRect(x, ground - bh, bw, bh + 4);
      for (let wy = ground - bh + 12; wy < ground - 8; wy += 15) {
        for (let wx = x + 6; wx < x + bw - 6; wx += 12) {
          if (rand() < 0.34) {
            ctx.fillStyle = rand() < 0.7 ? `rgba(255, 200, 135, ${0.55 + rand() * 0.45})` : `rgba(175, 218, 255, ${0.5 + rand() * 0.5})`;
            ctx.fillRect(wx, wy, 6, 8);
          }
        }
      }
      x += bw + rand() * 10;
    }
  };
  city(1650, 4096, 90, 300, '#070d1b');
  // Transamerica Pyramid and Salesforce Tower.
  ctx.fillStyle = '#0a1224';
  ctx.beginPath(); ctx.moveTo(2580, ground); ctx.lineTo(2640, ground - 760); ctx.lineTo(2700, ground); ctx.fill();
  ctx.fillRect(2637, ground - 840, 6, 90);
  ctx.beginPath(); ctx.moveTo(2860, ground); ctx.lineTo(2870, ground - 820);
  ctx.quadraticCurveTo(2925, ground - 905, 2980, ground - 820); ctx.lineTo(2990, ground); ctx.fill();
  ctx.fillStyle = 'rgba(160, 205, 255, 0.55)'; ctx.fillRect(2875, ground - 845, 110, 10);
  city(1900, 4096, 50, 210, '#050a15');
  ctx.fillStyle = 'rgba(255, 70, 60, 0.9)'; ctx.fillRect(2638, ground - 846, 4, 4); ctx.fillRect(2924, ground - 902, 4, 4);

  const out = document.createElement('canvas');
  out.width = w; out.height = h;
  const octx = out.getContext('2d');
  octx.filter = 'blur(7px)';
  octx.drawImage(cv, 0, 0);
  const tex = new THREE.CanvasTexture(out);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildStudio() {
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(250, (250 * 1400) / 4096), new THREE.MeshBasicMaterial({ map: skylineTexture(), fog: false, color: new THREE.Color(1.15, 1.15, 1.25) }));
  sky.position.set(12, (250 * 1400) / 4096 / 2 - 14, -95);
  scene.add(sky);

  // The studio's glass wall in front of the city.
  const mullion = new THREE.MeshBasicMaterial({ color: 0x02040a, fog: false });
  for (let x = -120; x <= 120; x += 15) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 120, 0.5), mullion);
    m.position.set(x, 30, -70);
    scene.add(m);
  }
  const transom = new THREE.Mesh(new THREE.BoxGeometry(260, 0.8, 0.5), mullion);
  transom.position.set(0, 33, -70);
  scene.add(transom);

  // Ceiling light strips.
  for (const x of [-26, -9, 9, 26]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 80), glow(C.ice, 0.5, { fog: true }));
    strip.position.set(x, 34, -32);
    scene.add(strip);
  }

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshPhysicalMaterial({
    color: 0x04070d, metalness: 0.35, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.34, envMapIntensity: 0.32,
  }));
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);

  const grid = [];
  for (let i = -60; i <= 60; i += 2.5) {
    grid.push(v3(i, 0.01, -90), v3(i, 0.01, 24));
    grid.push(v3(-60, 0.01, i - 30), v3(60, 0.01, i - 30));
  }
  scene.add(segments(grid, lineMat(C.ice, 1, 0.07, 1)));

  const pool = (x, z, r, hex, k) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 64), new THREE.MeshBasicMaterial({
      map: POOL, color: new THREE.Color(hex).multiplyScalar(k), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
    }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.02, z);
    scene.add(m);
  };
  pool(0, 0, 9, C.cyan, 0.16);
  pool(0, 0, 4.5, C.cyan, 0.2);

  // Out-of-focus studio lights.
  for (let i = 0; i < 30; i += 1) {
    const hex = [C.amber, C.ice, C.cyan, 0xffd2a0][i % 4];
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: BOKEH, color: new THREE.Color(hex).multiplyScalar(0.55 + rand() * 0.6), transparent: true,
      opacity: (0.03 + rand() * 0.09) * 0.6, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false,
    }));
    const r = 1.4 + rand() * 3.2;
    s.scale.set(r, r, 1);
    s.position.set(-48 + rand() * 96, 12 + rand() * 26, -50 - rand() * 16);
    scene.add(s);
  }

  scene.add(new THREE.HemisphereLight(0x8fb4ff, 0x05070c, 0.4));
  const key = new THREE.DirectionalLight(0xe4ecff, 1.1);
  key.position.set(-12, 30, 22);
  scene.add(key);
  // Kept soft: brighter, it burns a hot spot into the glossy floor in front.
  const core = new THREE.PointLight(C.cyan, 30, 30, 2);
  core.position.set(0, 4.5, 2);
  scene.add(core);
  const warm = new THREE.PointLight(C.amber, 70, 60, 2);
  warm.position.set(24, 10, 16);
  scene.add(warm);
  const cool = new THREE.PointLight(C.blue, 90, 80, 2);
  cool.position.set(-28, 24, 12);
  scene.add(cool);
}

/* -------------------------------------------------------------- foundation */

// Bottom to top: where each project sits in an LLM stack.
const LAYERS = [
  { n: 6, name: 'DATA & DELIVERY' },
  { n: 4, name: 'MODEL ADAPTATION' },
  { n: 3, name: 'SERVING' },
  { n: 2, name: 'RETRIEVAL' },
  { n: 1, name: 'ORCHESTRATION' },
  { n: 5, name: 'EVALUATION' },
];
const slabY = (i) => 1.35 + i * 1.0;
const slabR = (i) => 3.45 - i * 0.15;

function circuitTexture(seed) {
  const r = mulberry32(seed);
  const n = 512;
  const cv = document.createElement('canvas');
  cv.width = cv.height = n;
  const ctx = cv.getContext('2d');
  ctx.translate(n / 2, n / 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  for (let ring = 1; ring <= 5; ring += 1) {
    const rr = ring * 46;
    for (let a = 0; a < TAU; a += 0.12) {
      if (r() < 0.55) {
        ctx.lineWidth = r() < 0.2 ? 3 : 1.2;
        ctx.beginPath(); ctx.arc(0, 0, rr, a, a + 0.08 + r() * 0.1); ctx.stroke();
      }
    }
  }
  for (let i = 0; i < 40; i += 1) {
    const a = r() * TAU, r0 = 30 + r() * 120, r1 = r0 + 30 + r() * 90;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.fillRect(Math.cos(a) * r1 - 2, Math.sin(a) * r1 - 2, 4, 4);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const FOUNDATION_SCALE = 1.22;
function buildFoundation() {
  const g = new THREE.Group();
  g.scale.setScalar(FOUNDATION_SCALE);
  scene.add(g);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.75, 0.62, 96), metal(0x8d96a1, 0.7));
  base.position.y = 0.31;
  g.add(base);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(4.5, 0.035, 8, 200), glow(C.cyan, 2.6));
  lip.rotation.x = Math.PI / 2; lip.position.y = 0.63;
  g.add(lip);
  const leds = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 8, 8), glow(0xffffff, 1), 72);
  for (let i = 0; i < 72; i += 1) {
    const a = (i / 72) * TAU;
    leds.setMatrixAt(i, new THREE.Matrix4().makeTranslation(Math.cos(a) * 4.62, 0.36, Math.sin(a) * 4.62));
    leds.setColorAt(i, new THREE.Color(i % 6 === 0 ? C.amber : C.cyan).multiplyScalar(i % 6 === 0 ? 3 : 1.6));
  }
  g.add(leds);

  const slabs = [];
  LAYERS.forEach((layer, i) => {
    const r = slabR(i), y = slabY(i);
    const slab = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.26, 6), glass({ attenuationDistance: 3.2, thickness: 0.3 }));
    slab.position.y = y;
    slab.rotation.y = i * 0.18;
    g.add(slab);
    const edges = new LineSegments2(new LineSegmentsGeometry().fromEdgesGeometry(new THREE.EdgesGeometry(slab.geometry)), lineMat(i === 4 ? C.amber : C.cyan, 1.6, 0.85, 1.8));
    edges.position.copy(slab.position); edges.rotation.copy(slab.rotation);
    g.add(edges);
    const circuit = new THREE.Mesh(new THREE.CircleGeometry(r * 0.86, 6), new THREE.MeshBasicMaterial({
      map: circuitTexture(100 + i), color: new THREE.Color(i === 4 ? C.amber : C.cyan).multiplyScalar(1.1), transparent: true,
      opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
    }));
    circuit.rotation.x = -Math.PI / 2; circuit.rotation.z = i * 0.18 + Math.PI / 6;
    circuit.position.y = y;
    g.add(circuit);
    const label = tag(`${String(layer.n).padStart(2, '0')}  ${layer.name}`, i === 4 ? C.amber : C.ice, 0.24);
    label.position.set(-r - 0.6 - label.geometry.parameters.width / 2, y, 0.4);
    g.add(label);
    g.add(segments([v3(-r * 0.92, y, 0.2), v3(-r - 0.5, y, 0.4)], lineMat(C.ice, 1, 0.5)));
    slabs.push({ slab, circuit, y, r });
  });

  // The energy core through the stack.
  const coreTop = slabY(5) + 1.3;
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, coreTop - 0.6, 16), glow(C.cyan, 4));
  core.position.y = (coreTop + 0.6) / 2;
  g.add(core);
  const halo = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, coreTop - 0.6, 32, 1, true), new THREE.MeshBasicMaterial({
    color: new THREE.Color(C.cyan).multiplyScalar(0.5), transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
  }));
  halo.position.y = core.position.y;
  g.add(halo);
  const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), glass({ thickness: 0.6, attenuationColor: new THREE.Color(0x9fd8ff) }));
  crown.position.y = coreTop + 0.3;
  g.add(crown);
  const crownCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), glow(C.white, 3.2));
  crownCore.position.copy(crown.position);
  g.add(crownCore);

  const rising = new Float32Array(160 * 3);
  const riseGeo = new THREE.BufferGeometry();
  riseGeo.setAttribute('position', new THREE.BufferAttribute(rising, 3));
  const rise = new THREE.Points(riseGeo, pointsMat(C.cyan, 0.09, 2.4));
  rise.frustumCulled = false;
  g.add(rise);
  const seeds = Array.from({ length: 160 }, () => [rand(), 0.15 + rand() * 0.55, rand()]);

  const fig = plate(1800, 330, (ctx) => {
    ctx.textBaseline = 'alphabetic';
    ctx.font = `500 58px ${MONO}`; ctx.letterSpacing = '16px'; ctx.fillStyle = css(C.amber);
    ctx.textAlign = 'center';
    ctx.fillText('FIG. 0', 900, 92);
    ctx.font = `600 132px ${SANS}`; ctx.letterSpacing = '10px'; ctx.fillStyle = '#f2f6fc';
    ctx.fillText('LLM STACK ASSEMBLY', 900, 250);
    ctx.fillStyle = 'rgba(150, 205, 255, 0.75)'; ctx.fillRect(300, 290, 1200, 3);
    ctx.fillStyle = css(C.amber); ctx.fillRect(860, 286, 80, 11);
  }, 6.4);
  fig.position.set(0, coreTop + 1.15, 0);
  g.add(fig);

  updaters.push((t) => {
    for (let i = 0; i < 160; i += 1) {
      const [s, r, ph] = seeds[i];
      const u = fract(s + t / LOOP * 2);
      const a = ph * TAU + u * TAU * 1.5;
      rising.set([Math.cos(a) * r, 0.7 + u * (coreTop - 0.7), Math.sin(a) * r], i * 3);
    }
    riseGeo.attributes.position.needsUpdate = true;
    slabs.forEach(({ circuit }, i) => {
      circuit.material.opacity = 0.38 + 0.3 * (0.5 + 0.5 * Math.sin(TAU * (t / LOOP * 2) - i * 0.9));
    });
    crown.rotation.y = crownCore.rotation.y = TAU * (t / LOOP);
  });
  return { slabs };
}

/* ----------------------------------------------------------------- modules */

const MODULES = [
  { n: 1, title: 'Agentic Browser Orchestrator', layer: 4, pos: v3(-14.2, 12.1, -3.6), build: buildAgentic },
  { n: 2, title: 'Hybrid RAG Retrieval Platform', layer: 3, pos: v3(-13.4, 6.7, 0.4), build: buildRag },
  { n: 3, title: 'LLM Inference Optimization Suite', layer: 2, pos: v3(-6.6, 14.7, -6.8), build: buildInference },
  { n: 4, title: 'Distributed Fine-Tuning Pipeline', layer: 1, pos: v3(6.6, 14.7, -6.8), build: buildTraining },
  { n: 5, title: 'Distributed Evaluation Harness', layer: 5, pos: v3(14.2, 12.1, -3.6), build: buildEvaluation },
  { n: 6, title: 'Cloud-Native MLOps Platform', layer: 0, pos: v3(13.4, 6.7, 0.4), build: buildMlops },
];
const moduleHits = [];

function buildModule(spec) {
  const outer = new THREE.Group();
  outer.position.copy(spec.pos);
  outer.scale.setScalar(1.08);
  scene.add(outer);
  const frame = new THREE.Group();
  outer.add(frame);
  const content = new THREE.Group();
  outer.add(content);

  // Smoked glass that reflects but does not refract: a refracting disc would
  // magnify the foundation's core into a flare on its inner edge.
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.1, 96), new THREE.MeshPhysicalMaterial({
    color: 0x10203a, metalness: 0.2, roughness: 0.22, transparent: true, opacity: 0.6,
    clearcoat: 1, clearcoatRoughness: 0.15, envMapIntensity: 0.7, depthWrite: false,
  }));
  disc.position.y = -1.85;
  frame.add(disc);
  const rimMat = metal(0x8f98a3, 0.75);
  rimMat.envMapIntensity = 0.55;
  rimMat.clearcoat = 0;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.63, 0.06, 12, 160), rimMat);
  rim.rotation.x = Math.PI / 2; rim.position.y = -1.85;
  frame.add(rim);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.016, 8, 160), glow(C.cyan, 2.0));
  ring.rotation.x = Math.PI / 2; ring.position.y = -1.79;
  frame.add(ring);
  const ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.025, 0.02, 0.15), glow(C.ice, 1.4), 72);
  for (let i = 0; i < 72; i += 1) {
    const a = (i / 72) * TAU;
    const m = new THREE.Matrix4().makeRotationY(-a).setPosition(Math.cos(a) * 2.22, -1.79, Math.sin(a) * 2.22);
    ticks.setMatrixAt(i, m);
  }
  frame.add(ticks);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(3.3, 64), new THREE.MeshBasicMaterial({
    map: POOL, color: new THREE.Color(C.cyan).multiplyScalar(0.8), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
  }));
  pool.rotation.x = -Math.PI / 2; pool.position.y = -1.93;
  pool.material.opacity = 0.32;
  frame.add(pool);

  const title = plate(1500, 250, (ctx, w) => {
    ctx.textAlign = 'center';
    ctx.font = `500 44px ${MONO}`; ctx.letterSpacing = '12px'; ctx.fillStyle = css(C.cyan);
    ctx.fillText(`MODULE ${String(spec.n).padStart(2, '0')}`, w / 2, 56);
    ctx.font = `600 74px ${SANS}`; ctx.letterSpacing = '3px'; ctx.fillStyle = '#f1f5fb';
    const lines = fitLines(ctx, spec.title.toUpperCase(), w - 60);
    lines.forEach((line, i) => ctx.fillText(line, w / 2, 140 + i * 82));
  }, 4.9);
  title.position.set(0, -2.75, 1.2);
  frame.add(title);

  const hit = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.7, 4.6, 24), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 0.2;
  hit.userData.spec = spec;
  outer.add(hit);
  moduleHits.push(hit);

  spec.build(content, spec);
  const phase = spec.n * 1.1;
  updaters.push((t) => {
    const s = TAU * (t / LOOP);
    outer.position.y = spec.pos.y + Math.sin(s + phase) * 0.14;
    content.rotation.y = Math.sin(s + phase) * 0.16;
    ring.material.color.setHex(C.cyan).multiplyScalar(spec.hover ? 4 : 2.0);
  });
  spec.group = outer;
  return outer;
}

function glassNode(parent, pos, r, coreHex = C.cyan, coreK = 3) {
  const shell = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24), glass({ thickness: r * 1.4 }));
  shell.position.copy(pos);
  parent.add(shell);
  const core = new THREE.Mesh(new THREE.SphereGeometry(r * 0.38, 16, 12), glow(coreHex, coreK));
  core.position.copy(pos);
  parent.add(core);
  return { shell, core };
}
function labelAt(parent, text, pos, color = C.ice, h = 0.2) {
  const t = tag(text, color, h);
  t.position.copy(pos);
  parent.add(t);
  return t;
}

/* 01 · many agents sharing one memory, acting on a page's DOM. */
function buildAgentic(g) {
  const tree = {
    html: [0.95, 1.35], head: [0.3, 0.6], body: [1.6, 0.6], nav: [0.95, -0.15], form: [1.75, -0.15], main: [2.45, -0.15],
    input: [1.3, -0.9], button: [2.15, -0.9],
  };
  const links = [['html', 'head'], ['html', 'body'], ['body', 'nav'], ['body', 'form'], ['body', 'main'], ['form', 'input'], ['form', 'button']];
  const tileGeo = new RoundedBoxGeometry(0.66, 0.3, 0.07, 2, 0.04);
  const tiles = {};
  for (const [id, [x, y]] of Object.entries(tree)) {
    const active = id === 'button';
    const tile = new THREE.Mesh(tileGeo, active ? glass({ attenuationColor: new THREE.Color(C.amber), attenuationDistance: 0.6 }) : glass());
    tile.position.set(x - 0.35, y, 0.1);
    g.add(tile);
    g.add(placed(boxEdges(0.66, 0.3, 0.07, lineMat(active ? C.amber : C.cyan, active ? 2 : 1.1, active ? 1 : 0.6, active ? 2.6 : 1.6)), tile.position.clone()));
    const label = tag(`<${id}>`, active ? C.amber : C.ice, 0.15, active ? 600 : 500);
    label.position.set(tile.position.x, tile.position.y, 0.19);
    g.add(label);
    tiles[id] = tile.position;
  }
  g.add(segments(links.flatMap(([a, b]) => [tiles[a].clone().add(v3(0, -0.15, 0)), tiles[b].clone().add(v3(0, 0.15, 0))]), lineMat(C.cyan, 1, 0.45)));

  const planner = v3(-1.55, 1.2, 0.3), executor = v3(-0.55, 0.25, 0.75), critic = v3(-1.75, -0.7, 0.35), memory = v3(-1.15, 0.2, -0.75);
  glassNode(g, planner, 0.27);
  glassNode(g, executor, 0.27, C.amber, 3.2);
  glassNode(g, critic, 0.27);
  for (let i = 0; i < 3; i += 1) {
    const slab = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.07, 48), glass({ attenuationColor: new THREE.Color(C.mint) }));
    slab.position.copy(memory).add(v3(0, -0.18 + i * 0.18, 0));
    g.add(slab);
  }
  g.add(placed(new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.012, 6, 64), glow(C.mint, 2.4)), memory.clone().add(v3(0, 0.2, 0)), new THREE.Euler(Math.PI / 2, 0, 0)));
  labelAt(g, 'PLANNER', planner.clone().add(v3(0, 0.46, 0)));
  labelAt(g, 'EXECUTOR', executor.clone().add(v3(0.05, 0.46, 0)), C.amber);
  labelAt(g, 'CRITIC', critic.clone().add(v3(0, -0.45, 0)));
  labelAt(g, 'SHARED MEMORY', memory.clone().add(v3(0, 0.5, 0)), C.mint);

  new Flow(g, bez(planner, executor, 0.4), { count: 8, speed: 0.5 });
  new Flow(g, bez(executor, critic, -0.3), { count: 8, speed: 0.5 });
  new Flow(g, bez(critic, planner, 0, v3(-0.6, 0, 0)), { count: 8, speed: 0.5 });
  new Flow(g, bez(executor, tiles.button.clone().add(v3(-0.33, 0, 0.05)), -0.9, v3(0, 0, 0.5)), { count: 12, color: C.amber, speed: 0.5, k: 3 });
  new Flow(g, bez(tiles.body.clone().add(v3(-0.33, 0, -0.05)), memory.clone().add(v3(0.4, 0.1, 0)), 0.6, v3(0, 0, -0.4)), { count: 12, color: C.mint, speed: 0.375 });
  new Flow(g, bez(memory, planner, 0.2), { count: 6, color: C.mint, speed: 0.375, trail: 0.12 });

  // The executor's pointer, pressing the button.
  const shape = new THREE.Shape();
  shape.moveTo(0, 0); shape.lineTo(0, -0.34); shape.lineTo(0.09, -0.26); shape.lineTo(0.16, -0.4); shape.lineTo(0.21, -0.37); shape.lineTo(0.14, -0.24); shape.lineTo(0.25, -0.24); shape.closePath();
  const cursor = new THREE.Mesh(new THREE.ShapeGeometry(shape), glow(C.amber, 3));
  g.add(cursor);
  const ripples = [0, 1].map(() => {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.225, 48), glow(C.amber, 2.6, { transparent: true, side: THREE.DoubleSide }));
    m.position.copy(tiles.button).add(v3(0, 0, 0.12));
    g.add(m);
    return m;
  });
  updaters.push((t) => {
    const press = fract(t / 2);
    cursor.position.copy(tiles.button).add(v3(0.08 + 0.05 * Math.cos(TAU * press), 0.06 - 0.04 * smooth(0.4, 0.5, press), 0.2));
    ripples.forEach((m, i) => {
      const u = fract(press + i * 0.5);
      m.scale.setScalar(0.6 + u * 2.4);
      m.material.opacity = (1 - u) * 0.9;
    });
  });
}

/* 02 · one query against a vector space, retrieved three ways. */
function buildRag(g, spec) {
  const B = { x: 2.05, y: 1.45, z: 1.35 };
  const centre = v3(0, 0.15, 0);
  g.add(placed(boxEdges(B.x * 2, B.y * 2, B.z * 2, lineMat(C.ice, 1, 0.28)), centre.clone()));
  const clusters = Array.from({ length: 8 }, () => v3((rand() * 2 - 1) * 1.45, (rand() * 2 - 1) * 0.95, (rand() * 2 - 1) * 0.9));
  const all = [];
  for (let i = 0; i < 2600; i += 1) {
    const c = clusters[i % clusters.length];
    const p = v3(c.x + gauss() * 0.36, c.y + gauss() * 0.26, c.z + gauss() * 0.3);
    p.x = THREE.MathUtils.clamp(p.x, -B.x, B.x); p.y = THREE.MathUtils.clamp(p.y, -B.y, B.y); p.z = THREE.MathUtils.clamp(p.z, -B.z, B.z);
    p.add(centre);
    all.push(p);
  }
  // Ranking every document again each frame is this module's main cost, so
  // the lighter pipeline keeps half of each cluster (documents are dealt to
  // the clusters in turn). All are still generated, so the random sequence,
  // and the rest of the scene, stays the same.
  const docs = LITE ? all.filter((_, i) => Math.floor(i / clusters.length) % 2 === 0) : all;
  const N = docs.length;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  docs.forEach((p, i) => pos.set([p.x, p.y, p.z], i * 3));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const cloud = new THREE.Points(geo, new THREE.PointsMaterial({
    size: 0.1, map: DOT, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  }));
  g.add(cloud);

  const top = new Float32Array(30 * 3), topCol = new Float32Array(30 * 3);
  const topGeo = new THREE.BufferGeometry();
  topGeo.setAttribute('position', new THREE.BufferAttribute(top, 3));
  topGeo.setAttribute('color', new THREE.BufferAttribute(topCol, 3));
  const topPts = new THREE.Points(topGeo, new THREE.PointsMaterial({
    size: 0.2, map: DOT, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  }));
  topPts.frustumCulled = false;
  g.add(topPts);

  const query = glassNode(g, v3(), 0.17, C.white, 4);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.012, 8, 64), glow(C.white, 2.4));
  g.add(halo);
  const touch = [0, 1, 2].map(() => {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.33, 64), glow(C.white, 2, { transparent: true, side: THREE.DoubleSide }));
    g.add(m);
    billboards.push(m);
    return m;
  });
  const qLabel = tag('QUERY', C.white, 0.17, 600);
  g.add(qLabel);

  const slice = new THREE.Mesh(new THREE.PlaneGeometry(B.x * 2, B.y * 2), new THREE.MeshBasicMaterial({
    color: new THREE.Color(C.amber).multiplyScalar(0.9), transparent: true, opacity: 0.045, side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
  }));
  g.add(slice);
  const sliceEdge = boxEdges(B.x * 2, B.y * 2, 0.001, lineMat(C.amber, 1.6, 0.9, 2.2));
  g.add(sliceEdge);
  const sphere = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1, 2)), new THREE.LineBasicMaterial({
    color: new THREE.Color(C.cyan).multiplyScalar(1.6), transparent: true, opacity: 0.32, toneMapped: false, depthWrite: false,
  }));
  g.add(sphere);
  const links = new LineSegments2(new LineSegmentsGeometry(), lineMat(C.white, 1.3, 0.75, 2));
  links.frustumCulled = false;
  g.add(links);

  const legend = plate(1500, 110, (ctx) => {
    ctx.font = `500 44px ${MONO}`; ctx.letterSpacing = '8px'; ctx.textBaseline = 'middle';
    let x = 30;
    for (const [label, hex] of [['DENSE', C.cyan], ['BM25', C.amber], ['HYBRID', C.white]]) {
      ctx.fillStyle = css(hex); ctx.beginPath(); ctx.arc(x + 14, 56, 14, 0, TAU); ctx.fill();
      ctx.fillStyle = '#dbe6f5'; ctx.fillText(label, x + 44, 58);
      x += ctx.measureText(label).width + 140;
    }
  }, 3.3);
  legend.position.set(0, -1.38, 1.4);
  g.add(legend);

  spec.query = null; // set by dragging in the interactive view
  const K = 10;
  const q = new THREE.Vector3();
  updaters.push((t) => {
    const s = TAU * (t / LOOP);
    if (spec.query) q.copy(spec.query);
    else q.set(1.25 * Math.sin(s), 0.15 + 0.75 * Math.sin(2 * s + 0.7), 0.85 * Math.cos(s));
    query.shell.position.copy(q); query.core.position.copy(q);
    halo.position.copy(q); halo.rotation.set(Math.PI / 2 + 0.4 * Math.sin(s), s, 0);
    qLabel.position.copy(q).add(v3(0, 0.42, 0));
    touch.forEach((m, i) => {
      const u = fract(t / 2 + i / 3);
      m.position.copy(q);
      m.scale.setScalar(0.7 + u * 2.6);
      m.material.opacity = Math.pow(1 - u, 1.6) * 0.8;
    });

    const dense = docs.map((p, i) => [p.distanceToSquared(q), i]).sort((a, b) => a[0] - b[0]);
    const lexical = docs
      .map((p, i) => [Math.abs(p.z - q.z) < 0.16 ? Math.hypot(p.x - q.x, p.y - q.y) : Infinity, i])
      .filter((d) => d[0] < Infinity)
      .sort((a, b) => a[0] - b[0]);
    const rrf = new Map();
    dense.slice(0, 60).forEach(([, i], r) => rrf.set(i, (rrf.get(i) || 0) + 1 / (20 + r)));
    lexical.slice(0, 60).forEach(([, i], r) => rrf.set(i, (rrf.get(i) || 0) + 1 / (20 + r)));
    const hybrid = [...rrf.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([i]) => i);

    for (let i = 0; i < N; i += 1) {
      const p = docs[i];
      const near = Math.max(0, 1 - p.distanceTo(q) / 2.4);
      col.set([0.3 + near * 0.35, 0.45 + near * 0.45, 0.75 + near * 0.6], i * 3);
    }
    geo.attributes.color.needsUpdate = true;

    let n = 0;
    const put = (i, hex, k) => {
      const c = new THREE.Color(hex).multiplyScalar(k);
      top.set([docs[i].x, docs[i].y, docs[i].z], n * 3);
      topCol.set([c.r, c.g, c.b], n * 3);
      n += 1;
    };
    dense.slice(0, K).forEach(([, i]) => { if (!hybrid.includes(i)) put(i, C.cyan, 2.6); });
    lexical.slice(0, K).forEach(([, i]) => { if (!hybrid.includes(i) && n < 22) put(i, C.amber, 2.6); });
    hybrid.forEach((i) => put(i, C.white, 3.2));
    for (; n < 30; n += 1) { top.set([0, -99, 0], n * 3); topCol.set([0, 0, 0], n * 3); }
    topGeo.attributes.position.needsUpdate = true;
    topGeo.attributes.color.needsUpdate = true;

    slice.position.set(centre.x, centre.y, q.z);
    sliceEdge.position.copy(slice.position);
    sphere.position.copy(q);
    sphere.scale.setScalar(Math.sqrt(dense[K - 1][0]));
    sphere.rotation.y = s;
    links.geometry.dispose();
    links.geometry = new LineSegmentsGeometry().setPositions(hybrid.flatMap((i) => [q.x, q.y, q.z, docs[i].x, docs[i].y, docs[i].z]));
  });
  spec.ragBounds = { centre, B };
}

/* 03 · a network, with its quantised and compiled sections lit. */
function buildInference(g) {
  const xs = [-1.95, -0.98, 0, 0.98, 1.95], counts = [4, 6, 6, 6, 3];
  const layers = xs.map((x, l) => Array.from({ length: counts[l] }, (_, i) => v3(x, 0.15 + ((i + 0.5) / counts[l] - 0.5) * 2.5, (i % 2 ? 0.22 : -0.22) * (l % 2 ? 1 : -1))));
  const section = (l) => (l === 1 || l === 2 ? C.amber : l === 3 || l === 4 ? C.cyan : C.ice);
  layers.forEach((nodes, l) => nodes.forEach((p) => glassNode(g, p, 0.12, section(l), l === 0 ? 1.8 : 2.8)));
  const pairs = [];
  const conns = [];
  for (let l = 0; l < layers.length - 1; l += 1) {
    for (const a of layers[l]) for (const b of layers[l + 1]) { pairs.push(a, b); conns.push([a, b, l]); }
  }
  g.add(segments(pairs, lineMat(C.ice, 0.9, 0.16, 1.2)));

  const box = (x0, x1, hex, label) => {
    const w = x1 - x0;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 2.95, 1.0), new THREE.MeshBasicMaterial({
      color: new THREE.Color(hex).multiplyScalar(0.5), transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
    }));
    m.position.set((x0 + x1) / 2, 0.15, 0);
    g.add(m);
    g.add(placed(boxEdges(w, 2.95, 1.0, lineMat(hex, 1.5, 0.95, 2.2)), m.position.clone()));
    const t = tag(label, hex, 0.22, 600);
    t.position.set((x0 + x1) / 2, 1.88, 0);
    g.add(t);
  };
  box(-1.3, 0.32, C.amber, 'INT8');
  box(0.66, 2.28, C.cyan, 'TRT-LLM');

  const pulsePos = new Float32Array(conns.length * 3), pulseCol = new Float32Array(conns.length * 3);
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(pulsePos, 3));
  pg.setAttribute('color', new THREE.BufferAttribute(pulseCol, 3));
  const pulses = new THREE.Points(pg, new THREE.PointsMaterial({ size: 0.12, map: DOT, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  pulses.frustumCulled = false;
  g.add(pulses);
  const offsets = conns.map(() => rand());

  const gauge = plate(1400, 230, (ctx, w, h, p) => {
    ctx.clearRect(0, 0, w, h);
    ctx.font = `500 38px ${MONO}`; ctx.letterSpacing = '8px'; ctx.fillStyle = '#9fb3cf';
    ctx.fillText('P95 LATENCY', 20, 46);
    ctx.textAlign = 'right'; ctx.fillStyle = css(C.amber); ctx.font = `600 50px ${SANS}`; ctx.letterSpacing = '2px';
    ctx.fillText('−35%', w - 20, 50); ctx.textAlign = 'left';
    const bar = (y, frac, hex, label) => {
      ctx.fillStyle = 'rgba(150, 190, 240, 0.14)'; ctx.fillRect(250, y, 1100, 40);
      ctx.fillStyle = hex; ctx.fillRect(250, y, 1100 * frac, 40);
      ctx.font = `500 32px ${MONO}`; ctx.letterSpacing = '5px'; ctx.fillStyle = '#c8d6ea'; ctx.fillText(label, 20, y + 31);
    };
    bar(90, 1 * ease(p), 'rgba(170, 190, 220, 0.75)', 'BASE');
    bar(160, 0.65 * ease(p - 0.15), css(C.amber), 'OPT');
  }, 3.2);
  gauge.position.set(0, -1.42, 1.25);
  g.add(gauge);
  dynamicPlates.push({ mesh: gauge, progress: (t) => smooth(0.2, 2.2, t) });

  updaters.push((t) => {
    conns.forEach(([a, b, l], i) => {
      const fast = l >= 1;
      const u = fract(t * (fast ? 0.5 : 0.25) + offsets[i]);
      const p = a.clone().lerp(b, u);
      pulsePos.set([p.x, p.y, p.z], i * 3);
      const c = new THREE.Color(section(l + (u > 0.5 ? 1 : 0))).multiplyScalar(2.4 * Math.sin(Math.PI * u));
      pulseCol.set([c.r, c.g, c.b], i * 3);
    });
    pg.attributes.position.needsUpdate = true;
    pg.attributes.color.needsUpdate = true;
  });
}

/* 04 · a grid of GPU nodes, with checkpoints sweeping across it. */
function buildTraining(parent) {
  const g = new THREE.Group();
  g.rotation.x = 0.38;
  g.position.set(0, 0.15, 0.2);
  parent.add(g);
  const cols = 6, rows = 4, tiers = 2;
  const nodeGeo = new RoundedBoxGeometry(0.4, 0.2, 0.4, 2, 0.04);
  const nodes = new THREE.InstancedMesh(nodeGeo, metal(0x9aa3ad, 0.55), cols * rows * tiers);
  const leds = new THREE.InstancedMesh(new THREE.BoxGeometry(0.28, 0.025, 0.02), new THREE.MeshBasicMaterial({ toneMapped: false }), cols * rows * tiers);
  const cells = [];
  let k = 0;
  for (let tier = 0; tier < tiers; tier += 1) {
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const p = v3(-1.85 + c * 0.6, -1.2 + tier * 0.42, -0.9 + r * 0.6);
        nodes.setMatrixAt(k, new THREE.Matrix4().makeTranslation(p.x, p.y, p.z));
        leds.setMatrixAt(k, new THREE.Matrix4().makeTranslation(p.x, p.y + 0.02, p.z + 0.205));
        leds.setColorAt(k, new THREE.Color(C.cyan));
        cells.push({ p, c });
        k += 1;
      }
    }
  }
  g.add(nodes, leds);
  const wires = [];
  for (const { p, c } of cells) {
    if (p.y > -1) {
      if (c < cols - 1) wires.push(p.clone().add(v3(0.2, 0.1, 0)), p.clone().add(v3(0.4, 0.1, 0)));
      if (p.z < 0.8) wires.push(p.clone().add(v3(0, 0.1, 0.2)), p.clone().add(v3(0, 0.1, 0.4)));
    }
  }
  g.add(segments(wires, lineMat(C.cyan, 1.2, 0.6, 2)));
  for (let r = 0; r < rows; r += 1) {
    const z = -0.9 + r * 0.6;
    new Flow(g, new THREE.LineCurve3(v3(-1.85, -0.68, z), v3(1.15, -0.68, z)), { count: 5, speed: 0.25, size: 0.09, trail: 0 });
  }

  const base = new THREE.Mesh(new RoundedBoxGeometry(3.4, 0.2, 2.3, 3, 0.06), glass({ attenuationColor: new THREE.Color(0x9fb8e0), attenuationDistance: 1.5 }));
  base.position.set(-0.35, 0.05, 0);
  g.add(base);
  labelAt(g, 'FROZEN BASE MODEL', v3(-0.35, 0.33, 1.2), C.ice, 0.16);
  const adapters = [0.42, 0.64].map((y) => {
    const a = new THREE.Mesh(new RoundedBoxGeometry(2.6, 0.06, 1.6, 2, 0.02), glow(C.mint, 1.15, { transparent: true, opacity: 0.6 }));
    a.position.set(-0.35, y, 0);
    g.add(a);
    return a;
  });
  labelAt(g, 'LoRA ADAPTERS', v3(-0.35, 0.95, 0), C.mint, 0.16);
  labelAt(g, 'GPU NODES', v3(-0.35, -1.62, 1.35), C.ice, 0.15);

  const sweep = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.0), new THREE.MeshBasicMaterial({
    color: new THREE.Color(C.mint).multiplyScalar(1.4), transparent: true, opacity: 0.22, side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
  }));
  sweep.rotation.y = Math.PI / 2;
  g.add(sweep);
  const sweepEdge = boxEdges(0.001, 1.0, 2.6, lineMat(C.mint, 1.8, 1, 2.6));
  g.add(sweepEdge);

  const shards = Array.from({ length: 6 }, (_, i) => {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.08, 40), glass({ attenuationColor: new THREE.Color(C.mint), attenuationDistance: 0.8 }));
    s.position.set(2.05, -1.3 + i * 0.16, 0.2);
    g.add(s);
    const rimGlow = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.01, 6, 48), glow(C.mint, 2.6));
    rimGlow.rotation.x = Math.PI / 2;
    rimGlow.position.copy(s.position);
    g.add(rimGlow);
    return [s, rimGlow];
  });
  labelAt(g, 'SHARDED CHECKPOINTS', v3(2.05, -0.15, 0.2), C.mint, 0.15);

  updaters.push((t) => {
    const u = fract(t / 2);
    const x = -2.1 + u * 3.5;
    sweep.position.set(x, -0.95, -0.0);
    sweepEdge.position.copy(sweep.position);
    sweep.material.opacity = 0.24 * Math.sin(Math.PI * u);
    cells.forEach(({ p }, i) => {
      const hitNow = Math.max(0, 1 - Math.abs(p.x - x) / 0.35);
      leds.setColorAt(i, new THREE.Color(C.cyan).lerp(new THREE.Color(C.mint), hitNow).multiplyScalar(1.6 + hitNow * 2));
    });
    leds.instanceColor.needsUpdate = true;
    const saved = 2 + Math.floor(t / 2) % 5;
    shards.forEach(([s, r], i) => { s.visible = r.visible = i < saved; });
    adapters.forEach((a, i) => { a.material.opacity = 0.4 + 0.25 * Math.sin(TAU * (t / LOOP) * 2 + i); });
  });
}

/* 05 · recorded traffic replayed against a candidate and a baseline. */
function buildEvaluation(g) {
  const spool = v3(-1.85, 0.1, 0), cand = v3(-0.35, 0.85, 0.2), basel = v3(-0.35, -0.6, 0.2), judge = v3(0.95, 0.15, 0.3), gate = v3(2.05, 0.15, 0.3);
  for (let i = 0; i < 6; i += 1) {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 48), glass());
    d.position.copy(spool).add(v3(0, -0.4 + i * 0.16, 0));
    g.add(d);
  }
  g.add(placed(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 12), glow(C.ice, 2)), spool.clone()));
  const cyl = (p, hex) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.62, 40), glass({ attenuationColor: new THREE.Color(hex), attenuationDistance: 0.9 }));
    m.position.copy(p);
    g.add(m);
    g.add(placed(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.5, 16), glow(hex, 2.6)), p.clone()));
  };
  cyl(cand, C.cyan);
  cyl(basel, C.ice);
  const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), glass({ thickness: 0.7, attenuationColor: new THREE.Color(C.amber), attenuationDistance: 1.2 }));
  prism.position.copy(judge);
  g.add(prism);
  const prismCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 0), glow(C.amber, 3.6));
  prismCore.position.copy(judge);
  g.add(prismCore);
  const arch = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.06, 12, 64, Math.PI), metal());
  arch.position.copy(gate).add(v3(0, -0.55, 0));
  arch.rotation.y = Math.PI / 2;
  g.add(arch);
  const archGlow = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.018, 8, 64, Math.PI), glow(C.mint, 2.6));
  archGlow.position.copy(arch.position); archGlow.rotation.copy(arch.rotation);
  g.add(archGlow);

  new Flow(g, bez(spool, cand, 0.35), { count: 9, color: C.ice, speed: 0.375 });
  new Flow(g, bez(spool, basel, -0.35), { count: 9, color: C.ice, speed: 0.375 });
  new Flow(g, bez(cand, judge, 0.15), { count: 7, color: C.cyan, speed: 0.375 });
  new Flow(g, bez(basel, judge, -0.15), { count: 7, color: C.ice, speed: 0.375, k: 1.6 });
  new Flow(g, bez(judge, gate.clone().add(v3(0.3, 0, 0)), 0.05), { count: 6, color: C.mint, speed: 0.5, k: 3 });

  labelAt(g, 'RECORDED TRAFFIC', spool.clone().add(v3(0, 0.82, 0)));
  labelAt(g, 'CANDIDATE', cand.clone().add(v3(0, 0.55, 0)), C.cyan);
  labelAt(g, 'BASELINE', basel.clone().add(v3(0, -0.55, 0)));
  labelAt(g, 'LLM-AS-JUDGE', judge.clone().add(v3(0, 0.82, 0)), C.amber);
  labelAt(g, 'ROLLOUT GATE', gate.clone().add(v3(0, 0.85, 0)), C.mint);

  updaters.push((t) => {
    const s = TAU * (t / LOOP);
    prism.rotation.y = prismCore.rotation.y = s;
    archGlow.material.color.setHex(C.mint).multiplyScalar(1.8 + 1.6 * Math.max(0, Math.sin(TAU * t / 2)));
  });
}

/* 06 · the delivery loop: features, training, registry, canary, monitoring. */
function buildMlops(g) {
  const tilt = new THREE.Group();
  tilt.rotation.x = -0.36;
  tilt.position.y = -0.85;
  g.add(tilt);
  const R = 1.75;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R, 0.05, 12, 180), metal());
  ring.rotation.x = Math.PI / 2;
  tilt.add(ring);
  const inner = new THREE.Mesh(new THREE.TorusGeometry(R - 0.12, 0.012, 8, 180), glow(C.cyan, 2.4));
  inner.rotation.x = Math.PI / 2;
  tilt.add(inner);
  const stations = ['FEATURES', 'TRAINING', 'REGISTRY', 'CANARY', 'MONITOR'];
  const at = (a, r = R) => v3(Math.cos(a) * r, 0, Math.sin(a) * r);
  stations.forEach((name, i) => {
    const a = (i / stations.length) * TAU + Math.PI / 2;
    const p = at(a);
    const cube = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.44, 0.44, 3, 0.06), glass({ attenuationColor: new THREE.Color(name === 'CANARY' ? C.amber : C.cyan), attenuationDistance: 0.7 }));
    cube.position.copy(p).add(v3(0, 0.25, 0));
    tilt.add(cube);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), glow(name === 'CANARY' ? C.amber : C.cyan, 3));
    core.position.copy(cube.position);
    tilt.add(core);
    const label = tag(name, name === 'CANARY' ? C.amber : C.ice, 0.15);
    label.position.copy(cube.position).add(v3(0, 0.42, 0));
    tilt.add(label);
  });
  const loop = new THREE.EllipseCurve(0, 0, R, R, 0, TAU);
  const ringCurve = new THREE.CurvePath();
  const pts = loop.getPoints(120).map((p) => v3(p.x, 0.05, p.y));
  ringCurve.add(new THREE.CatmullRomCurve3(pts, true));
  new Flow(tilt, ringCurve, { count: 36, speed: 0.125, trail: 0 });
  const canaryA = (3 / 5) * TAU + Math.PI / 2;
  const branch = new THREE.QuadraticBezierCurve3(at(canaryA - 0.35).setY(0.05), at(canaryA, R + 0.75).setY(0.05), at(canaryA + 0.35).setY(0.05));
  new Flow(tilt, branch, { count: 4, color: C.amber, speed: 0.25, k: 3, trail: 0.5 });

  const model = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 0), glass({ thickness: 0.8, attenuationColor: new THREE.Color(C.mint), attenuationDistance: 1.4 }));
  model.position.y = 0.45;
  g.add(model);
  const modelCore = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 0), glow(C.mint, 3.4));
  modelCore.position.copy(model.position);
  g.add(modelCore);
  const wire = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(0.75, 1)), new THREE.LineBasicMaterial({
    color: new THREE.Color(C.mint).multiplyScalar(1.4), transparent: true, opacity: 0.35, toneMapped: false,
  }));
  wire.position.copy(model.position);
  g.add(wire);
  updaters.push((t) => {
    const s = TAU * (t / LOOP);
    model.rotation.set(s * 0.5, s, 0);
    modelCore.rotation.copy(model.rotation);
    wire.rotation.set(-s * 0.5, -s, 0);
  });
}

/* ---------------------------------------------------------- metric cards */

const CARDS = [
  {
    pos: v3(-13.9, 2.1, 4.6), yaw: 0.4, source: 'AGENTIC BROWSER ORCHESTRATOR', value: '12.5k+', unit: 'DAU SUPPORTED',
    caption: 'Daily active users · 1 dot = 100 users', chart: 'dots', hex: C.cyan,
  },
  {
    pos: v3(-8.3, 1.95, 6.9), yaw: 0.22, source: 'HYBRID RAG RETRIEVAL PLATFORM', value: '+24%', unit: 'RAG ACCURACY',
    caption: 'Hybrid retrieval + cross-encoder re-ranking', chart: 'bars', bars: [['BASELINE', 100 / 124], ['HYBRID', 1]], hex: C.mint,
  },
  {
    pos: v3(8.3, 1.95, 6.9), yaw: -0.22, source: 'LLM INFERENCE OPTIMIZATION SUITE', value: '−35%', unit: 'P95 LATENCY',
    caption: 'INT8 / FP8 quantization pipeline', chart: 'bars', bars: [['BASELINE', 1], ['OPTIMISED', 0.65]], hex: C.amber,
  },
  { pos: v3(13.9, 2.1, 4.6), yaw: -0.4, chart: 'touch', hex: C.white },
];

function drawTouch(ctx, w, h, p, t) {
  ctx.clearRect(0, 0, w, h);
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, 'rgba(30, 52, 86, 0.55)'); grad.addColorStop(1, 'rgba(8, 16, 30, 0.35)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(4, 4, w - 8, h - 8, 34); ctx.fill();
  ctx.strokeStyle = 'rgba(160, 210, 255, 0.35)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.fillRect(56, 54, 70, 6);
  ctx.font = `500 30px ${MONO}`; ctx.letterSpacing = '7px'; ctx.fillStyle = '#8fa4c2';
  ctx.fillText('INTERACTIVE', 56, 112);
  ctx.font = `600 96px ${SANS}`; ctx.letterSpacing = '1px'; ctx.fillStyle = '#f5f8fd';
  ctx.fillText('Touch the', 52, 215);
  ctx.fillText('system', 52, 310);
  // A fingertip's ripple.
  const cx = w - 190, cy = 230;
  for (let i = 0; i < 3; i += 1) {
    const u = fract(t / 2 + i / 3);
    ctx.strokeStyle = `rgba(235, 245, 255, ${(1 - u) * 0.85})`; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx, cy, 30 + u * 110, 0, TAU); ctx.stroke();
  }
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(cx, cy, 22, 0, TAU); ctx.fill();
  const rows = [['◎', 'DRAG TO ORBIT THE VIEW'], ['◇', 'TAP A MODULE TO FLY IN'], ['✦', 'DRAG THE QUERY IN 02']];
  rows.forEach(([icon, text], i) => {
    const y = 430 + i * 72;
    ctx.font = `500 34px ${MONO}`; ctx.letterSpacing = '0px'; ctx.fillStyle = css(C.cyan); ctx.fillText(icon, 56, y);
    ctx.letterSpacing = '6px'; ctx.font = `500 30px ${MONO}`; ctx.fillStyle = '#d5e1f2'; ctx.fillText(text, 112, y);
  });
  ctx.font = `400 28px ${MONO}`; ctx.letterSpacing = '4px'; ctx.fillStyle = '#7f92ae';
  ctx.fillText('ORBIT · FOCUS · QUERY', 56, h - 62);
}

function drawCard(card) {
  if (card.chart === 'touch') return (ctx, w, h, p, t) => drawTouch(ctx, w, h, p, t);
  return (ctx, w, h, p) => {
    ctx.clearRect(0, 0, w, h);
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, 'rgba(30, 52, 86, 0.55)'); grad.addColorStop(1, 'rgba(8, 16, 30, 0.35)');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.roundRect(4, 4, w - 8, h - 8, 34); ctx.fill();
    ctx.strokeStyle = 'rgba(160, 210, 255, 0.35)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = css(card.hex); ctx.fillRect(56, 54, 70, 6);

    ctx.font = `500 30px ${MONO}`; ctx.letterSpacing = '7px'; ctx.fillStyle = '#8fa4c2';
    ctx.fillText(card.source, 56, 112);
    ctx.font = `600 190px ${SANS}`; ctx.letterSpacing = '0px'; ctx.fillStyle = '#f5f8fd';
    const shown = card.chart === 'dots'
      ? `${(12.5 * ease(p)).toFixed(1)}k${p > 0.98 ? '+' : ''}`
      : card.value;
    ctx.fillText(shown, 48, 300);
    ctx.font = `600 50px ${SANS}`; ctx.letterSpacing = '6px'; ctx.fillStyle = css(card.hex);
    ctx.fillText(card.unit, 56, 372);

    const top = 420;
    if (card.chart === 'dots') {
      const lit = Math.round(125 * ease(p));
      for (let i = 0; i < 125; i += 1) {
        const cx = 70 + (i % 25) * 37, cy = top + 28 + Math.floor(i / 25) * 37;
        ctx.beginPath(); ctx.arc(cx, cy, 11, 0, TAU);
        ctx.fillStyle = i < lit ? css(card.hex) : 'rgba(150, 190, 240, 0.16)';
        ctx.fill();
      }
    } else {
      card.bars.forEach(([label, frac], i) => {
        const y = top + 20 + i * 92;
        ctx.font = `500 30px ${MONO}`; ctx.letterSpacing = '6px'; ctx.fillStyle = '#c3d1e6';
        ctx.fillText(label, 56, y + 34);
        ctx.fillStyle = 'rgba(150, 190, 240, 0.14)'; ctx.fillRect(330, y, 620, 46);
        const f = frac * ease(p * 1.25 - i * 0.25);
        ctx.fillStyle = i === card.bars.length - 1 ? css(card.hex) : 'rgba(175, 195, 225, 0.7)';
        ctx.fillRect(330, y, 620 * f, 46);
        ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillRect(330 + 620 * f - 4, y - 6, 4, 58);
      });
    }
    ctx.font = `400 28px ${MONO}`; ctx.letterSpacing = '4px'; ctx.fillStyle = '#7f92ae';
    ctx.fillText(card.caption.toUpperCase(), 56, h - 62);
  };
}

function buildCards() {
  for (const card of CARDS) {
    const g = new THREE.Group();
    g.position.copy(card.pos);
    g.rotation.y = card.yaw;
    g.rotation.x = -0.06;
    scene.add(g);
    const W = 3.7, H = (3.7 * 720) / 1040;
    const pane = new THREE.Mesh(new RoundedBoxGeometry(W + 0.12, H + 0.12, 0.08, 3, 0.1), glass({ roughness: 0.16, thickness: 0.12, attenuationDistance: 5 }));
    g.add(pane);
    const face = plate(1040, 720, drawCard(card), W, { billboard: false, k: 1.15 });
    face.position.z = 0.05;
    g.add(face);
    dynamicPlates.push({ mesh: face, progress: (t) => smooth(0.3, 2.6, t), live: card.chart === 'touch' });
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, card.pos.y - H / 2, 12), metal());
    stand.position.y = -(card.pos.y - H / 2) / 2 - H / 2;
    g.add(stand);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.08, 40), metal());
    foot.position.y = -card.pos.y + 0.04;
    g.add(foot);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(2.2, 48), new THREE.MeshBasicMaterial({
      map: POOL, color: new THREE.Color(card.hex).multiplyScalar(0.5), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
    }));
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = -card.pos.y + 0.03;
    g.add(pool);
  }
}

/* ----------------------------------------------------------------- trails */

function buildTrails() {
  for (const spec of MODULES) {
    const i = spec.layer;
    const dir = v3(spec.pos.x, 0, spec.pos.z).normalize();
    const start = v3(dir.x * slabR(i) * 0.95, slabY(i), dir.z * slabR(i) * 0.95).multiplyScalar(FOUNDATION_SCALE);
    const end = spec.pos.clone().add(v3(0, -1.95 * 1.08, 0));
    const c1 = start.clone().add(dir.clone().multiplyScalar(3.2)).add(v3(0, 0.3, 0));
    const c2 = end.clone().add(v3(0, -2.6, 0)).add(dir.clone().multiplyScalar(-1.2));
    const curve = new THREE.CubicBezierCurve3(start, c1, c2, end);
    const color = spec.n === 1 ? C.amber : C.cyan;
    new Flow(scene, curve, { count: 16, color, speed: 0.25, size: 0.13, trail: 0.32 });
  }
}

/* ------------------------------------------------------------ orbit cue */

// A dashed orbit path on the floor, with arrows: the view moves around FIG. 0.
function buildOrbitCue() {
  const R = 9.6;
  const pts = Array.from({ length: 241 }, (_, i) => { const a = (i / 240) * TAU; return v3(Math.cos(a) * R, 0.03, Math.sin(a) * R); });
  const mat = new LineMaterial({ color: new THREE.Color(C.ice).multiplyScalar(1.3), linewidth: 1.4, worldUnits: false, dashed: true, dashSize: 0.5, gapSize: 0.35, transparent: true, opacity: 0.55, depthWrite: false });
  mat.resolution.set(view.w, view.h);
  lineMats.push(mat);
  const ring = polyline(pts, mat);
  ring.computeLineDistances();
  scene.add(ring);
  const arrow = new THREE.Shape();
  arrow.moveTo(0, 0.42); arrow.lineTo(0.3, -0.2); arrow.lineTo(0, -0.05); arrow.lineTo(-0.3, -0.2); arrow.closePath();
  const arrows = [];
  for (const a of [0.42, Math.PI - 0.42, Math.PI + 0.9, -0.9]) {
    const m = new THREE.Mesh(new THREE.ShapeGeometry(arrow), glow(C.cyan, 2.2, { transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(Math.cos(a) * R, 0.04, Math.sin(a) * R);
    m.rotation.z = -a;
    scene.add(m);
    arrows.push([m, a]);
  }
  const cue = tag('ORBIT', C.cyan, 0.3, 600);
  cue.position.set(Math.cos(0.7) * (R + 0.2), 0.5, Math.sin(0.7) * (R + 0.2));
  scene.add(cue);
  updaters.push((t) => {
    mat.dashOffset = -t * 0.9;
    arrows.forEach(([m, a]) => { m.material.opacity = 0.5 + 0.4 * Math.sin(TAU * (t / 2) - a); });
  });
}

/* ------------------------------------------------------------------ build */

buildStudio();
buildOrbitCue();
buildFoundation();
MODULES.forEach(buildModule);
buildCards();
buildTrails();

/* ---------------------------------------------------------------- camera */

const controls = RENDER ? null : new OrbitControls(camera, renderer.domElement);
function placeCamera(t) {
  const az = Math.sin(TAU * (t / LOOP)) * 0.17;
  const el = ORBIT.elevation + Math.sin(TAU * (t / LOOP) * 2) * 0.012;
  camera.position.set(
    TARGET.x + Math.sin(az) * Math.cos(el) * ORBIT.radius,
    TARGET.y + Math.sin(el) * ORBIT.radius,
    TARGET.z + Math.cos(az) * Math.cos(el) * ORBIT.radius,
  );
  camera.lookAt(TARGET);
}
placeCamera(Number(params.get('t') || 0));
if (controls) {
  controls.target.copy(TARGET);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 12;
  controls.maxDistance = Math.max(48, ORBIT.radius * 1.25);
  controls.minPolarAngle = 0.9;
  controls.maxPolarAngle = 1.62;
  if (COARSE) {
    // One finger turns the view, more gently than a mouse; nothing slides
    // the assembly off-centre.
    controls.enablePan = false;
    controls.rotateSpeed = 0.6;
    controls.dampingFactor = 0.08;
  }
  if (EMBED) {
    // The wheel scrolls the page, and on touch a vertical swipe does too;
    // a sideways swipe or a drag still orbits.
    controls.enableZoom = false;
    renderer.domElement.style.touchAction = 'pan-y';
    // A swipe that scrolls the page starts as a drag on the scene; with the
    // tilt fixed, scrolling past no longer nudges the camera up and down.
    if (COARSE) {
      const { phi } = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      controls.minPolarAngle = controls.maxPolarAngle = phi;
    }
  }
  controls.update();
}

/* ----------------------------------------------------------------- frame */

const tmpQ = new THREE.Quaternion();
function update(t) {
  for (const fn of updaters) fn(t);
  // A plate is redrawn and uploaded only when it changes: the charts once
  // they have grown in, never again. The one that moves all the time is
  // redrawn on every other frame in the lighter pipeline (15 times a second
  // at 30): counted in frames, so frame timing never decides it.
  for (const d of dynamicPlates) {
    const p = d.progress(t);
    if (d.live ? LITE && (d.frames = (d.frames ?? 0) + 1) % 2 === 0 : p === d.drawn) continue;
    d.drawn = p;
    const { ctx, tex, draw, w, h } = d.mesh.userData;
    draw(ctx, w, h, p, t);
    tex.needsUpdate = true;
  }
  for (const b of billboards) {
    b.parent.getWorldQuaternion(tmpQ);
    b.quaternion.copy(tmpQ.invert().multiply(camera.quaternion));
  }
}

if (TILE) {
  // Match the 1080p-based sizes of lines and points to the full frame's scale.
  const [, , , h, fullW, fullH] = TILE;
  lineMats.forEach((m) => { m.linewidth *= fullH / 1080; });
  const seen = new Set();
  scene.traverse((o) => {
    if (o.isPoints && !seen.has(o.material)) { seen.add(o.material); o.material.size *= fullH / h; }
  });
  camera.aspect = fullW / fullH;
}

const bloomSource = TILE ? new THREE.WebGLRenderTarget(1920, 1080, { type: THREE.HalfFloatType, samples: 4 }) : null;
const bloomClean = TILE ? new THREE.WebGLRenderTarget(1920, 1080, { type: THREE.HalfFloatType }) : null;

window.renderFrame = async (t) => {
  placeCamera(t);
  if (TILE) {
    // The whole frame at 1080p, bloomed: the glow every tile will share.
    const [x, y, w, h, fullW, fullH] = TILE;
    camera.clearViewOffset();
    update(t);
    setBloomSize(1920, 1080);
    renderer.setRenderTarget(bloomSource);
    renderer.clear();
    renderer.render(scene, camera);
    sanitize.render(renderer, bloomClean, bloomSource);
    bloom.render(renderer, null, bloomClean, 0, false);
    tileBloom.uniforms.tBloom.value = bloom.renderTargetsHorizontal[0].texture;
    tileBloom.uniforms.offset.value.set(x / fullW, 1 - (y + h) / fullH);
    tileBloom.uniforms.scale.value.set(w / fullW, h / fullH);
    renderer.setRenderTarget(null);
    camera.setViewOffset(fullW, fullH, x, y, w, h);
  }
  update(t);
  composer.render();
  renderer.getContext().finish();
  return true;
};
window.sceneReady = true;

if (!RENDER) {
  // Interactive: orbit, pick a module to fly to it, drag the RAG query.
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const rag = MODULES.find((m) => m.n === 2);
  let focus = null, dragging = false;
  const pointer = (e) => ndc.set((e.clientX / view.w) * 2 - 1, -(e.clientY / view.h) * 2 + 1);
  const pick = (e) => {
    raycaster.setFromCamera(pointer(e), camera);
    return raycaster.intersectObjects(moduleHits, false)[0]?.object.userData.spec ?? null;
  };
  renderer.domElement.addEventListener('pointermove', (e) => {
    if (dragging) {
      raycaster.setFromCamera(pointer(e), camera);
      const g = rag.group;
      const centre = g.localToWorld(rag.ragBounds.centre.clone());
      const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()), centre);
      const hit = raycaster.ray.intersectPlane(plane, new THREE.Vector3());
      if (hit) {
        const local = g.children[1].worldToLocal(hit);
        const { B } = rag.ragBounds;
        local.x = THREE.MathUtils.clamp(local.x, -B.x, B.x);
        local.y = THREE.MathUtils.clamp(local.y, -B.y + 0.15, B.y + 0.15);
        local.z = THREE.MathUtils.clamp(local.z, -B.z, B.z);
        rag.query = local;
        dirty = true;
      }
      return;
    }
    const spec = pick(e);
    if (MODULES.some((m) => m.hover !== (m === spec))) dirty = true;
    MODULES.forEach((m) => { m.hover = m === spec; });
    renderer.domElement.style.cursor = spec ? 'pointer' : 'grab';
  });
  renderer.domElement.addEventListener('pointerdown', (e) => {
    const spec = pick(e);
    if (spec === rag && focus === rag) { dragging = true; controls.enabled = false; }
  });
  window.addEventListener('pointerup', () => { if (dragging) { dragging = false; controls.enabled = true; } });
  renderer.domElement.addEventListener('click', (e) => {
    const spec = pick(e);
    if (!spec || spec === focus) return;
    focus = spec;
    flyTo(spec.group.position.clone().add(v3(0, -0.2, 0)), 13);
  });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') { focus = null; flyTo(TARGET.clone(), ORBIT.radius); } });
  renderer.domElement.addEventListener('dblclick', () => { focus = null; flyTo(TARGET.clone(), ORBIT.radius); });

  let fly = null;
  function flyTo(to, distance) {
    const dir = camera.position.clone().sub(controls.target).normalize();
    fly = { from: controls.target.clone(), to, camFrom: camera.position.clone(), camTo: to.clone().add(dir.multiplyScalar(distance)), t0: performance.now() };
  }

  const resize = () => {
    renderer.setSize(view.w, view.h);
    composer.setSize(view.w, view.h);
    lineMats.forEach((m) => m.resolution.set(view.w, view.h));
  };
  addEventListener('resize', () => {
    const { w, h } = view;
    measure();
    if (view.w === w && view.h === h) return;
    fitView();
    resize();
    dirty = true;
  });

  // Time starts at T0 on the first frame, which then matches the still it replaces.
  let start = -1;
  // The sway's own clock runs only while frames are drawn, so after the scene
  // was scrolled away or the tab hidden it picks up where it stopped.
  let swayT = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // With reduced motion nothing moves on its own, so a frame is drawn only
  // when the view changes. Scrolled out of view, nothing is drawn at all.
  let dirty = true;
  let onscreen = true;
  controls.addEventListener('change', () => { dirty = true; });

  // A portrait screen cannot hold the whole assembly. Left alone, the view
  // drifts slowly from side to side, so the modules at the edges come into
  // sight; a touch hands the camera over, and the drift eases back in a few
  // seconds after it.
  const SWAY = 0.36, SWAY_PERIOD = 28;
  let touching = false;
  let idleSince = -Infinity;
  controls.addEventListener('start', () => { touching = true; });
  controls.addEventListener('end', () => { touching = false; idleSince = performance.now(); });
  const offset = new THREE.Vector3();
  const spherical = new THREE.Spherical();
  function sway(now, t, dt) {
    if (reduced || touching || focus || fly || view.w / view.h >= 0.9) return;
    const weight = smooth(4000, 9000, now - idleSince);
    if (!weight) return;
    offset.copy(camera.position).sub(controls.target);
    spherical.setFromVector3(offset);
    const gap = SWAY * Math.sin(TAU * (t / SWAY_PERIOD)) - spherical.theta;
    spherical.theta += Math.atan2(Math.sin(gap), Math.cos(gap)) * weight * (1 - Math.exp(-dt / 0.6));
    camera.position.copy(controls.target).add(offset.setFromSpherical(spherical));
  }

  // A device that cannot hold the frame rate draws fewer pixels, a step at a
  // time, rather than stutter: steady motion matters more than sharpness.
  const steps = [1.25, 1].filter((p) => p < DPR);
  let pace = 0, paced = 0, lastDrawn = 0;
  function adapt(now, budget) {
    const dt = now - lastDrawn;
    lastDrawn = now;
    // A long gap is a pause (scrolled away, another tab), not a slow frame.
    if (dt > 400) { pace = 0; paced = 0; return; }
    // Each sample is capped, so one hitch cannot tip the average: it takes
    // several slow frames in a row.
    const sample = Math.min(dt, budget * 2);
    pace = pace ? pace * 0.92 + sample * 0.08 : sample;
    paced += 1;
    if (paced > 60 && pace > budget && steps.length) {
      renderer.setPixelRatio(steps.shift());
      composer.setPixelRatio(renderer.getPixelRatio());
      resize();
      pace = 0; paced = 0;
    }
  }

  // If the GPU drops the context, the still comes back in place of the scene
  // until the browser restores it. three re-uploads textures and buffers on
  // its own; the environment map was drawn on the GPU, so it is drawn again.
  // Every shader is compiled again, off the main thread where the browser
  // can, before the scene replaces the still, as it was at startup.
  let lost = false, losses = 0;
  renderer.domElement.addEventListener('webglcontextlost', () => {
    lost = true;
    losses += 1;
    lastDrawn = 0;
    document.body.classList.remove('ready');
  });
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    const loss = losses;
    scene.environment = studioEnvironment();
    renderer.compileAsync(scene, camera).then(() => {
      // Lost again while compiling: wait for the next restore.
      if (loss !== losses || renderer.getContext().isContextLost()) return;
      lost = false;
      dirty = true;
    }).catch(() => {}); // the still stays
  });
  if ('IntersectionObserver' in window) {
    // Below 15% in view counts as scrolled away: the portfolio's own drawings
    // start at the same point, so the two never draw at once.
    new IntersectionObserver((entries) => {
      onscreen = entries.some((entry) => entry.intersectionRatio >= 0.15);
      // The first frame back is then a pause to adapt(), not a slow frame.
      if (!onscreen) lastDrawn = 0;
      dirty = true;
    }, { threshold: [0, 0.15, 0.5] }).observe(renderer.domElement);
  }
  // Framed as the first screen, or on a phone, it draws at most 30 frames a
  // second: the motion is slow, an even 30 looks steadier than a rate that
  // wavers below 60, and the page around it keeps its share of the device.
  const minFrameMs = EMBED || LITE ? 1000 / 30 - 2 : 0;
  // Below about 21 frames a second, adapt() steps the resolution down.
  const budget = (1000 / 30) * 1.4;
  let lastFrame = 0;
  // Compile every material before the first frame. Where the browser can
  // compile in parallel this happens off the main thread, so the page around
  // the scene does not stall while the shaders build.
  update(0);
  await renderer.compileAsync(scene, camera);

  renderer.setAnimationLoop((now) => {
    if (!onscreen || lost) return;
    if (reduced && !dirty && !fly) return;
    if (now - lastFrame < minFrameMs) return;
    const dt = Math.min(0.1, (now - lastFrame) / 1000);
    lastFrame = now;
    dirty = false;
    if (!reduced) adapt(now, budget);
    // The frame's own timestamp, not the moment this code runs: frames then
    // advance in even steps, and the motion does not judder.
    if (start < 0) start = now;
    const t = T0 + (reduced ? 0 : (now - start) / 1000);
    if (fly) {
      const u = ease((performance.now() - fly.t0) / 1100);
      controls.target.lerpVectors(fly.from, fly.to, u);
      camera.position.lerpVectors(fly.camFrom, fly.camTo, u);
      if (u >= 1) fly = null;
    }
    if (!reduced) swayT += dt;
    sway(now, swayT, dt);
    controls.update();
    update(t);
    composer.render();
    if (!document.body.classList.contains('ready')) document.body.classList.add('ready');
  });
}
