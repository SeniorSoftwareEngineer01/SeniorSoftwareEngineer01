// One set of glazed zellige tiles that rebuilds itself for every chapter of the page.
// Each formation is a list of places for the same stars and crosses, laid out in a local plane
// (x, y across it, z standing off it). Scrolling blends one formation into the next.
import * as THREE from 'three';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

const TAU = Math.PI * 2;
const N = 640;                       // stars, and as many crosses
const STRIDE = 10;                   // x y z rx ry rz scale r g b
const INNER = 0.5 * Math.cos(Math.PI / 4) / Math.cos(Math.PI / 8);
export const SCENES = ['gate', 'floor', 'engine', 'page', 'map', 'voice', 'word', 'frieze', 'lantern', 'rosette'];

const hex = (h) => new THREE.Color(h);
const C = {
  clay: hex(0xc4512d), saffron: hex(0xe6a52c), cobalt: hex(0x2450bd), emerald: hex(0x12775b),
  ivory: hex(0xf7f0e2), night: hex(0x241e28), sky: hex(0x5f8be0), deep: hex(0x17357f), rose: hex(0xdf8a63),
};

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
const mix = (a, b, k) => a + (b - a) * k;
const rand = (a, b = 0) => { const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); };

/* ---------- the two tiles ---------- */
function starPoints() {
  return Array.from({ length: 16 }, (_, k) => {
    const r = k % 2 ? INNER : 0.5, a = k * Math.PI / 8;
    return new THREE.Vector2(r * Math.cos(a), r * Math.sin(a));
  });
}
// The cross is whatever four neighbouring stars leave uncovered.
function crossPoints() {
  const pts = [];
  [[1, 0, 8], [1, 1, 12], [0, 1, 0], [0, 0, 4]].forEach(([cx, cy, start]) => {
    for (let k = 0; k < 4; k++) {
      const i = (start - k + 16) % 16, r = i % 2 ? INNER : 0.5, a = i * Math.PI / 8;
      pts.push(new THREE.Vector2(cx + r * Math.cos(a) - 0.5, cy + r * Math.sin(a) - 0.5));
    }
  });
  return pts;
}
function tileGeometry(points) {
  const depth = 0.12;
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(points), {
    depth, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelOffset: -0.045, bevelSegments: 2,
  });
  g.translate(0, 0, -depth / 2);
  return g;
}

/* ---------- formations ---------- */
class Set3 {
  constructor() { this.data = [new Float32Array(N * STRIDE), new Float32Array(N * STRIDE)]; this.n = [0, 0]; }
  put(kind, x, y, z, color, s = 1, rx = 0, ry = 0, rz = 0) {
    const i = this.n[kind];
    if (i >= N) return -1;
    this.data[kind].set([x, y, z, rx, ry, rz, s, color.r, color.g, color.b], i * STRIDE);
    this.n[kind]++;
    return i;
  }
  // unused tiles shrink away near the middle of the formation
  done() {
    for (const k of [0, 1]) for (let i = this.n[k]; i < N; i++) {
      const o = i * STRIDE, src = this.n[k] ? (i % this.n[k]) * STRIDE : -1;
      this.data[k].set(src < 0 ? [0, 0, 0, 0, 0, 0, 0, 1, 1, 1] : this.data[k].subarray(src, src + STRIDE), o);
      this.data[k][o + 6] = 0;
    }
    return this;
  }
}

// A horseshoe gate in a tiled facade, with smaller gates behind it.
const archEdge = (x, y, R = 3.5) => {
  const round = Math.hypot(x, y - 1.1) - R;
  return y > 0 ? round : Math.min(round, Math.abs(x) - R * 0.86);
};
function gate() {
  const f = new Set3();
  for (let layer = 0; layer < 4; layer++) {
    const z = -layer * 5, reach = layer ? 1.9 : 99;
    for (let i = -7; i <= 7; i++) for (let j = -8; j <= 7; j++) {
      for (const kind of [0, 1]) {
        const x = i + kind / 2, y = j + kind / 2;
        if (kind && (i === 7 || j === 7)) continue;
        const d = archEdge(x, y);
        if (d < 0.35 || d > reach) continue;
        let c;
        if (layer) c = kind ? C.ivory : [C.cobalt, C.emerald, C.saffron, C.cobalt][layer];
        else if (kind) c = d < 1.25 ? C.night : C.ivory;
        else if (d < 1.25) c = C.saffron;
        else if (Math.abs(i) === 7 || j === 7 || j === -8) c = C.night;
        else c = i % 4 === 0 && ((j % 4) + 4) % 4 === 0 ? C.saffron : (i + j) % 2 ? C.cobalt : C.emerald;
        f.put(kind, x, y, z, c);
      }
    }
  }
  return f.done();
}

// A courtyard floor with a medallion at its centre.
function floor() {
  const f = new Set3();
  for (let i = -12; i <= 12; i++) for (let j = -12; j <= 12; j++) for (const kind of [0, 1]) {
    const x = i + kind / 2, y = j + kind / 2;
    const d = Math.max(Math.abs(x), Math.abs(y), (Math.abs(x) + Math.abs(y)) * 0.72);
    const ring = Math.round(d);
    const c = kind ? (ring === 4 || ring === 9 ? C.night : C.ivory)
      : ring === 0 ? C.saffron : ring <= 3 ? (ring % 2 ? C.clay : C.saffron) : ring <= 5 ? C.cobalt
      : ring <= 8 ? ((i + j) % 2 ? C.emerald : C.cobalt) : ((i + j) % 2 ? C.clay : C.saffron);
    f.put(kind, x, y, 0, c);
  }
  return f.done();
}

// Eight layers of weights. One at a time slides out to be read.
const LAYERS = 8, SIDE = 7;
function engine() {
  const f = new Set3();
  for (let k = 0; k < LAYERS; k++) for (let i = 0; i < SIDE; i++) for (let j = 0; j < SIDE; j++) {
    const x = i - 3, y = j - 3, z = (k - 3.5) * 1.15;
    f.put(0, x, y, z, rand(i + k * 9, j) > 0.5 ? C.clay : C.rose);
    if (i < SIDE - 1 && j < SIDE - 1) f.put(1, x + 0.5, y + 0.5, z, C.ivory);
  }
  return f.done();
}

// A page with right-to-left lines, a table with one cited cell, and a stamp lifted off the sheet.
const PW = 15, PH = 20;
let cited = [], stamp = [];
function page() {
  const f = new Set3();
  cited = []; stamp = [];
  const lineLength = { 1: 7, 3: 13, 4: 12, 5: 13, 6: 8, 15: 13, 16: 11, 17: 12 };
  for (let j = 0; j < PH; j++) for (let i = 0; i < PW; i++) {
    const x = i - (PW - 1) / 2, y = (PH - 1) / 2 - j, fromRight = PW - 1 - i;
    let c = C.ivory, z = 0;
    const len = lineLength[j];
    if (len && fromRight >= 1 && fromRight <= len) { c = j === 1 ? C.clay : C.night; z = 0.14; }
    if (j >= 8 && j <= 13 && i >= 1 && i <= 13) {
      if (j === 8) { c = C.cobalt; z = 0.14; }
      else if ((i - 1) % 4 === 0) { c = C.sky; z = 0.06; }
    }
    const isCited = j === 11 && i >= 6 && i <= 8;
    if (isCited) { c = C.saffron; z = 0.5; }
    const n = f.put(0, x, y, z, c);
    if (isCited) cited.push(n);
    if (i < PW - 1 && j < PH - 1) f.put(1, x + 0.5, y - 0.5, 0, C.ivory);
  }
  const sx = -4.2, sy = -6.6;
  stamp.push(f.put(0, sx, sy, 2, C.clay, 1.7));
  for (const [count, r, s] of [[8, 1.45, 0.72], [16, 2.35, 0.66]]) for (let k = 0; k < count; k++) {
    const a = k / count * TAU;
    stamp.push(f.put(0, sx + Math.cos(a) * r, sy + Math.sin(a) * r, 2, C.clay, s, 0, 0, a));
  }
  return f.done();
}

// City blocks, stops, and the route laid over the streets in two ways.
const DEPOT = [0, 0];
const STOPS = [[-8, 4], [-5, 5], [-1, 4], [4, 5], [8, 2], [7, -3], [3, -5], [-3, -4], [-7, -2]];
const walk = (points, step = 0.72) => {
  const out = [];
  for (let n = 0; n + 1 < points.length; n++) {
    const [ax, ay] = points[n], [bx, by] = points[n + 1];
    for (const [px, py, qx, qy] of [[ax, ay, bx, ay], [bx, ay, bx, by]]) {
      const l = Math.hypot(qx - px, qy - py), c = Math.round(l / step);
      for (let k = 0; k < c; k++) out.push([mix(px, qx, k / c), mix(py, qy, k / c)]);
    }
  }
  return out;
};
const SPOKES = STOPS.flatMap(([x, y]) => [...walk([DEPOT, [x, y]]), ...walk([[0.45, 0.45], [x + 0.45, y + 0.45]])]);
const LOOP = walk([DEPOT, [-7, -2], [-8, 4], [-5, 5], [-1, 4], [4, 5], [8, 2], [7, -3], [3, -5], [-3, -4], DEPOT]);
const ROUTE = Math.max(SPOKES.length, LOOP.length);
let routeFrom = 0;
function map() {
  const f = new Set3();
  for (let i = -10; i <= 10; i++) for (let j = -7; j <= 7; j++) {
    const r = rand(i + 31, j);
    f.put(0, i + 0.5, j + 0.5, -0.1 - r * 0.25, r > 0.82 ? C.emerald : r > 0.4 ? C.deep : C.cobalt, 0.7);
  }
  routeFrom = f.n[0];
  for (let k = 0; k < ROUTE; k++) f.put(0, 0, 0, 0.4, C.saffron, 0.62);
  f.put(1, 0, 0, 0.9, C.clay, 2.4);
  STOPS.forEach(([x, y]) => f.put(1, x, y, 0.8, C.ivory, 1.7));
  return f.done();
}

// A voice on one side, tidy lines of notes on the other.
const COLS = 21, HIGH = 13;
function voice() {
  const f = new Set3();
  for (let i = 0; i < COLS; i++) for (let j = 0; j < HIGH; j++)
    f.put(0, -12 + i * 0.62, (j - 6) * 0.62, 0, Math.abs(j - 6) < 2 ? C.clay : Math.abs(j - 6) < 4 ? C.cobalt : C.night, 0.6);
  [15, 11, 14, 8, 13, 10].forEach((len, row) => {
    const y = 3.4 - row * 1.35;
    f.put(1, 2.6, y, 0.1, row % 3 === 1 ? C.emerald : C.clay, 1.1);
    for (let k = 0; k < len; k++) f.put(0, 3.8 + k * 0.56, y, 0, C.night, 0.54);
  });
  return f.done();
}

// Any short word, set in true star-and-cross lattice.
function word(text, family) {
  const f = new Set3();
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
  const font = `800 200px ${family}`;
  g.font = font;
  const m = g.measureText(text);
  const w = Math.ceil(m.actualBoundingBoxLeft + m.actualBoundingBoxRight) + 8;
  const h = Math.ceil(m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) + 8;
  c.width = Math.max(8, w); c.height = Math.max(8, h);
  g.font = font; g.fillStyle = '#000';
  g.fillText(text, 4 + m.actualBoundingBoxLeft, 4 + m.actualBoundingBoxAscent);
  const px = g.getImageData(0, 0, c.width, c.height).data;
  const ink = (x, y) => { x |= 0; y |= 0; return x >= 0 && y >= 0 && x < c.width && y < c.height && px[(y * c.width + x) * 4 + 3] > 110; };
  // finest lattice the tiles can fill
  let step = 7, pts;
  for (; step < 60; step += 0.5) {
    pts = [[], []];
    for (let y = step / 2; y < c.height; y += step) for (let x = step / 2; x < c.width; x += step) {
      if (ink(x, y)) pts[0].push([x, y]);
      if (ink(x + step / 2, y + step / 2)) pts[1].push([x + step / 2, y + step / 2]);
    }
    if (pts[0].length <= N && pts[1].length <= N) break;
  }
  const unit = Math.min(24 / c.width, 9 / c.height);
  pts.forEach((list, kind) => list.forEach(([x, y]) => {
    const r = rand(x, y);
    f.put(kind, (x - c.width / 2) * unit, (c.height / 2 - y) * unit, 0,
      kind ? C.saffron : r > 0.9 ? C.saffron : C.ivory, step * unit * 1.02);
  }));
  f.size = [c.width * unit, c.height * unit];
  return f.done();
}

function frieze() {
  const f = new Set3();
  for (let i = 0; i < 4; i++) for (let j = -13; j <= 13; j++) {
    f.put(0, i - 1.5, j, 0, i === 0 || i === 3 ? C.night : (((j + i) % 4) + 4) % 4 === 0 ? C.saffron : (i + j) % 2 ? C.cobalt : C.emerald);
    if (i < 3) f.put(1, i - 1, j + 0.5, 0, i === 1 ? C.ivory : C.clay);
  }
  return f.done();
}

// A pierced lantern, turning.
function lantern() {
  const f = new Set3();
  const ROWS = 17;
  for (let r = 0; r < ROWS; r++) {
    const v = r / (ROWS - 1), y = mix(-5.4, 6.6, v);
    const R = v < 0.72 ? 0.9 + 3.6 * Math.sin(Math.PI * clamp(v / 0.78) ** 0.9) : mix(1.55, 0.25, (v - 0.72) / 0.28);
    const count = Math.max(4, Math.round(TAU * R / 0.94));
    for (let k = 0; k < count; k++) {
      const a = (k + (r % 2) / 2) / count * TAU;
      const c = r % 4 === 0 ? C.ivory : r % 2 ? C.saffron : C.clay;
      f.put(0, Math.sin(a) * R, y, Math.cos(a) * R, c, 0.86, 0, a, 0);
    }
  }
  return f.done();
}

const RINGS = [[1, 0, 2.6], [8, 1.95, 1.15], [16, 3.05, 0.98], [16, 4.1, 1.25], [32, 5.2, 0.86], [32, 6.15, 1.0], [48, 7.15, 0.8]];
function rosette() {
  const f = new Set3();
  const cs = [C.saffron, C.ivory, C.clay, C.cobalt, C.ivory, C.emerald, C.saffron];
  RINGS.forEach(([n, r, s], ring) => {
    for (let k = 0; k < n; k++) {
      const a = (k + (ring % 2) / 2) / n * TAU;
      f.put(0, Math.cos(a) * r, Math.sin(a) * r, 0.9 - ring * 0.14, cs[ring], s, 0, 0, a);
    }
  });
  return f.done();
}

/* ---------- where each formation sits ----------
   size: width and height it needs, side: 0 centred, 1 beside the text (mirrored in Arabic), tilt: x y z */
const PLACE = {
  gate: { size: [16, 17.5], side: 1, tilt: [0.02, -0.36, 0], shadow: 0 },
  floor: { size: [17, 9], side: 0, tilt: [-1.2, 0, 0.3], shadow: 0.25, y: -0.36, grow: 1.4 },
  engine: { size: [11, 13.5], side: 1, tilt: [-1.08, 0, 0.62], shadow: 0 },
  page: { size: [17, 21], side: 1, tilt: [-0.3, -0.38, 0.06], shadow: 0.35 },
  map: { size: [21, 15], side: 1, tilt: [-0.72, 0, 0.2], shadow: 0.3, grow: 1.02 },
  voice: { size: [25, 10], side: 0, tilt: [-0.12, 0, 0], shadow: 0.25, y: 0.17 },
  word: { size: [25, 10], side: 0, tilt: [-0.16, 0.1, 0], shadow: 0.35, y: 0.15 },
  frieze: { size: [4, 20], side: 2, tilt: [0, -0.5, 0], shadow: 0.25 },
  lantern: { size: [11, 14], side: 1, tilt: [0.08, 0, 0], shadow: 0 },
  rosette: { size: [17, 17], side: 1, tilt: [-0.25, -0.3, 0], shadow: 0.35 },
};

export function createTiles(canvas, { preserveDrawingBuffer = false, family = 'Kufam', text = 'دارجة', order = SCENES } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer });
  renderer.setClearColor(0, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 120);
  camera.position.z = 30;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.0);
  sun.position.set(-9, 12, 18);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 14, bottom: -14, near: 1, far: 60 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  scene.add(sun);

  const group = new THREE.Group();
  scene.add(group);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.ShadowMaterial({ opacity: 0.3, depthWrite: false }));
  ground.position.z = -0.45;
  ground.receiveShadow = true;
  group.add(ground);

  const material = new THREE.MeshPhysicalMaterial({ roughness: 0.42, clearcoat: 0.7, clearcoatRoughness: 0.16, envMapIntensity: 0.36 });
  const meshes = [starPoints(), crossPoints()].map((pts) => {
    const m = new THREE.InstancedMesh(tileGeometry(pts), material, N);
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    m.setColorAt(0, C.ivory);
    group.add(m);
    return m;
  });

  const forms = { gate: gate(), floor: floor(), engine: engine(), page: page(), map: map(), voice: voice(), frieze: frieze(), lantern: lantern(), rosette: rosette() };
  forms.word = word(text, family);
  let oldWord = null;

  const view = { w: 1, h: 1, W: 1, H: 1, portrait: false };
  const state = { s: 0, through: 0, plan: 1, morph: 1, intro: 1, dir: 1 };
  const pointer = { x: 0, y: 0, nx: 0, ny: 0, on: false, k: 0 };
  const ripples = [];
  const citedSet = new Set(cited), stampSet = new Set(stamp);

  // A formation's live movement. o holds the ten values of one tile.
  const live = {
    engine(kind, i, o, t) {
      const per = kind ? (SIDE - 1) ** 2 : SIDE ** 2, k = Math.floor(i / per);
      if (k >= LAYERS) return;
      const at = (t * 0.9) % LAYERS, p = ((at - k) % LAYERS + LAYERS) % LAYERS;
      const out = p < 1 ? Math.sin(Math.PI * p) ** 0.7 : 0;
      o[0] += out * 5.2;
      if (!kind) { const c = C.saffron; o[7] = mix(o[7], c.r, out); o[8] = mix(o[8], c.g, out); o[9] = mix(o[9], c.b, out); }
    },
    page(kind, i, o, t) {
      if (kind) return;
      if (citedSet.has(i)) o[2] += 0.25 + Math.sin(t * 2) * 0.22;
      else if (stampSet.has(i)) { o[2] += Math.sin(t * 1.1) * 0.35; }
    },
    map(kind, i, o, t) {
      if (kind) return;
      const k = i - routeFrom;
      if (k < 0 || k >= ROUTE) return;
      const a = SPOKES[k], b = LOOP[Math.floor(k * LOOP.length / ROUTE)], keep = k % 1000 < LOOP.length;
      const bb = keep ? LOOP[k] : b, q = smooth(state.plan * 1.5 - rand(k) * 0.5);
      o[0] = mix(a ? a[0] : 0, bb[0], q); o[1] = mix(a ? a[1] : 0, bb[1], q);
      o[2] += Math.sin(Math.PI * q) * 2.4;
      o[6] *= mix(a ? 1 : 0, keep ? 1 : 0, q);
      // a vehicle's light running along the route
      const len = state.plan > 0.5 ? LOOP.length : SPOKES.length;
      const d = ((k - t * 12) % len + len) % len, glow = Math.max(0, 1 - Math.min(d, len - d) / 3);
      o[2] += glow * 0.5; o[6] *= 1 + glow * 0.7;
      o[7] = mix(o[7], 1, glow); o[8] = mix(o[8], 0.9, glow); o[9] = mix(o[9], 0.75, glow);
    },
    voice(kind, i, o, t) {
      if (kind || i >= COLS * HIGH) return;
      const c = Math.floor(i / HIGH), j = Math.abs(i % HIGH - 6);
      const amp = 1.2 + 5.2 * Math.abs(Math.sin(c * 0.72 + t * 2.1) * Math.sin(c * 0.31 - t * 1.3)) * Math.sin((c + 0.8) / COLS * Math.PI) ** 0.5;
      o[6] *= smooth((amp - j) / 0.9);
    },
    lantern(kind, i, o, t) {
      const a = t * 0.25, x = o[0], z = o[2];
      o[0] = x * Math.cos(a) + z * Math.sin(a); o[2] = z * Math.cos(a) - x * Math.sin(a); o[4] += a;
    },
    rosette(kind, i, o, t) {
      if (kind) return;
      let n = i, ring = 0;
      while (ring < RINGS.length && n >= RINGS[ring][0]) n -= RINGS[ring++][0];
      const a = t * 0.07 * (ring % 2 ? 1 : -1), x = o[0], y = o[1];
      o[0] = x * Math.cos(a) - y * Math.sin(a); o[1] = x * Math.sin(a) + y * Math.cos(a); o[5] += a;
    },
  };

  const settle = (name, out) => {
    const p = PLACE[name], size = name === 'word' ? [forms.word.size[0] + 1, forms.word.size[1] + 1] : p.size;
    const { W, H, portrait } = view;
    let w, h, x = 0, y = (p.y || 0) * H;
    if (portrait) {
      w = W * 0.94; h = H * (name === 'gate' ? 0.37 : 0.44); y = H * (name === 'gate' ? -0.28 : 0.19);
      if (p.side === 2) { w = W; h = H * 0.9; y = 0; x = state.dir * W * 0.62; }
    } else if (p.side === 1) { w = W * 0.5; h = H * 0.86; x = state.dir * W * 0.235; }
    else if (p.side === 2) { w = W * 0.15; h = H * 1.3; x = state.dir * W * 0.45; }
    else { w = W * 0.84; h = H * 0.5; }
    let k = Math.min(w / size[0], h / size[1]) * (p.grow || 1);
    let z = 0, [rx, ry, rz] = p.tilt;
    ry *= state.dir; rz *= state.dir;
    if (name === 'gate') {       // walk through the opening
      const q = state.through, e = q * q * (3 - 2 * q);
      x *= 1 - smooth(q * 1.7); y = mix(y, -0.2, smooth(q * 1.7)); ry *= 1 - smooth(q * 1.5);
      z = e * 42;
      k = mix(k, Math.max(k, 0.85), e);
    }
    if (name === 'floor' && portrait) { k *= 1.3; }
    return Object.assign(out, { x, y, z, k, rx, ry, rz, shadow: p.shadow });
  };

  const A = {}, B = {}, a = new Float32Array(STRIDE), b = new Float32Array(STRIDE);
  const dummy = new THREE.Object3D(), color = new THREE.Color();
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(), hit = new THREE.Vector3(), normal = new THREE.Vector3();
  const locate = (nx, ny) => {
    group.updateMatrixWorld();
    plane.setFromNormalAndCoplanarPoint(normal.set(0, 0, 1).transformDirection(group.matrixWorld), group.position);
    ray.setFromCamera({ x: nx, y: ny }, camera);
    return ray.ray.intersectPlane(plane, hit) ? group.worldToLocal(hit) : null;
  };
  const read = (name, kind, i, out, t) => {
    const o = i * STRIDE, d = forms[name].data[kind];
    for (let n = 0; n < STRIDE; n++) out[n] = d[o + n];
    if (name === 'word' && oldWord && state.morph < 1) {
      const q = smooth(state.morph * 1.5 - rand(i, kind) * 0.5), p = oldWord.data[kind];
      for (let n = 0; n < STRIDE; n++) out[n] = mix(p[o + n], d[o + n], q);
      out[2] += Math.sin(Math.PI * q) * 2; out[4] += q * TAU;
    }
    live[name]?.(kind, i, out, t);
  };

  return {
    state,
    resize(w, h, ratio = 1) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      view.H = 2 * 30 * Math.tan(Math.PI / 12); view.W = view.H * w / h;
      view.portrait = w / h < 0.9;
    },
    write(text) {
      const next = word(text, family);
      if (!next.size || !Number.isFinite(next.size[0])) return;
      oldWord = forms.word; forms.word = next; state.morph = 0;
    },
    point(nx, ny) { pointer.nx = nx; pointer.ny = ny; pointer.on = true; },
    leave() { pointer.on = false; },
    ripple(nx, ny, t) { const p = locate(nx, ny); if (p) { ripples.push({ x: p.x, y: p.y, t }); if (ripples.length > 4) ripples.shift(); } },
    render(t, still = false) {
      const s = clamp(state.s, 0, order.length - 1), i0 = Math.min(Math.floor(s), order.length - 2), f = s - i0;
      const na = order[i0], nb = order[i0 + 1];
      sun.position.x = 14 * (state.dir || 1);      // light from behind the reader's shoulder, clear of the glare angle
      settle(na, A); settle(nb, B);
      const e = smooth(f);
      const lean = still ? 0 : 0.05;
      pointer.k += ((pointer.on ? 1 : 0) - pointer.k) * 0.08;
      group.position.set(mix(A.x, B.x, e), mix(A.y, B.y, e), mix(A.z, B.z, smooth(f * 2)));
      group.rotation.set(mix(A.rx, B.rx, e) - pointer.ny * lean * pointer.k, mix(A.ry, B.ry, e) + pointer.nx * lean * pointer.k, mix(A.rz, B.rz, e));
      group.scale.setScalar(mix(A.k, B.k, e));
      ground.material.opacity = mix(A.shadow, B.shadow, e);
      const p = pointer.on && !still ? locate(pointer.nx, pointer.ny) : null;
      const px = p ? p.x : 1e4, py = p ? p.y : 1e4;

      for (const kind of [0, 1]) {
        const mesh = meshes[kind];
        for (let i = 0; i < N; i++) {
          const r = rand(i, kind * 7 + 3), q = rand(i + 400, kind);
          let o = a;
          if (f < 0.001) read(na, kind, i, a, t);
          else if (f > 0.999) { read(nb, kind, i, b, t); o = b; }
          else {
            read(na, kind, i, a, t); read(nb, kind, i, b, t);
            const k = smooth(f * 1.55 - r * 0.55), up = Math.sin(Math.PI * k);
            for (let n = 0; n < STRIDE; n++) a[n] = mix(a[n], b[n], k);
            a[0] += up * (q - 0.5) * 7; a[1] += up * (r - 0.5) * 7; a[2] += up * (1.5 + q * 5);
            a[3] += up * (r - 0.5) * 5; a[4] += k * TAU * (q > 0.5 ? 1 : -1);
          }
          let lift = 0, turn = 0;
          for (const w of ripples) {
            const g = ((t - w.t) * 9 - Math.hypot(o[0] - w.x, o[1] - w.y)) / 4;
            if (g > 0 && g < 1) { lift += Math.sin(Math.PI * g) * 1.1; turn += TAU * smooth(g); }
          }
          if ((na === 'floor' && f < 0.5) || (nb === 'floor' && f > 0.5)) lift += still ? 0 : Math.sin(Math.hypot(o[0], o[1]) * 0.9 - t * 1.5) * 0.16;
          lift += Math.exp(-((o[0] - px) ** 2 + (o[1] - py) ** 2) / 1.8) * 0.75;
          if (state.intro < 1) {      // the gate builds itself from the ground up
            const k = smooth(state.intro * 2.1 - (o[1] + 8) / 16 * 0.85 - r * 0.25);
            o[2] += (1 - k) * (6 + q * 8); o[0] += (1 - k) * (r - 0.5) * 10; o[3] += (1 - k) * 5 * (r - 0.5); o[4] += (1 - k) * 4; o[6] *= k;
          }
          dummy.position.set(o[0], o[1], o[2] + lift);
          // every hand-cut tile sits a little differently
          dummy.rotation.set(o[3] + (r - 0.5) * 0.09 + turn * 0.4, o[4] + (q - 0.5) * 0.09 + turn, o[5]);
          dummy.scale.setScalar(Math.max(0, o[6]));
          dummy.updateMatrix();
          mesh.setMatrixAt(i, dummy.matrix);
          const shade = 0.86 + q * 0.28;
          mesh.setColorAt(i, color.setRGB(o[7] * shade, o[8] * shade, o[9] * shade));
        }
        mesh.instanceMatrix.needsUpdate = true;
        mesh.instanceColor.needsUpdate = true;
      }
      renderer.render(scene, camera);
    },
  };
}
