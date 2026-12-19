import { SIZE, SEG, ROADS, CLEARINGS, PADDIES, WORLD } from './layout.js';
import { clamp, lerp, smooth, sampleRoad } from './math.js';
export * from './math.js';

export const MAP = 512; // splat resolution
const toMap = (v) => ((v + SIZE / 2) / SIZE) * MAP;

// Signed distance to the nearest road edge (negative on the road), by stamping.
const roadEdge = new Float32Array(MAP * MAP).fill(99);
for (const road of ROADS) {
  for (const [x, z] of sampleRoad(road, 0.6)) {
    const R = 12, cx = toMap(x), cz = toMap(z), pr = (R / SIZE) * MAP;
    for (let j = Math.max(0, Math.floor(cz - pr)); j <= Math.min(MAP - 1, cz + pr); j++)
      for (let i = Math.max(0, Math.floor(cx - pr)); i <= Math.min(MAP - 1, cx + pr); i++) {
        const d = (Math.hypot(i + 0.5 - cx, j + 0.5 - cz) / MAP) * SIZE - road.w, k = j * MAP + i;
        if (d < roadEdge[k]) roadEdge[k] = d;
      }
  }
}
export function roadDistance(x, z) {
  const u = clamp(toMap(x) - 0.5, 0, MAP - 1.001), v = clamp(toMap(z) - 0.5, 0, MAP - 1.001);
  const i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, k = j * MAP + i;
  return lerp(lerp(roadEdge[k], roadEdge[k + 1], f), lerp(roadEdge[k + MAP], roadEdge[k + MAP + 1], f), g);
}

export const coast = WORLD.coast; // positive inland

export function clearing(x, z) {
  let m = 99;
  for (const c of CLEARINGS) m = Math.min(m, Math.hypot(x - c.x, z - c.z) - c.r);
  return m;
}
export const inPaddy = (x, z, pad = 0) => PADDIES.some((p) => Math.abs(x - p.x) < p.w / 2 + pad && Math.abs(z - p.z) < p.d / 2 + pad);
function tile(x, z, wob) {
  let t = 0;
  for (const c of CLEARINGS) if (c.tile) t = Math.max(t, 1 - smooth(-1.2, 0.2, Math.hypot(x - c.x, z - c.z) - c.r + wob * 0.7));
  return t;
}

const ctx = { roadDistance, clearing, inPaddy, tile };
WORLD.prepare?.(ctx);

const N = SEG + 1;
export const heights = new Float32Array(N * N); // row = z, column = x
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) heights[j * N + i] = WORLD.height((i / SEG - 0.5) * SIZE, (j / SEG - 0.5) * SIZE, ctx);

// Matches the triangulated mesh closely enough to seat props on it.
export function height(x, z) {
  const u = clamp((x / SIZE + 0.5) * SEG, 0, SEG - 0.001), v = clamp((z / SIZE + 0.5) * SEG, 0, SEG - 0.001);
  const i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, k = j * N + i;
  return lerp(lerp(heights[k], heights[k + 1], f), lerp(heights[k + N], heights[k + N + 1], f), g);
}

/** Four channels describing the ground. What each one means is up to the map. */
export function buildSplat() {
  const data = new Uint8Array(MAP * MAP * 4), out = [0, 0, 0, 0];
  for (let j = 0; j < MAP; j++) for (let i = 0; i < MAP; i++) {
    const k = j * MAP + i;
    WORLD.splat(((i + 0.5) / MAP - 0.5) * SIZE, ((j + 0.5) / MAP - 0.5) * SIZE, roadEdge[k], ctx, out);
    for (let c = 0; c < 4; c++) data[k * 4 + c] = Math.round(out[c] * 255);
  }
  return data;
}
