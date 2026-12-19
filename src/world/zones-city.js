// Chennai Nights: the resume as a neon city.
import * as THREE from 'three';
import { Builder } from '../render/builder.js';
import { toon, statics } from '../render/materials.js';
import { board, glowBoard, decal, canvas, fitText, DISPLAY, BODY } from '../render/text.js';
import { stampLamp, G } from '../render/env.js';
import { height, rng, clearing, roadDistance } from './terrain.js';
import { CAM_YAW, WATER, WORLD } from './layout.js';
import { WOOD, WOODL, STONE, CREAM, INK, STEEL, right, front } from './kit.js';
import { nameLetters, teaStall } from './zones-centre.js';
import { skillYard, awards, lighthouse, postBox } from './zones-about.js';
import { watcher } from './zones-projects.js';
import { motes } from './ambient.js';
import { createMover, loop, lane, poseAt } from './movers.js';
import { carGeometry } from './car.js';
import { experience } from '../content.js';

const HALF = Math.PI / 2, TAU = Math.PI * 2, PINK = '#ff4fa8', CYAN = '#40c8ff', AMBER = '#ffb52e', LIME = '#7dffb0';
const NEON = [PINK, CYAN, AMBER, '#a98bff', LIME];
const WALL = [['#3b3468', '#6a5f9e'], ['#4a3566', '#8a6398'], ['#2d3a6b', '#5878ac'], ['#5c3b62', '#a06a88'], ['#33305c', '#615a94'], ['#5a4470', '#a583a4']];
const snap = (v) => Math.round(v / 1.15) * 1.15; // window pitch, so walls never cut a window in half
const additive = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });

/** A tower with setbacks, shops at street level and clutter on the roof. Returns its real size. */
function tower(k, x, z, w, d, h, o = {}) {
  const { B, T, R, rnd } = k, x0 = snap(x - w / 2), z0 = snap(z - d / 2); w = Math.max(3.45, snap(w)); d = Math.max(3.45, snap(d)); x = x0 + w / 2; z = z0 + d / 2;
  const wall = o.wall || WALL[Math.floor(R() * WALL.length)], neon = o.neon || NEON[Math.floor(R() * NEON.length)], floors = (v) => 2.2 + Math.max(1, Math.round((v - 2.2) / 1.5)) * 1.5;
  B.box(w + 0.5, 0.3, d + 0.5, STONE, x, -0.12, z, { bevel: 0.04 });
  const tiers = o.tiers ?? (h > 13 ? 3 : h > 9 ? 2 : 1); let y = 0, tw = w, td = d, top = 0;
  for (let i = 0; i < tiers; i++) {
    const t = floors(h * [1, 0.62, 0.45][tiers - 1] + (i * h * 0.9) / tiers * 0.5); if (i) { tw = Math.max(2.3, tw - 2.3); td = Math.max(2.3, td - 2.3); } top = i === tiers - 1 ? floors(h) : t;
    T.box(tw, top - y, td, wall, x, y, z, { bevel: 0 }); B.box(tw + 0.3, 0.26, td + 0.3, wall[1], x, top - 0.06, z, { bevel: 0.03 }); if (o.trim !== false) B.box(tw + 0.36, 0.09, td + 0.36, neon, x, top - 0.2, z, { glow: 2, bevel: 0 }); y = top;
  }
  // shop fronts on the two sides the camera sees
  if (o.shops !== false) {
    const row = (n, fn) => { for (let i = 0; i < n; i++) fn(i, NEON[Math.floor(R() * 5)], R() > 0.3); };
    row(Math.floor(w / 2.3), (i, c, on) => { const px = x - w / 2 + (w / Math.floor(w / 2.3)) * (i + 0.5); B.box(1.75, 1.35, 0.08, on ? '#ffd9a0' : '#2b2448', px, 0.22, z + d / 2 + 0.02, { glow: on ? 0.9 : 0, bevel: 0 }); B.box(2.0, 0.1, 0.8, i % 2 ? CREAM : c, px, 1.72, z + d / 2 + 0.36, { r: [0.3, 0, 0], bevel: 0.02 }); });
    row(Math.floor(d / 2.3), (i, c, on) => { const pz = z - d / 2 + (d / Math.floor(d / 2.3)) * (i + 0.5); B.box(0.08, 1.35, 1.75, on ? '#ffd9a0' : '#2b2448', x + w / 2 + 0.02, 0.22, pz, { glow: on ? 0.9 : 0, bevel: 0 }); B.box(0.8, 0.1, 2.0, i % 2 ? CREAM : c, x + w / 2 + 0.36, 1.72, pz, { r: [0, 0, -0.3], bevel: 0.02 }); });
  }
  // roof: water tank, air conditioners, mast
  const rx = (f) => x + (rnd(-0.5, 0.5) * f) * (tw - 1.2), rz = (f) => z + (rnd(-0.5, 0.5) * f) * (td - 1.2);
  if (o.roof !== false) {
    if (R() < 0.75) { const a = rx(1), b = rz(1); B.cyl(0.46, 0.5, 0.95, ['#171326', '#3a3258'], a, top + 0.5, b, { seg: 12 }); B.cyl(0.2, 0.46, 0.16, '#3a3258', a, top + 1.45, b, { seg: 12 }); B.box(0.9, 0.4, 0.9, STEEL, a, top + 0.1, b); }
    for (let i = 0; i < 2; i++) B.box(0.7, 0.42, 0.5, ['#6d6488', '#c4bdd2'], rx(1), top + 0.15, rz(1), { bevel: 0.03 });
    if (h > 10 || R() < 0.35) { const a = rx(0.4), b = rz(0.4), m = rnd(1.6, 3.4); B.cyl(0.035, 0.07, m, STEEL, a, top, b, { seg: 5 }); B.ball(0.12, '#ff3a4a', a, top + m, b, { d: 1, glow: 4 }); }
  }
  k.solid(x, 0, z, w / 2, Math.max(2, h / 2), d / 2, 0); stampLamp(x, z + d / 2 + 1, w * 0.9, 0.5, neon); stampLamp(x + w / 2 + 1, z, d * 0.9, 0.4, neon); WORLD.blocks.push({ x, z, w, d, c: wall[1] });
  return { x, z, w, d, h: top, tw, td };
}
/** Neon word mounted on a wall or roof. */
const neonSign = (k, text, x, y, z, yaw, w, h, color, glow = 1.15, font = DISPLAY) => {
  const m = k.put(glowBoard(w, h, (g, W, H) => { g.fillStyle = '#1b1638'; g.beginPath(); g.roundRect(4, 4, W - 8, H - 8, H * 0.18); g.fill(); g.strokeStyle = color; g.lineWidth = H * 0.06; g.beginPath(); g.roundRect(H * 0.09, H * 0.09, W - H * 0.18, H - H * 0.18, H * 0.14); g.stroke(); g.fillStyle = '#fff'; g.shadowColor = color; g.shadowBlur = H * 0.18; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, text, W / 2, H * 0.55, W - H * 0.5, H * 0.66, 800, font); g.shadowBlur = 0; }, glow, 90, { alphaTest: 0.4 }), x, y, z, yaw);
  const [a, b] = front(yaw, -0.1); k.B.at(x + a, y - h / 2, z + b, yaw, () => k.B.box(w - 0.1, h - 0.1, 0.14, INK, 0, 0.05, 0, { bevel: 0.02 })); return m;
};

function centre(k) {
  const { B, put } = k;
  nameLetters(k, 4.4, 1.4, ['#ff5fb0', '#ffe9f6'], 0.5);
  // kolam painted in light
  put(decal(8.6, 8.6, (g, w) => {
    const s = w / 12.6; g.translate(w / 2, w / 2); g.lineWidth = 9; g.lineCap = 'round';
    for (let q = 0; q < 8; q++) { g.save(); g.rotate((q * Math.PI) / 4); g.strokeStyle = q % 2 ? 'rgba(255,170,220,.9)' : 'rgba(170,230,255,.9)'; for (const e of [1, 1.55]) { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(s * 1.4 * e, -s * 1.6 * e, s * 1.9 * e, -s * 3 * e, 0, -s * 3.7 * e); g.bezierCurveTo(-s * 1.9 * e, -s * 3 * e, -s * 1.4 * e, -s * 1.6 * e, 0, 0); g.stroke(); } g.fillStyle = '#ffd98a'; g.beginPath(); g.arc(0, -s * 5.8, 9, 0, 7); g.fill(); g.restore(); }
  }, 90), 0, 0.03, 12, 0.25);
  k.lamp(-3.0, 14.6, 1.6, '#ff8ac6'); k.lamp(9.8, 13.6, -2.2, '#7fd8ff'); k.lamp(-9.6, 3.6, 1.2); k.lamp(12.6, 7.4, -1.4);
  k.bench(-3.6, 11.0, 1.2); k.foliage.tree(-3.3, 8.2, 'bougain', 1.05); k.foliage.palm(-9.8, 12.8, 1.15); k.foliage.palm(10.6, 16.2, 1.2); k.foliage.bush(-4.8, 10.0, 'bougain', 0.55);

  // scrolling LED ticker over the plaza
  const text = 'CLOUD & DEVOPS INTERN   ★   AWS   ★   TERRAFORM   ★   DOCKER   ★   AUTOMATION   ★   CI/CD   ★   OPEN TO WORK   ★   ', tex = canvas(4096, 128, (g, w, h) => { g.fillStyle = '#120e26'; g.fillRect(0, 0, w, h); g.font = `800 92px ${DISPLAY}`; g.textBaseline = 'middle'; const tw = g.measureText(text).width; g.save(); g.scale(w / tw, 1); const gr = g.createLinearGradient(0, 0, tw, 0); ['#ff7ac0', '#ffd24a', '#6fe0ff', '#b9a2ff', '#ff7ac0'].forEach((c, i) => gr.addColorStop(i / 4, c)); g.fillStyle = gr; g.fillText(text, 0, h * 0.57); g.restore(); g.fillStyle = 'rgba(18,14,38,.5)'; for (let y = 0; y < h; y += 6) g.fillRect(0, y, w, 2); });
  tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(0.3, 1);
  const bx = 8.4, bz = -9.4, led = put(new THREE.Mesh(new THREE.PlaneGeometry(13, 1.5), toon({ map: tex, emissive: '#fff', emissiveMap: tex, emissiveIntensity: 1.25 }, { name: 'led', soft: true })), bx, 5.6, bz, CAM_YAW);
  k.ups.push((dt) => { tex.offset.x = (tex.offset.x + dt * 0.022) % 1; }); led.castShadow = true;
  B.at(bx, 0, bz, CAM_YAW, () => { B.box(13.5, 2, 0.4, INK, 0, 4.6, -0.28, { bevel: 0.1 }); B.box(13.6, 0.08, 0.5, PINK, 0, 6.64, -0.28, { glow: 2.2 }); B.box(13.6, 0.08, 0.5, CYAN, 0, 4.5, -0.28, { glow: 2.2 }); for (const s of [-5.6, 5.6]) B.beam([s, 0, -0.3], [s, 4.6, -0.3], 0.34, STEEL); });
  for (const s of [-5.6, 5.6]) { const [a, c] = right(CAM_YAW, s); k.solid(bx + a, 0, bz + c, 0.25, 2.3, 0.25, CAM_YAW); } stampLamp(bx, bz + 3, 9, 0.9, PINK);
}

function career(k) {
  [[15.5, -15.5, CYAN, 15], [46.5, -15.5, '#7dffb0', 19], [46.5, 15.5, AMBER, 14]].forEach(([cx, cz, neon, h], i) => {
    const job = experience[i], t = tower(k, cx - 0.6, cz - 3.6, 14, 10.4, h, { neon, wall: WALL[[2, 4, 1][i]], tiers: 3 }), name = (job.sign || job.company).toUpperCase();
    neonSign(k, name, t.x, h * 0.45 + 0.6, t.z + t.d / 2 + 0.16, 0, 9.6, 2.2, neon); neonSign(k, name, t.x + t.w / 2 + 0.16, h * 0.45 + 0.6, t.z, HALF, 7.6, 1.8, neon);
    k.sign(cx + 7, cz + 7.2, CAM_YAW, 5.4, 2.7, 1.2, (g, w, hh) => {
      g.fillStyle = '#1b1638'; g.fillRect(0, 0, w, hh); g.strokeStyle = neon; g.lineWidth = 9; g.beginPath(); g.roundRect(14, 14, w - 28, hh - 28, 22); g.stroke();
      g.fillStyle = '#fff'; fitText(g, name, 46, hh * 0.42, w - 92, 112); g.fillStyle = neon; fitText(g, job.role, 46, hh * 0.63, w - 92, 40, 700, BODY); g.fillStyle = '#e6dcff'; g.font = `700 32px ${BODY}`; g.fillText(job.dates, 46, hh * 0.84);
    }, { post: STEEL, frame: INK, glow: 0.8 });
    k.hotspot({ id: job.id, title: job.sign || job.company, action: 'Read', x: cx + 1.4, z: cz + 7.8, r: 3.2 }); k.foliage.bush(cx - 8.4, cz + 4.6, 'bougain', 0.7); k.foliage.palm(cx - 8, cz + 8.6, 1);
    // milestone with the start date, the same marker as on the island
    k.B.at(cx - 4.4, 0, cz + 6.6, CAM_YAW, () => { k.B.box(1.5, 1.3, 0.5, ['#c9bfe0', '#ffffff'], 0, 0, 0); k.B.box(1.5, 0.34, 0.52, neon, 0, 1.28, 0, { glow: 1.4 }); }); k.solid(cx - 4.4, 0, cz + 6.6, 0.75, 0.8, 0.28, CAM_YAW);
    const [ax, az] = front(CAM_YAW, 0.27), [m, y] = job.short.split(' '); k.put(board(1.3, 1.05, (g, w, hh) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, hh); g.fillStyle = INK; g.textAlign = 'center'; g.font = `800 ${hh * 0.36}px ${DISPLAY}`; g.fillText(m, w / 2, hh * 0.4); g.font = `800 ${hh * 0.5}px ${DISPLAY}`; g.fillText(y, w / 2, hh * 0.86); }, 140), cx - 4.4 + ax, 0.68, cz + 6.6 + az, CAM_YAW);
  });
}

function market(k) { // tea stall, shops, small park with a fountain
  tower(k, -21.5, 23, 9.2, 6.9, 6.7); tower(k, -11, 24, 8, 5, 5.2); teaStall(k, -19.6, 12.2); k.lamp(-24.6, 13, 1.2);
  const { B } = k, x = 19, z = 18; for (const [a, c, t] of [[11.4, 24.6, 'gulmohar'], [25.4, 11.6, 'konrai'], [25.6, 25.2, 'neem'], [11.2, 18.6, 'bougain']]) k.foliage.tree(a, c, t, 1.05);
  B.cyl(3.9, 4.1, 0.5, STONE, x, -0.05, z, { seg: 24 }); B.cyl(3.5, 3.5, 0.46, ['#1b5c9c', '#49b8e8'], x, 0.02, z, { seg: 24, glow: 0.5 }); B.cyl(0.5, 0.9, 1.3, ['#c9bfe0', '#ffffff'], x, 0.2, z, { seg: 12 }); B.cyl(1.5, 0.3, 0.4, ['#c9bfe0', '#ffffff'], x, 1.4, z, { seg: 16 }); k.physics.cylinder(x, 0.4, z, 0.5, 4); stampLamp(x, z, 9, 1, CYAN);
  const n = 90, drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.1, 0), toon({ emissive: '#8fe0ff', emissiveIntensity: 0.6 }, { name: 'plain' }), n), o = new THREE.Object3D(); drops.frustumCulled = false; k.scene.add(k.fx(drops, x, z));
  k.ups.push((dt, t, car) => { if (Math.hypot(car.x - x, car.z - z) > 60) return; for (let i = 0; i < n; i++) { const ring = i % 3, u = (t * 0.75 + i * 0.137) % 1, a = (i / n) * TAU * 3 + ring, r0 = ring ? 3.1 : 0.2, r1 = ring ? 0.9 : 1.9, h = ring ? 1.9 + Math.sin(t * 1.3 + ring) * 0.5 : 2.6; const r = r0 + (r1 - r0) * u, y = (ring ? 0.4 : 1.7 * (1 - u) + 0.4 * u) + Math.sin(u * Math.PI) * h * (ring ? 1 : 0.55); o.position.set(x + Math.cos(a) * r, y, z + Math.sin(a) * r); o.scale.setScalar(0.7 + Math.sin(u * 3.14) * 0.6); o.updateMatrix(); drops.setMatrixAt(i, o.matrix); } drops.instanceMatrix.needsUpdate = true; });
  k.bench(13.8, 13.6, 0.8); k.bench(24.6, 18.5, -1.6);
}

function verticalFarm(k) {
  const { B, rnd } = k, x = -16.5, z = -49, w = 11, d = 8, F = 5, H = 2.5;
  for (let f = 0; f < F; f++) {
    const y = f * H; B.box(w, 0.3, d, ['#8f86ad', '#d8cce8'], x, y, z, { bevel: 0.05 }); B.box(w + 0.1, 0.08, d + 0.1, LIME, x, y + 0.1, z, { glow: 1.6, bevel: 0 });
    for (const s of [-1, 1]) for (const q of [-1, 1]) B.box(0.26, H, 0.26, STEEL, x + s * (w / 2 - 0.3), y + 0.2, z + q * (d / 2 - 0.3));
    for (let r = 0; r < 3; r++) { const rz = z - 2.6 + r * 2.5; B.box(w - 1.4, 0.4, 1.3, ['#5f3b46', '#8d5b50'], x, y + 0.3, rz, { bevel: 0.05 }); B.box(w - 1.6, 0.07, 0.14, '#ff5fd0', x, y + H - 0.28, rz, { glow: 2.6, bevel: 0 }); for (let i = 0; i < 13; i++) B.ball(rnd(0.28, 0.44), ['#3f9a3a', f % 2 ? '#8ee04a' : '#c8f06a'], x - w / 2 + 1.1 + i * 0.73, y + 0.92, rz + rnd(-0.2, 0.2), { d: 1 }); }
  }
  const top = F * H; B.box(w + 0.4, 0.3, d + 0.4, ['#8f86ad', '#d8cce8'], x, top, z); for (let i = 0; i < 4; i++) B.box(2.2, 0.1, 5, ['#1d2f6f', '#3d66c0'], x - 3.9 + i * 2.6, top + 0.9, z, { r: [0.35, 0, 0] });
  k.solid(x, 0, z, w / 2, top / 2, d / 2); stampLamp(x, z + 5, 13, 1, '#ff6ad0'); WORLD.blocks.push({ x, z, w, d, c: '#5fa060' });
  neonSign(k, 'SMART FARM', x, top + 2.6, z + d / 2, 0, 8, 1.7, LIME);
  // lift that carries plants, and a scanning drone that checks each floor
  const lift = new Builder(); lift.box(1.5, 0.2, 1.5, INK, 0, 0, 0); lift.box(1.3, 0.3, 1.3, '#5f3b46', 0, 0.2, 0); for (let i = 0; i < 4; i++) lift.ball(0.36, ['#3f9a3a', '#8ee04a'], (i % 2 - 0.5) * 0.6, 0.65, (Math.floor(i / 2) - 0.5) * 0.6, { d: 1 }); const cab = k.put(lift.mesh(), x + w / 2 + 1, 0, z + 2); B.box(0.14, top + 1, 0.14, STEEL, x + w / 2 + 0.3, 0, z + 2);
  const drone = new THREE.Group(), g = new Builder(); g.box(0.8, 0.24, 0.6, CREAM, 0, 0, 0, { bevel: 0.08 }); g.ball(0.12, '#4de3ff', 0, 0, 0.34, { d: 1, glow: 3 }); for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.beam([0, 0.1, 0], [a * 0.75, 0.16, c * 0.62], 0.08, INK); g.cyl(0.42, 0.42, 0.03, '#8f86ad', a * 0.75, 0.22, c * 0.62, { seg: 12 }); } drone.add(g.mesh());
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.06, 2.4, 16, 1, true).rotateX(-HALF).translate(0, 0, -1.3).rotateY(Math.PI), additive('#59f0ff', 0.2)); drone.add(beam); k.scene.add(drone); k.fx(drone, x, z + 8);
  k.ups.push((dt, t) => { const u = t * 0.35, f = Math.floor(u / TAU) % F; drone.position.set(x + Math.sin(u) * 4.4, drone.position.y + ((f * H + 1.6) - drone.position.y) * Math.min(1, dt * 2), z + d / 2 + 2.6); drone.rotation.set(0, Math.PI, -Math.cos(u) * 0.14); beam.material.opacity = 0.17 + Math.sin(t * 8) * 0.06; cab.position.y = (0.5 - 0.5 * Math.cos(t * 0.4)) * (top - 1); });
  k.zoneSign(-8.6, -39.0, 'VERTICAL FARM', 'Seed to Circuit', '#2c6b3a'); k.hotspot({ id: 'farm', title: 'Seed to Circuit', action: 'Open', x: -14.5, z: -39, r: 3.2 });
}

function certificateLab(k) {
  const { B, physics } = k, x = -47, z = -50.5; const t = tower(k, x, z, 14, 6.9, 5.2, { shops: false, trim: true, neon: CYAN, wall: ['#4a5f9c', '#b7d4f0'], tiers: 1 });
  neonSign(k, 'CERT LAB', t.x, t.h + 1.5, t.z + t.d / 2 - 0.5, 0, 7, 1.8, CYAN);
  for (let i = 0; i < 3; i++) { const a = -54.6 + i * 3, c = -43.6; B.cyl(1.2, 1.2, 3.4, ['#9c93b8', '#f4effa'], a, 0.5, c, { seg: 18 }); B.ball(1.2, '#f4effa', a, 3.9, c, { s: [1, 0.4, 1] }); B.cyl(1.23, 1.23, 0.2, CYAN, a, 2.2, c, { seg: 18, glow: 1.4 }); B.cyl(0.5, 0.7, 0.6, INK, a, 0, c); physics.cylinder(a, 2, c, 2, 1.25); B.beam([a, 4.3, c], [a, 5.2, c - 3.4], 0.2, STEEL, { round: 1 }); }
  // conveyor: each document passes the scanner, bad ones glow red and are flicked off
  const cx = -43, cz = -42.6, L = 11; B.box(L, 0.2, 1.1, INK, cx, 0.85, cz); B.box(L, 0.06, 1.2, '#6d6488', cx, 0.8, cz); for (let i = 0; i < 5; i++) B.box(0.2, 0.85, 0.9, STEEL, cx - L / 2 + 0.6 + i * 2.45, 0, cz); k.solid(cx, 0, cz, L / 2, 0.55, 0.55);
  for (const s of [-1, 1]) B.box(0.22, 1.7, 0.22, CREAM, cx, 1, cz + s * 0.75); B.box(0.6, 0.4, 2, ['#2fa8a0', '#59e0d0'], cx, 2.6, cz); B.ball(0.16, '#ff4a5a', cx, 3.1, cz, { d: 1, glow: 3 }); stampLamp(cx, cz + 1, 8, 1, CYAN);
  const documentCard = new Builder();
  documentCard.box(0.62, 0.78, 0.07, CREAM, 0, 0, 0);
  for (const y of [0.42, 0.54, 0.66]) documentCard.box(0.44, 0.04, 0.01, INK, 0, y, 0.04);
  documentCard.box(0.16, 0.16, 0.01, '#2fa8a0', 0.14, 0.09, 0.04);
  const n = 12, m = new THREE.InstancedMesh(documentCard.geometry(), toon({ vertexColors: true }, { name: 'documentCard', glow: true }), n), o = new THREE.Object3D(), c = new THREE.Color(), beam = k.put(new THREE.Mesh(new THREE.PlaneGeometry(0.1, 1.4), additive('#59f0ff', 0.8)), cx, 1.8, cz); beam.rotation.y = HALF; beam.geometry.scale(12, 1, 1); k.fx(beam, cx, cz); m.frustumCulled = false; k.scene.add(m);
  k.ups.push((dt, tt) => { let hot = false; for (let i = 0; i < n; i++) { const u = (tt * 0.075 + i / n) % 1, lap = Math.floor(tt * 0.075 + i / n), bad = (i * 7 + lap * 5) % 4 === 0, px = cx - L / 2 + u * L, past = u - 0.5; if (Math.abs(past) < 0.03) hot = bad; const fly = bad && past > 0.1 ? Math.min(1, (past - 0.1) * 9) : 0; o.position.set(px, 1.05 + Math.sin(fly * Math.PI) * 1.3 - fly * 1.02, cz + fly * 2); o.rotation.set(fly * 2.6, 0, 0); o.scale.setScalar(u < 0.02 ? u * 50 : u > 0.97 ? (1 - u) * 33 : 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(past < 0 ? '#ffffff' : bad ? '#ff7a7a' : '#b8ffd0')); } m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; beam.material.color.set(hot ? '#ff4a5a' : '#59f0ff'); });
  k.zoneSign(-38.4, -37.4, 'CERT LAB', 'OCR and QR verification', '#1d5f8a'); k.hotspot({ id: 'verify', title: 'AI Certificate Verification', action: 'Open', x: -45, z: -38.6, r: 3.2 });
}

function controlRoom(k) {
  const t = tower(k, -47, -20, 15, 7, 8.2, { shops: false, neon: '#a98bff', wall: ['#2c2850', '#5b4c8c'], tiers: 1 }), { B } = k;
  // Animated progress board for the team task tracker.
  const c = document.createElement('canvas'); c.width = 1024; c.height = 400;
  const g = c.getContext('2d'), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  let tick = 9;
  const paint = (time) => {
    g.fillStyle = '#0f0c22'; g.fillRect(0, 0, 1024, 400);
    ['Design', 'Build', 'Review', 'Deploy'].forEach((task, i) => {
      const y = 30 + i * 94, xp = Math.floor((time * 6 + i * 27) % 101);
      g.font = `800 44px ${DISPLAY}`; g.fillStyle = CREAM; g.fillText(task, 38, y + 46);
      g.fillStyle = '#38325a'; g.fillRect(240, y + 9, 530, 42);
      g.fillStyle = ['#5fe08a', '#ffc43a', '#a98bff', '#59e0d0'][i];
      g.fillRect(240, y + 9, 5.3 * xp, 42); g.fillText(`${xp} XP`, 830, y + 46);
    });
    tex.needsUpdate = true;
  };
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(12.8, 5), toon({ map: tex, emissive: '#fff', emissiveMap: tex, emissiveIntensity: 0.9 }, { name: 'led', soft: true })); k.put(wall, t.x, 4.5, t.z + t.d / 2 + 0.3, 0); B.box(13.3, 5.5, 0.3, INK, t.x, 1.72, t.z + t.d / 2 + 0.06, { bevel: 0.08 });
  k.ups.push((dt, tt, car) => { tick += dt; if (tick > 0.14 && Math.hypot(car.x + 46, car.z + 15) < 50) { tick = 0; paint(tt); } }); paint(0); stampLamp(t.x, t.z + 8, 12, 1, '#a98bff');
  neonSign(k, 'GEN-Z TASK TRACKER', t.x, t.h + 1.2, t.z + t.d / 2 - 0.4, 0, 9.4, 1.6, '#a98bff');
  watcher(k, { x: -37.4, z: -19.6, sign: [-53.6, -9.4], range: 26 });
  // a row of small cameras that turn together
  for (let i = 0; i < 4; i++) { const e = new Builder(), x = -54 + i * 4.6, y = 8.7, z = -16.2; e.box(0.34, 0.34, 0.8, CREAM, 0, -0.17, 0.2, { bevel: 0.06 }); e.cyl(0.13, 0.13, 0.1, '#59c0ff', 0, -0.05, 0.62, { r: [HALF, 0, 0], glow: 2 }); e.ball(0.06, '#ff2a3a', 0.13, 0.12, 0.6, { d: 1, glow: 4 }); const m = k.put(e.mesh(), x, y, z); m.rotation.order = 'YXZ'; k.ups.push((dt, tt, car) => { const dx = car.x - x, dz = car.z - z; m.rotation.y += Math.atan2(Math.sin(Math.atan2(dx, dz) - m.rotation.y), Math.cos(Math.atan2(dx, dz) - m.rotation.y)) * Math.min(1, dt * (3 + i)); m.rotation.x = Math.atan2(y - car.y, Math.hypot(dx, dz)); }); }
  k.hotspot({ id: 'tasks', title: 'Gen-Z SaaS Task Tracker', action: 'Open', x: -46, z: -8.6, r: 3.2 });
}

function campus(k) { // white and red, after Chennai's old civic buildings
  const { B } = k, x = 15.5, z = -50, W = ['#c9b4d6', '#fff6f0'], R = ['#8f2a44', '#c8445c'];
  B.box(17, 0.4, 9, STONE, x, -0.1, z); B.box(15.6, 3.6, 6.6, W, x, 0.3, z, { bevel: 0.04 }); B.box(16.2, 0.4, 7.2, R, x, 3.9, z); B.box(15, 2.6, 5.8, W, x, 4.2, z); B.box(15.6, 0.36, 6.4, R, x, 6.8, z);
  for (let i = 0; i < 9; i++) if (i !== 4) for (const [y, h] of [[0.8, 2.3], [4.6, 1.7]]) { const px = x - 6.8 + i * 1.7, f = y < 2 ? 3.32 : 2.92; B.box(0.9, h, 0.1, '#ffd98a', px, y, z + f, { glow: 1.1, bevel: 0 }); B.cyl(0.45, 0.45, 0.1, '#ffd98a', px, y + h - 0.05, z + f, { r: [HALF, 0, 0], glow: 1.1, seg: 14 }); B.cyl(0.14, 0.16, y < 2 ? 3.4 : 2.4, W, px + 0.85, y - 0.5, z + f + 0.2, { seg: 8 }); }
  B.box(4, 11, 4, W, x, 0.3, z + 1.4); B.box(4.6, 0.36, 4.6, R, x, 7.2, z + 1.4); B.box(4.6, 0.4, 4.6, R, x, 11.2, z + 1.4); B.box(3, 1.5, 3, W, x, 11.6, z + 1.4); B.add(new THREE.SphereGeometry(1.7, 16, 8, 0, TAU, 0, HALF), R, x, 13.1, z + 1.4, { s: [1, 1.15, 1] }); B.cyl(0.05, 0.1, 1.6, '#ffc43a', x, 14.9, z + 1.4); B.ball(0.18, '#ffc43a', x, 15.5, z + 1.4, { glow: 1.5 });
  B.box(1.9, 2.7, 0.2, ['#5c2036', '#8f2a44'], x, 0.3, z + 3.42); for (let i = 0; i < 3; i++) B.box(5 - i * 0.6, 0.16, 1, STONE, x, 0.02 + i * 0.15, z + 4.9 - i * 0.4);
  k.solid(x, 0, z, 7.9, 3.6, 3.5); k.solid(x, 0, z + 1.4, 2, 6, 2); WORLD.blocks.push({ x, z, w: 16, d: 7, c: '#e6c9d6' }); stampLamp(x, z + 6, 13, 0.9, '#ffd9a0');
  // working clocks on the two visible sides
  for (const [ry, ox, oz] of [[0, 0, 2.06], [HALF, 2.06, 0]]) {
    const face = k.put(glowBoard(2.5, 2.5, (g, w) => { g.clearRect(0, 0, w, w); g.beginPath(); g.arc(w / 2, w / 2, w * 0.48, 0, 7); g.fillStyle = '#fff6e0'; g.fill(); g.lineWidth = w * 0.04; g.strokeStyle = '#8f2a44'; g.stroke(); g.fillStyle = INK; for (let i = 0; i < 12; i++) { g.save(); g.translate(w / 2, w / 2); g.rotate((i * Math.PI) / 6); g.fillRect(-w * 0.016, -w * 0.42, w * 0.032, i % 3 ? w * 0.06 : w * 0.11); g.restore(); } }, 0.75, 100, { alphaTest: 0.5 }), x + ox, 9.4, z + 1.4 + oz, ry);
    for (const [len, w, f] of [[0.62, 0.12, 12], [0.95, 0.08, 1]]) { const h = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.05).translate(0, len / 2 - 0.08, 0.05), toon({ color: INK }, { name: 'plain' })); face.add(h); k.ups.push(() => { const d = new Date(), m = d.getMinutes() + d.getSeconds() / 60; h.rotation.z = -(f === 12 ? ((d.getHours() % 12) + m / 60) / 12 : m / 60) * TAU; }); }
  }
  k.B.at(6.6, 0, -42.4, CAM_YAW, () => { B.cyl(1.2, 1.4, 0.5, STONE, 0, 0, 0, { seg: 8 }); B.cyl(0.62, 0.7, 0.55, ['#1f2a5f', '#33458f'], 0, 0.75, 0, { seg: 16 }); B.box(2, 0.12, 2, ['#2a3a80', '#4460c0'], 0, 1.3, 0, { r: [0, 0.78, 0] }); B.box(0.05, 0.7, 0.05, '#ffc43a', 1, 0.75, 0.4); }); k.physics.cylinder(6.6, 0.6, -42.4, 0.6, 1.4);
  k.zoneSign(23.8, -39.6, 'CAMPUS', 'CGPA 8.02', '#8f2a44'); k.hotspot({ id: 'education', title: 'Education', action: 'Read', x: 15.5, z: -40, r: 3.4 });
  for (const s of [-1, 1]) { k.foliage.palm(x + s * 4.6, -42.6, 1.05); k.foliage.bush(x + s * 6.6, -44.4, 'bougain', 0.7); }
}

function temple(k) { // gopuram: stacked tiers crowded with coloured figures
  const { B, rnd } = k, x = -46.5, z = 12.5, C = ['#37b3a4', '#ff7ab0', '#ffc43a', '#5b78e0', '#f2643d', '#8ed048']; let y = 0.2, w = 9.2, d = 5.6;
  B.box(11.4, 0.4, 7.8, STONE, x, -0.1, z); B.box(w, 3, d, ['#b98a86', '#ffe2c0'], x, y, z); B.box(2, 2.6, d + 0.1, '#ffb84a', x, y, z, { glow: 0.9, bevel: 0 }); y += 3;
  for (let i = 0; i < 6; i++) {
    w *= 0.86; d *= 0.87; const h = 1.35 - i * 0.07; B.box(w, h, d, i % 2 ? ['#2f8f96', '#7fd8c8'] : ['#d0627a', '#ffb0a0'], x, y, z, { bevel: 0.05 }); B.box(w + 0.45, 0.16, d + 0.45, '#ffe2c0', x, y + h - 0.12, z); const n = Math.round(w / 0.72);
    for (let j = 0; j < n; j++) for (const s of [-1, 1]) { const px = x - w / 2 + (w / n) * (j + 0.5); B.cyl(0.13, 0.19, 0.6, C[(i + j) % 6], px, y + 0.06, z + s * (d / 2 + 0.06), { seg: 6 }); B.ball(0.14, C[(i + j + 3) % 6], px, y + 0.78, z + s * (d / 2 + 0.06), { d: 1 }); }
    for (let j = 0; j < Math.round(d / 0.9); j++) for (const s of [-1, 1]) B.cyl(0.13, 0.2, 0.72, C[(i + j + 2) % 6], x + s * (w / 2 + 0.06), y + 0.06, z - d / 2 + 0.45 + j * 0.9, { seg: 6 }); y += h;
  }
  B.cyl(d * 0.5, d * 0.5, w, ['#f59a12', '#ffd24a'], x, y - w / 2 + 0.25, z, { r: [0, 0, HALF], seg: 14 }); for (let i = 0; i < 5; i++) { const px = x - w / 2 + (w / 5) * (i + 0.5); B.cyl(0.1, 0.16, 0.5, '#ffd24a', px, y + d * 0.5 + 0.1, z, { glow: 1.2 }); B.cone(0.1, 0.35, '#ffd24a', px, y + d * 0.5 + 0.6, z, { glow: 1.2 }); }
  for (let i = 0; i < 16; i++) { const t = i / 15, s = i % 2 ? 1 : -1; B.ball(0.09, NEON[i % 5], x + s * (4.6 - t * 2.6), 0.6 + t * (y - 0.8), z + 2.85 - t * 1.6, { d: 1, glow: 3 }); }
  k.solid(x, 0, z, 4.6, 4, 2.8); stampLamp(x, z + 4, 13, 1, '#ffb45a'); WORLD.blocks.push({ x, z, w: 9.2, d: 5.6, c: '#ff9a7a' });
  for (const [a, c, t] of [[-54.4, 8.6, 'neem'], [-38.4, 9, 'gulmohar'], [-54.6, 22.4, 'konrai'], [-38.6, 22.6, 'neem']]) k.foliage.tree(a, c, t, rnd(1, 1.2)); for (let i = 0; i < 26; i++) k.foliage.flower(x + rnd(-5, 5), z + rnd(4.2, 5.4), ['#ffb52e', '#ff7a1f', '#ffffff'][i % 3], 1); k.bench(-49.6, 20.2, Math.PI); k.lamp(-43, 20.4, 3.1);
}

function stadium(k) {
  awards(k, -47, 48, { name: 'STADIUM', sign: [10, -8.6], lamps: [[10.5, 7], [10.2, 1.4]] });
  const { B } = k; for (const [x, z] of [[-57.4, 38.6], [-36.6, 57]]) { B.cyl(0.16, 0.26, 9, STEEL, x, 0, z, { seg: 8 }); B.at(x, 9, z, Math.atan2(-47 - x, 48 - z), () => { B.box(2.6, 1.5, 0.2, INK, 0, -0.4, 0, { r: [0.4, 0, 0] }); for (let i = 0; i < 6; i++) B.box(0.6, 0.5, 0.1, '#fff6e0', -0.8 + (i % 3) * 0.8, -0.25 + Math.floor(i / 3) * 0.62, 0.14 + (i < 3 ? 0.14 : -0.1), { glow: 2.6, r: [0.4, 0, 0] }); }); k.physics.cylinder(x, 3, z, 3, 0.3); }
  stampLamp(-47, 48, 16, 0.9, '#fff0d0');
  // searchlights sweeping the sky
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(2.6, 34, 18, 1, true).translate(0, -17, 0).rotateX(Math.PI), additive([CYAN, PINK, '#ffe2a0'][i], 0.1)), x = [-58.5, -35.6, 58][i], z = [58.5, 36.6, 58.5][i]; B.cyl(0.6, 0.7, 0.7, INK, x, 0, z, { seg: 12 }); B.cyl(0.5, 0.5, 0.1, '#fff', x, 0.7, z, { seg: 12, glow: 3 }); k.put(m, x, 0.8, z); k.fx(m); k.ups.push((dt, t) => { m.rotation.set(Math.sin(t * 0.5 + i * 2) * 0.5, 0, Math.cos(t * 0.37 + i) * 0.5); m.material.opacity = 0.085 * G.uNight.value; }); }
}

function marina(k) {
  const { B, rnd, physics } = k; lighthouse(k, 30, 80); postBox(k, 6.4, 71);
  // Ferris wheel
  const x = -19, z = 80, y = height(x, z), R = 7.4, hub = y + 9, yaw = CAM_YAW * 0.6, wheel = new THREE.Group(), g = new Builder();
  for (const s of [-1, 1]) { g.torus(R, 0.13, CREAM, 0, 0, s * 0.7, { seg: 48 }); g.torus(R - 0.35, 0.07, s > 0 ? PINK : CYAN, 0, 0, s * 0.82, { seg: 48, glow: 2.6 }); g.torus(R * 0.52, 0.07, s > 0 ? CYAN : PINK, 0, 0, s * 0.8, { seg: 32, glow: 2.4 }); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, c = Math.cos(a), d = Math.sin(a); for (const s of [-1, 1]) g.beam([0, 0, s * 0.6], [c * R, d * R, s * 0.7], 0.08, i % 2 ? AMBER : CREAM, { glow: i % 2 ? 1.6 : 0.2 }); g.beam([c * R, d * R, -0.8], [c * R, d * R, 0.8], 0.1, STEEL); }
  g.cyl(0.5, 0.5, 2.2, AMBER, 0, 0, 0, { r: [HALF, 0, 0], seg: 14, glow: 0.8 }); g.parts[g.parts.length - 1].translate(0, -1.1, 0); wheel.add(g.mesh(statics)); k.put(wheel, x, hub, z, yaw);
  const cab = new Builder(); cab.box(1.25, 0.6, 1.1, '#ffffff', 0, -1.35, 0, { bevel: 0.14 }); cab.cyl(0.1, 0.85, 0.35, '#ffffff', 0, -0.35, 0, { seg: 10 }); for (const s of [-1, 1]) cab.box(0.07, 0.6, 0.07, CREAM, s * 0.5, -0.85, 0); cab.box(1.0, 0.08, 0.9, '#ffe9a8', 0, -0.76, 0, { glow: 1.6 });
  const n = 12, cabs = new THREE.InstancedMesh(cab.geometry(), toon({ vertexColors: true }, { name: 'cab', glow: true }), n), o = new THREE.Object3D(), col = new THREE.Color(); for (let i = 0; i < n; i++) cabs.setColorAt(i, col.set(['#ff6fa8', '#4fc8ff', '#ffc43a', '#8ee04a', '#b9a2ff', '#ff8a4a'][i % 6])); cabs.frustumCulled = false; cabs.castShadow = true; k.scene.add(cabs);
  k.ups.push((dt, t) => { const a0 = t * 0.16; wheel.rotation.set(0, yaw, a0, 'YXZ'); for (let i = 0; i < n; i++) { const a = a0 + (i / n) * TAU, cx = Math.cos(a) * R; o.position.set(x + Math.cos(yaw) * cx, hub + Math.sin(a) * R, z - Math.sin(yaw) * cx); o.rotation.set(0, yaw, Math.sin(t * 1.3 + i) * 0.1); o.updateMatrix(); cabs.setMatrixAt(i, o.matrix); } cabs.instanceMatrix.needsUpdate = true; });
  B.at(x, y, z, yaw, () => { for (const s of [-1, 1]) for (const q of [-1, 1]) B.beam([q * 4, 0, s * 1.7], [0, 9, s * 1.25], 0.34, ['#c9bfe0', '#ffffff']); B.box(9.6, 0.4, 5, STONE, 0, -0.1, 0); }); k.solid(x, y, z, 4.2, 1.4, 2, yaw); stampLamp(x, z, 15, 1, PINK);
  // beach: umbrellas, stalls, catamarans
  const U = [[-8, 80], [9, 82.5], [14, 78], [-34, 79], [-39, 75], [20, 84], [38, 76]]; U.forEach(([a, c], i) => k.prop((b) => { const [p, q] = [['#ff6fa8', '#ffffff'], ['#ffc43a', '#37b3a4'], ['#5b78e0', '#ffd9b0']][i % 3]; b.cyl(0.05, 0.06, 2.1, CREAM, 0, -1.05, 0, { seg: 6 }); for (let j = 0; j < 8; j++) b.add(new THREE.ConeGeometry(1.35, 0.6, 2, 1, true, (j / 8) * TAU, TAU / 8), j % 2 ? p : q, 0, 1.1, 0); b.cyl(0.34, 0.4, 0.16, STONE, 0, -1.08, 0); }, [k.CD.cylinder(0.08, 0.4).setTranslation(0, -0.98, 0), k.CD.cylinder(1, 0.07)], { mass: 0.7, pos: [a, height(a, c) + 1.1, c], kind: 'light' }));
  for (const [a, c, yw, col2] of [[12, 70.4, 0.2, PINK], [-7.4, 70.6, 0.6, AMBER], [-31, 71.4, 0.5, CYAN]]) { B.at(a, height(a, c), c, yw, () => { B.box(2.6, 1, 1.3, [WOOD[0], WOODL[1]], 0, 0, 0); B.box(2.8, 0.1, 1.6, col2, 0, 2.2, 0.1, { r: [0.15, 0, 0], glow: 0.6 }); for (const s of [-1, 1]) B.box(0.1, 2.2, 0.1, WOOD, s * 1.2, 0, 0.6); for (let i = 0; i < 5; i++) B.ball(0.16, ['#ffc43a', '#8ed048', '#ff7a4a'][i % 3], -0.9 + i * 0.45, 1.14, 0.2, { d: 1 }); B.box(2.6, 0.08, 0.08, '#fff0b0', 0, 2.05, 0.85, { glow: 2.6 }); }); k.solid(a, height(a, c), c, 1.3, 1, 0.7, yw); stampLamp(a, c + 1, 7, 1, col2); }
  const boat = (a, c, yw, col2) => { const b = new Builder(); b.add(new THREE.SphereGeometry(1, 12, 6, 0, TAU, HALF, HALF), col2, 0, 0.5, 0, { s: [0.8, 0.6, 2.6] }); b.box(1.2, 0.08, 3.6, WOODL, 0, 0.42, 0); k.put(b.mesh(), a, height(a, c), c, yw); k.solid(a, height(a, c), c, 0.7, 0.35, 2.2, yw); }; boat(3.6, 86.4, 0.5, ['#1c8a80', '#59e0d0']); boat(7.4, 87.4, 0.8, ['#c0246e', '#ff8ac0']); boat(-28.4, 85.8, -0.3, ['#c9780c', '#ffc43a']);
  for (const [a, c] of [[-46, 74], [-43.4, 78.6], [44.6, 74], [42, 80], [24, 73.4], [-12.6, 73.2], [17.6, 72.4], [48, 79]]) k.foliage.palm(a, c, rnd(1.1, 1.4));
  k.zoneSign(-5.6, 67.6, 'MARINA BEACH', 'Say hello', '#1d5f8a'); k.hotspot({ id: 'contact', title: 'Get in touch', action: 'Open', x: 0, z: 76, r: 3.4 }); k.lamp(5.6, 67.4, -1.2); k.lamp(-10, 76.6, 1.2); k.lamp(10.6, 75, -1.2); physics.box(0, -3, 96, 60, 3, 1);
  // fishing boats with lanterns out at sea
  const path = loop([[-70, 103], [0, 107], [70, 103], [104, 70], [108, 0], [104, 72], [66, 108], [0, 112], [-66, 108]]); for (let i = 0; i < 2; i++) { const b = new Builder(); b.add(new THREE.SphereGeometry(1, 12, 6, 0, TAU, HALF, HALF), ['#2b2448', '#7d5ea8'], 0, 0.5, 0, { s: [1.1, 0.8, 3] }); b.box(1.2, 1, 1.2, CREAM, 0, 0.5, -0.8); b.cyl(0.05, 0.06, 2.4, STEEL, 0, 0.5, 0.6); b.ball(0.2, '#ffd98a', 0, 2.9, 0.6, { glow: 4, d: 1 }); createMover(k, { mesh: b.mesh(), path, speed: 1.6, start: i * 90, y: WATER }); }
}

/** Elevated metro over the inner loop. */
function metro(k) {
  const { B } = k, S = 31, y = 6.4, path = loop(lane([[-S, -S], [S, -S], [S, S], [-S, S]], 0, 8).map(([a, b]) => [a, y, b]), 0.5), o = {};
  for (let s = 0; s < path.length; s += 3.1) { poseAt(path, s, o); B.at(o.x, y, o.z, o.yaw, () => { B.box(2.6, 0.34, 3.5, ['#6d6488', '#a79fc0'], 0, -0.55, 0, { bevel: 0.03 }); for (const q of [-1, 1]) { B.box(0.14, 0.5, 3.5, ['#8f86ad', '#d8cce8'], q * 1.32, -0.3, 0, { bevel: 0.02 }); B.box(0.1, 0.12, 3.45, STEEL, q * 0.55, -0.2, 0, { bevel: 0 }); B.box(0.05, 0.07, 3.5, CYAN, q * 1.42, -0.1, 0, { glow: 2, bevel: 0 }); } }); }
  for (const a of [-23, -8, 8, 23]) for (const [x, z, yaw] of [[a, -S, 0], [a, S, 0], [-S, a, HALF], [S, a, HALF]]) { B.at(x, 0, z, yaw, () => { for (const q of [-1, 1]) { B.box(0.6, 5.6, 0.7, ['#6d6488', '#b7add0'], 0, 0, q * 4.9, { bevel: 0.08 }); B.box(0.7, 0.1, 0.8, PINK, 0, 2.4, q * 4.9, { glow: 1.6 }); } B.box(0.9, 0.6, 10.6, ['#8f86ad', '#b7add0'], 0, 5.25, 0, { bevel: 0.08 }); }); for (const q of [-1, 1]) { const [c, d] = yaw ? [x + q * 4.9, z] : [x, z + q * 4.9]; k.solid(c, 0, d, 0.36, 2.8, 0.36); } }
  const carGeo = (head) => { const b = new Builder(); b.box(2, 1.75, 6, ['#b7add0', '#ffffff'], 0, 0.1, 0, { bevel: 0.3 }); b.box(2.04, 0.62, 5.4, '#1d1840', 0, 0.85, 0, { bevel: 0.02 }); b.box(2.07, 0.5, 4.9, '#ffe0a0', 0, 0.91, 0, { bevel: 0.02, glow: 1.3 }); for (let i = -2; i < 3; i++) b.box(2.1, 0.7, 0.28, '#e9e2f2', 0, 0.8, i * 1.15, { bevel: 0.02 }); b.box(2.06, 0.18, 5.7, '#2f8cff', 0, 0.42, 0, { bevel: 0.02 }); if (head) { b.box(1.5, 0.75, 0.3, '#1d1840', 0, 0.8, 2.92 * head, { bevel: 0.1 }); for (const s of [-1, 1]) b.box(0.3, 0.16, 0.2, head > 0 ? '#fff6d0' : '#ff4a4a', s * 0.6, 0.42, 2.98 * head, { glow: 3 }); } return b.mesh(statics); };
  for (const t of [0, path.length / 2]) [1, 0, -1].forEach((h) => createMover(k, { mesh: carGeo(h), path, speed: 11, start: t + h * 6.35, y: -0.1 }));
}

function traffic(k) {
  const S = 31, cw = [[-S, -S], [S, -S], [S, S], [-S, S]], kinds = [['rickshaw', 'yellow'], ['classic', 'black'], ['rickshaw', 'yellow'], ['jeep', 'white'], ['classic', 'yellow'], ['rickshaw', 'green'], ['classic', 'red'], ['rickshaw', 'yellow'], ['rally', 'pink']];
  const meshes = kinds.map(([s, p]) => carGeometry(s, p)); // left-hand lanes, both directions
  [[cw, 5], [[...cw].reverse(), 4]].forEach(([nodes, n], d) => { const path = loop(lane(nodes, 2)); for (let i = 0; i < n; i++) { const m = new THREE.Mesh(meshes[(i + d * 5) % meshes.length], statics); m.castShadow = m.receiveShadow = true; createMover(k, { mesh: m, path, speed: 6.2, start: (i * path.length) / n + d * 11, body: [0.95, 0.75, 1.85], onPose(v, t) { m.position.y = Math.abs(Math.sin(t * 9 + i)) * 0.02 * Math.min(1, v.v); } }); } });
  // people strolling around the blocks; they hop when you come close
  const R = rng(77), n = 46, g = new Builder(); g.cyl(0.14, 0.2, 0.5, '#ffffff', 0, 0.22, 0, { seg: 8 }); for (const s of [-1, 1]) g.cyl(0.06, 0.06, 0.25, INK, s * 0.08, 0, 0, { seg: 5 }); g.ball(0.15, '#e8b08a', 0, 0.86, 0, { d: 1 }); g.ball(0.16, '#2b2238', 0, 0.91, -0.04, { d: 1, s: [1, 0.8, 1] });
  const m = new THREE.InstancedMesh(g.geometry(), toon({ vertexColors: true }, { name: 'walker', glow: true }), n), o = new THREE.Object3D(), c = new THREE.Color(), q = {}, walks = [];
  for (const x of [-46.5, -15.5, 15.5, 46.5]) for (const z of [-46.5, -15.5, 15.5, 46.5]) if (clearing(x, z) > -5) walks.push(loop(lane([[x - 15.5, z - 15.5], [x + 15.5, z - 15.5], [x + 15.5, z + 15.5], [x - 15.5, z + 15.5]], -5.4, 2), 0.5));
  const P = Array.from({ length: n }, (_, i) => ({ w: walks[i % walks.length], s: R() * 80, v: (0.7 + R() * 0.7) * (R() > 0.5 ? 1 : -1), hop: 0, hv: 0 })); for (let i = 0; i < n; i++) m.setColorAt(i, c.set(['#ff8a2a', '#2fa8a0', '#ee4a6a', '#5b78e0', '#ffc43a', '#8ac04a', '#fff1d6', '#c86adf'][i % 8])); m.frustumCulled = false; m.castShadow = true; k.scene.add(m);
  k.ups.push((dt, t, car) => { P.forEach((p, i) => { p.s += p.v * dt; poseAt(p.w, p.s, q); const near = Math.hypot(car.x - q.x, car.z - q.z) < 3.4; if (near && p.hop <= 0) p.hv = 4; p.hv -= 13 * dt; p.hop = Math.max(0, p.hop + p.hv * dt); if (p.hop === 0) p.hv = Math.max(0, p.hv); o.position.set(q.x, height(q.x, q.z) + p.hop + Math.abs(Math.sin(p.s * 4.5)) * 0.05, q.z); o.rotation.set(0, q.yaw + (p.v < 0 ? Math.PI : 0), Math.sin(p.s * 4.5) * 0.06); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; });
}

function blocks(k) {
  const { R, rnd, foliage } = k; let shop = 0;
  for (const [x, z, lo, hi] of [[-15.5, 46.5, 5, 9], [15.5, 46.5, 5, 9], [46.5, -46.5, 11, 20]]) for (const a of [-1, 1]) for (const b of [-1, 1]) { const t = tower(k, x + a * 5.3, z + b * 5.3, rnd(6.4, 8.2), rnd(6.4, 8.2), rnd(lo, hi)); if (R() < 0.7) neonSign(k, ['DOSA', 'FILTER KAAPI', 'CINEMA', 'சென்னை', 'BOOKS', 'HOTEL', 'IDLI', 'MUSIC', 'ICE CREAM'][shop++ % 9], t.x, 3.1, t.z + t.d / 2 + 0.14, 0, 4, 1, NEON[Math.floor(R() * 5)]); }
  // skyline outside the ring road
  for (let i = -5; i <= 5; i++) { const x = i * 13.4 + rnd(-1, 1); tower(k, x, -76.5, rnd(7.5, 10), rnd(7, 9), rnd(8, 19), { shops: false }); }
  for (let i = -4; i <= 3; i++) for (const s of [-1, 1]) { const z = i * 14.4 + rnd(-1, 1) + 2; tower(k, s * 77, z, rnd(7, 9), rnd(7.5, 10), s > 0 ? rnd(5, 8) : rnd(7, 15), { shops: false }); }
  for (let i = 0; i < 60; i++) { const a = rnd(-84, 84), side = i % 3, x = side === 0 ? a : (side === 1 ? -1 : 1) * rnd(68.4, 70.6), z = side === 0 ? -rnd(68.4, 70.4) : a * 0.74; i % 4 ? foliage.bush(x, z, i % 3 ? 'neem' : 'bougain', rnd(0.5, 0.8)) : foliage.palm(x, z, rnd(0.9, 1.15)); }
}

function streetLamps(k) {
  const C = [-46.5, -15.5, 15.5, 46.5], ok = (x, z) => clearing(x, z) > 0.4 && roadDistance(x, z) > 0.5;
  for (const s of [-31, 0, 31]) for (const c of C) for (const q of [-1, 1]) { const u = c + q * 3.6, side = q; if (ok(s + side * 5, u)) k.lamp(s + side * 5, u, -side * HALF); if (ok(u, s + side * 5)) k.lamp(u, s + side * 5, side > 0 ? Math.PI : 0); }
  for (const c of [-40, -22, 22, 40]) { k.lamp(c, -66.9, 0); k.lamp(-66.9, c, HALF); k.lamp(66.9, c, -HALF); if (Math.abs(c) > 30) k.lamp(c, 66.9, Math.PI); }
}

export const CITY = [centre, career, market, verticalFarm, certificateLab, controlRoom, campus, temple, blocks, (k) => { skillYard(k, 46, 47.5, { sign: [9.4, -9.4], spot: [1, -8.6], lamps: [[-9.6, -9], [10.6, 8], [-10.4, 8]] }); stampLamp(46, 47.5, 15, 0.8, '#ffc98a'); }, stadium, marina, metro, streetLamps, traffic, (k) => motes(k, 200)];
