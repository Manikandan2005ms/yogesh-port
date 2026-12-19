import * as THREE from 'three';
import { G } from './env.js';
import { SIZE, SEG, FORT, WATER, WORLD } from '../world/layout.js';

const HEAD = /* glsl */ `
uniform float uTime, uNight, uReveal, uRevealK, uAspect, uHead;
uniform vec3 uLight, uShadow, uBounce, uFog, uFocus, uCar, uShallow, uDeep, uCarNdc;
uniform vec2 uFogRange, uRevealC, uCarDir, uRes;
uniform sampler2D uSplat, uHeight, uNoise, uLamps;
varying vec3 vWPos;
vec2 mapUv(vec2 p){ return p / ${SIZE.toFixed(1)} + 0.5; }
float groundAt(vec2 p){ return texture2D(uHeight, (mapUv(p) * ${SEG.toFixed(1)} + 0.5) / ${(SEG + 1).toFixed(1)}).r; }
vec3 grassColor(vec2 p){
  float n = texture2D(uNoise, p * 0.011).b, m = texture2D(uNoise, p * 0.037 + 0.3).r;
  vec3 c = mix(vec3(0.19, 0.40, 0.035), vec3(0.44, 0.50, 0.03), smoothstep(0.38, 0.62, n));
  return mix(c, vec3(0.10, 0.31, 0.06), smoothstep(0.52, 0.75, m) * 0.7);
}
`;

const LIGHTING = /* glsl */ `
  float tShadow = getShadowMask();
  float tNdl = dot(normal, directionalLights[0].direction);
  float tLit = smoothstep(T_WRAP, 0.72, tNdl) * tShadow;
  #ifdef CLOUDS
  tLit *= 1.0 - 0.5 * (1.0 - uNight) * smoothstep(0.50, 0.66, texture2D(uNoise, vWPos.xz * 0.0042 + uTime * vec2(0.0042, 0.0016)).b);
  #endif
  vec3 tN = inverseTransformDirection(normal, viewMatrix);
  vec3 tAlb = diffuseColor.rgb;
  vec3 tCol = tAlb * mix(uShadow, uLight, tLit);
  float tAbove = max(0.0, vWPos.y - groundAt(vWPos.xz));
  tCol += tAlb * uBounce * max(0.0, 0.35 - tN.y * 0.65) * exp(-tAbove * 0.7) * (1.0 - tLit * 0.6);
  vec2 tTo = vWPos.xz - uCar.xz;
  float tF = dot(tTo, uCarDir), tS = abs(dot(tTo, vec2(uCarDir.y, -uCarDir.x)));
  float tBeam = smoothstep(1.2, 3.0, tF) * smoothstep(17.0, 4.0, tF) * smoothstep(tF * 0.42 + 1.0, tF * 0.16 + 0.3, tS) * exp(-abs(vWPos.y - uCar.y) * 0.35);
  vec3 tLamp = texture2D(uLamps, mapUv(vWPos.xz)).rgb * exp(-tAbove * 0.16);
  tCol += tAlb * uNight * (tLamp * ${WORLD.id === 'city' ? '0.66' : '1.05'} + vec3(1.0, 0.9, 0.66) * tBeam * uHead * 1.1);
  tCol += tEmit;
  float tFog = smoothstep(uFogRange.x, uFogRange.y, length(vWPos.xz - uFocus.xz));
  tCol = mix(tCol, uFog, tFog);
  #ifdef REVEAL
  float tRd = length(vWPos.xz - uRevealC);
  if (tRd > uReveal) discard;
  tCol += vec3(1.5, 0.72, 0.18) * uRevealK * (smoothstep(0.16, 0.0, uReveal - tRd) * 1.5 + smoothstep(1.2, 0.0, uReveal - tRd) * 0.12);
  #endif
  vec3 outgoingLight = tCol;
`;

// Dissolve leaves that sit between the camera and the car.
const SEE = /* glsl */ `
  { vec2 q = gl_FragCoord.xy / uRes * 2.0 - 1.0; q = (q - uCarNdc.xy) * vec2(uAspect, 1.0);
    float a = smoothstep(0.30, 0.16, length(q)) * step(vViewPosition.z, uCarNdc.z - 1.2)EXTRA;
    float d = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
    if (a * 0.86 > d) discard; }
`;

// While the world opens, everything springs up out of the ground as the edge passes it.
const GROW = /* glsl */ `
  #if defined(REVEAL) && defined(GROW)
  { float gD = length(tW.xz - uRevealC), gK = clamp((uReveal - gD) / 15.0, 0.0, 1.0) - 1.0;
    float gE = 1.0 + 2.9 * gK * gK * gK + 1.9 * gK * gK; gE = mix(1.0, gE, smoothstep(5.0, 8.0, gD));
    float gY = groundAt(tW.xz); tW.y = gY + (tW.y - gY) * gE; gl_Position = projectionMatrix * viewMatrix * tW; }
  #endif
`;

const all = new Set();
/** The reveal uses discard, which costs early-Z, so it is compiled out once the intro is over. */
export function setReveal(on) { for (const m of all) { if (on) m.defines.REVEAL = ''; else delete m.defines.REVEAL; m.needsUpdate = true; } }
/** Stylised material: violet-tinted shadows, ground bounce, lamps, headlights, fog and the intro reveal. */
export function toon(params = {}, o = {}) {
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, ...params });
  const key = JSON.stringify([o.name || '', o.glow, o.soft, o.seeThrough]);
  mat.defines = { ...mat.defines }; if (WORLD.clouds) mat.defines.CLOUDS = ''; if (o.grow !== false) mat.defines.GROW = ''; all.add(mat);
  mat.customProgramCacheKey = () => key;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, G, o.uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${HEAD}\n${o.glow ? 'attribute float aGlow; varying float vGlow;' : ''}\n${o.vHead || ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${o.glow ? 'vGlow = aGlow;' : ''}\n${o.vBegin || ''}`)
      .replace('#include <project_vertex>', `${o.vLocal || ''}\n#include <project_vertex>\nvec4 tW = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\ntW = instanceMatrix * tW;\n#endif\ntW = modelMatrix * tW;\n${GROW}\nvWPos = tW.xyz;`);
    if (o.vNormal) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', o.vNormal);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${HEAD}\nvec3 gEmit = vec3(0.0);\n#define T_WRAP ${o.soft ? '-0.45' : '-0.02'}\n${o.glow ? 'varying float vGlow;' : ''}\n${o.fHead || ''}`)
      .replace('#include <shadowmap_pars_fragment>', '#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>')
      .replace('#include <alphatest_fragment>', `${o.fColor || ''}\n#include <alphatest_fragment>\n${o.seeThrough ? SEE.replace('EXTRA', o.seeThrough === 'solid' ? ' * step(uCar.y + 0.9, vWPos.y)' : '') : ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nvec3 tEmit = totalEmissiveRadiance + gEmit;\n${o.glow ? `tEmit += diffuseColor.rgb * vGlow * (0.15 + uNight * ${WORLD.id === 'island' ? '2.0' : '1.05'});` : ''}\n${o.soft ? 'normal = normalize(vNormal);' : ''}\n${o.fNormal || ''}`)
      .replace(/vec3 outgoingLight = [^;]+;/, LIGHTING + (o.fEnd || ''))
      .replace('#include <lights_lambert_fragment>', '').replace('#include <lights_fragment_begin>', '').replace('#include <lights_fragment_maps>', '').replace('#include <lights_fragment_end>', '').replace('#include <aomap_fragment>', '');
  };
  return mat;
}


const WIND = /* glsl */ `
  { vec3 wp = vec3(0.0);
    #ifdef USE_INSTANCING
    wp = (instanceMatrix * vec4(transformed, 1.0)).xyz;
    #endif
    float w = texture2D(uNoise, wp.xz * 0.018 + uTime * 0.035).r - 0.5, w2 = texture2D(uNoise, wp.xz * 0.12 + wp.y * 0.1 - uTime * 0.11).g - 0.5;
    transformed += vec3(w * 0.5 + w2 * 0.22, w2 * 0.14, w * 0.3 - w2 * 0.2) * WINDK; }
`;

export const props = toon({ vertexColors: true }, { name: 'props', glow: true });
/** Buildings and other fixed things. In the city they dissolve when they hide the car. */
export const statics = WORLD.solidSee ? toon({ vertexColors: true }, { name: 'statics', glow: true, seeThrough: 'solid' }) : props;
export const propsDouble = toon({ vertexColors: true, side: THREE.DoubleSide }, { name: 'propsD', glow: true });

export const leaves = (map, k = '1.0', name = 'leaves', extra = {}) => toon(
  { map, alphaTest: 0.5, side: THREE.DoubleSide, ...extra },
  { name, soft: true, seeThrough: true, vLocal: WIND.replace('WINDK', k) },
);

export const labelMat = (map, extra = {}) => toon({ map, ...extra }, { name: 'sign', soft: true });

const GROUND = {
  island: /* glsl */ `
    vec2 P = vWPos.xz;
    vec4 sp = texture2D(uSplat, mapUv(P));
    float n1 = texture2D(uNoise, P * 0.03).b, n2 = texture2D(uNoise, P * 0.21).g, n3 = texture2D(uNoise, P * 0.9).r;
    vec3 soil = mix(vec3(0.86, 0.36, 0.12), vec3(0.93, 0.50, 0.20), smoothstep(0.35, 0.65, n1));
    vec3 c = mix(soil, grassColor(P) * 0.86, smoothstep(0.08, 0.55, sp.g + (n2 - 0.5) * 0.25));
    // sandy shore, then sea bed
    float sand = smoothstep(-0.12, -0.55, vWPos.y + (n2 - 0.5) * 0.35);
    c = mix(c, vec3(0.96, 0.70, 0.38), sand);
    // roads: beaten laterite with two lighter wheel bands of wear
    vec3 road = mix(vec3(0.91, 0.44, 0.18), vec3(0.97, 0.53, 0.24), smoothstep(0.25, 0.75, n1 * 0.7 + n2 * 0.3));
    c = mix(c, road, sp.r * (1.0 - sand));
    // brick paving in plazas
    { vec2 b = mat2(0.8, -0.6, 0.6, 0.8) * P * vec2(0.62, 1.1); float row = floor(b.y); b.x += mod(row, 2.0) * 0.5;
      vec2 id = vec2(floor(b.x), row), f = fract(b); vec2 e = min(f, 1.0 - f) / vec2(0.62, 1.1);
      float h = fract(sin(dot(id, vec2(12.98, 78.23))) * 43758.5);
      float gap = smoothstep(0.02, 0.075, min(e.x, e.y));
      float worn = smoothstep(0.30, 0.55, texture2D(uNoise, P * 0.055 + 0.4).b + 0.12);
      vec3 brick = mix(vec3(0.91, 0.47, 0.21), vec3(0.99, 0.60, 0.31), h * 0.6 + n2 * 0.4);
      brick = mix(brick * vec3(0.80, 0.62, 0.62), brick, mix(1.0, gap, worn));
      c = mix(c, brick, sp.b); }
    // paddies: shallow wet mud reflecting the sky
    if (sp.a > 0.5) { float g2 = smoothstep(0.55, 0.64, texture2D(uNoise, vec2(P.x * 0.02, P.y * 0.16) + uTime * vec2(0.004, 0.01)).b); c = mix(vec3(0.16, 0.36, 0.30), vec3(0.42, 0.72, 0.62), g2 * 0.7 + 0.1); }
    c = mix(c, vec3(0.45, 0.24, 0.10), smoothstep(0.02, 0.2, sp.a) * step(sp.a, 0.6));
    // granite monolith
    { float fr = length(P - vec2(${FORT.x.toFixed(1)}, ${FORT.z.toFixed(1)}));
      float inF = smoothstep(29.5, 26.5, fr + (n2 - 0.5) * 2.0) * step(-0.4, vWPos.y);
      vec3 fn = inverseTransformDirection(normalize(vNormal), viewMatrix); float steep = 1.0 - smoothstep(0.84, 0.96, fn.y + (n2 - 0.5) * 0.06);
      float strata = smoothstep(0.35, 0.7, texture2D(uNoise, vec2(atan(P.y - ${FORT.z.toFixed(1)}, P.x - ${FORT.x.toFixed(1)}) * 0.35, vWPos.y * 0.14)).g);
      vec3 rock = mix(vec3(0.56, 0.38, 0.40), vec3(0.80, 0.58, 0.52), strata);
      vec3 path = mix(vec3(0.93, 0.56, 0.32), vec3(0.98, 0.66, 0.42), n2);
      c = mix(c, mix(path, rock, steep), inF); }
    c *= 0.94 + n3 * 0.12;
    c = mix(c, uDeep * 0.8, smoothstep(${(WATER - 0.3).toFixed(2)}, ${(WATER - 2.4).toFixed(2)}, vWPos.y) * 0.85);
    diffuseColor.rgb = c;
  `,
  city: /* glsl */ `
    vec2 P = vWPos.xz;
    vec4 sp = texture2D(uSplat, mapUv(P));
    float n1 = texture2D(uNoise, P * 0.03).b, n2 = texture2D(uNoise, P * 0.21).g, n3 = texture2D(uNoise, P * 0.9).r;
    float edge = sp.r * 8.0 - 5.0, road = smoothstep(0.07, -0.07, edge);
    vec2 sl = P / 1.55, si = floor(sl), sf = fract(sl); vec2 se = min(sf, 1.0 - sf);
    float sh = fract(sin(dot(si, vec2(12.98, 78.23))) * 43758.5);
    vec3 c = mix(vec3(0.46, 0.34, 0.46), vec3(0.60, 0.45, 0.52), sh * 0.5 + n1 * 0.5) * mix(0.78, 1.0, smoothstep(0.015, 0.05, min(se.x, se.y)));
    c = mix(c, grassColor(P) * 0.86, smoothstep(0.08, 0.55, sp.g + (n2 - 0.5) * 0.25));
    c = mix(c, mix(vec3(0.86, 0.60, 0.42), vec3(0.96, 0.74, 0.52), n2), sp.a);
    // raised kerb, then asphalt with markings worked out from the street grid
    c = mix(c, vec3(0.82, 0.74, 0.80), smoothstep(0.42, 0.34, edge) * (1.0 - sp.b));
    vec2 g = abs(P - 31.0 * clamp(floor(P / 31.0 + 0.5), -2.0, 2.0));
    float vert = step(g.x, g.y), across = min(g.x, g.y), other = max(g.x, g.y), along = mix(P.x, P.y, vert), corner = step(100.0, abs(P.x) + abs(P.y)) * step(44.0, min(abs(P.x), abs(P.y)));
    vec3 tar = mix(vec3(0.115, 0.10, 0.17), vec3(0.16, 0.135, 0.215), n2 * 0.7 + n3 * 0.3);
    float puddle = smoothstep(0.56, 0.62, texture2D(uNoise, P * 0.045 + 0.2).b); tar = mix(tar, uFog * 0.9 + vec3(0.05, 0.05, 0.10), puddle * 0.45);
    float paint = smoothstep(0.11, 0.07, across) * step(8.4, other) * step(fract(along * 0.2), 0.56);
    paint = max(paint, smoothstep(0.07, 0.03, abs(edge + 0.45)) * step(8.0, other));
    paint = max(paint, step(5.2, other) * step(other, 7.5) * step(across, 3.4) * step(fract((vert > 0.5 ? P.x : P.y) / 1.12 + 0.28), 0.52)) * (1.0 - corner) * smoothstep(0.2, 0.42, n3 + 0.12);
    tar = mix(tar, vec3(0.93, 0.86, 0.80), paint * 0.86);
    c = mix(c, tar, road);
    { vec2 b = mat2(0.7071, -0.7071, 0.7071, 0.7071) * P * 0.5, id = floor(b), f = fract(b); vec2 e = min(f, 1.0 - f);
      float h = fract(sin(dot(id, vec2(41.9, 17.2))) * 43758.5); vec3 t = mod(id.x + id.y, 2.0) < 0.5 ? vec3(0.66, 0.36, 0.50) : vec3(0.78, 0.50, 0.48);
      c = mix(c, t * (0.86 + h * 0.2) * mix(0.7, 1.0, smoothstep(0.015, 0.05, min(e.x, e.y))), sp.b); }
    // neon strip along every kerb
    { float ln = smoothstep(0.15, 0.07, abs(edge - 0.2)) * (1.0 - sp.b), halo = smoothstep(1.7, 0.1, abs(edge - 0.2)) * (1.0 - sp.b);
      vec3 nc = mix(vec3(1.0, 0.16, 0.55), vec3(0.10, 0.75, 1.0), smoothstep(0.46, 0.54, texture2D(uNoise, P * 0.0085 + 0.1).b));
      gEmit += nc * (ln * (0.2 + uNight * 1.0) + halo * halo * uNight * 0.08); }
    c *= 0.94 + n3 * 0.12;
    c = mix(c, uDeep * 0.8, smoothstep(${(WATER - 0.3).toFixed(2)}, ${(WATER - 2.4).toFixed(2)}, vWPos.y) * 0.85);
    diffuseColor.rgb = c;
  `,
  moon: /* glsl */ `
    if (vWPos.y < -14.5) discard;
    vec2 P = vWPos.xz;
    vec4 sp = texture2D(uSplat, mapUv(P));
    float n1 = texture2D(uNoise, P * 0.022).b, n2 = texture2D(uNoise, P * 0.21).g, n3 = texture2D(uNoise, P * 0.9).r, edge = sp.a * 8.0 - 5.0;
    vec3 fn = inverseTransformDirection(normalize(vNormal), viewMatrix); float steep = 1.0 - smoothstep(0.80, 0.985, fn.y);
    vec3 c = mix(vec3(0.34, 0.28, 0.50), vec3(0.56, 0.45, 0.64), smoothstep(0.3, 0.7, n1 * 0.75 + n2 * 0.25));
    c = mix(c, vec3(0.80, 0.64, 0.74), smoothstep(0.1, 0.9, vWPos.y) * 0.55); c = mix(c, vec3(0.16, 0.12, 0.32), smoothstep(-0.15, -1.9, vWPos.y) * 0.75);
    c = mix(c, vec3(0.24, 0.18, 0.40), steep * 0.5);
    c = mix(c, vec3(0.78, 0.66, 0.78), smoothstep(0.62, 0.72, n2) * 0.2);
    c *= 1.0 - 0.22 * smoothstep(0.66, 0.74, texture2D(uNoise, P * 0.42 + 0.7).g);
    // packed track between two light strips
    c = mix(c, mix(vec3(0.22, 0.17, 0.36), vec3(0.30, 0.23, 0.44), n2), sp.r * 0.85);
    { vec2 b = P * 0.42, id = floor(b), f = fract(b), e = min(f, 1.0 - f); float h = fract(sin(dot(id, vec2(12.98, 78.23))) * 43758.5);
      vec3 plate = mix(vec3(0.42, 0.40, 0.60), vec3(0.58, 0.55, 0.74), h); plate = mix(plate, vec3(0.95, 0.60, 0.22), step(0.94, h) * 0.8);
      plate *= mix(0.62, 1.0, smoothstep(0.02, 0.05, min(e.x, e.y))); float bolt = smoothstep(0.045, 0.03, length(e - 0.12)); plate = mix(plate, vec3(0.30, 0.27, 0.42), bolt);
      c = mix(c, plate * (0.9 + n2 * 0.2), sp.b);
      gEmit += vec3(0.25, 0.8, 1.0) * smoothstep(0.0, 0.5, sp.b) * smoothstep(1.0, 0.5, sp.b) * (0.15 + uNight * 0.5); }
    { float ln = smoothstep(0.13, 0.05, abs(edge - 0.15)) * (1.0 - step(0.02, sp.b)) * step(0.35, fract((P.x + P.y * 1.31) * 0.35));
      gEmit += vec3(1.0, 0.48, 0.12) * ln * (0.8 + uNight * 1.0); }
    // cliffs around the rim, with glowing seams
    { float deep = smoothstep(-0.6, -3.0, vWPos.y), st = texture2D(uNoise, vec2(atan(P.y, P.x) * 1.9, vWPos.y * 0.09)).g;
      vec3 rock = mix(vec3(0.28, 0.20, 0.40), vec3(0.48, 0.34, 0.52), smoothstep(0.35, 0.65, st)); c = mix(c, rock, deep);
      gEmit += vec3(0.55, 0.25, 1.0) * deep * smoothstep(0.03, 0.0, abs(st - 0.5)) * (0.5 + uNight * 0.5); }
    c *= 0.94 + n3 * 0.12;
    diffuseColor.rgb = c;
  `,
};
export const ground = toon({}, { name: 'ground', grow: false, fColor: GROUND[WORLD.id] });

export const water = toon({ transparent: true, depthWrite: false }, {
  name: 'water', grow: false,
  fColor: /* glsl */ `
    vec2 P = vWPos.xz;
    vec2 M = abs(mapUv(P) - 0.5);
    float depth = max(M.x, M.y) > 0.498 ? 4.0 : ${WATER.toFixed(2)} - groundAt(P);
    float w1 = texture2D(uNoise, P * 0.035 + uTime * vec2(0.008, 0.005)).b;
    float w2 = texture2D(uNoise, P * vec2(0.05, 0.13) - uTime * vec2(0.012, 0.004)).g;
    vec3 c = mix(uShallow, uDeep, smoothstep(0.0, 2.1, depth + (w1 - 0.5) * 1.2));
    float ring = fract(depth * 1.35 + uTime * 0.16 + (w1 - 0.5) * 1.3);
    float brk = smoothstep(0.42, 0.52, texture2D(uNoise, P * 0.07 + 0.5).g);
    float foam = smoothstep(0.90, 0.94, ring) * smoothstep(1.0, 0.975, ring) * smoothstep(1.9, 0.3, depth) * brk;
    foam = max(foam, smoothstep(0.13, 0.07, depth + (w2 - 0.5) * 0.12));
    float glint = smoothstep(0.735, 0.75, w2) * smoothstep(0.5, 0.6, w1) * smoothstep(0.8, 2.0, depth);
    c = mix(c, vec3(1.0, 0.98, 0.9), clamp(foam + glint * 0.6, 0.0, 1.0));
    diffuseColor = vec4(c, clamp(mix(0.5, 0.95, smoothstep(0.0, 1.5, depth)) + foam, 0.0, 1.0) * step(0.0, depth));
  `,
  fEnd: 'diffuseColor.a = mix(diffuseColor.a, 1.0, tFog);',
});

export const GRASS_AREA = 78;
export const grass = toon({ side: THREE.DoubleSide }, {
  name: 'grass', grow: false,
  vHead: `attribute vec3 aSeed; attribute vec2 aBlade; varying float vTip; varying float vRnd;`,
  vNormal: 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);',
  vBegin: /* glsl */ `
    float A = ${GRASS_AREA.toFixed(1)};
    vec2 g = mod(aSeed.xy * A - uFocus.xz + A * 0.5, A) - A * 0.5 + uFocus.xz;
    float dens = texture2D(uSplat, mapUv(g)).g;
    float k = smoothstep(aSeed.z * 0.75, aSeed.z * 0.75 + 0.22, dens) * smoothstep(A * 0.5, A * 0.5 - 7.0, length(g - uFocus.xz));
    float tall = texture2D(uNoise, g * 0.04).r;
    float hgt = (0.34 + tall * 0.55 + fract(aSeed.z * 7.0) * 0.3) * k;
    vec2 right = normalize(vec2(viewMatrix[0][0], viewMatrix[2][0]));
    vec2 wnd = vec2(texture2D(uNoise, g * 0.018 + uTime * 0.035).r - 0.5, texture2D(uNoise, g * 0.06 + uTime * 0.07).g - 0.5);
    vec2 away = g - uCar.xz; float cd = length(away);
    float squash = smoothstep(2.1, 0.7, cd) * step(abs(groundAt(g) + 0.7 - uCar.y), 0.7);
    vec2 lean = wnd * 0.75 + (away / max(cd, 0.01)) * squash * 0.8 + (vec2(fract(aSeed.z * 13.0), fract(aSeed.z * 29.0)) - 0.5) * 0.35;
    vec2 xz = g + right * aBlade.x * 0.105 * k + lean * hgt * aBlade.y;
    transformed = vec3(xz.x, groundAt(g) - 0.03 + hgt * aBlade.y * (1.0 - squash * 0.65), xz.y);
    vTip = aBlade.y; vRnd = aSeed.z;
  `,
  fHead: 'varying float vTip; varying float vRnd;',
  fColor: /* glsl */ `
    vec3 gc = grassColor(vWPos.xz);
    diffuseColor.rgb = mix(gc * 0.86, gc * 1.38 + vec3(0.06, 0.05, 0.0), vTip * (0.6 + vRnd * 0.5));
  `,
  fNormal: 'normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);',
});

const [INK, DOT] = { island: [[0.9, 0.86, 0.74], [1.0, 0.55, 0.12]], city: [[1.0, 0.36, 0.72], [0.2, 0.85, 1.0]], moon: [[0.62, 0.66, 1.0], [1.0, 0.82, 0.5]] }[WORLD.id];
/** Ground shown outside the reveal circle: a dark floor with a white kolam pattern. */
export const kolamFloor = new THREE.ShaderMaterial({
  uniforms: { ...G, uInk: { value: new THREE.Color(...INK) }, uDot: { value: new THREE.Color(...DOT) } },
  vertexShader: 'varying vec2 vP; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vP = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: /* glsl */ `
    uniform float uReveal, uTime, uRevealK; uniform vec2 uRevealC; uniform vec3 uInk, uDot; varying vec2 vP;
    float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
    void main(){
      float rd = length(vP - uRevealC);
      if (rd < uReveal) discard;
      vec2 q = mat2(0.7071, -0.7071, 0.7071, 0.7071) * vP * 0.62, id = floor(q), f = fract(q);
      float w = fwidth(q.x) * 1.1;
      if (h(id) > 0.5) f.x = 1.0 - f.x;
      float d = min(abs(length(f) - 0.5), abs(length(f - 1.0) - 0.5));
      float line = smoothstep(0.035 + w, 0.035, d);
      vec2 g = fract(q + 0.5) - 0.5; float dot_ = smoothstep(0.075 + w, 0.075, length(g));
      vec3 bg = vec3(0.012, 0.030, 0.040);
      float fade = exp(-max(0.0, rd - uReveal) * 0.085);
      vec3 col = bg + (uInk * line * 0.13 + uDot * dot_ * 0.5) * fade;
      float e = rd - uReveal;
      col += vec3(1.0, 0.55, 0.14) * uRevealK * (smoothstep(0.08, 0.0, e) * 1.6 + exp(-e * 1.6) * 0.16);
      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
    }`,
});

/** City towers: plain walls with windows drawn in world space. Parts with their own glow (signs, trims) get none. */
export const tower = toon({ vertexColors: true }, {
  name: 'tower', glow: true, seeThrough: 'solid',
  fColor: /* glsl */ `
    { vec3 wn = abs(inverseTransformDirection(normalize(vNormal), viewMatrix));
      if (wn.y < 0.5 && vGlow < 0.01) {
        float u = wn.x > wn.z ? vWPos.z : vWPos.x; vec2 q = vec2(u / 1.15, (vWPos.y - 2.2) / 1.5), id = floor(q), f = fract(q);
        float s1 = fract(sin(dot(id, vec2(12.98, 78.23)) + floor(vWPos.x / 6.2) * 3.1 + floor(vWPos.z / 6.2) * 7.7 + step(wn.z, wn.x) * 5.3) * 43758.5), s2 = fract(s1 * 57.3);
        float w = smoothstep(0.16, 0.2, f.x) * smoothstep(0.84, 0.8, f.x) * smoothstep(0.2, 0.24, f.y) * smoothstep(0.82, 0.78, f.y) * step(2.2, vWPos.y);
        float on = step(0.5, s1) * step(0.12, fract(s2 * 3.0 + uTime * 0.011 * (0.4 + s2)));
        vec3 wc = s2 < 0.62 ? vec3(1.0, 0.62, 0.24) : s2 < 0.86 ? vec3(0.35, 0.78, 1.0) : vec3(1.0, 0.34, 0.66);
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.07, 0.08, 0.19), wc * 0.5, on), w);
        gEmit += wc * w * on * (0.12 + uNight * 0.85) * (0.65 + 0.35 * f.y);
      } }
  `,
});
