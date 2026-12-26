// A neural network built from zellige: each neuron is a glazed star tile, each layer a row.
// Drag to turn it, hover a tile to lift it, click to send an inference pass through the layers.
import * as THREE from 'three';
import { starPoints, tileGeometry, glaze, light } from './zellige.js';

const LAYERS = [4, 7, 9, 7, 3];
const COLORS = [0xd3a27c, 0xc96846, 0x2b2a27, 0xc96846, 0xd3a27c];
const GAP = 2.3;

export function createNetwork(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 80);
  camera.position.set(0, 0, 17);
  light(scene, renderer);

  const group = new THREE.Group();
  scene.add(group);
  const star = tileGeometry(starPoints(), 0.14);

  // neurons
  const nodes = [];
  LAYERS.forEach((count, l) => {
    const x = (l - (LAYERS.length - 1) / 2) * GAP;
    for (let i = 0; i < count; i++) {
      const y = (i - (count - 1) / 2) * 1.05;
      const z = Math.sin(i * 1.7 + l) * 0.6;
      const mat = glaze({ color: COLORS[l], emissive: 0xffb07a, emissiveIntensity: 0 });
      const mesh = new THREE.Mesh(star, mat);
      mesh.position.set(x, y, z);
      mesh.scale.setScalar(0.78);
      mesh.userData = { l, glow: 0, lift: 0, hover: 0, base: mesh.position.clone() };
      group.add(mesh);
      nodes.push(mesh);
    }
  });
  const layer = (l) => nodes.filter((n) => n.userData.l === l);

  // weights between neighbouring layers
  const edges = [];
  const pts = [];
  for (let l = 0; l < LAYERS.length - 1; l++) {
    for (const a of layer(l)) for (const b of layer(l + 1)) {
      edges.push([a, b]);
      pts.push(a.position.x, a.position.y, a.position.z, b.position.x, b.position.y, b.position.z);
    }
  }
  const lineMaterial = new THREE.LineBasicMaterial({ color: 0xb08a72, transparent: true, opacity: 0.28 });
  const lines = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)), lineMaterial);
  group.add(lines);

  // signals: small ivory crosses that travel along the weights
  const crossShape = new THREE.Shape();
  [[-0.05, -0.16], [0.05, -0.16], [0.05, -0.05], [0.16, -0.05], [0.16, 0.05], [0.05, 0.05], [0.05, 0.16], [-0.05, 0.16], [-0.05, 0.05], [-0.16, 0.05], [-0.16, -0.05], [-0.05, -0.05]]
    .forEach(([x, y], i) => (i ? crossShape.lineTo(x, y) : crossShape.moveTo(x, y)));
  const MAX = 160;
  const sparks = new THREE.InstancedMesh(new THREE.ExtrudeGeometry(crossShape, { depth: 0.05, bevelEnabled: false }),
    new THREE.MeshStandardMaterial({ color: 0xfff4e0, emissive: 0xffc890, emissiveIntensity: 0.9 }), MAX);
  sparks.frustumCulled = false;
  group.add(sparks);
  const live = [];
  const send = (edge, t, delay = 0) => { if (live.length < MAX) live.push({ edge, start: t + delay, dur: 0.55 + Math.random() * 0.35 }); };

  // an inference pass: fire the input layer, and each arrival lights the next tile
  const pass = (t) => {
    layer(0).forEach((n, i) => {
      n.userData.glow = 1;
      edges.filter(([a]) => a === n).forEach((e) => { if (Math.random() < 0.55) send(e, t, i * 0.05); });
    });
  };

  // turning by drag, with inertia
  const turn = { x: -0.18, y: 0.35, vx: 0, vy: 0, drag: false, px: 0, py: 0, moved: 0 };
  const ray = new THREE.Raycaster();
  const mouse = new THREE.Vector2(9, 9);
  let hovered = null;
  let lastAuto = 0;

  const dummy = new THREE.Object3D();
  const hidden = new THREE.Matrix4().makeScale(0, 0, 0);

  return {
    resize(w, h, ratio = 1) {
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.position.z = w / h < 1 ? 26 : 17;
      camera.updateProjectionMatrix();
    },
    down(px, py) { Object.assign(turn, { drag: true, px, py, moved: 0 }); },
    move(px, py, nx, ny) {
      mouse.set(nx, ny);
      if (!turn.drag) return;
      const dx = px - turn.px, dy = py - turn.py;
      turn.moved += Math.abs(dx) + Math.abs(dy);
      turn.vy = dx * 0.006; turn.vx = dy * 0.006;
      turn.y += turn.vy; turn.x += turn.vx;
      turn.px = px; turn.py = py;
    },
    up(t) {
      const click = turn.drag && turn.moved < 6;
      turn.drag = false;
      if (click) pass(t);
      return click;
    },
    leave() { turn.drag = false; mouse.set(9, 9); },
    pass,
    render(t, still = false) {
      if (!turn.drag && !still) {
        turn.vx *= 0.94; turn.vy *= 0.94;
        turn.x += turn.vx; turn.y += turn.vy;
        turn.x += (-0.18 - turn.x) * 0.01;            // drift back toward the resting view
        turn.y += Math.sin(t * 0.25) * 0.0012;
      }
      group.rotation.set(turn.x, turn.y, 0);

      // ambient activity, and a full pass every few seconds
      if (!still) {
        if (Math.random() < 0.18) send(edges[(Math.random() * edges.length) | 0], t);
        if (t - lastAuto > 7) { lastAuto = t; pass(t); }
      }

      // hover
      ray.setFromCamera(mouse, camera);
      const hit = ray.intersectObjects(nodes, false)[0];
      hovered = hit ? hit.object : null;

      for (let i = live.length - 1; i >= 0; i--) {
        const s = live[i], f = (t - s.start) / s.dur;
        if (f >= 1) {
          const target = s.edge[1];
          target.userData.glow = 1;
          if (Math.random() < 0.45) edges.filter(([a]) => a === target).forEach((e) => { if (Math.random() < 0.35) send(e, t); });
          live.splice(i, 1);
        }
      }
      for (let i = 0; i < MAX; i++) {
        const s = live[i];
        if (!s || t < s.start) { sparks.setMatrixAt(i, hidden); continue; }
        const f = Math.min(1, (t - s.start) / s.dur);
        dummy.position.lerpVectors(s.edge[0].position, s.edge[1].position, f);
        dummy.rotation.set(0, 0, f * Math.PI);
        dummy.scale.setScalar(Math.sin(Math.PI * f) * 0.9 + 0.3);
        dummy.updateMatrix();
        sparks.setMatrixAt(i, dummy.matrix);
      }
      sparks.instanceMatrix.needsUpdate = true;

      for (const n of nodes) {
        const u = n.userData;
        u.glow *= still ? 0 : 0.93;
        u.hover += ((n === hovered ? 1 : 0) - u.hover) * 0.15;
        n.material.emissiveIntensity = u.glow * 0.55 + u.hover * 0.25;
        n.position.z = u.base.z + u.glow * 0.35 + u.hover * 0.6;
        n.rotation.z = u.hover * 0.6 + Math.sin(t * 0.7 + u.base.y) * 0.08 * (still ? 0 : 1);
        n.scale.setScalar(0.78 + u.hover * 0.22 + u.glow * 0.06);
      }
      renderer.render(scene, camera);
      return hovered ? hovered.userData.l : -1;
    },
    theme(dark) { lineMaterial.color.set(dark ? 0x8a6a56 : 0xb08a72); lineMaterial.opacity = dark ? 0.4 : 0.28; },
  };
}
