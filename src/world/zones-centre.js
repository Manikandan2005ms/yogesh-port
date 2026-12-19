import * as THREE from 'three';
import { Builder } from '../render/builder.js';
import { board, decal, textGeo, fitText, DISPLAY, BODY } from '../render/text.js';
import { stampLamp } from '../render/env.js';
import { height, sampleRoad, roadDistance, clearing, coast } from './terrain.js';
import { CAM_YAW, BRIDGES, ROADS } from './layout.js';
import { WOOD, WOODL, STONE, CREAM, INK, STEEL, GREEN, right, front } from './kit.js';
import { experience, person } from '../content.js';

/** Name in knockable letters, with the job title painted on the floor below. */
export function nameLetters(k, cx, cz, color = ['#ffe2c0', '#ffffff'], glow = 1.3) {
  const { CD, physics, put } = k;
  const word = person.name.split(' ')[0].toUpperCase(), geos = [...word].map((c) => textGeo(c, 2.3, 0.62, 0.07)), gap = 0.2;
  const widths = geos.map((g) => g.boundingBox.max.x * 2), total = widths.reduce((a, b) => a + b + gap, -gap);
  let u = -total / 2;
  geos.forEach((geo, i) => {
    const w = widths[i], h = geo.boundingBox.max.y; geo.translate(0, -h / 2, 0);
    const b = new Builder(); b.add(geo, color, 0, 0, 0, { glow }); const m = b.mesh(); k.scene.add(m);
    const [ox, oz] = right(CAM_YAW, u + w / 2); u += w + gap;
    physics.dynamic(m, [CD.cuboid(w / 2, h / 2, 0.36)], { mass: 2.2, pos: [cx + ox, height(cx, cz) + h / 2 + 0.01, cz + oz], yaw: CAM_YAW, kind: 'stone' });
  });
  const [sx, sz] = front(CAM_YAW, 1.9);
  put(decal(13, 1.5, (g, w, h) => { g.fillStyle = 'rgba(255,246,225,.95)'; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, `${person.role.toUpperCase()}  ·  AWS  ·  TERRAFORM`, w / 2, h / 2 + 4, w - 10, 74); }, 80), cx + sx, height(cx, cz) + 0.03, cz + sz, CAM_YAW);
}

export function landing(k) {
  const { B, foliage, put, rnd } = k;
  nameLetters(k, 4.6, 2.2);
  // Kolam, the rice-flour floor drawing at the door of a Tamil home.
  put(decal(8.4, 8.4, (g, w) => {
    const s = w / 12.6; g.translate(w / 2, w / 2); g.strokeStyle = 'rgba(255,250,238,.92)'; g.fillStyle = 'rgba(255,250,238,.95)'; g.lineWidth = 9; g.lineCap = 'round';
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (Math.abs(a) + Math.abs(b) <= 4) { g.beginPath(); g.arc(a * s * 1.7, b * s * 1.7, 8, 0, 7); g.fill(); }
    for (let q = 0; q < 4; q++) {
      g.save(); g.rotate((q * Math.PI) / 2);
      for (const e of [1, 1.62]) { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(s * 1.9 * e, -s * 1.6 * e, s * 2.6 * e, -s * 3.2 * e, 0, -s * 3.7 * e); g.bezierCurveTo(-s * 2.6 * e, -s * 3.2 * e, -s * 1.9 * e, -s * 1.6 * e, 0, 0); g.stroke(); }
      g.rotate(Math.PI / 4); g.beginPath(); g.ellipse(0, -s * 3.4, s * 0.85, s * 2, 0, 0, 7); g.stroke(); g.beginPath(); g.arc(0, -s * 5.5, s * 0.5, 0, 7); g.stroke(); g.restore();
    }
    g.beginPath(); g.arc(0, 0, s * 0.8, 0, 7); g.stroke();
  }, 100), 0, height(0, 12) + 0.02, 12, 0.25);

  k.lamp(-2.5, 14.1, 0.4); k.lamp(8.6, 13.4); k.lamp(-8.3, 4.2); k.lamp(12.8, 10.4);
  k.bench(-3.0, 10.9, 1.1);
  foliage.tree(-2.7, 8.6, 'gulmohar', 1.15); foliage.bush(-4.1, 10.2, 'konrai', 0.6); foliage.bush(-3.7, 13.0, 'neem', 0.5);
  foliage.tree(-9.2, 14.5, 'konrai', 1.2); foliage.tree(8.6, 17.4, 'gulmohar', 1.25); foliage.palm(14, -4, 1.25);
  for (let i = 0; i < 26; i++) foliage.flower(-3.6 + rnd(-0.9, 0.9), 11.9 + rnd(-1.5, 1.7), ['#ffb52e', '#ff7a1f'][i % 2], 1);
  k.zoneSign(9.5, -22.5, 'ROCK FORT', 'Education at the top', '#8a3d63');
  teaStall(k, 18, -13);
}

export function teaStall(k, tx, tz) {
  const { B, put } = k, yaw = CAM_YAW - 0.25, y = height(tx, tz);
  B.at(tx, y, tz, yaw, () => {
    B.box(3.4, 0.15, 2.4, STONE, 0, -0.05, 0); B.box(3.0, 0.95, 0.5, ['#1c8a80', '#35b8a6'], 0, 0.1, 0.75); B.box(3.2, 0.1, 0.75, WOODL, 0, 1.02, 0.78);
    for (const [a, c] of [[-1.45, 0.95], [1.45, 0.95], [-1.45, -0.95], [1.45, -0.95]]) B.box(0.12, 2.5, 0.12, WOOD, a, 0, c);
    B.box(3, 1.5, 0.1, WOODL, 0, 0.1, -0.95); B.box(2.7, 0.08, 0.35, WOODL, 0, 1.55, -0.75);
    for (let i = 0; i < 7; i++) B.box(0.54, 0.09, 3.2, i % 2 ? CREAM : '#ee4a4a', -1.62 + i * 0.54, 2.5, 0.1, { r: [0.16, 0, 0], bevel: 0.02 });
    for (let i = 0; i < 5; i++) B.cyl(0.13, 0.13, 0.3, ['#ffb52e', '#ff7a1f', '#8ed048'][i % 3], -1 + i * 0.5, 1.63, -0.75);
    B.cyl(0.2, 0.24, 0.4, '#d8d3e0', -0.9, 1.12, 0.78); B.ball(0.21, '#c4bdd2', -0.9, 1.52, 0.78, { s: [1, 0.5, 1] });
    for (let i = 0; i < 4; i++) B.cyl(0.07, 0.055, 0.15, ['#c9702a', '#e8a860'], 0.1 + i * 0.27, 1.12, 0.85);
    for (const s of [-1, 1]) B.box(1.2, 0.4, 0.35, WOOD, s * 0.85, 0, 2.0);
  });
  k.solid(tx, y, tz, 1.6, 1.2, 1.1, yaw); stampLamp(tx, tz + 1, 7);
  const [fx, fz] = front(yaw, 1.78);
  put(board(2.6, 0.55, (g, w, h) => { g.fillStyle = '#ffb52e'; g.fillRect(0, 0, w, h); g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${h * 0.7}px ${DISPLAY}`; g.fillText('டீ கடை  TEA', w / 2, h * 0.56); }, 160), tx + fx, y + 2.1, tz + fz, yaw);
  k.hotspot({ id: 'tea', title: 'Tea stall', action: 'Drink', x: tx + 1.4, z: tz + 4.4, r: 3 });
}

export function bridges(k) {
  const { B, physics, rnd } = k;
  for (const b of BRIDGES) {
    const top = 0.42, hw = b.w / 2, L = b.len, ramp = 3.2, tilt = Math.atan(top / ramp);
    B.at(b.x, 0, b.z, 0, () => {
      for (let i = 0; i < L / 0.62; i++) B.box(0.54, 0.16, b.w - 0.5 + rnd(0, 0.35), i % 3 ? WOODL : ['#b0623f', '#db8b53'], -L / 2 + i * 0.62 + 0.3, top - 0.16, rnd(-0.06, 0.06), { r: [0, rnd(-0.02, 0.02), 0], bevel: 0.03 });
      for (const s of [-1, 1]) {
        B.box(L, 0.26, 0.28, WOOD, 0, top - 0.44, s * (hw - 0.6));
        for (let i = 0; i <= 6; i++) { const x = -L / 2 + (L / 6) * i; B.box(0.36, 1.45, 0.36, WOOD, x, top - 0.35, s * hw); B.box(0.44, 0.1, 0.44, WOODL, x, top + 1.1, s * hw); if (i % 2 === 0) B.cyl(0.2, 0.24, 4, WOOD, x * 0.92, -3.6, s * (hw - 0.7), { seg: 7 }); }
        B.box(L, 0.16, 0.12, WOODL, 0, top + 0.78, s * hw); B.box(L, 0.16, 0.12, WOODL, 0, top + 0.36, s * hw);
        B.box(ramp, 0.16, b.w - 0.5, WOODL, s * (L / 2 + ramp / 2 - 0.12), top / 2 - 0.17, 0, { r: [0, 0, -s * tilt] });
      }
    });
    physics.box(b.x, top - 0.15, b.z, L / 2, 0.15, hw);
    for (const s of [-1, 1]) {
      physics.box(b.x, top + 0.5, b.z + s * hw, L / 2 + 0.1, 0.55, 0.16);
      const a = -s * tilt; physics.box(b.x + s * (L / 2 + ramp / 2 - 0.1), top / 2 - 0.1, b.z, ramp / 2 + 0.1, 0.1, hw - 0.3, 0, { x: 0, y: 0, z: Math.sin(a / 2), w: Math.cos(a / 2) });
      k.lamp(b.x + s * (L / 2 + 1.6), b.z - 4.4);
    }
  }
}

export function career(k) {
  const { B, put } = k;
  experience.forEach((job, i) => {
    const x = 26 + i * 17, z = 0.2 - i * 0.2, y = height(x, z), yaw = CAM_YAW - 0.12, mx = x - 4.2, mz = z + 1.2;
    // Indian milestone: yellow crown, white body
    B.at(mx, y, mz, yaw, () => {
      B.box(1.9, 1.5, 0.7, ['#e4d3c4', '#fff6e6'], 0, -0.1, 0, { bevel: 0.06 });
      const dome = new THREE.Shape(); dome.absarc(0, 0, 0.95, 0, Math.PI); B.add(new THREE.ExtrudeGeometry(dome, { depth: 0.7, bevelEnabled: false, curveSegments: 16 }), ['#f59a12', '#ffc43a'], 0, 1.38, -0.35);
      B.box(2.3, 0.2, 1.1, STONE, 0, -0.08, 0);
    });
    k.solid(mx, y, mz, 0.95, 1.1, 0.4, yaw);
    const [ax, az] = front(yaw, 0.37), [month, year] = job.short.split(' ');
    put(board(1.7, 1.1, (g, w, h) => { g.fillStyle = '#fff6e6'; g.fillRect(0, 0, w, h); g.fillStyle = INK; g.textAlign = 'center'; g.font = `800 ${h * 0.36}px ${DISPLAY}`; g.fillText(month, w / 2, h * 0.4); g.font = `800 ${h * 0.5}px ${DISPLAY}`; g.fillText(year, w / 2, h * 0.85); }, 150), mx + ax, y + 0.78, mz + az, yaw);
    k.sign(x + 0.6, z - 1.2, yaw, 6, 3, 1.5, (g, w, h) => {
      g.fillStyle = GREEN; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.roundRect(14, 14, w - 28, h - 28, 22); g.stroke();
      g.fillStyle = '#fff'; fitText(g, (job.sign || job.company).toUpperCase(), 46, h * 0.43, w * 0.7, 118);
      g.fillStyle = '#ffd24a'; fitText(g, job.role, 46, h * 0.64, w - 92, 40, 700, BODY);
      g.fillStyle = '#d7f3e4'; g.font = `700 32px ${BODY}`; g.fillText(job.dates, 46, h * 0.86);
      g.lineWidth = 14; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(w - 80, h * 0.46); g.lineTo(w - 80, h * 0.2); g.moveTo(w - 112, h * 0.31); g.lineTo(w - 80, h * 0.18); g.lineTo(w - 48, h * 0.31); g.stroke();
    }, { post: STEEL, frame: '#e9e2f2' });
    k.lamp(x + 5.2, z + 1.4);
    k.hotspot({ id: job.id, title: job.sign || job.company, action: 'Read', x: x - 0.6, z: z + 4.2, r: 3.2 });
  });
  for (let i = 0; i < 6; i++) k.cone(20 + i * 10.5, 10.6 + (i % 2) * 0.5);

  k.sign(15.6, 0.2, CAM_YAW, 5, 1.7, 1.6, (g, w, h) => {
    g.fillStyle = GREEN; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 6; g.strokeRect(12, 12, w - 24, h - 24); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#fff'; fitText(g, 'CAREER HIGHWAY →', w / 2, h * 0.42, w - 60, 72); g.fillStyle = '#ffd24a'; fitText(g, '3 milestones ahead', w / 2, h * 0.74, w - 60, 38, 700, BODY);
  }, { post: STEEL, frame: '#e9e2f2' });
}

export function roadside(k) {
  const ring = sampleRoad(ROADS[0], 1);
  for (let i = 12; i < ring.length; i += 30) {
    const [x, z] = ring[i], [a, c] = ring[(i + 1) % ring.length], L = Math.hypot(a - x, c - z), px = x - ((c - z) / L) * 4.6, pz = z + ((a - x) / L) * 4.6;
    if (roadDistance(px, pz) > 0.6 && clearing(px, pz) > 2 && coast(px, pz) > 6 && height(px, pz) > -0.3 && BRIDGES.every((b) => Math.hypot(px - b.x, pz - b.z) > 13)) k.lamp(px, pz);
  }
}
