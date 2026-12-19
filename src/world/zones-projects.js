import * as THREE from 'three';
import { Builder } from '../render/builder.js';
import { labelMat } from '../render/materials.js';
import { board, fitText, DISPLAY, BODY } from '../render/text.js';
import { stampLamp, G } from '../render/env.js';
import { height } from './terrain.js';
import { CAM_YAW, PADDIES } from './layout.js';
import { WOOD, WOODL, STONE, CREAM, INK, STEEL, right, front } from './kit.js';

const HALF = Math.PI / 2;
const additive = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });

export function farm(k) {
  const { B, CD, foliage, rnd, R } = k, MUD = ['#a8552c', '#d9803f'];
  for (const p of PADDIES) {
    for (const s of [-1, 1]) { B.box(p.w + 0.9, 0.36, 0.6, MUD, p.x, -0.17, p.z + s * (p.d / 2 + 0.2), { bevel: 0.14 }); B.box(0.6, 0.36, p.d + 0.9, MUD, p.x + s * (p.w / 2 + 0.2), -0.17, p.z, { bevel: 0.14 }); }
    for (let a = -p.w / 2 + 0.6; a < p.w / 2 - 0.3; a += 0.78) for (let b = -p.d / 2 + 0.6; b < p.d / 2 - 0.3; b += 0.72) {
      const x = p.x + a, z = p.z + b, sick = Math.hypot(x + 71, z + 42.5) < 2.5 || Math.hypot(x + 57, z + 62) < 2.2; // what the drone is looking for
      foliage.rice(x + rnd(-0.12, 0.12), z + rnd(-0.1, 0.1), rnd(0.85, 1.25), sick ? '#e0782a' : ['#9be03a', '#7fd040', '#b6e84a'][Math.floor(R() * 3)]);
    }
  }
  for (let i = 0; i < 8; i++) foliage.banana(-79.5 + rnd(-0.6, 0.6), -62 + i * 2.9, rnd(1, 1.35));
  for (const [x, z] of [[-63, -70], [-49, -70], [-48.5, -57], [-77, -70], [-47.5, -44]]) foliage.palm(x, z, rnd(1.15, 1.4));

  const px = -50, pz = -42, py = height(px, pz); // solar pump house
  B.at(px, py, pz, CAM_YAW, () => {
    B.box(2.4, 1.9, 2, ['#e8b08a', '#fff1d6'], 0, 0, 0); B.box(0.7, 1.3, 0.08, '#1c8a80', -0.5, 0, 1.02);
    B.box(2.9, 0.12, 2.6, ['#1d2f6f', '#3d66c0'], 0, 2.15, 0, { r: [0.28, 0, 0] }); B.cyl(0.14, 0.14, 1.5, '#5b78e0', 1.6, 0, 0.3, { r: [0, 0, HALF] });
    B.box(0.35, 0.35, 0.06, '#ffd24a', 0.6, 1.1, 1.02, { glow: 1.6 });
  });
  k.solid(px, py, pz, 1.2, 1, 1, CAM_YAW); stampLamp(px, pz + 1, 6);
  for (const z of [-46, -54, -62]) { const x = -63.2, y = height(x, z); B.cyl(0.05, 0.05, 1.3, '#d8d3e0', x, y, z); B.box(0.34, 0.26, 0.2, CREAM, x, y + 1.25, z); B.ball(0.09, '#4dff9a', x, y + 1.6, z, { d: 1, glow: 3 }); } // IoT probes

  k.prop((g) => { g.cyl(0.06, 0.06, 1.8, WOOD, 0, -0.9, 0); g.cyl(0.05, 0.05, 1.7, WOOD, 0, -0.55, 0, { r: [0, 0, HALF] }); g.box(0.75, 0.75, 0.34, ['#c22a3a', '#ee4a4a'], 0, -0.25, 0); g.ball(0.26, '#ffd79a', 0, 0.78, 0); g.cyl(0.5, 0.5, 0.05, '#e0a83a', 0, 0.92, 0); g.cone(0.27, 0.3, '#e0a83a', 0, 0.95, 0); },
    [CD.cuboid(0.35, 0.95, 0.15)], { mass: 1.4, pos: [-64.4, height(-64.4, -39.4) + 0.97, -39.4], yaw: 0.6, kind: 'wood' });

  // Crop-scanning drone flies every paddy in rows.
  const drone = new THREE.Group(), g = new Builder(), arms = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  g.box(0.75, 0.22, 0.55, CREAM, 0, 0, 0, { bevel: 0.08 }); g.box(0.3, 0.12, 0.3, '#f2643d', 0, 0.2, 0); g.ball(0.11, '#4de3ff', 0, -0.06, 0.14, { d: 1, glow: 3 });
  for (const [a, c] of arms) { g.box(0.85, 0.06, 0.08, INK, a * 0.45, 0.1, c * 0.36, { r: [0, -a * c * 0.7, 0] }); g.cyl(0.06, 0.06, 0.16, INK, a * 0.75, 0.12, c * 0.64); }
  drone.add(g.mesh());
  const rotors = arms.map(([a, c]) => { const r = new Builder(); r.box(0.8, 0.02, 0.09, '#c4bdd2', 0, 0, 0, { bevel: 0 }); const m = r.mesh(); m.position.set(a * 0.75, 0.3, c * 0.64); drone.add(m); return m; });
  const beamMat = additive('#59f0ff', 0.2), beam = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 1.5, 4.1, 18, 1, true), beamMat); beam.position.y = -2.1; drone.add(beam); k.scene.add(drone);
  const path = PADDIES.flatMap((p) => [-0.36, -0.12, 0.12, 0.36].flatMap((q, i) => { const a = [p.x - p.w * 0.36, p.z + p.d * q], c = [p.x + p.w * 0.36, p.z + p.d * q]; return i % 2 ? [c, a] : [a, c]; }));
  const at = new THREE.Vector3(path[0][0], 4.3, path[0][1]); let seg = 0, q = 0;
  k.ups.push((dt, t) => {
    drone.visible = G.uReveal.value > 100; if (!drone.visible) return;
    const a = path[seg], c = path[(seg + 1) % path.length]; q += (dt * 3) / Math.hypot(c[0] - a[0], c[1] - a[1]); if (q >= 1) { q = 0; seg = (seg + 1) % path.length; }
    const tx = a[0] + (c[0] - a[0]) * q, tz = a[1] + (c[1] - a[1]) * q, e = Math.min(1, dt * 3);
    drone.rotation.z = (at.x - tx) * 0.18; drone.rotation.x = (tz - at.z) * 0.18; at.x += (tx - at.x) * e; at.z += (tz - at.z) * e;
    drone.position.set(at.x, 4.3 + Math.sin(t * 2) * 0.14, at.z); rotors.forEach((r, i) => { r.rotation.y = t * 38 * (i % 2 ? 1 : -1); }); beamMat.opacity = 0.16 + Math.sin(t * 7) * 0.05;
  });
  k.zoneSign(-57.2, -35.2, 'SMART FARM', 'Seed to Circuit', '#3f7a2a');
  k.hotspot({ id: 'farm', title: 'Seed to Circuit', action: 'Open', x: -62, z: -38, r: 3.2 });
  k.lamp(-65.6, -33); k.lamp(-49.4, -37);
}

export function certificateLab(k) {
  const { B, CD, physics } = k, x = -62, z = 42, yaw = CAM_YAW, y = height(x, z);
  B.at(x, y, z, yaw, () => {
    B.box(7, 3, 5, ['#b5283a', '#e8484a'], 0, 0, 0, { bevel: 0.08 });
    const tri = new THREE.Shape([new THREE.Vector2(-3.4, 0), new THREE.Vector2(3.4, 0), new THREE.Vector2(0, 2.2)]);
    B.add(new THREE.ExtrudeGeometry(tri, { depth: 4.9, bevelEnabled: false }), ['#d63a44', '#f0605a'], 0, 2.95, -2.45);
    for (const s of [-1, 1]) B.box(4.6, 0.22, 5.8, ['#4a3d66', '#75639c'], s * 1.86, 3.98, 0, { r: [0, 0, -s * 0.574], bevel: 0.04 });
    B.box(2.6, 2.3, 0.14, CREAM, 0, 0, 2.5);
    for (const s of [-1, 1]) {
      B.box(1.16, 2.1, 0.1, ['#8f2033', '#c22a3a'], s * 0.62, 0.02, 2.56); B.box(0.12, 2.25, 0.06, CREAM, s * 0.62, 0, 2.62, { r: [0, 0, s * 0.45] });
      B.box(1, 1, 0.1, CREAM, s * 2.5, 1.1, 2.5); B.box(0.76, 0.76, 0.12, '#ffd98a', s * 2.5, 1.22, 2.52, { glow: 1.4 });
    }
    B.cyl(0.5, 0.5, 0.12, CREAM, 0, 3.75, 2.46, { r: [HALF, 0, 0], seg: 16 }); B.cyl(0.36, 0.36, 0.14, '#ffd98a', 0, 3.74, 2.48, { r: [HALF, 0, 0], seg: 16, glow: 1.6 });
    // steel test tank
    B.cyl(1.05, 1.05, 2.6, ['#9c93b8', '#eee8f6'], 5.3, 0.55, 0.6, { seg: 20 }); B.ball(1.05, '#eee8f6', 5.3, 3.15, 0.6, { s: [1, 0.35, 1] });
    for (const [a, c] of [[-0.7, -0.5], [0.7, -0.5], [-0.7, 0.7], [0.7, 0.7]]) B.box(0.16, 0.8, 0.16, INK, 5.3 + a, 0, 0.6 + c);
    B.cyl(0.12, 0.12, 2, '#c4bdd2', 3.9, 0.9, 0.6, { r: [0, 0, HALF] });
  });
  k.solid(x, y, z, 3.5, 2.5, 2.5, yaw); { const [a, c] = right(yaw, 5.3), [e, f] = front(yaw, 0.6); physics.cylinder(x + a + e, y + 1.6, z + c + f, 1.6, 1.1); }
  stampLamp(x + 2, z + 4, 9);

  // Framed certificate and a stack of document boxes.
  const bx = -50, bz = 43, by = height(bx, bz), [lx, lz] = front(yaw, 0.2);
  B.at(bx, by, bz, yaw, () => {
    B.box(4.6, 0.4, 1.8, STONE, 0, 0, 0);
    B.box(4.2, 3.3, 0.32, WOOD, 0, 0.4, 0, { bevel: 0.08 });
  });
  k.solid(bx, by, bz, 2.1, 1.85, 0.35, yaw);
  k.put(board(3.9, 3, (g, w, h) => {
    g.fillStyle = CREAM; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d99a2e'; g.lineWidth = 7; g.strokeRect(14, 14, w - 28, h - 28);
    g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle';
    fitText(g, 'CERTIFICATE', w / 2, h * 0.28, w - 80, 70);
    for (const y of [0.42, 0.5, 0.58]) g.fillRect(w * 0.2, h * y, w * 0.6, 6);
    g.fillStyle = '#1d6f66'; fitText(g, 'VERIFIED', w / 2, h * 0.77, w - 80, 55);
  }, 110), bx + lx, by + 2.05, bz + lz, yaw);
  const box = new Builder();
  box.box(1.2, 0.9, 0.86, ['#2fa8a0', '#71cfbe'], 0, -0.45, 0, { bevel: 0.04 });
  box.box(1.25, 0.16, 0.9, INK, 0, 0.29, 0);
  box.box(0.6, 0.22, 0.03, CREAM, 0, -0.14, 0.43);
  const files = box.geometry();
  for (let r = 0; r < 3; r++) for (let i = 0; i < 4 - r; i++) {
    const [a, b] = right(yaw, (i - (3 - r) / 2) * 1.28);
    k.prop(files, [CD.cuboid(0.62, 0.45, 0.45)], { mass: 1, pos: [-55.2 + a, height(-55.2, 46.8) + 0.46 + r * 0.91, 46.8 + b], yaw, kind: 'wood' });
  }
  k.fence(-71, 52.5, -58, 53.6); k.fence(-71, 50.5, -72, 42);
  k.zoneSign(-51.6, 30.4, 'CERT LAB', 'OCR and QR verification', '#8f2033');
  k.hotspot({ id: 'verify', title: 'AI Certificate Verification', action: 'Open', x: -56, z: 35, r: 3.2 });
  k.lamp(-59.6, 31); k.lamp(-48.2, 38);
}

export function taskHub(k) {
  const { B, CD, physics } = k, x = 56, z = -54, yaw = CAM_YAW - 0.2, y = height(x, z), TILE = ['#c24a2a', '#f2743d'];
  const at = (a, c) => [x + Math.cos(yaw) * a + Math.sin(yaw) * c, z - Math.sin(yaw) * a + Math.cos(yaw) * c];
  B.at(x, y, z, yaw, () => {
    B.box(14, 0.3, 8.4, STONE, 0, -0.05, 0); B.box(14, 0.16, 0.8, STONE, 0, -0.02, 4.5); B.box(13.4, 4, 0.3, ['#cf9f8c', '#ffe6cf'], 0, 0.2, -3.8);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) if (i === 0 || i === 4 || (s < 0 && i !== 2)) { const px = -6.3 + i * 3.15; B.cyl(0.24, 0.28, 3.9, ['#e9c9b2', '#fff1d6'], px, 0.2, s * 3.5, { seg: 12 }); B.box(0.7, 0.2, 0.7, '#f2643d', px, 4, s * 3.5); }
    B.box(14, 0.35, 1.6, TILE, 0, 4.2, -3.5); for (const s of [-1, 1]) B.box(0.5, 0.35, 7.4, TILE, s * 6.4, 4.2, 0); // roof left open so the desks stay visible
    B.box(6.2, 2.2, 0.12, WOODL, 0, 1.2, -3.6); B.box(5.9, 1.95, 0.1, ['#174a3f', '#1f6353'], 0, 1.32, -3.52);
  });
  { const [a, c] = at(0, -3.8); k.solid(a, y, c, 6.7, 2.1, 0.2, yaw); physics.box(x, y + 0.1, z, 7, 0.14, 4.2, yaw); for (const s of [-1, 1]) { const [p, q] = at(s * 6.3, 3.5); physics.cylinder(p, 2, q, 2, 0.28); } }
  { const [a, c] = at(0, -3.44); k.put(board(5.6, 1.7, (g, w, h) => { g.fillStyle = '#1b5749'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4efe0'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, 'TEAM TASKS', w / 2, h * 0.36, w - 60, 78); g.fillStyle = '#ffd98a'; fitText(g, 'Earn points and level up', w / 2, h * 0.72, w - 60, 42, 700, BODY); }, 110), a, y + 2.3, c, yaw); }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
    const [a, c] = at(-4 + i * 2.7, -1 + j * 2.3);
    k.prop((g) => { g.box(1.35, 0.09, 0.75, WOODL, 0, 0.28, 0); for (const s of [-1, 1]) g.box(0.08, 0.64, 0.6, WOOD, s * 0.58, -0.36, 0); g.box(0.5, 0.36, 0.05, INK, 0, 0.4, -0.1, { r: [-0.25, 0, 0] }); g.box(0.44, 0.3, 0.05, '#7fe0ff', 0, 0.43, -0.075, { r: [-0.25, 0, 0], glow: 1.4 }); g.box(0.5, 0.03, 0.3, '#6d6488', 0, 0.37, 0.15); },
      [CD.cuboid(0.66, 0.36, 0.36)], { mass: 1.4, pos: [a, y + 0.24 + 0.37, c], yaw, kind: 'wood' });
  }
  stampLamp(x, z, 11);

  watcher(k, { x: 63.6, z: -42.2, sign: [48.2, -41.6] });
  k.zoneSign(50.4, -33.2, 'TASK HUB', 'Gen-Z SaaS Task Tracker', '#4a3d86');
  k.hotspot({ id: 'tasks', title: 'Gen-Z SaaS Task Tracker', action: 'Open', x: 56, z: -42.5, r: 3.2 });
  k.lamp(60.5, -36.5); k.lamp(44.4, -46);
}

/** A camera that follows the car, and a live xp meter. eye(builder) swaps the model on top. */
export function watcher(k, { x: cx, z: cz, sign, range = 34, eye: eye0 }) {
  const { B, physics } = k, cy = height(cx, cz), ey = cy + 5.9;
  if (!eye0) B.at(cx, cy, cz, 0.3, () => { B.box(1.3, 0.4, 1.3, STONE, 0, -0.05, 0); B.cyl(0.2, 0.3, 5, ['#6d6488', '#a79fc0'], 0, 0.3, 0); B.ball(0.36, INK, 0, 5.4, 0); }); if (!eye0) physics.cylinder(cx, 2.5, cz, 2.5, 0.4);
  const eye = new THREE.Group(), e = new Builder(); if (!eye0) {
  e.box(1.15, 1.1, 2.1, ['#c9bfd8', '#ffffff'], 0, -0.5, 0.35, { bevel: 0.16 }); e.box(1.3, 0.12, 2.4, '#ffffff', 0, 0.6, 0.5, { bevel: 0.05 });
  e.cyl(0.46, 0.46, 0.2, INK, 0, -0.08, 1.42, { r: [HALF, 0, 0], seg: 20 }); e.cyl(0.3, 0.3, 0.24, ['#3d66c0', '#59c0ff'], 0, -0.1, 1.45, { r: [HALF, 0, 0], seg: 20, glow: 1.5 }); e.ball(0.09, '#ff2a3a', 0.38, 0.36, 1.4, { d: 1, glow: 4 });
  } else eye0(e);
  eye.add(e.mesh()); k.put(eye, cx, ey, cz); eye.rotation.order = 'YXZ';
  const scan = new THREE.Mesh(new THREE.ConeGeometry(1.6, 1, 24, 1, true).translate(0, -0.5, 0).rotateX(-HALF), additive('#ff4a5a', 0.1)); scan.position.z = 1.5; eye.add(scan);

  // Live xp meter, driven by how you drive.
  const rc = document.createElement('canvas'); rc.width = 420; rc.height = 250; const rt = new THREE.CanvasTexture(rc); rt.colorSpace = THREE.SRGBColorSpace;
  let xp = 0, drawn = -1;
  const drawXP = (seen) => {
    const g = rc.getContext('2d'), col = xp < 35 ? '#a98bff' : xp < 70 ? '#ffc43a' : '#5fe08a';
    g.fillStyle = '#1b1830'; g.fillRect(0, 0, 420, 250); g.fillStyle = '#b9aee0'; g.font = `700 30px ${BODY}`; g.fillText('TASK TRACKER XP', 28, 50);
    g.fillStyle = col; g.font = `800 118px ${DISPLAY}`; g.fillText(String(Math.round(xp)), 24, 160); g.font = `700 26px ${BODY}`; g.fillText(!seen ? 'Drive closer' : xp < 35 ? 'Speed up' : xp < 70 ? 'Keep going' : 'Level up!', 188, 136);
    g.fillStyle = '#38325a'; g.fillRect(28, 196, 364, 22); g.fillStyle = col; g.fillRect(28, 196, 3.64 * xp, 22); rt.needsUpdate = true;
  };
  k.sign(sign[0], sign[1], CAM_YAW, 3.5, 2.08, 0.9, () => {}, { post: STEEL, frame: INK }).material = labelMat(rt);
  drawXP(false);
  k.ups.push((dt, t, car) => {
    const dx = car.x - cx, dy = car.y - ey, dz = car.z - cz, d = Math.hypot(dx, dy, dz), seen = d < range, s = Math.min(1, dt * 4);
    const ty = seen ? Math.atan2(dx, dz) : Math.sin(t * 0.5) * 1.2 + 0.4, tx = seen ? Math.atan2(-dy, Math.hypot(dx, dz)) : 0.4;
    eye.rotation.y += Math.atan2(Math.sin(ty - eye.rotation.y), Math.cos(ty - eye.rotation.y)) * s; eye.rotation.x += (tx - eye.rotation.x) * s;
    scan.visible = seen && G.uReveal.value > 100; if (seen) scan.scale.set(1, 1, Math.max(2, d - 2.5));
    xp += ((seen ? Math.min(100, Math.abs(car.speed) * 4.2 + (car.air ? 35 : 0) + 4) : 0) - xp) * Math.min(1, dt * 2.2);
    const key = Math.round(xp) * 2 + (seen ? 1 : 0); if (key !== drawn) { drawn = key; drawXP(seen); }
    if (xp > 80) k.hooks.levelup?.();
  });
}
