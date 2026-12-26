// A glazed zellige medallion. It turns slowly, leans toward the pointer, spins when dragged,
// and bursts apart on a click before its tiles settle back into place.
import * as THREE from 'three';
import { starPoints, tileGeometry, glaze, light } from './zellige.js';

const COLORS = [0xc96846, 0xd3a27c, 0x2b2a27, 0xf7f3e8];

export function createRosette(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0, 10);
  light(scene, renderer);

  const group = new THREE.Group();
  scene.add(group);
  const star = tileGeometry(starPoints(), 0.16);

  const tiles = [];
  const add = (x, y, s, color, z = 0) => {
    const mesh = new THREE.Mesh(star, glaze({ color }));
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(s);
    mesh.userData.home = mesh.position.clone();
    mesh.userData.spin = (Math.random() - 0.5) * 6;
    group.add(mesh);
    tiles.push(mesh);
  };
  add(0, 0, 1.5, COLORS[0], 0.12);
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4;
    add(Math.cos(a) * 1.25, Math.sin(a) * 1.25, 0.62, COLORS[k % 2 ? 1 : 3]);
    const b = a + Math.PI / 8;
    add(Math.cos(b) * 2.05, Math.sin(b) * 2.05, 0.5, COLORS[k % 2 ? 2 : 0]);
  }

  const lean = { x: 0, y: 0, tx: 0, ty: 0 };
  const spin = { angle: 0, v: 0.002, drag: false, px: 0, moved: 0 };
  let burstAt = -99;

  return {
    resize(size, ratio = 1) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(size, size, false);
    },
    point(nx, ny) { lean.tx = ny * 0.45; lean.ty = nx * 0.45; },
    leave() { lean.tx = lean.ty = 0; spin.drag = false; },
    down(px) { Object.assign(spin, { drag: true, px, moved: 0 }); },
    move(px) {
      if (!spin.drag) return;
      const dx = px - spin.px;
      spin.moved += Math.abs(dx);
      spin.v = -dx * 0.01;
      spin.angle += spin.v;
      spin.px = px;
    },
    up(t) {
      const click = spin.drag && spin.moved < 6;
      spin.drag = false;
      if (click) burstAt = t;
    },
    render(t, still = false) {
      lean.x += (lean.tx - lean.x) * 0.06;
      lean.y += (lean.ty - lean.y) * 0.06;
      if (!spin.drag && !still) {
        spin.v += (0.002 - spin.v) * 0.02;              // ease back to the idle turn
        spin.angle += spin.v;
      }
      group.rotation.set(-lean.x, lean.y, still ? 0 : spin.angle);

      // 0 at rest; rises and falls over 1.3 s after a click
      const f = still ? 1 : (t - burstAt) / 1.3;
      const out = f > 0 && f < 1 ? Math.sin(Math.PI * f) : 0;
      tiles.forEach((m, i) => {
        const h = m.userData.home, s = m.userData.spin;
        const push = i ? out * 0.7 : 0;
        m.position.set(h.x * (1 + push), h.y * (1 + push), h.z + out * (i ? 1.4 : 0.6));
        const idle = still ? 0 : (i ? Math.sin(t * 0.6 + i) * 0.12 : -t * 0.2);
        m.rotation.set(out * s * 0.3, out * s * 0.2, idle + out * s);
      });
      renderer.render(scene, camera);
    },
  };
}
