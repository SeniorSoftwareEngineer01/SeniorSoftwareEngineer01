// A small glazed zellige medallion that turns slowly and leans toward the pointer.
// It shares tile shapes and glaze with the hero wall (zellige.js).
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

  const add = (x, y, s, color, z = 0) => {
    const mesh = new THREE.Mesh(star, glaze({ color }));
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(s);
    group.add(mesh);
    return mesh;
  };

  const tiles = [add(0, 0, 1.5, COLORS[0], 0.12)];
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4;
    tiles.push(add(Math.cos(a) * 1.25, Math.sin(a) * 1.25, 0.62, COLORS[k % 2 ? 1 : 3]));
    const b = a + Math.PI / 8;
    tiles.push(add(Math.cos(b) * 2.05, Math.sin(b) * 2.05, 0.5, COLORS[k % 2 ? 2 : 0]));
  }

  const lean = { x: 0, y: 0, tx: 0, ty: 0 };
  return {
    resize(size, ratio = 1) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(size, size, false);
    },
    point(nx, ny) { lean.tx = ny * 0.45; lean.ty = nx * 0.45; },
    leave() { lean.tx = lean.ty = 0; },
    render(t) {
      lean.x += (lean.tx - lean.x) * 0.06;
      lean.y += (lean.ty - lean.y) * 0.06;
      group.rotation.set(-lean.x, lean.y, t * 0.12);
      tiles.forEach((m, i) => { m.rotation.z = i ? Math.sin(t * 0.6 + i) * 0.12 : -t * 0.2; });
      renderer.render(scene, camera);
    },
  };
}
