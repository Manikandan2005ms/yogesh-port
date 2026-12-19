// Moon Base: a slab of moon floating in space. Low gravity, craters and no water.
import { lerp, smooth, fbm, rng } from '../math.js';

export const MOUND = { x: 24, z: -24, r: 21, top: 8.5, h: 5.2 };
let craters = [];

const coast = (x, z) => 102 - Math.hypot(x * 1.0, z * 1.06) + (fbm(x * 0.05 + 20, z * 0.05 + 31) - 0.5) * 18;

export const moon = {
  id: 'moon', name: 'Moon Base', tagline: 'Low gravity, big jumps and a rocket', emoji: '🚀', about: 'This is the same portfolio on the Moon: each module of the base is a part of my resume. Jumps go much further here.',
  water: -90, gravity: 6.5, clouds: false, grass: 0, space: true,
  dust: ['#9c8ac0', '#c4aed2'],
  race: { name: 'Crater lap', sign: 'CRATER LAP', at: [22, 36], fast: 24 },
  portals: [{ x: -15, z: 21, to: 'island' }, { x: 17, z: 22, to: 'city' }],
  mini: { sea: [13, 12, 38], shallow: [52, 42, 84], sand: [120, 98, 138], land: [178, 152, 176], tile: '#cfc6e2', clear: '#c3a9bd', edge: '#ff9a3c', road: '#8a6f94' },
  get craters() { return craters; },

  bridges: [], paddies: [],
  roads: [
    { id: 'ring', w: 3.8, closed: true, pts: [[0, 35], [24, 36], [47, 28], [63, 9], [62, -16], [47, -38], [23, -51], [-4, -53], [-30, -47], [-52, -31], [-64, -7], [-58, 18], [-40, 32], [-20, 34]] },
    { id: 'south', w: 3, pts: [[0, 8], [1, 20], [0, 35], [0, 52], [0, 66]] },
    { id: 'east', w: 3.4, pts: [[4, 7], [20, 4], [42, 5], [63, 9]] },
    { id: 'west', w: 3, pts: [[-4, 7], [-22, 5], [-42, 0], [-64, -7]] },
    { id: 'north', w: 3, pts: [[0, 6], [-4, -14], [-6, -34], [-4, -53]] },
    { id: 'farm', w: 2.8, pts: [[-64, -7], [-74, -8]] },
    { id: 'verify', w: 2.8, pts: [[-52, -31], [-57, -40], [-58, -45]] },
    { id: 'dish', w: 2.8, pts: [[47, -38], [54, -44], [58, -47]] },
    { id: 'skills', w: 2.8, pts: [[47, 28], [56, 36], [62, 40]] },
    { id: 'awards', w: 2.8, pts: [[-40, 32], [-46, 42], [-50, 46]] },
  ],
  clearings: [
    { x: 0, z: 8, r: 11.5, tile: 1 }, { x: -31, z: -19, r: 11.5, tile: 1 }, { x: -80, z: -8, r: 12.5, tile: 1 }, { x: -60, z: -54, r: 12.5, tile: 1 }, { x: 62, z: -54, r: 13, tile: 1 },
    { x: 68, z: 44, r: 13, tile: 1 }, { x: -56, z: 52, r: 13, tile: 1 }, { x: 0, z: 74, r: 11, tile: 1 }, { x: -15, z: 21, r: 4.6, tile: 1 }, { x: 17, z: 22, r: 4.6, tile: 1 },
    { x: 23, z: -3, r: 5.4 }, { x: 38, z: -3, r: 5.4 }, { x: 53, z: -2, r: 5.4 }, // career modules
  ],
  zones: [
    { id: 'home', label: 'Landing pad', x: 0, z: 10, r: 12, spawn: [0, 12, 0.6] },
    { id: 'career', label: 'Mission log', x: 38, z: 2, r: 24, spawn: [13, 5, 1.6] },
    { id: 'farm', label: 'Greenhouse dome', x: -80, z: -8, r: 13, spawn: [-65, -7, -1.57] },
    { id: 'verify', label: 'Cert lab', x: -60, z: -54, r: 13, spawn: [-55, -37, 3.4] },
    { id: 'tasks', label: 'Tracking station', x: 62, z: -54, r: 14, spawn: [50, -41, 2.2] },
    { id: 'fort', label: 'Observatory', x: 24, z: -24, r: 10, minY: 4, spawn: [9, -16, 2.06] },
    { id: 'skills', label: 'Cargo yard', x: 68, z: 44, r: 14, spawn: [55, 35, 0.9] },
    { id: 'awards', label: 'Crater arena', x: -56, z: 52, r: 14, spawn: [-43, 39, -0.6] },
    { id: 'launch', label: 'Launch pad', x: -31, z: -19, r: 12, spawn: [-20, -2, 3.9] },
    { id: 'contact', label: 'Antenna', x: 0, z: 74, r: 12, spawn: [0, 60, 0] },
  ],

  coast,
  prepare(c) { // craters keep clear of roads and buildings
    const R = rng(1969); craters = [];
    for (let i = 0; i < 3000 && craters.length < 64; i++) {
      const x = (R() - 0.5) * 200, z = (R() - 0.5) * 200, r = craters.length < 14 ? 5 + R() * 5 : 1.6 + R() * 2.6;
      if (coast(x, z) < r + 5 || c.roadDistance(x, z) < Math.min(11, r * 1.5 + 0.6) || c.clearing(x, z) < r * 1.5 || Math.hypot(x - MOUND.x, z - MOUND.z) < MOUND.r + r * 1.3) continue;
      if (craters.some((k) => Math.hypot(k.x - x, k.z - z) < (k.r + r) * 1.35)) continue;
      craters.push({ x, z, r, d: r > 4 ? 1.2 + r * 0.16 : 0.35 + r * 0.14 });
    }
  },
  height(x, z, c) {
    const e = coast(x, z), free = smooth(0.5, 8, c.roadDistance(x, z)) * smooth(0, 7, c.clearing(x, z)) * smooth(4, 14, e);
    let h = (fbm(x * 0.045 + 5, z * 0.045 + 60) - 0.4) * 4.6 * free;
    for (const k of craters) {
      const d = Math.hypot(x - k.x, z - k.z) / k.r; if (d > 1.6) continue;
      h += d < 1 ? -k.d * (1 - d * d) + k.d * 0.42 * smooth(0.55, 1, d) : k.d * 0.42 * (1 - smooth(1, 1.6, d));
    }
    h = Math.max(h, MOUND.h * (1 - smooth(MOUND.top, MOUND.r, Math.hypot(x - MOUND.x, z - MOUND.z))));
    return lerp(-16, h, smooth(-6, 3.5, e));
  },
  // R packed track, G unused, B deck plates, A distance to the road edge
  splat(x, z, edge, c, out) {
    const wob = (fbm(x * 0.35, z * 0.35) - 0.5) * 1.6;
    out[0] = 1 - smooth(-0.6, 0.6, edge + wob); out[1] = 0; out[2] = c.tile(x, z, 0); out[3] = Math.min(1, Math.max(0, (edge + 5) / 8));
  },

  presets: [
    { light: ['#ffe9d2', 1.22], shadow: ['#4c44b8', 0.6], bounce: ['#c98aff', 0.4], fog: ['#1a1440'], shallow: ['#3a5fb8'], deep: ['#141646'], night: 0.5 },
    { light: ['#ffb08a', 1.02], shadow: ['#5b3fa8', 0.6], bounce: ['#ff6a9a', 0.5], fog: ['#2a1650'], shallow: ['#3a5fb8'], deep: ['#141646'], night: 0.7 },
    { light: ['#8fa4ff', 0.6], shadow: ['#3d3aa0', 0.5], bounce: ['#5a7cff', 0.35], fog: ['#0d0c30'], shallow: ['#3a5fb8'], deep: ['#141646'], night: 1 },
  ],
  keys: [[0, 0], [0.42, 0], [0.54, 1], [0.64, 2], [0.86, 2], [0.95, 1], [1, 0]],
  start: 0.06,
};
