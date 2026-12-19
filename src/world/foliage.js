import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { leaves, props, grass, GRASS_AREA } from '../render/materials.js';
import { Builder } from '../render/builder.js';
import { canvas } from '../render/text.js';
import { height, rng, roadDistance, clearing, coast, inPaddy, fbm, smooth } from './terrain.js';
import { SIZE, FORT, riverX, BRIDGES, WORLD } from './layout.js';

const R = rng(20052027);
const rnd = (a, b) => a + (b - a) * R();

function leafTexture() {
  const t = canvas(256, 256, (g, w) => {
    g.fillStyle = '#fff';
    const r = rng(4);
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4, d = Math.sqrt(i / 13) * w * 0.36, x = w / 2 + Math.cos(a) * d, y = w / 2 + Math.sin(a) * d;
      g.save(); g.translate(x, y); g.rotate(r() * 6.28); g.beginPath();
      g.ellipse(0, 0, w * 0.105, w * 0.062, 0, 0, 6.3); g.fill(); g.restore();
    }
  });
  t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t;
}
function frondTexture() { // comb of leaflets along a spine
  const t = canvas(128, 512, (g, w, h) => {
    g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 10); g.stroke();
    g.fillStyle = '#fff';
    for (let y = h - 34; y > 8; y -= 21) {
      const t = 1 - y / h, l = w * 0.5 * Math.sin(Math.min(1, t * 3 + 0.35) * 1.57) * (1 - t * 0.45);
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2, y + 9); g.lineTo(w / 2 + s * l, y - 20); g.lineTo(w / 2, y - 7); g.fill(); }
    }
  });
  t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t;
}

function clumpGeo(n = 85) {
  const list = [], v = new THREE.Vector3(), o = new THREE.Object3D(), r = rng(99);
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n, a = i * 2.39996, s = Math.sqrt(1 - y * y);
    v.set(Math.cos(a) * s, y, Math.sin(a) * s);
    const g = new THREE.PlaneGeometry(0.82, 0.82);
    o.position.copy(v).multiplyScalar(0.68 + r() * 0.24);
    o.lookAt(v.x * 3 + (r() - 0.5) * 3, v.y * 3 + (r() - 0.5) * 3, v.z * 3 + (r() - 0.5) * 3); o.rotateZ(r() * 6.28);
    o.updateMatrix(); g.applyMatrix4(o.matrix);
    const nn = g.attributes.normal; for (let k = 0; k < 4; k++) nn.setXYZ(k, v.x, v.y, v.z);
    list.push(g);
  }
  return mergeGeometries(list);
}

function frondGeo(len = 3, width = 1.05, droop = 1.5) {
  const seg = 6, pos = [], uv = [], nor = [], idx = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, x = len * (t - t * t * 0.16), y = 0.95 * Math.sin(t * 1.5) * 0.9 - droop * t * t * t - droop * 0.45 * t * t;
    for (const s of [-1, 0, 1]) { pos.push(x, y - Math.abs(s) * 0.26 * (0.4 + t), s * width * 0.5); uv.push(0.5 + s * 0.5, t); nor.push(0.25 * t, 0.95, s * 0.35); }
    if (i < seg) { const k = i * 3; idx.push(k, k + 1, k + 3, k + 1, k + 4, k + 3, k + 1, k + 2, k + 4, k + 2, k + 5, k + 4); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
function crownGeo(n, len, width, droop) {
  const list = [];
  for (let i = 0; i < n; i++) {
    const g = frondGeo(len * (0.88 + ((i * 7) % 5) * 0.05), width, droop * (0.75 + ((i * 3) % 4) * 0.2));
    g.rotateZ(0.12 * ((i % 3) - 0.6)); g.rotateY((i / n) * Math.PI * 2 + (i % 2) * 0.2); list.push(g);
  }
  return mergeGeometries(list);
}
function palmTrunk() {
  const b = new Builder(); let x = 0, y = 0;
  for (let i = 0; i < 9; i++) { const t = i / 9; b.cyl(0.155 - t * 0.05, 0.2 - t * 0.055, 0.6, i % 2 ? '#a8735a' : '#b98468', x, y, 0, { r: [0, 0, -0.16 * (1 - t)], seg: 7 }); x += 0.1 * (1 - t) + 0.015; y += 0.55; }
  for (let i = 0; i < 4; i++) b.ball(0.17, '#c98a2d', x + Math.cos(i * 1.6) * 0.24, y - 0.12, Math.sin(i * 1.6) * 0.24, { d: 1 });
  return { geo: b.geometry(), top: [x, y] };
}
function trunkGeo() {
  const b = new Builder(), c = ['#5f3b46', '#8d5b50'];
  b.cyl(0.17, 0.32, 1.9, c, 0, -0.2, 0, { seg: 7 });
  b.cyl(0.08, 0.15, 1.4, c, 0.36, 1.45, 0.08, { r: [0.1, 0, -0.6], seg: 6 });
  b.cyl(0.07, 0.14, 1.3, c, -0.36, 1.5, -0.1, { r: [-0.15, 0, 0.62], seg: 6 });
  b.cyl(0.06, 0.13, 1.2, c, 0.02, 1.5, 0.34, { r: [0.55, 0, 0], seg: 6 });
  return b.geometry();
}

// Canopy colours: [light, deep]. Neem, gulmohar (flame tree), konrai (golden shower), bougainvillea.
const KINDS = {
  neem: ['#7cc23a', '#4f9d3c'], gulmohar: ['#ff5a2a', '#ee3636'], konrai: ['#ffc62e', '#f5a623'], bougain: ['#ff5fa8', '#d63a8e'],
};

class Instances {
  constructor(geo, mat, shadow = true) { Object.assign(this, { geo, mat, shadow, list: [] }); }
  add(x, y, z, yaw = 0, s = 1, color, tilt = 0) { this.list.push({ x, y, z, yaw, s, color, tilt }); }
  // One InstancedMesh per map cell keeps culling effective.
  build(scene, cell = 40) {
    const cells = new Map(), o = new THREE.Object3D(), c = new THREE.Color();
    for (const i of this.list) { const k = `${Math.floor(i.x / cell)},${Math.floor(i.z / cell)}`; (cells.get(k) || cells.set(k, []).get(k)).push(i); }
    for (const l of cells.values()) {
      const m = new THREE.InstancedMesh(this.geo, this.mat, l.length);
      l.forEach((i, n) => {
        o.position.set(i.x, i.y, i.z); o.rotation.set(i.tilt, i.yaw, 0); Array.isArray(i.s) ? o.scale.set(...i.s) : o.scale.setScalar(i.s);
        o.updateMatrix(); m.setMatrixAt(n, o.matrix); if (i.color) m.setColorAt(n, c.set(i.color));
      });
      m.castShadow = this.shadow; m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m);
    }
  }
}

export function createFoliage(scene, physics) {
  const leafTex = leafTexture();
  const clump = new Instances(clumpGeo(), leaves(leafTex));
  const trunks = new Instances(trunkGeo(), props);
  const pt = palmTrunk(), frondTex = frondTexture();
  const palms = new Instances(pt.geo, props);
  const crownG = crownGeo(10, 3.1, 1.25, 1.5); crownG.translate(pt.top[0], pt.top[1] + 0.05, 0);
  const crowns = new Instances(crownG, leaves(frondTex, '0.45', 'frond'));
  const banana = new Instances(crownGeo(7, 1.9, 0.95, 1.25), leaves(canvas(64, 128, (g, w, h) => { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(w / 2, h / 2, w * 0.48, h * 0.5, 0, 0, 7); g.fill(); }), '0.3', 'frond'));
  const rice = new Instances(crownGeo(6, 0.62, 0.17, 0.35), leaves(frondTex, '0.2', 'frond'), false);
  const petal = new Instances(new THREE.IcosahedronGeometry(0.11, 0), leaves(null, '0.05', 'petal', { alphaTest: 0, side: THREE.FrontSide }), false);
  const rockGeo = (() => { const b = new Builder(); const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.82 + fbm(p.getX(i) * 2 + 5, p.getY(i) * 2 + p.getZ(i)) * 0.4; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.72, p.getZ(i) * k); } g.computeVertexNormals(); b.add(g, WORLD.id === 'moon' ? ['#4d3d78', '#a893c4'] : ['#8e6c86', '#d9b3a8']); return b.geometry(); })();
  const rocks = new Instances(rockGeo, props);

  const api = {
    tree(x, z, kind = 'neem', s = 1) {
      const y = height(x, z), yaw = rnd(0, 6.28), [a, b] = KINDS[kind];
      trunks.add(x, y, z, yaw, s);
      const parts = [[0, 3.15, 0, 1.35], [1.0, 2.65, 0.2, 1.05], [-1.0, 2.75, -0.25, 1.0], [0.1, 2.5, 1.0, 0.95]];
      const cos = Math.cos(yaw), sin = Math.sin(yaw);
      parts.forEach(([px, py, pz, r], i) => clump.add(x + (px * cos + pz * sin) * s, y + py * s, z + (pz * cos - px * sin) * s, rnd(0, 6), r * s * rnd(0.9, 1.15), i % 2 ? b : a));
      physics.cylinder(x, y + 1, z, 1.2, 0.3 * s);
    },
    palm(x, z, s = 1, yaw = rnd(0, 6.28)) {
      const y = height(x, z) - 0.15; palms.add(x, y, z, yaw, s); crowns.add(x, y, z, yaw, s, ['#8fd040', '#6fc04a', '#a8d63c'][Math.floor(R() * 3)]);
      physics.cylinder(x, y + 1.5, z, 1.5, 0.24 * s);
    },
    bush(x, z, kind = 'neem', s = 0.6) { clump.add(x, height(x, z) + s * 0.45, z, rnd(0, 6), s, KINDS[kind][R() > 0.5 ? 1 : 0]); },
    banana(x, z, s = 1) { const y = height(x, z); for (let i = 0; i < 2; i++) banana.add(x + i * 0.2, y + 0.35 + i * 0.65, z, rnd(0, 6), s * (1 - i * 0.2), '#8ed048'); },
    rice(x, z, s, color) { rice.add(x, height(x, z) - 0.05, z, rnd(0, 6), s, color); },
    flower(x, z, color, s = 1) { petal.add(x, height(x, z) + 0.12 * s + 0.16, z, rnd(0, 6), s, color); },
    rock(x, z, s = 1, y) { rocks.add(x, y ?? height(x, z) + s * 0.15, z, rnd(0, 6), s); if (s > 0.6) physics.cylinder(x, height(x, z) + s * 0.3, z, s * 0.4, s * 0.8); },
    scatter() {
      const placed = [];
      const ok = (x, z, gap, road) => coast(x, z) > 5 && roadDistance(x, z) > road && clearing(x, z) > 1.5 && Math.abs(x - riverX(z)) > 7.5
        && Math.hypot(x - FORT.x, z - FORT.z) > 30.5 && !inPaddy(x, z, 2) && BRIDGES.every((b) => Math.hypot(x - b.x, z - b.z) > 11) && placed.every((p) => Math.hypot(p[0] - x, p[1] - z) > gap);
      const span = SIZE * 0.42;
      for (let i = 0; i < 4200 && placed.length < 175; i++) {
        const x = rnd(-span, span), z = rnd(-span, span);
        if (!ok(x, z, 5.2, 2.2)) continue;
        if (fbm(x * 0.06 + 70, z * 0.06) < 0.42 && R() > 0.25) continue;
        placed.push([x, z]);
        const c = coast(x, z), near = Math.abs(x - riverX(z)) < 13;
        if (c < 15 || near ? R() < 0.82 : R() < 0.16) this.palm(x, z, rnd(0.95, 1.35));
        else { const k = fbm(x * 0.03 + 9, z * 0.03 + 33) + rnd(-0.07, 0.07); this.tree(x, z, k < 0.4 ? 'gulmohar' : k < 0.53 ? 'neem' : k < 0.6 ? 'konrai' : k < 0.64 ? 'bougain' : 'neem', rnd(0.95, 1.45)); }
      }
      for (let i = 0; i < 700; i++) {
        const x = rnd(-span, span), z = rnd(-span, span); if (!ok(x, z, 2, 0.9)) continue;
        const r = R();
        if (r < 0.28) this.bush(x, z, r < 0.07 ? 'bougain' : r < 0.12 ? 'konrai' : 'neem', rnd(0.45, 0.85));
        else if (r < 0.36) this.rock(x, z, rnd(0.2, 0.75));
        else if (r < 0.62) { const c = ['#fff3dc', '#ffb52e', '#ff6fb0', '#ff8a2a'][Math.floor(R() * 4)]; for (let k = 0; k < 9; k++) this.flower(x + rnd(-1.3, 1.3), z + rnd(-1.3, 1.3), c, rnd(0.7, 1.2)); }
      }
      for (let i = 0; i < 260; i++) { // boulders along the shore and fort foot
        const a = rnd(0, 6.28), fort = i < 60, x = fort ? FORT.x + Math.cos(a) * rnd(27, 31) : rnd(-100, 100), z = fort ? FORT.z + Math.sin(a) * rnd(27, 31) : rnd(-100, 100), c = coast(x, z);
        if (fort ? roadDistance(x, z) > 1.5 && !(x > 4 && z > -40) : c > -12 && c < 1) this.rock(x, z, rnd(0.4, fort ? 1.3 : 1.7));
      }
    },
    build() { for (const i of [clump, trunks, palms, crowns, banana, rice, petal, rocks]) i.build(scene); },
  };
  return api;
}

export function createGrass(scene, count = 62000) {
  const r = rng(7), seed = new Float32Array(count * 9), blade = new Float32Array(count * 6), pos = new Float32Array(count * 9);
  for (let i = 0; i < count; i++) {
    const a = r(), b = r(), c = r();
    for (let k = 0; k < 3; k++) seed.set([a, b, c], i * 9 + k * 3);
    blade.set([-1, 0, 1, 0, 0, 1], i * 6);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 3)); g.setAttribute('aBlade', new THREE.BufferAttribute(blade, 2));
  const m = new THREE.Mesh(g, grass); m.frustumCulled = false; m.receiveShadow = true; scene.add(m);
  return { mesh: m, setQuality(high) { g.setDrawRange(0, (high ? count : Math.floor(count * 0.4)) * 3); } };
}
