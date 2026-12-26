// A star-and-cross zellige wall that turns from drawing into glazed tile.
// render(t) is deterministic, so the same scene drives the live page and the README banner.
import * as THREE from 'three';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

export const LOOP = 6;
const TAU = Math.PI * 2;
const COLORS = { ivory: 0xf7f3e8, clay: 0xc96846, kraft: 0xd3a27c, slate: 0x2b2a27 };
const INNER = 0.5 * Math.cos(Math.PI / 4) / Math.cos(Math.PI / 8);

const rand = (a, b) => {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
const smooth = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

export function starPoints() {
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

export function tileGeometry(points, depth = 0.1) {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(points), {
    depth, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelOffset: -0.045, bevelSegments: 3,
  });
  g.translate(0, 0, -depth / 2);
  return g;
}

export function glaze(options) {
  return new THREE.MeshPhysicalMaterial({ roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 0.42, ...options });
}

export function light(scene, renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  const sun = new THREE.DirectionalLight(0xfff0d8, 2.15);
  sun.position.set(-7, 8, 11);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 40 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);
}

export function createWall(canvas, { preserveDrawingBuffer = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf0eee6);
  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  light(scene, renderer);

  const COLS = 13, ROWS = 11;
  const tiles = { star: [], cross: [] }, lines = [];
  const outline = starPoints();
  for (let i = -COLS; i <= COLS; i++) for (let j = -ROWS; j <= ROWS; j++) {
    const color = i % 4 === 0 && j % 4 === 0 ? 'slate' : (i + j) % 2 ? 'kraft' : 'clay';
    tiles.star.push({ x: i, y: j, color, r: rand(i, j), q: rand(j + 50, i) , hover: 0 });
    tiles.cross.push({ x: i + 0.5, y: j + 0.5, color: 'ivory', r: rand(i + 90, j), q: rand(j, i + 70), hover: 0 });
    outline.forEach((p, k) => {
      const n = outline[(k + 1) % 16];
      lines.push(i + p.x, j + p.y, 0, i + n.x, j + n.y, 0);
    });
  }

  const groundMaterial = new THREE.MeshStandardMaterial({ color: 0xfafbff, roughness: 1, envMapIntensity: 0.3 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), groundMaterial);
  ground.position.z = -0.09;
  ground.receiveShadow = true;
  const drawing = new THREE.LineSegments(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lines, 3)),
    new THREE.LineBasicMaterial({ color: 0xb08a72, transparent: true, opacity: 0.5 }));
  const drawingMaterial = drawing.material;
  drawing.position.z = -0.08;
  scene.add(ground, drawing);

  const meshes = Object.entries({ star: starPoints(), cross: crossPoints() }).map(([kind, points]) => {
    const list = tiles[kind];
    const mesh = new THREE.InstancedMesh(tileGeometry(points), glaze(), list.length);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    const c = new THREE.Color();
    list.forEach((t, n) => mesh.setColorAt(n, c.set(COLORS[t.color]).offsetHSL((t.q - 0.5) * 0.02, 0, (t.r - 0.5) * 0.09)));
    scene.add(mesh);
    return { mesh, list };
  });

  let portrait = false;
  const pointer = { x: 0, y: 0, on: false };
  const ripples = [];
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3();
  const dummy = new THREE.Object3D(), axis = new THREE.Vector3(), spin = new THREE.Quaternion();

  const view = { base: new THREE.Vector3(), target: new THREE.Vector3(), scroll: 0, eased: 0 };
  const aim = () => {
    const e = view.eased;
    camera.position.set(view.base.x + e * 1.4, view.base.y + e * 3.2, view.base.z - e * 3.4);
    camera.lookAt(view.target.x, view.target.y + e * 1.2, 0);
    camera.updateMatrixWorld();
  };

  const locate = (nx, ny) => {
    ray.setFromCamera({ x: nx, y: ny }, camera);
    return ray.ray.intersectPlane(plane, hit) ? { x: hit.x, y: hit.y } : null;
  };

  return {
    // Night version of the same wall: dark plaster under the same glazed tiles.
    theme(dark) {
      scene.background.set(dark ? 0x262624 : 0xf0eee6);
      groundMaterial.color.set(dark ? 0x3a3936 : 0xfafbff);
      drawingMaterial.color.set(dark ? 0x8a6a56 : 0xb08a72);
    },
    resize(w, h, ratio = 1) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
      portrait = w / h < 1;
      camera.aspect = w / h;
      camera.fov = portrait ? 44 : 34;
      view.base.set(portrait ? -1.5 : -2.6, -6.4, portrait ? 11 : 9.6);
      view.target.set(portrait ? 0 : 0.1, 0, 0);
      camera.updateProjectionMatrix();
      aim();
    },
    // Scrolling past the hero (0..1) tips the camera down over the wall.
    scroll(p) { view.scroll = Math.min(1, Math.max(0, p)); },
    point(nx, ny) { const p = locate(nx, ny); pointer.on = !!p; if (p) Object.assign(pointer, p); },
    leave() { pointer.on = false; },
    ripple(nx, ny, t) { const p = locate(nx, ny); if (p) ripples.push({ ...p, t }); if (ripples.length > 5) ripples.shift(); },
    render(t, still = false) {
      const sway = still ? 0 : Math.sin(t / LOOP * TAU);
      for (const { mesh, list } of meshes) {
        list.forEach((tile, n) => {
          const { x, y, r, q } = tile;
          const d = portrait ? -y - 0.6 + x * 0.12 : x - y * 0.22 - 0.4;
          const laid = smooth((d + (r - 0.5) * 2.4) / 2.6);
          const loose = 1 - laid;
          let turn = 0, lift = 0;
          const wave = (f) => { if (f > 0 && f < 1) { turn += TAU * smooth(f); lift += Math.sin(Math.PI * f) * 1.05; } };
          if (!still) {
            const s = t / LOOP - (d + (portrait ? x : y) * 0.45) / 17;
            wave((s - Math.floor(s)) / 0.2);
          }
          for (const p of ripples) wave(((t - p.t) * 7 - Math.hypot(x - p.x, y - p.y)) / 4);
          const near = pointer.on ? Math.exp(-((x - pointer.x) ** 2 + (y - pointer.y) ** 2) / 1.6) : 0;
          tile.hover += (near - tile.hover) * 0.12;

          dummy.position.set(x, y, lift + tile.hover * 0.7 + loose * (1.5 + sway * 0.18 * (q - 0.5) * 2));
          dummy.rotation.set((r - 0.5) * (0.07 + loose * 2.2) + sway * loose * 0.12, (q - 0.5) * (0.07 + loose * 2.2), loose * (r - 0.5) * 1.5);
          if (turn) dummy.quaternion.premultiply(spin.setFromAxisAngle(axis.set(0.42, 0.91, 0), turn));
          dummy.scale.setScalar(laid < 0.02 ? 0 : 0.35 + 0.65 * laid);
          dummy.updateMatrix();
          mesh.setMatrixAt(n, dummy.matrix);
        });
        mesh.instanceMatrix.needsUpdate = true;
      }
      view.eased += (view.scroll - view.eased) * (still ? 1 : 0.08);
      aim();
      renderer.render(scene, camera);
    },
  };
}
