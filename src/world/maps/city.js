// Chennai Nights: a neon street grid by the sea. Streets run every 31 units, the ring road is the race circuit.
import { lerp, smooth, fbm } from '../math.js';

export const GRID = 31;
const W = 4, S = [-31, 0, 31];
const parks = [{ x: 17, z: 17, w: 19, d: 19 }, { x: -46.5, z: 15.5, w: 20, d: 20 }];

function coast(x, z) { // positive inland
  const e = Math.pow(Math.pow(Math.abs(x / 94), 6) + Math.pow(Math.abs(z / 94), 6), 1 / 6);
  return (1 - e) * 90 + (fbm(x * 0.06 + 11, z * 0.06 + 3) - 0.5) * 7;
}

export const city = {
  id: 'city', name: 'Chennai Nights', tagline: 'Neon streets, a metro and Marina beach', emoji: '🌃', about: 'This is the same portfolio as a city at night: each building is a part of my resume.',
  water: -0.9, gravity: 16, clouds: false, grass: 34000, solidSee: true,
  dust: ['#8f86c8', '#c9b48a'],
  race: { name: 'Ring road lap', sign: 'CITY LAP', at: [22, 62], fast: 27 },
  portals: [{ x: -20, z: -13, to: 'island' }, { x: -12.5, z: -20.5, to: 'moon' }],
  mini: { sea: [23, 30, 84], shallow: [44, 74, 142], sand: [196, 150, 130], land: [74, 62, 112], tile: '#8d6a9c', clear: '#5a4a86', edge: '#ff4fa8', road: '#241d3d' },
  parks, blocks: [],

  bridges: [], paddies: [],
  roads: [
    { id: 'ring', w: W, closed: true, pts: [[-46, 62], [-16, 62], [16, 62], [46, 62], [58, 58], [62, 46], [62, 16], [62, -16], [62, -46], [58, -58], [46, -62], [16, -62], [-16, -62], [-46, -62], [-58, -58], [-62, -46], [-62, -16], [-62, 16], [-62, 46], [-58, 58]] },
    ...S.map((x) => ({ id: `v${x}`, w: W, pts: [[x, -62], [x, 62]] })),
    ...S.map((z) => ({ id: `h${z}`, w: W, pts: [[-62, z], [62, z]] })),
    { id: 'marina', w: W, pts: [[0, 62], [0, 74]] },
  ],
  clearings: [
    { x: 0, z: 7, r: 14.5, tile: 1 }, { x: -16, z: -16, r: 10.5, tile: 1 }, { x: 46.5, z: 46.5, r: 14.5, tile: 1 }, { x: -46.5, z: 46.5, r: 14.5, tile: 1 }, { x: 0, z: 76, r: 8.5, tile: 1 },
  ],
  zones: [
    { id: 'home', label: 'Central circle', x: 0, z: 9, r: 13, spawn: [0, 12, 0.6] },
    { id: 'career', label: 'Career towers', x: 40, z: -4, r: 21, spawn: [17, 1.8, 1.57] },
    { id: 'farm', label: 'Farm', x: -15.5, z: -46.5, r: 13, spawn: [-2, -45, -1.57] },
    { id: 'verify', label: 'Cert lab', x: -46.5, z: -46.5, r: 13, spawn: [-33, -45, -1.57] },
    { id: 'tasks', label: 'Task hub', x: -46.5, z: -15.5, r: 13, spawn: [-38.6, -11.6, -1.9] },
    { id: 'fort', label: 'Campus', x: 15.5, z: -46.5, r: 13, spawn: [11, -37.6, 2.6] },
    { id: 'skills', label: 'Skill yard', x: 46.5, z: 46.5, r: 14, spawn: [44, 33.5, 0.1] },
    { id: 'awards', label: 'Stadium', x: -46.5, z: 46.5, r: 14, spawn: [-33.5, 48, -1.57] },
    { id: 'contact', label: 'Marina beach', x: 0, z: 80, r: 14, spawn: [0, 66, 0] },
  ],

  coast,
  height(x, z) { return lerp(-5, 0, smooth(-13, 1.5, coast(x, z))); },
  // R distance to the road edge, G grass density, B paving, A sand
  splat(x, z, edge, c, out) {
    const wob = (fbm(x * 0.35, z * 0.35) - 0.5) * 2, e = coast(x, z), m = Math.max(Math.abs(x), Math.abs(z));
    let g = 0; for (const p of parks) g = Math.max(g, smooth(0, 1.4, Math.min(p.w / 2 - Math.abs(x - p.x), p.d / 2 - Math.abs(z - p.z)) + wob * 0.2));
    const sand = Math.max(smooth(68.5, 70, z + wob) * smooth(52, 46, Math.abs(x) + wob), smooth(6, 3.5, e + wob));
    g = Math.max(g, smooth(68, 69.4, m + wob * 0.4) * 0.9) * (1 - sand) * smooth(0.6, 1.4, edge) * smooth(-0.4, 1, c.clearing(x, z));
    out[0] = Math.min(1, Math.max(0, (edge + 5) / 8)); out[1] = g * lerp(0.5, 1, smooth(0.3, 0.5, fbm(x * 0.09 + 3, z * 0.09 + 11))); out[2] = c.tile(x, z, wob * 0.15); out[3] = sand;
  },

  presets: [
    { light: ['#a4a8ff', 0.74], shadow: ['#4b3fae', 0.62], bounce: ['#ff5fb0', 0.42], fog: ['#1c1850'], shallow: ['#3a5fb8'], deep: ['#141646'], night: 1 },
    { light: ['#ffb38a', 1.0], shadow: ['#6f46b4', 0.74], bounce: ['#ff6a8a', 0.55], fog: ['#a24f86'], shallow: ['#d98a8f'], deep: ['#4a3a8c'], night: 0.6 },
    { light: ['#ffd9b4', 1.06], shadow: ['#7c66c8', 0.8], bounce: ['#ff9d88', 0.45], fog: ['#b795c4'], shallow: ['#8ab8d8'], deep: ['#3d62a0'], night: 0.15 },
  ],
  keys: [[0, 0], [0.5, 0], [0.62, 1], [0.7, 2], [0.8, 2], [0.9, 1], [1, 0]],
  start: 0.96,
};
