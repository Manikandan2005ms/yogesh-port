// Salem Island. x = right, z = towards the camera, 1 unit is roughly 1 metre.
import { lerp, smooth, fbm } from '../math.js';

export const FORT = { x: 6, z: -62, r0: 25, r1: 8, h: 12, turns: 1.25, half: 2.8, plateau: 9.5 };
export const riverX = (z) => -29 + 5 * Math.sin(((z + 5) * Math.PI) / 27);

const CLEARINGS = [ // flat, vegetation-free discs. tile: paved.
  { x: 0, z: 8, r: 11.5, tile: 1 },
  { x: -63, z: -48, r: 17 },
  { x: -57, z: 40, r: 14 },
  { x: 56, z: -50, r: 14, tile: 1 },
  { x: 45, z: 56, r: 13, tile: 1 },
  { x: 12, z: 72, r: 9, tile: 1 },
  { x: -13, z: 56, r: 13, tile: 1 },
  { x: 18, z: -14, r: 6 },
  { x: -14, z: -4, r: 4.6, tile: 1 }, { x: 22, z: 20, r: 4.6, tile: 1 }, // portals
];

function coast(x, z) { // positive inland
  const e = Math.pow(Math.pow(Math.abs(x / 93), 2.6) + Math.pow(Math.abs(z / 90), 2.6), 1 / 2.6);
  return (1 - e) * 90 + (fbm(x * 0.045 + 40, z * 0.045 + 7) - 0.5) * 22;
}

function fortRamp(phi) { // phi along the spiral, 0 = south foot
  const t = phi / (FORT.turns * 2 * Math.PI);
  return { t, r: lerp(FORT.r0, FORT.r1, t), y: FORT.h * lerp(t, smooth(0, 1, t), 0.35) };
}
function fortHeight(x, z) {
  const dx = x - FORT.x, dz = z - FORT.z, r = Math.hypot(dx, dz);
  if (r > 36) return -9;
  const H = FORT.half;
  let phi = Math.atan2(dx, dz); if (phi < 0) phi += Math.PI * 2;
  const turns = [];
  for (let p = phi; p <= FORT.turns * 2 * Math.PI + 1e-6; p += Math.PI * 2) turns.push(fortRamp(p));
  const outer = turns[0], last = turns[turns.length - 1], foot = outer.r + H + 0.4 + outer.y * 0.62;
  if (r >= foot) return -(r - foot) * 0.4;
  if (r > outer.r + H) return outer.y * (1 - smooth(outer.r + H, foot, r));
  for (let i = 0; i < turns.length; i++) {
    const t = turns[i];
    if (r > t.r - H) return t.y;
    const next = turns[i + 1];
    if (next && r > next.r + H) return lerp(next.y, t.y, smooth(next.r + H, t.r - H, r));
  }
  const edge = Math.min(FORT.plateau, last.r - H - 1.2);
  if (r <= edge) return FORT.h;
  return lerp(FORT.h, last.y, smooth(edge, last.r - H, r));
}

export const island = {
  id: 'island', name: 'Salem Island', tagline: 'Paddy fields, a river and the Rock Fort', emoji: '🌴', about: 'This island is inspired by my home district. Each landmark tells part of my story.',
  water: -0.9, gravity: 16, clouds: true, grass: 62000,
  dust: ['#ffbe88', '#b9c65a'], // on the road, off the road
  race: { name: 'Island lap', sign: 'ISLAND LAP', at: [21.5, 36.5], fast: 25 },
  portals: [{ x: -14, z: -4, to: 'city' }, { x: 22, z: 20, to: 'moon' }],
  mini: { sea: [38, 122, 138], shallow: [60, 160, 160], sand: [247, 203, 132], land: [143, 178, 62], tile: '#f0a267', clear: '#a9c255', edge: '#c8642f', road: '#f2a160' },

  bridges: [{ x: -29, z: 22, len: 17, w: 6.4 }, { x: -29, z: -32, len: 17, w: 6.4 }],
  roads: [
    { // ring road, also the race circuit
      id: 'ring', w: 3.5, closed: true,
      pts: [[-12, 24], [-21, 22], [-37, 22], [-52, 15], [-61, -2], [-57, -20], [-46, -30], [-37, -32], [-21, -32], [-5, -29], [14, -29], [35, -31], [55, -25], [69, -9], [73, 11], [66, 29], [49, 36], [30, 35], [12, 38], [-1, 32]],
    },
    { id: 'south', w: 3, pts: [[0, 8], [-1, 20], [-1, 32]] },
    { id: 'north', w: 3, pts: [[0, 6], [-4, -8], [3, -20], [6, -29], [6, -38]] },
    { id: 'highway', w: 3.6, pts: [[4, 7], [18, 5], [36, 6], [55, 6], [73, 9]] },
    { id: 'farm', w: 2.6, pts: [[-57, -20], [-63, -30], [-62, -40]] },
    { id: 'verify', w: 2.6, pts: [[-52, 15], [-56, 26], [-56, 34]] },
    { id: 'tasks', w: 2.6, pts: [[55, -25], [56, -36], [56, -42]] },
    { id: 'skills', w: 2.8, pts: [[49, 36], [47, 46], [45, 52]] },
    { id: 'harbour', w: 3, pts: [[12, 38], [13, 52], [12, 66], [12, 74]] },
    { id: 'awards', w: 2.6, pts: [[13, 50], [2, 54], [-8, 55]] },
  ],
  clearings: CLEARINGS,
  paddies: [
    { x: -70, z: -44, w: 11, d: 9 }, { x: -56, z: -51, w: 11, d: 10 },
    { x: -70, z: -56, w: 11, d: 11 }, { x: -56, z: -63, w: 11, d: 9 },
  ],
  zones: [
    { id: 'home', label: 'Landing', x: 0, z: 10, r: 12, spawn: [0, 12, 0.6] },
    { id: 'career', label: 'Career highway', x: 50, z: 6, r: 27, spawn: [14, 5.5, 1.57] },
    { id: 'farm', label: 'Smart farm', x: -62, z: -46, r: 18, spawn: [-61, -31, 3.1] },
    { id: 'verify', label: 'Cert lab', x: -57, z: 38, r: 15, spawn: [-55, 24, 0] },
    { id: 'tasks', label: 'Task hub', x: 56, z: -46, r: 16, spawn: [56, -33, 3.14] },
    { id: 'fort', label: 'Rock Fort', x: 6, z: -62, r: 14, minY: 10, spawn: [6, -33, 3.14] },
    { id: 'skills', label: 'Skill yard', x: 45, z: 55, r: 14, spawn: [48, 43, 0.2] },
    { id: 'awards', label: 'Awards', x: -12, z: 56, r: 13, spawn: [3, 53.5, -1.5] },
    { id: 'contact', label: 'Harbour', x: 12, z: 74, r: 12, spawn: [12, 62, 0] },
  ],

  coast,
  height(x, z, c) {
    const e = coast(x, z); let h = lerp(-5, 0, smooth(-17, 4, e));
    const free = smooth(0.5, 7, c.roadDistance(x, z)) * smooth(0, 6, c.clearing(x, z)) * smooth(3, 14, e);
    h += (fbm(x * 0.05, z * 0.05) - 0.36) * 3.2 * free;
    h = lerp(-3.2, h, smooth(2.6, 7, Math.abs(x - riverX(z))));
    if (c.inPaddy(x, z)) h -= 0.14;
    return Math.max(h, fortHeight(x, z));
  },
  // R road, G grass density, B paving, A paddy
  splat(x, z, edge, c, out) {
    const wob = (fbm(x * 0.35, z * 0.35) - 0.5) * 2.4;
    let grass = smooth(0.2, 1.6, edge + wob) * smooth(-2.5, 0.5, c.clearing(x, z) + wob) * smooth(3.5, 7, coast(x, z)) * smooth(25.5, 28, Math.hypot(x - FORT.x, z - FORT.z) + wob);
    grass *= smooth(5.4, 7.4, Math.abs(x - riverX(z)) + wob * 0.5);
    grass *= lerp(0.35, 1, smooth(0.3, 0.5, fbm(x * 0.09 + 3, z * 0.09 + 11)));
    const pad = c.inPaddy(x, z) ? 1 : 0;
    out[0] = 1 - smooth(-0.6, 0.7, edge + wob); out[1] = pad ? 0 : grass; out[2] = c.tile(x, z, wob); out[3] = pad;
  },

  // Light, shadow tint, fog, water. The whole world is graded from these: [hex, strength].
  presets: [
    { light: ['#fff0c8', 1.12], shadow: ['#8a6fd0', 0.82], bounce: ['#ffb066', 0.5], fog: ['#57bfb4'], shallow: ['#4fd6c0'], deep: ['#14788c'], night: 0 },
    { light: ['#ffc596', 1.08], shadow: ['#7a4bb8', 0.78], bounce: ['#ff7a4a', 0.55], fog: ['#e0805f'], shallow: ['#e59a7a'], deep: ['#54418f'], night: 0.35 },
    { light: ['#8d9cf2', 0.5], shadow: ['#3c3f9c', 0.46], bounce: ['#4a50c8', 0.3], fog: ['#171c4a'], shallow: ['#2f5fa8'], deep: ['#10173f'], night: 1 },
    { light: ['#ffd2b8', 1.06], shadow: ['#8168c8', 0.8], bounce: ['#ff9d88', 0.45], fog: ['#c9a9bb'], shallow: ['#8ad0cc'], deep: ['#3d7aa0'], night: 0.12 },
  ],
  keys: [[0, 0], [0.4, 0], [0.52, 1], [0.62, 2], [0.84, 2], [0.93, 3], [1, 0]], // time at which each preset is fully on
  start: 0.08,
};
