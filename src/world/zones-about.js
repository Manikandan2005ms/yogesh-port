import * as THREE from 'three';
import { Builder } from '../render/builder.js';
import { toon, propsDouble } from '../render/materials.js';
import { board, decal, canvas, fitText, DISPLAY, BODY } from '../render/text.js';
import { stampLamp, G } from '../render/env.js';
import { height } from './terrain.js';
import { CAM_YAW, FORT, WATER } from './layout.js';
import { WOOD, WOODL, STONE, CREAM, INK, RED, right, front } from './kit.js';
import { skills } from '../content.js';

const HALF = Math.PI / 2, TAU = Math.PI * 2;

export function fort(k) {
  const { B, physics } = k, { x, z, h } = FORT, r = 7.6, n = 18, SAND = ['#a5726c', '#e8b79c'], TRIM = '#f0c7a8';
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r, tower = i % 3 === 0;
    if (a > HALF - 1.12 && a < HALF + 0.5) continue; // gateway where the ramp arrives
    B.at(px, h, pz, a, () => {
      if (tower) { B.cyl(0.85, 1.05, 2.5, SAND, 0, -0.4, 0, { seg: 12 }); B.cyl(1.0, 0.85, 0.3, TRIM, 0, 2.1, 0, { seg: 12 }); for (let j = 0; j < 6; j++) B.box(0.34, 0.36, 0.3, TRIM, Math.cos(j * 1.047) * 0.82, 2.4, Math.sin(j * 1.047) * 0.82, { r: [0, -j * 1.047 + HALF, 0] }); }
      else { B.box(2.72, 1.5, 0.6, SAND, 0, -0.4, 0); for (let j = -1; j < 2; j++) B.box(0.5, 0.42, 0.6, TRIM, j * 0.88, 1.1, 0); }
    });
    k.solid(px, h, pz, tower ? 0.9 : 1.36, tower ? 1.2 : 0.75, tower ? 0.9 : 0.3, a);
  }
  // graduation cap on a plinth
  const gx = x - 1.5, gz = z - 1.6;
  B.at(gx, h, gz, CAM_YAW, () => {
    B.cyl(1.5, 1.75, 0.5, STONE, 0, -0.05, 0, { seg: 8 }); B.cyl(1.05, 1.2, 1.3, ['#e9c9b2', '#fff1d6'], 0, 0.45, 0, { seg: 8 });
    B.cyl(0.72, 0.8, 0.6, ['#1f2a5f', '#33458f'], 0, 1.75, 0, { seg: 16 }); B.box(2.3, 0.13, 2.3, ['#2a3a80', '#4460c0'], 0, 2.35, 0, { r: [0, 0.78, 0] });
    B.ball(0.1, '#ffc43a', 0, 2.55, 0); B.box(0.05, 0.8, 0.05, '#ffc43a', 1.2, 1.7, 0.4); B.cyl(0.05, 0.12, 0.3, '#f59a12', 1.2, 1.45, 0.4);
  });
  physics.cylinder(gx, h + 1, gz, 1.2, 1.6);

  const fl = board(2.6, 1.5, (g, w, hh) => { g.fillStyle = '#ee4a4a'; g.fillRect(0, 0, w, hh); g.fillStyle = CREAM; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${hh * 0.5}px ${DISPLAY}`; g.fillText('8.02', w / 2, hh * 0.42); g.font = `700 ${hh * 0.2}px ${BODY}`; g.fillText('CGPA', w / 2, hh * 0.78); }, 120);
  fl.material.side = THREE.DoubleSide; fl.castShadow = true; fl.geometry = new THREE.PlaneGeometry(2.6, 1.5, 10, 1).translate(1.3, 0, 0);
  k.put(fl, x + 3.2, h + 5.8, z - 4.2, CAM_YAW - 0.2); B.cyl(0.07, 0.1, 6.8, INK, x + 3.2, h - 0.1, z - 4.2);
  const fp = fl.geometry.attributes.position, rest = fp.array.slice();
  k.ups.push((dt, t) => { for (let i = 0; i < fp.count; i++) fp.setZ(i, Math.sin(rest[i * 3] * 2.2 - t * 5) * 0.16 * rest[i * 3]); fp.needsUpdate = true; });

  stampLamp(x, z, 11); k.hotspot({ id: 'education', title: 'Education', action: 'Read', x: x + 2.4, z: z + 1.6, r: 4.2 });
  k.lamp(1.2, -35.6); k.lamp(10.8, -33.6);
  k.put(decal(3, 3, (g, w) => { g.strokeStyle = 'rgba(255,246,225,.9)'; g.lineWidth = 22; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(w * 0.2, w * 0.5); g.lineTo(w * 0.8, w * 0.5); g.moveTo(w * 0.56, w * 0.26); g.lineTo(w * 0.8, w * 0.5); g.lineTo(w * 0.56, w * 0.74); g.stroke(); }), 10.5, height(10.5, -37.2) + 0.08, -37.2, 0.1);
}

export function skillYard(k, cx = 45, cz = 57, o = {}) {
  const { CD } = k, COLS = 6, cw = 340, ch = 200, TW = 2048, W = 1.72, H = 1.0, D = 0.9;
  const all = skills.flatMap((s) => s.items.map((n) => [n, s.color]));
  const TH = Math.ceil(all.length / COLS) * ch;
  const mat = toon({ map: canvas(TW, TH, (g) => all.forEach(([name, col], i) => {
    const x = (i % COLS) * cw, y = Math.floor(i / COLS) * ch; g.fillStyle = col; g.fillRect(x, y, cw, ch);
    g.strokeStyle = 'rgba(43,36,64,.35)'; g.lineWidth = 10; g.strokeRect(x + 16, y + 16, cw - 32, ch - 32);
    g.fillStyle = '#fffaf0'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(43,36,64,.45)'; g.shadowOffsetY = 4; fitText(g, name, x + cw / 2, y + ch / 2 + 6, cw - 56, 76); g.shadowColor = 'transparent'; g.shadowOffsetY = 0;
  })) }, { name: 'label' });
  const geo = (i) => { // label on the two long faces, plain paint elsewhere
    const g = new THREE.BoxGeometry(W, H, D), uv = g.attributes.uv, x = (i % COLS) * cw, y = Math.floor(i / COLS) * ch;
    for (let j = 0; j < 24; j++) { const big = j >= 16; uv.setXY(j, (big ? x + uv.getX(j) * cw : x + 6) / TW, 1 - (big ? y + (1 - uv.getY(j)) * ch : y + 6) / TH); }
    return g;
  };
  const rowsFor = (n) => { const out = []; let w = Math.min(4, Math.ceil((Math.sqrt(8 * n + 1) - 1) / 2)); while (n > 0) { const c = Math.min(n, w); out.push(c); n -= c; if (n <= w * (w - 1) / 2) w--; } return out; };
  let idx = 0;
  skills.forEach((s, si) => {
    const [ax, az] = right(CAM_YAW, ((si % 3) - 1) * 7.9), [bx, bz] = front(CAM_YAW, si < 3 ? -4.4 : 4.2), x = cx + ax + bx, z = cz + az + bz, y = height(x, z);
    rowsFor(s.items.length).forEach((n, level) => {
      for (let i = 0; i < n; i++) {
        const m = new THREE.Mesh(geo(idx++), mat), [a, c] = right(CAM_YAW, (i - (n - 1) / 2) * (W + 0.04)); m.castShadow = m.receiveShadow = true; k.scene.add(m);
        k.physics.dynamic(m, [CD.cuboid(W / 2, H / 2, D / 2)], { mass: 0.8, pos: [x + a, y + H / 2 + level * (H + 0.005) + 0.005, z + c], yaw: CAM_YAW, kind: 'wood' }).skill = true;
      }
    });
    const [fx, fz] = front(CAM_YAW, 1.25);
    k.put(decal(6.4, 0.9, (g, w, h) => { g.fillStyle = 'rgba(255,246,225,.95)'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, s.name.toUpperCase(), w / 2, h / 2 + 3, w - 10, 56); }, 80), x + fx, y + 0.03, z + fz, CAM_YAW);
  });
  const [ax, az] = o.sign || [6.8, -13.4], [bx, bz] = o.spot || [1, -8]; k.zoneSign(cx + ax, cz + az, o.name || 'SKILL YARD', 'Please do crash into these', '#b5482a');
  k.hotspot({ id: 'skills', title: 'All skills', action: 'Read', x: cx + bx, z: cz + bz, r: 3 });
  for (const [a, c] of o.lamps || [[-4, -13.6], [13.8, -4.4], [-12, 5]]) k.lamp(cx + a, cz + c);
}

export function awards(k, cx = -14, cz = 57, o2 = {}) {
  const { B, R, rnd, physics } = k, yaw = CAM_YAW, back = yaw + Math.PI, y = height(cx, cz);
  const podium = (lx, h, col, label) => {
    const [a, c] = right(yaw, lx), [e, f] = front(yaw, 0.6), x = cx + a + e, z = cz + c + f, [fx, fz] = front(yaw, 0.82);
    B.at(x, y, z, yaw, () => {
      B.box(1.9, h, 1.6, ['#e0b79c', '#fff1d6'], 0, -0.05, 0); B.cyl(0.36, 0.42, 0.2, INK, 0, h, 0); B.cyl(0.09, 0.2, 0.45, col, 0, h + 0.2, 0); B.cyl(0.55, 0.16, 0.75, col, 0, h + 0.6, 0, { seg: 16 });
      B.torus(0.56, 0.05, col, 0, h + 1.36, 0, { r: [HALF, 0, 0] }); for (const s of [-1, 1]) B.torus(0.25, 0.055, col, s * 0.55, h + 1.02, 0, { seg: 12 });
    });
    k.solid(x, y, z, 0.95, h / 2 + 0.5, 0.8, yaw);
    k.put(board(1.5, 0.8, (g, w, hh) => { g.fillStyle = '#b5283a'; g.fillRect(0, 0, w, hh); g.fillStyle = '#ffd98a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${hh * 0.8}px ${DISPLAY}`; g.fillText(label, w / 2, hh * 0.57); }, 110), x + fx, y + h * 0.5, z + fz, yaw);
  };
  podium(-1.15, 1.5, ['#e88a10', '#ffd24a'], '1st'); podium(1.15, 1.0, ['#9c93b8', '#f4effa'], '2nd');

  // Amphitheatre with students. They jump when you honk.
  const seats = [], span = 2.5;
  for (let s = 0; s < 5; s++) {
    const r = 5.2 + s * 1.15, h = 0.32 + s * 0.42, n = Math.round((r * span) / 1.25), w = (r * span) / n, people = Math.round((r * span) / 0.43);
    for (let i = 0; i < n; i++) {
      const a = back - span / 2 + (span * (i + 0.5)) / n, px = cx + Math.sin(a) * r, pz = cz + Math.cos(a) * r;
      B.at(px, y, pz, a, () => B.box(w + 0.14, h, 1.2, s % 2 ? ['#b98a86', '#e8c0a6'] : ['#a97a80', '#f2cfb2'], 0, -0.05, 0, { bevel: 0.03 })); k.solid(px, y, pz, w / 2, h / 2, 0.6, a);
    }
    for (let i = 0; i < people; i++) { const a = back - span / 2 + (span * (i + 0.5)) / people; seats.push([cx + Math.sin(a) * r, y + h - 0.06, cz + Math.cos(a) * r, a + Math.PI]); }
  }
  const g = new Builder(); if (o2.suits) { g.cyl(0.15, 0.2, 0.42, '#ffffff', 0, 0, 0, { seg: 8 }); g.ball(0.18, '#ffffff', 0, 0.58, 0, { d: 1 }); g.ball(0.135, '#ffb52e', 0, 0.59, 0.08, { d: 1, glow: 0.5 }); g.box(0.24, 0.3, 0.12, '#c4bdd2', 0, 0.1, -0.18); } else { g.cyl(0.13, 0.19, 0.44, '#ffffff', 0, 0, 0, { seg: 8 }); g.ball(0.145, '#e8b08a', 0, 0.56, 0, { d: 1 }); g.ball(0.155, '#3a3050', 0, 0.62, -0.04, { d: 1, s: [1, 0.75, 1] }); }
  const jump = { value: 0 };
  const mat = toon({ vertexColors: true }, { name: 'crowd', glow: true, uniforms: { uJump: jump }, vHead: 'uniform float uJump;', vBegin: `float ph = float(gl_InstanceID) * 2.399; transformed.y += abs(sin(uTime * ${o2.suits ? '3.4' : '7.0'} + ph)) * ${o2.suits ? '1.1' : '0.42'} * uJump + sin(uTime * 1.6 + ph) * 0.012;` });
  const crowd = new THREE.InstancedMesh(g.geometry(), mat, seats.length), o = new THREE.Object3D(), c = new THREE.Color(), shirts = o2.suits ? ['#ffffff', '#f4effa', '#ffd9b0', '#ff9a4a', '#bfe2ff'] : ['#ff8a2a', '#2fa8a0', '#ee4a6a', '#5b78e0', '#ffc43a', '#8ac04a', '#fff1d6'];
  seats.forEach(([a, b, d, w], i) => { o.position.set(a, b, d); o.rotation.y = w; o.scale.setScalar(rnd(0.9, 1.12)); o.updateMatrix(); crowd.setMatrixAt(i, o.matrix); crowd.setColorAt(i, c.set(shirts[Math.floor(R() * shirts.length)])); });
  crowd.castShadow = crowd.receiveShadow = true; crowd.computeBoundingSphere(); k.scene.add(crowd);
  let cheer = 0;
  k.studentCount = seats.length;
  k.cheer = (x, z) => { if (Math.hypot(x - cx, z - cz) > 26) return false; cheer = 3.2; return true; };
  k.ups.push((dt) => { cheer = Math.max(0, cheer - dt); jump.value += (Math.min(1, cheer) - jump.value) * Math.min(1, dt * 6); });
  const [sx, sz] = o2.sign || [10.6, -7.4]; k.zoneSign(cx + sx, cz + sz, o2.name || 'AWARDS', 'Hackathons and expos', '#b5283a');
  k.hotspot({ id: 'awards', title: 'Awards and certificates', action: 'Read', x: cx + 4, z: cz + 3.2, r: 3.2 });
  for (const [a, c] of o2.lamps || [[8.8, 9], [10.6, 1.6]]) k.lamp(cx + a, cz + c); stampLamp(cx, cz, 12, 0.8);
}

export function harbour(k) {
  const { B, physics, rnd } = k, x = 12, top = 0.3, tilt = Math.atan(top / 2.4);
  B.at(x, 0, 86, 0, () => {
    for (let i = 0; i < 22; i++) B.box(5 + rnd(0, 0.3), 0.16, 0.82, i % 2 ? WOODL : ['#b0623f', '#db8b53'], rnd(-0.05, 0.05), top - 0.16, -9 + i * 0.88, { bevel: 0.03 });
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { B.cyl(0.2, 0.22, 5, WOOD, s * 2.5, -4.2, -8 + i * 4.3, { seg: 8 }); B.torus(0.25, 0.06, CREAM, s * 2.5, 0.5, -8 + i * 4.3, { r: [HALF, 0, 0], seg: 10 }); }
  });
  physics.box(x, top - 0.15, 86.3, 2.6, 0.15, 9.7); physics.box(x, top / 2 - 0.1, 75.6, 2.5, 0.1, 1.3, 0, { x: -Math.sin(tilt / 2), y: 0, z: 0, w: Math.cos(tilt / 2) });
  B.box(5, 0.14, 2.6, WOODL, x, top / 2 - 0.16, 75.6, { r: [-tilt, 0, 0] });

  lighthouse(k, 22, 73); postBox(k, 6, 70);

  const g = new Builder(), sail = new THREE.BufferGeometry().setFromPoints([[0, 3.7, 0.45], [0, 1, 0.45], [0, 1, -1.9]].map((p) => new THREE.Vector3(...p))); sail.computeVertexNormals();
  g.add(new THREE.SphereGeometry(1, 14, 8, 0, TAU, HALF, HALF), ['#1c8a80', '#f59a12'], 0, 0.35, 0, { s: [1.05, 0.85, 2.9] }); g.box(1.7, 0.1, 3.8, WOODL, 0, 0.12, 0, { bevel: 0.04 });
  g.add(new THREE.TorusGeometry(1.02, 0.07, 6, 28).rotateX(HALF), CREAM, 0, 0.36, 0, { s: [1, 1, 2.8] }); g.cyl(0.06, 0.08, 3.6, WOOD, 0, 0.2, 0.5); g.add(sail, ['#ff7a5a', '#ffd9a0']);
  const boat = k.put(g.mesh(propsDouble), 18.6, WATER, 89, -0.6);
  k.ups.push((dt, t) => { boat.position.y = WATER + 0.06 + Math.sin(t * 1.1) * 0.09; boat.rotation.z = Math.sin(t * 0.9) * 0.05; boat.rotation.x = Math.sin(t * 0.7) * 0.035; });

  for (const [a, c, l] of [[17.4, 68, 0], [18.4, 67.4, 0], [17.9, 67.8, 1], [5, 74.5, 0], [4.2, 73.6, 0]]) k.crate(a, c, height(a, c) + 0.42 + l * 0.82);
  k.zoneSign(6.4, 60.4, 'HARBOUR', 'Say hello', '#1d5f8a'); k.hotspot({ id: 'contact', title: 'Get in touch', action: 'Open', x: 12, z: 70, r: 3.4 });
  k.lamp(7.2, 64.4); k.lamp(18, 63.2); k.lamp(16.2, 74.4);
  k.foliage.palm(1.6, 72, 1.3); k.foliage.palm(0.6, 68.5, 1.1); k.foliage.palm(26, 70, 1.25);
}

export function lighthouse(k, lx, lz) {
  const { B, physics } = k, ly = height(lx, lz);
  B.at(lx, ly, lz, 0, () => {
    const s = { seg: 16 }; B.cyl(2, 2.3, 0.6, STONE, 0, -0.2, 0, s);
    for (let i = 0; i < 5; i++) B.cyl(1.45 - (i + 1) * 0.16, 1.45 - i * 0.16, 1.5, i % 2 ? CREAM : '#ee4a4a', 0, 0.4 + i * 1.5, 0, s);
    B.cyl(1.05, 1.0, 0.2, INK, 0, 7.9, 0, s); B.cyl(0.5, 0.5, 0.95, '#ffe9a8', 0, 8.1, 0, { seg: 12, glow: 3 });
    for (let i = 0; i < 8; i++) B.box(0.05, 1, 0.05, INK, Math.cos(i * 0.785) * 0.78, 8.1, Math.sin(i * 0.785) * 0.78, { bevel: 0 });
    B.cone(1.05, 0.8, '#ee4a4a', 0, 9.05, 0, s); B.box(0.8, 1.4, 0.2, WOOD, 0.65, 0.3, 1.18, { r: [0, 0.5, 0] });
  });
  physics.cylinder(lx, ly + 3, lz, 3, 1.9); stampLamp(lx, lz, 10);
  const bm = new THREE.MeshBasicMaterial({ color: '#ffe2a0', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), beam = new THREE.Group();
  for (const s of [0, Math.PI]) { const m = new THREE.Mesh(new THREE.ConeGeometry(2.6, 22, 20, 1, true).translate(0, -11, 0).rotateX(-HALF), bm); m.rotation.y = s; beam.add(m); }
  beam.position.set(lx, ly + 8.6, lz); k.scene.add(beam);
  k.ups.push((dt, t) => { beam.rotation.y = t * 0.55; bm.opacity = G.uNight.value * 0.11; beam.visible = G.uNight.value > 0.05 && G.uReveal.value > 100; });
}

export function postBox(k, x, z) {
  const { B, physics } = k;
  B.at(x, height(x, z), z, CAM_YAW, () => { const s = { seg: 18 }; B.cyl(0.62, 0.66, 0.25, INK, 0, -0.05, 0, s); B.cyl(0.52, 0.54, 1.75, RED, 0, 0.2, 0, s); B.cyl(0.64, 0.62, 0.16, RED, 0, 1.95, 0, s); B.ball(0.6, RED[1], 0, 2.1, 0, { s: [1, 0.42, 1] }); B.box(0.5, 0.09, 0.1, INK, 0, 1.6, 0.5); B.box(0.46, 0.5, 0.06, CREAM, 0, 0.85, 0.52); });
  physics.cylinder(x, height(x, z) + 1.2, z, 1.2, 0.6);
}
