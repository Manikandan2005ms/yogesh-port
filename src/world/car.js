import * as THREE from 'three';
import { Builder } from '../render/builder.js';
import { board, DISPLAY } from '../render/text.js';
import { toon, props } from '../render/materials.js';
import { WHEEL_R } from '../core/vehicle.js';

const DARK = '#2b2440', TRIM = '#453a5e', CREAM = '#fff1d6', GLASS = ['#1f2a52', '#6b93c4'], CHROME = ['#8f86ad', '#f4effa'], GOLD = '#ffc43a', LAMP = '#ffe9a8';
const HALF = Math.PI / 2;

export const PAINTS = {
  blue: ['Rally blue', '#1450c8', '#2f8cff'], red: ['Chilli red', '#b3202e', '#f0484a'], yellow: ['Turmeric', '#ee8f10', '#ffc43a'], teal: ['Peacock', '#12807c', '#2fc0ac'],
  pink: ['Rani pink', '#c0246e', '#ff62a4'], green: ['Banana leaf', '#3d8a2a', '#8ed048'], white: ['Jasmine', '#d8cce0', '#ffffff'], black: ['Midnight', '#1b1730', '#473c6b'],
};

/** Body line with the wheel arches cut out of the lower edge. */
function shell(top, y, arches, r) {
  const s = new THREE.Shape(); top.forEach(([a, b], i) => (i ? s.lineTo(a, b) : s.moveTo(a, b)));
  for (const z of arches) { s.lineTo(z - r, y); s.absarc(z, y, r, Math.PI, 0, true); }
  s.closePath(); return s;
}
const round = (b, x, y, z, r, color = LAMP, glow = 2.4) => { b.cyl(r * 1.3, r * 1.3, 0.1, DARK, x, y - 0.05, z - 0.03, { r: [HALF, 0, 0], seg: 14 }); b.cyl(r, r, 0.12, color, x, y - 0.06, z, { r: [HALF, 0, 0], seg: 14, glow }); };

function wheelGeo({ r = WHEEL_R, w = 0.34, tyre = '#231d33', rim = CREAM, hub = '#f59a12', spokes = 5, band, knobs = 14 }) {
  const b = new Builder(), d = w + 0.03;
  b.cyl(r, r, w, tyre, 0, -w / 2, 0, { seg: 22 });
  for (let i = 0; i < knobs; i++) { const a = (i / knobs) * 6.2832; b.box(0.09, w + 0.02, 0.07, '#3b3250', Math.cos(a) * r, -w / 2 - 0.01, Math.sin(a) * r, { r: [0, -a + HALF, 0], bevel: 0.01 }); }
  if (band) b.cyl(r * 0.78, r * 0.78, d - 0.01, band, 0, -d / 2 + 0.005, 0, { seg: 18 });
  b.cyl(r * 0.64, r * 0.64, d, DARK, 0, -d / 2, 0, { seg: 18 });
  for (let i = 0; i < spokes; i++) b.box(r * 1.24, d + 0.03, r * 0.2, rim, 0, -d / 2 - 0.015, 0, { r: [0, (i / spokes) * Math.PI, 0], bevel: 0.01 });
  b.torus(r * 0.6, 0.035, rim, 0, d / 2, 0, { r: [HALF, 0, 0], seg: 18 }); b.torus(r * 0.6, 0.035, rim, 0, -d / 2, 0, { r: [HALF, 0, 0], seg: 18 });
  b.cyl(0.085, 0.085, d + 0.09, hub, 0, -d / 2 - 0.045, 0, { seg: 8 });
  return b.geometry().rotateZ(HALF);
}
const four = (x, zf = 1.18, zr = -1.12) => [{ x, z: zf, i: 0 }, { x: -x, z: zf, i: 1 }, { x, z: zr, i: 2 }, { x: -x, z: zr, i: 3 }];

// Local space: +z forward, y = 0 is the chassis, the road is at about -0.83.
export const STYLES = {
  rally: {
    name: 'Rally coupe', text: 'Low, wide and quick.', paint: 'blue',
    build(b, P) {
      const top = (o = 0) => [[1.9 + o, -0.34], [1.95 + o, -0.1], [1.84 + o, 0.1 + o], [0.76, 0.31 + o], [-1.12, 0.36 + o], [-1.74 - o, 0.38 + o], [-1.88 - o, 0.2], [-1.84 - o, -0.34]];
      b.side(shell(top(), -0.34, [-1.12, 1.18], 0.56), 1.84, P, 0, 0, 0, { bevel: 0.07 });
      b.box(1.5, 0.2, 3.3, DARK, 0, -0.36, 0); b.box(1.9, 0.09, 1.1, DARK, 0, -0.4, 0.03, { bevel: 0.02 });
      b.side([[0.84, 0.28], [0.14, 0.82], [-0.72, 0.84], [-1.5, 0.36]], 1.56, GLASS, 0, 0, 0, { taper: 0.8, bevel: 0.03 });
      b.box(1.24, 0.07, 0.94, P, 0, 0.8, -0.29, { bevel: 0.03 });
      for (const s of [-1, 1]) {
        b.beam([s * 0.76, 0.3, 0.84], [s * 0.62, 0.83, 0.15], 0.085, P); b.beam([s * 0.62, 0.83, -0.72], [s * 0.76, 0.36, -1.5], 0.16, P); b.beam([s * 0.775, 0.32, -0.36], [s * 0.64, 0.82, -0.3], 0.08, P);
        for (const z of [-1.12, 1.18]) b.torus(0.58, 0.085, P, s * 0.92, -0.34, z, { r: [0, HALF, 0], arc: Math.PI, seg: 12 });
        b.box(0.34, 0.13, 0.12, '#fff6d8', s * 0.62, -0.02, 1.88, { glow: 2.6, bevel: 0.03 }); b.box(0.3, 0.32, 0.03, '#ee3a4a', s * 0.86, -0.64, -1.74, { bevel: 0 }); b.box(0.3, 0.26, 0.03, '#ee3a4a', s * 0.86, -0.6, 0.54, { bevel: 0 });
        b.box(0.2, 0.12, 0.08, P, s * 0.92, 0.4, 0.62, { bevel: 0.03 }); b.cyl(0.07, 0.07, 0.26, CHROME, s * 0.46, -0.4, -1.88, { r: [HALF, 0, 0], seg: 10 });
        b.box(0.07, 0.34, 0.24, DARK, s * 0.56, 0.34, -1.62, { bevel: 0.02 }); b.box(0.05, 0.28, 0.5, P, s * 0.88, 0.6, -1.68, { bevel: 0.02 });
      }
      b.box(1.76, 0.06, 0.44, P, 0, 0.7, -1.68, { bevel: 0.02, r: [-0.1, 0, 0] });
      for (const [x, w, col] of [[-0.2, 0.3, CREAM], [0.1, 0.1, GOLD]]) { b.side(top(0.014), w, col, x, 0, 0, { bevel: 0 }); b.box(w, 0.085, 0.95, col, x, 0.8, -0.29, { bevel: 0.02 }); }
      b.box(1.86, 0.06, 0.34, DARK, 0, -0.42, 1.84, { bevel: 0.02 }); b.box(1.02, 0.17, 0.08, DARK, 0, -0.22, 1.91, { bevel: 0.02 }); b.box(0.44, 0.12, 0.34, DARK, 0, 0.85, -0.18, { bevel: 0.04 });
      b.box(1.2, 0.05, 0.08, DARK, 0, 0.12, 1.8); for (const x of [-0.48, -0.16, 0.16, 0.48]) round(b, x, 0.24, 1.82, 0.11);
      b.box(1.3, 0.16, 0.1, DARK, 0, -0.34, -1.88, { bevel: 0.02 });
    },
    wheel: { w: 0.36, rim: GOLD, hub: CREAM, spokes: 5 }, hubs: four(0.82), tail: [0.62, 0.16, -1.88, 0.42, 0.12], exhaust: [[0.46, -0.4, -2.05], [-0.46, -0.4, -2.05]], plates: [[-0.06, 1.99], [0.02, -1.93]], aerial: [-0.5, 0.84, -0.6], amber: [[0.86, -0.02, 1.8], [0.86, 0.16, -1.82]],
    decals(add) { for (const s of [-1, 1]) add(0.66, 0.66, (g, w) => { g.beginPath(); g.arc(w / 2, w / 2, w * 0.48, 0, 7); g.fillStyle = CREAM; g.fill(); g.fillStyle = DARK; g.font = `800 ${w * 0.62}px ${DISPLAY}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('28', w / 2, w * 0.56); }, s * 0.926, -0.03, -0.02, s * HALF, true); },
  },
  rickshaw: {
    name: 'Auto rickshaw', text: 'Three wheels, full confidence.', paint: 'yellow',
    build(b, P) {
      b.box(1.36, 0.12, 2.5, DARK, 0, -0.34, -0.1); b.box(1.56, 0.66, 1.36, P, 0, -0.28, -0.76, { bevel: 0.14 });
      b.side([[1.46, -0.3], [1.64, 0.05], [1.5, 0.5], [1.2, 0.72], [1.02, 0.66], [1.02, -0.3]], 1.02, P, 0, 0, 0, { bevel: 0.12 });
      b.box(1.2, 0.1, 1.1, TRIM, 0, -0.24, 0.5); b.box(0.6, 0.3, 0.4, DARK, 0, -0.2, 0.22, { bevel: 0.06 }); b.box(1.3, 0.16, 0.5, ['#7d2038', '#b5304c'], 0, 0.34, -0.62, { bevel: 0.06 }); b.box(1.3, 0.5, 0.16, ['#7d2038', '#b5304c'], 0, 0.42, -0.98, { bevel: 0.06 });
      b.side([[1.02, 1.3], [0.9, 1.46], [-1.2, 1.46], [-1.48, 1.2], [-1.48, 0.36], [-1.36, 0.36], [-1.3, 1.12], [-1.12, 1.32]], 1.56, ['#1a1528', '#4a3f66'], 0, 0, 0, { bevel: 0.05 });
      b.side([[1.15, 0.7], [0.96, 1.3], [0.92, 1.3], [1.1, 0.7]], 0.98, GLASS, 0, 0, 0, { bevel: 0 });
      for (const s of [-1, 1]) { b.beam([s * 0.5, 0.66, 1.18], [s * 0.66, 1.34, 0.94], 0.07, P); b.beam([s * 0.7, 0.3, -0.12], [s * 0.7, 1.34, -0.12], 0.07, DARK); b.box(0.05, 0.1, 1.3, GOLD, s * 0.79, 0.1, -0.76, { bevel: 0.01 }); b.torus(0.52, 0.06, P, s * 0.74, -0.36, -1.0, { r: [0, HALF, 0], arc: Math.PI, seg: 12 }); b.box(0.14, 0.1, 0.06, DARK, s * 0.72, 0.78, 1.04); b.beam([s * 0.14, 0.55, 0.78], [s * 0.4, 0.7, 0.72], 0.05, DARK, { round: 1 }); }
      b.torus(0.5, 0.09, P, 0, -0.34, 1.28, { r: [0, HALF, 0], arc: Math.PI, seg: 12 }); round(b, 0, 0.26, 1.66, 0.15); for (const s of [-1, 1]) round(b, s * 0.36, 0.02, 1.6, 0.07, '#ff9a2a');
      b.box(0.5, 0.2, 0.14, GOLD, 0, 1.46, 0.62, { glow: 1.6, bevel: 0.03 });
      for (let i = 0; i < 6; i++) b.ball(0.055, ['#ff7a1f', '#ffd24a'][i % 2], -0.4 + i * 0.16, 0.86 - Math.sin((i / 5) * 3.14) * 0.12, 1.17, { d: 1 }); // garland
    },
    wheel: { r: 0.39, w: 0.22, rim: CREAM, hub: '#c9780c', spokes: 4, knobs: 12 }, hubs: [{ x: 0, z: 1.28, i: 0 }, { x: 0.74, z: -1.0, i: 2 }, { x: -0.74, z: -1.0, i: 3 }], tail: [0.62, 0.06, -1.46, 0.16, 0.2], exhaust: [[0.4, -0.4, -1.6]], plates: [[-0.24, 1.62], [-0.16, -1.47]], aerial: [-0.6, 1.46, -1.0], amber: [[0.66, 0.22, 1.2], [0.62, 0.28, -1.46]],
    decals(add) { add(1.2, 0.3, (g, w, h) => { g.fillStyle = GOLD; g.fillRect(0, 0, w, h); g.fillStyle = DARK; g.font = `800 ${h * 0.62}px ${DISPLAY}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('HORN OK PLEASE', w / 2, h * 0.56); }, 0, 0.86, -1.5, Math.PI); },
  },
  classic: {
    name: 'Grand old sedan', text: 'The car every uncle remembers.', paint: 'teal',
    build(b, P) {
      const s = shell([[1.78, -0.34], [1.86, 0.1], [1.72, 0.38], [1.2, 0.5], [0.7, 0.48], [-1.2, 0.48], [-1.62, 0.4], [-1.88, 0.12], [-1.84, -0.34]], -0.34, [-1.12, 1.18], 0.52);
      b.side(s, 1.7, P, 0, 0, 0, { bevel: 0.16 }); b.box(1.4, 0.2, 3.3, DARK, 0, -0.38, 0);
      b.side([[0.82, 0.42], [0.36, 1.0], [0.1, 1.07], [-0.66, 1.07], [-0.96, 0.96], [-1.38, 0.42]], 1.46, GLASS, 0, 0, 0, { taper: 0.82, bevel: 0.06 });
      b.side([[0.34, 0.99], [0.1, 1.09], [-0.66, 1.09], [-1.0, 0.95], [-0.9, 0.93], [0.24, 0.95]], 1.26, [CREAM, '#ffffff'], 0, 0.02, 0, { bevel: 0.04 });
      for (const x of [-1, 1]) {
        b.beam([x * 0.7, 0.44, 0.82], [x * 0.6, 1.0, 0.34], 0.08, CREAM); b.beam([x * 0.6, 1.0, -0.92], [x * 0.7, 0.44, -1.38], 0.18, CREAM); b.beam([x * 0.71, 0.44, -0.24], [x * 0.61, 1.02, -0.22], 0.08, CREAM);
        b.ball(0.5, P, x * 0.7, 0.1, 1.2, { s: [0.42, 0.78, 1.18] }); b.ball(0.5, P, x * 0.74, -0.02, -1.14, { s: [0.34, 0.84, 1.16] }); round(b, x * 0.68, 0.2, 1.78, 0.14); b.torus(0.17, 0.03, '#f4effa', x * 0.68, 0.2, 1.82, { seg: 14 });
        b.box(0.03, 0.05, 2.0, CHROME, x * 0.87, 0.24, 0, { bevel: 0.01 }); b.box(0.12, 0.14, 0.07, CHROME, x * 0.86, 0.5, 0.66, { bevel: 0.03 });
      }
      for (const z of [1.92, -1.94]) b.box(1.8, 0.15, 0.13, CHROME, 0, -0.28, z, { bevel: 0.06 });
      b.box(0.82, 0.3, 0.08, CHROME, 0, -0.06, 1.82, { bevel: 0.05 }); for (let i = 0; i < 4; i++) b.box(0.72, 0.03, 0.03, DARK, 0, 0 + i * 0.065, 1.87, { bevel: 0 });
      b.box(0.05, 0.06, 0.9, CHROME, 0, 0.5, 1.15, { bevel: 0.02 }); b.ball(0.06, GOLD, 0, 0.56, 1.6, { d: 1 });
    },
    wheel: { w: 0.28, rim: '#e9e2f2', hub: '#c4bdd2', spokes: 6, band: '#fff6e6', knobs: 12 }, hubs: four(0.78), tail: [0.66, 0.16, -1.86, 0.14, 0.22], exhaust: [[0.5, -0.42, -2.0]], plates: [[-0.2, 2.0], [-0.02, -1.9]], aerial: [0.7, 0.5, 0.75], amber: [[0.5, 0.02, 1.84], [0.66, 0.0, -1.86]],
  },
  jeep: {
    name: 'Expedition jeep', text: 'Packed for a long weekend.', paint: 'yellow',
    build(b, P) {
      b.box(1.35, 0.26, 3.2, DARK, 0, -0.34, 0); b.box(1.62, 0.2, 1.35, TRIM, 0, -0.32, 0.03, { bevel: 0.08 }); b.box(1.46, 0.44, 3.3, P, 0, -0.14, 0, { bevel: 0.1 }); b.box(1.36, 0.2, 1.15, P, 0, 0.22, 1.02, { bevel: 0.08 });
      b.box(0.62, 0.07, 0.8, DARK, 0, 0.4, 1.0, { bevel: 0.03 }); b.box(1.5, 0.12, 1.5, CREAM, 0, 0.1, -0.1, { bevel: 0.04 }); b.box(1.4, 0.3, 1.72, P, 0, 0.2, -0.45, { bevel: 0.08 });
      b.side([[0.39, 0.46], [0.18, 0.98], [-1.12, 0.98], [-1.23, 0.46]], 1.34, GLASS, 0, 0, 0, { taper: 0.84, bevel: 0 });
      for (const x of [-1, 1]) for (const [z, rz] of [[0.28, -0.3], [-0.42, 0], [-1.17, 0.14]]) b.box(0.09, 0.56, 0.12, P, x * 0.615, 0.44, z, { r: [rz, 0, x * 0.2], bevel: 0.02 });
      b.box(1.26, 0.1, 1.46, CREAM, 0, 0.97, -0.47, { bevel: 0.05 });
      for (const x of [-0.52, 0.52]) b.box(0.05, 0.06, 1.3, DARK, x, 1.12, -0.47, { bevel: 0.01 }); for (const z of [-1.05, -0.47, 0.1]) b.box(1.1, 0.04, 0.05, DARK, 0, 1.12, z, { bevel: 0.01 });
      b.box(0.5, 0.24, 0.62, ['#a83d3a', '#d9583f'], -0.22, 1.17, -0.62, { bevel: 0.08 }); b.box(0.2, 0.32, 0.36, ['#1f7f78', '#37b3a4'], 0.34, 1.17, -0.75, { bevel: 0.04 }); b.cyl(0.11, 0.11, 0.9, '#ff8fb5', 0, 0.82, -0.15, { r: [0, 0, HALF] });
      for (const x of [-0.78, 0.78]) for (const z of [1.18, -1.12]) { b.box(0.36, 0.12, 1.12, DARK, x, 0.2, z, { bevel: 0.05 }); for (const e of [-1, 1]) b.box(0.34, 0.26, 0.12, DARK, x, -0.02, z + e * 0.53, { r: [-e * 0.35, 0, 0], bevel: 0.03 }); }
      b.box(1.56, 0.2, 0.22, TRIM, 0, -0.24, 1.74, { bevel: 0.06 }); b.box(1.5, 0.2, 0.2, TRIM, 0, -0.24, -1.74, { bevel: 0.06 }); b.box(1.0, 0.26, 0.06, DARK, 0, 0.04, 1.64, { bevel: 0.02 });
      for (let i = -3; i < 4; i++) b.box(0.05, 0.2, 0.04, CREAM, i * 0.085, 0.07, 1.67, { bevel: 0.01 }); for (const x of [-0.5, 0.5]) round(b, x, 0.17, 1.7, 0.12);
      for (const x of [-0.82, 0.82]) b.box(0.16, 0.14, 0.06, DARK, x, 0.52, 0.34, { bevel: 0.02 }); for (const x of [-0.3, 0, 0.3]) b.box(0.2, 0.12, 0.1, '#fff0b0', x, 1.07, 0.3, { glow: 2, bevel: 0.03 });
      b.cyl(0.38, 0.38, 0.2, DARK, 0.1, 0.12, -1.76, { r: [HALF, 0, 0], seg: 16 }); b.cyl(0.18, 0.18, 0.24, CREAM, 0.1, 0.1, -1.78, { r: [HALF, 0, 0], seg: 12 });
    },
    wheel: { rim: CREAM }, hubs: four(0.86), tail: [0.6, 0.1, -1.68, 0.2, 0.2], exhaust: [[0.5, -0.36, -1.95]], plates: [[-0.14, 1.86], [-0.14, -1.85]], aerial: [-0.6, 0.5, -1.4], amber: [[0.66, 0.14, 1.66], [0.6, -0.04, -1.68]],
  },
  rover: {
    name: 'Moon buggy', text: 'Made for craters. Fine on roads too.', paint: 'white',
    build(b, P) {
      b.box(1.4, 0.12, 2.9, ['#6d6488', '#a79fc0'], 0, -0.2, 0, { bevel: 0.04 }); b.box(1.2, 0.1, 1.0, DARK, 0, -0.08, 0.1);
      for (const s of [-1, 1]) {
        b.box(0.5, 0.12, 0.5, ['#c4bdd2', '#f4effa'], s * 0.34, 0.06, -0.1, { bevel: 0.04 }); b.box(0.5, 0.6, 0.1, ['#c4bdd2', '#f4effa'], s * 0.34, 0.14, -0.38, { r: [-0.16, 0, 0], bevel: 0.04 }); b.box(0.06, 0.62, 0.05, '#ff7a2a', s * 0.34, 0.2, -0.33, { r: [-0.16, 0, 0] });
        for (const z of [1.18, -1.12]) { b.torus(0.6, 0.06, P, s * 0.84, -0.36, z, { r: [0, HALF, 0], arc: Math.PI, seg: 12 }); b.torus(0.6, 0.06, P, s * 0.7, -0.36, z, { r: [0, HALF, 0], arc: Math.PI, seg: 12 }); b.beam([s * 0.5, -0.14, z], [s * 0.8, 0.22, z], 0.08, '#8f86ad', { round: 1 }); }
        b.beam([s * 0.66, -0.12, 0.62], [s * 0.6, 0.78, 0.3], 0.07, P, { round: 1 }); b.beam([s * 0.6, 0.78, 0.3], [s * 0.6, 0.9, -0.6], 0.07, P, { round: 1 }); b.beam([s * 0.6, 0.9, -0.6], [s * 0.66, -0.12, -0.8], 0.07, P, { round: 1 }); round(b, s * 0.46, 0.08, 1.52, 0.13);
      }
      b.beam([-0.6, 0.78, 0.3], [0.6, 0.78, 0.3], 0.07, P, { round: 1 }); b.beam([-0.6, 0.9, -0.6], [0.6, 0.9, -0.6], 0.07, P, { round: 1 });
      b.box(0.9, 0.34, 0.5, P, 0, -0.1, 1.24, { bevel: 0.08 }); b.box(0.5, 0.2, 0.06, '#59c0ff', 0, 0.2, 0.6, { r: [-0.5, 0, 0], glow: 1.6 });
      b.box(1.1, 0.5, 0.6, ['#d98a1a', '#ffd24a'], 0, -0.08, -1.2, { bevel: 0.05 }); b.cyl(0.14, 0.14, 0.8, ['#c4bdd2', '#ffffff'], 0.3, 0.02, -1.2, { r: [0, 0, HALF], seg: 10 });
      b.beam([0.5, 0.4, -1.2], [0.5, 1.3, -1.2], 0.06, '#c4bdd2', { round: 1 }); b.add(new THREE.SphereGeometry(0.46, 14, 5, 0, 6.2832, 0, 0.95), ['#ffffff', '#d8cce0'], 0.5, 1.72, -1.04, { r: [Math.PI + 0.7, 0, 0] }); b.ball(0.07, '#ff7a2a', 0.5, 1.56, -0.86, { d: 1, glow: 2 });
    },
    wheel: { w: 0.42, tyre: '#a79fc0', rim: '#ff9a3c', hub: CREAM, spokes: 3, knobs: 18 }, hubs: four(0.86), tail: [0.4, 0.18, -1.52, 0.2, 0.1], exhaust: [[0.36, -0.2, -1.6], [-0.36, -0.2, -1.6]], plates: [[0.04, 1.52], [0.06, -1.52]], aerial: [-0.62, 0.9, -0.6], amber: [[0.4, 0.2, 1.47], [0.4, 0.32, -1.52]],
  },
};

/** One merged mesh with wheels, standing on y = 0. Used for traffic. */
export function carGeometry(style, paint) {
  const S = STYLES[style], b = new Builder(); S.build(b, PAINTS[paint].slice(1)); const body = b.geometry().translate(0, 0.83, 0), w = wheelGeo(S.wheel), r = S.wheel.r || WHEEL_R;
  b.parts.push(body, ...S.hubs.map((h) => w.clone().translate(h.x, r, h.z))); return b.geometry();
}

const read = () => { let v; try { v = (localStorage.getItem('yogeshwaran-car') || '').split(':'); } catch { v = []; } return [STYLES[v[0]] ? v[0] : 'rally', PAINTS[v[1]] ? v[1] : 'blue']; };

export function createCar(scene) {
  const car = new THREE.Group(), body = new THREE.Group(); car.add(body); scene.add(car);
  const tail = toon({ color: '#d4202f', emissive: '#ff1c1c', emissiveIntensity: 0 }, { name: 'plain' }), amber = [1, -1].map(() => toon({ color: '#ff8a1a', emissive: '#ff7a10', emissiveIntensity: 0 }, { name: 'plain' }));
  const flameMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { k: { value: 0 } }, vertexShader: 'varying float v; void main(){ v = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying float v; uniform float k; void main(){ gl_FragColor = vec4(mix(vec3(0.25, 0.7, 2.6), vec3(2.6, 0.9, 0.2), smoothstep(0.1, 0.65, v)) * pow(1.0 - v, 1.4) * k, 1.0); }' });
  const flameGeo = new THREE.ConeGeometry(0.13, 1.5, 10, 4, true).translate(0, 0.75, 0).rotateX(-HALF);
  let style, paint, wheels = [], aerial, flames = [], pop = 0, popV = 0, air = 0, fall = 0;

  function build(st, pa) {
    style = st; paint = pa; const S = STYLES[style]; for (const g of [body, car]) for (const c of [...g.children]) if (c !== body) { g.remove(c); c.traverse((m) => m.geometry && m.geometry !== flameGeo && m.geometry.dispose()); }
    const b = new Builder(); S.build(b, PAINTS[paint].slice(1)); body.add(b.mesh());
    const add = (w, h, draw, x, y, z, ry, cut) => { const m = board(w, h, draw, 260); if (cut) { m.material.alphaTest = 0.5; m.material.needsUpdate = true; } m.position.set(x, y, z); m.rotation.y = ry; body.add(m); };
    S.plates.forEach(([y, z]) => add(0.62, 0.16, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1b2a'; g.font = `800 ${h * 0.86}px ${DISPLAY}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TN YOGESH', w / 2, h * 0.56); }, 0, y, z, z > 0 ? 0 : Math.PI));
    S.decals?.(add);
    const lamp = (w, h, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.08), mat); m.position.set(x, y, z); body.add(m); };
    for (const s of [-1, 1]) { const [x, y, z, w, h] = S.tail; lamp(w, h, tail, s * x, y, z); for (const [a, c, d] of S.amber) lamp(0.12, 0.1, amber[s > 0 ? 0 : 1], s * a, c, d); }
    flames = S.exhaust.map((e) => { const m = new THREE.Mesh(flameGeo, flameMat); m.position.set(...e); body.add(m); return m; });
    // aerial with a pennant that sways under acceleration
    aerial = new THREE.Group(); aerial.position.set(...S.aerial); body.add(aerial); b.cyl(0.012, 0.018, 1.15, DARK, 0, 0, 0, { seg: 5 });
    const tri = new THREE.BufferGeometry().setFromPoints([[0, 1.15, 0], [0, 0.88, 0], [0, 1.02, -0.42], [0, 1.15, 0], [0, 1.02, -0.42], [0, 0.88, 0]].map((v) => new THREE.Vector3(...v))); tri.computeVertexNormals(); b.add(tri, '#ff4f6d'); aerial.add(b.mesh());
    const wg = wheelGeo(S.wheel), lift = WHEEL_R - (S.wheel.r || WHEEL_R);
    wheels = S.hubs.map((h) => { const hub = new THREE.Group(), mesh = new THREE.Mesh(wg, props); mesh.castShadow = mesh.receiveShadow = true; hub.position.set(h.x, 0, h.z); hub.add(mesh); car.add(hub); return { hub, mesh, i: h.i, lift, y: -0.37 }; });
  }
  build(...read());

  const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(); let sway = 0, swayV = 0, last = 0, flame = 0, side = 0;
  return {
    group: car, body,
    get style() { return style; }, get paint() { return paint; },
    set(st, pa) { build(st, pa); popV = 5; try { localStorage.setItem('yogeshwaran-car', `${st}:${pa}`); } catch { /* private mode */ } },
    bounce(v) { popV += v; },
    // a: interpolation factor between the last two physics steps
    update(v, a, dt, { braking, boosting, steer = 0, time = 0 }) {
      const p = v.body.translation(), q = v.body.rotation(), k = (r) => Math.min(1, dt * r);
      car.position.set(v.p0.x + (p.x - v.p0.x) * a, v.p0.y + (p.y - v.p0.y) * a, v.p0.z + (p.z - v.p0.z) * a);
      car.quaternion.copy(q0.set(v.q0.x, v.q0.y, v.q0.z, v.q0.w)).slerp(q1.set(q.x, q.y, q.z, q.w), a);
      for (const w of wheels) { w.y += (v.wheelY(w.i) - w.y) * k(24); w.hub.position.y = w.y - w.lift; w.hub.rotation.y = w.i < 2 ? v.steer : 0; w.mesh.rotation.x = v.spin; }
      const acc = dt > 0 ? (v.speed - last) / dt : 0, h = Math.min(dt, 0.03); last = v.speed;
      swayV += (-sway * 160 - swayV * 7 - THREE.MathUtils.clamp(acc, -30, 30) * 1.1) * h; sway += swayV * h; aerial.rotation.x = THREE.MathUtils.clamp(sway - Math.max(0, v.speed) * 0.012, -0.8, 0.8);
      // squash when landing, stretch when leaving the ground
      const vy = v.body.linvel().y; if (v.grounded) { if (air > 0.18) popV -= Math.min(4.5, -fall * 0.5); air = 0; fall = 0; } else { if (air === 0 && vy > 3) popV += 2.2; air += dt; fall = Math.min(fall, vy); }
      popV += (-pop * 210 - popV * 13) * h; pop = THREE.MathUtils.clamp(pop + popV * h, -0.3, 0.35); body.scale.set(1 - pop * 0.45, 1 + pop, 1 - pop * 0.45); body.rotation.x = THREE.MathUtils.clamp(-acc * 0.0016, -0.05, 0.05);
      flame += ((boosting ? 1 : 0) - flame) * k(boosting ? 14 : 9); flameMat.uniforms.k.value = flame; flames.forEach((f, i) => { f.visible = flame > 0.03; f.scale.set(1, 1, flame * (0.75 + Math.sin(time * 61 + i * 2) * 0.18 + Math.sin(time * 37 + i) * 0.14)); });
      side += ((Math.abs(v.speed) < 13 && Math.abs(steer) > 0.3 ? Math.sign(steer) : 0) - side) * k(6); const blink = Math.sin(time * 13) > 0 ? 2.4 : 0; amber.forEach((m, i) => { m.emissiveIntensity = side * (i ? -1 : 1) > 0.5 ? blink : 0; });
      tail.emissiveIntensity += ((braking ? 1.6 : 0.1) - tail.emissiveIntensity) * k(14);
    },
  };
}
