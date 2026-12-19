import * as THREE from 'three';
import { SIZE, SEG, WORLD } from '../world/layout.js';
import { heights, buildSplat, MAP, noise } from '../world/terrain.js';

const c = ([hex, k = 1]) => new THREE.Color(hex).multiplyScalar(k);
const PRESETS = WORLD.presets.map((p) => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, k === 'night' ? v : c(v)])));
const KEYS = WORLD.keys;

function tex(data, w, h, format, type) {
  const t = new THREE.DataTexture(data, w, h, format, type);
  t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

export const splat = buildSplat();
const half = new Uint16Array(heights.length);
for (let i = 0; i < half.length; i++) half[i] = THREE.DataUtils.toHalfFloat(heights[i]);

const NR = 128, nd = new Uint8Array(NR * NR * 4);
for (let j = 0; j < NR; j++) for (let i = 0; i < NR; i++) {
  // tileable value noise
  const f = (s, o) => { const u = i / NR, v = j / NR, n = (a, b) => noise(a * s + o, b * s + o); return (n(u, v) * (1 - u) + n(u - 1, v) * u) * (1 - v) + (n(u, v - 1) * (1 - u) + n(u - 1, v - 1) * u) * v; };
  const k = (j * NR + i) * 4, a = f(8, 200), b = f(19, 340);
  nd[k] = a * 255; nd[k + 1] = b * 255; nd[k + 2] = (a * 0.6 + b * 0.4) * 255; nd[k + 3] = 255;
}
const noiseTex = tex(nd, NR, NR, THREE.RGBAFormat, THREE.UnsignedByteType);
noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping;

const LM = 256;
const lampData = new Uint8Array(LM * LM * 4), tint = new THREE.Color();
/** Paint a pool of light on the ground. Cheap, so there can be hundreds. */
export function stampLamp(x, z, r = 7, k = 1, color = '#ffdb9e') {
  tint.set(color); const ch = [tint.r, tint.g, tint.b];
  const u = (x / SIZE + 0.5) * LM, v = (z / SIZE + 0.5) * LM, pr = (r / SIZE) * LM;
  for (let j = Math.floor(v - pr); j <= v + pr; j++) for (let i = Math.floor(u - pr); i <= u + pr; i++) {
    if (i < 0 || j < 0 || i >= LM || j >= LM) continue;
    const d = Math.max(0, 1 - Math.hypot(i + 0.5 - u, j + 0.5 - v) / pr);
    for (let c = 0; c < 3; c++) { const o = (j * LM + i) * 4 + c; lampData[o] = Math.min(255, lampData[o] + d * d * 255 * k * ch[c]); }
  }
  G.uLamps.value.needsUpdate = true;
}

export const G = {
  uTime: { value: 0 },
  uLight: { value: new THREE.Color() }, uShadow: { value: new THREE.Color() }, uBounce: { value: new THREE.Color() },
  uFog: { value: new THREE.Color() }, uShallow: { value: new THREE.Color() }, uDeep: { value: new THREE.Color() },
  uNight: { value: 0 },
  uFocus: { value: new THREE.Vector3() }, uFogRange: { value: new THREE.Vector2(44, 82) },
  uReveal: { value: 0 }, uRevealC: { value: new THREE.Vector2(0, 12) }, uRevealK: { value: 1 },
  uCar: { value: new THREE.Vector3() }, uCarDir: { value: new THREE.Vector2(0, 1) }, uHead: { value: 1 },
  uCarNdc: { value: new THREE.Vector3(0, 0, 10) }, uAspect: { value: 1 }, uRes: { value: new THREE.Vector2(1, 1) },
  uSplat: { value: tex(splat, MAP, MAP, THREE.RGBAFormat, THREE.UnsignedByteType) },
  uHeight: { value: tex(half, SEG + 1, SEG + 1, THREE.RedFormat, THREE.HalfFloatType) },
  uNoise: { value: noiseTex },
  uLamps: { value: tex(lampData, LM, LM, THREE.RGBAFormat, THREE.UnsignedByteType) },
};

export const day = {
  t: WORLD.start, length: 260, auto: true, night: 0,
  update(dt) {
    if (this.auto) this.t = (this.t + dt / this.length) % 1;
    let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1][0] <= this.t) i++;
    const [a, pa] = KEYS[i], [b, pb] = KEYS[i + 1];
    let k = (this.t - a) / (b - a); k = k * k * (3 - 2 * k);
    const A = PRESETS[pa], B = PRESETS[pb];
    G.uLight.value.lerpColors(A.light, B.light, k); G.uShadow.value.lerpColors(A.shadow, B.shadow, k);
    G.uBounce.value.lerpColors(A.bounce, B.bounce, k); G.uFog.value.lerpColors(A.fog, B.fog, k);
    G.uShallow.value.lerpColors(A.shallow, B.shallow, k); G.uDeep.value.lerpColors(A.deep, B.deep, k);
    this.night = G.uNight.value = A.night + (B.night - A.night) * k;
  },
};
day.update(0);
