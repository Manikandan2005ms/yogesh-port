// Small life: drifting motes, birds, butterflies, balloons, fish, steam.
import * as THREE from 'three';
import { Builder } from '../render/builder.js';
import { toon, propsDouble } from '../render/materials.js';
import { G } from '../render/env.js';
import { height, coast, rng } from './terrain.js';
import { WORLD, WATER, CAM_YAW, riverX } from './layout.js';
import { createMover, loop } from './movers.js';
import { WOOD, WOODL, STONE, CREAM, INK, front } from './kit.js';

const HALF = Math.PI / 2;

/** Points that wrap around the camera focus, moved entirely on the GPU. */
export function motes(k, n = 260) {
  const r = rng(31), seed = new Float32Array(n * 4), g = new THREE.BufferGeometry(); for (let i = 0; i < n * 4; i++) seed[i] = r();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('s', new THREE.BufferAttribute(seed, 4));
  const mode = { island: 0, city: 1, moon: 2 }[WORLD.id];
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uTime: G.uTime, uFocus: G.uFocus, uNight: G.uNight, uReveal: G.uReveal, uRevealC: G.uRevealC, uRes: G.uRes },
    vertexShader: /* glsl */ `
      attribute vec4 s; uniform float uTime, uNight, uReveal; uniform vec3 uFocus; uniform vec2 uRevealC, uRes; varying vec4 vC; varying vec2 vR;
      void main(){
        float A = 62.0, t = uTime; vec3 p; float size, a = 1.0; vec3 c; float glow = 0.0;
        #if MODE == 0
          glow = step(0.5, s.w);
          p = vec3(s.x * A + t * mix(1.5, 0.15, glow) + sin(t * 0.9 + s.z * 40.0) * 0.9, 0.0, s.y * A + t * 0.35 + cos(t * 0.7 + s.x * 50.0) * 0.9);
          p.y = mix(fract(s.z - t * 0.045) * 9.0, 0.7 + s.z * 2.2 + sin(t * 1.1 + s.x * 60.0) * 0.5, glow);
          c = glow > 0.5 ? vec3(2.2, 2.0, 0.6) : (s.w < 0.2 ? vec3(0.98, 0.36, 0.30) : s.w < 0.36 ? vec3(1.0, 0.68, 0.16) : vec3(0.98, 0.52, 0.68));
          a = mix(0.9 * (1.0 - uNight), uNight * smoothstep(-0.1, 0.6, sin(t * 1.9 + s.y * 90.0)), glow); size = mix(0.26, 0.20, glow);
        #elif MODE == 1
          glow = 1.0; p = vec3(s.x * A + sin(t * 0.4 + s.z * 40.0) * 1.6, fract(s.z + t * 0.02 * (0.4 + s.w)) * 11.0, s.y * A + cos(t * 0.33 + s.x * 50.0) * 1.6);
          c = s.w < 0.4 ? vec3(1.9, 0.45, 1.1) : s.w < 0.75 ? vec3(0.4, 1.3, 1.9) : vec3(1.9, 1.2, 0.5); a = 0.75 * (0.5 + 0.5 * sin(t * 1.7 + s.x * 70.0)); size = 0.15;
        #else
          glow = 1.0; p = vec3(s.x * A + t * 0.12, 0.3 + fract(s.z + t * 0.008) * 12.0, s.y * A + sin(t * 0.2 + s.x * 30.0)); c = s.w < 0.7 ? vec3(1.1, 1.0, 1.4) : vec3(1.5, 1.0, 0.6); a = 0.6 * pow(0.5 + 0.5 * sin(t * 2.2 + s.x * 90.0), 3.0); size = 0.15;
        #endif
        p.xz = mod(p.xz - uFocus.xz, A) - A * 0.5 + uFocus.xz; p.y += uFocus.y * 0.6;
        a *= smoothstep(A * 0.5, A * 0.5 - 8.0, length(p.xz - uFocus.xz)) * step(length(p.xz - uRevealC), uReveal - 1.0);
        vec4 m = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = a < 0.01 ? 0.0 : max(1.5, size * (1.0 + glow) * uRes.y * projectionMatrix[1][1] * 0.5 / -m.z);
        vC = vec4(c, a); vR = vec2(glow, t * 2.0 + s.z * 30.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec4 vC; varying vec2 vR;
      void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float a;
        if (vR.x > 0.5) { float d = length(q); a = smoothstep(1.0, 0.0, d); a = a * a * a + smoothstep(0.3, 0.16, d) * 0.7; }
        else { float c = cos(vR.y), s = sin(vR.y); q = mat2(c, -s, s, c) * q; q.y *= 1.0 + abs(sin(vR.y * 1.3)) * 2.2; a = smoothstep(0.85, 0.75, length(q)); }
        gl_FragColor = vec4(vC.rgb, a * vC.a); }`,
  });
  mat.defines = { MODE: mode }; const m = new THREE.Points(g, mat); m.frustumCulled = false; m.renderOrder = 4; k.scene.add(m);
}

const wing = (span, chord, body) => { // two wings hinged on the body, x is the flap axis
  const g = new THREE.BufferGeometry(), p = [], tri = (...v) => p.push(...v);
  for (const s of [-1, 1]) { tri(0, 0, chord * 0.5, s * span * 0.55, 0, chord * 0.35, 0, 0, -chord * 0.5); tri(s * span * 0.55, 0, chord * 0.35, s * span, 0, -chord * 0.25, 0, 0, -chord * 0.5); }
  tri(-body, 0, 0, 0, 0, chord * 1.1, body, 0, 0); tri(body, 0, 0, 0, 0, -chord * 1.2, -body, 0, 0);
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const n = p.length / 3, nor = new Float32Array(n * 3); for (let i = 0; i < n; i++) nor[i * 3 + 1] = 1;
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); return g;
};
/** Flapping instanced creatures. pose(i, t, object) places each one. */
export function flock(k, { n, span, chord, body = 0.05, rate, amp = 0.8, colors, glow = 0, pose, cast = true }) {
  const mat = toon({ side: THREE.DoubleSide, emissive: colors[0], emissiveIntensity: glow }, { name: `flap${rate}`, soft: true, grow: false, vBegin: `float fl = sin(uTime * ${rate.toFixed(1)} + float(gl_InstanceID) * 1.7) * ${amp.toFixed(2)}; transformed.y += abs(position.x) * fl; transformed.x *= 1.0 - abs(fl) * 0.3;` });
  const m = new THREE.InstancedMesh(wing(span, chord, body), mat, n), o = new THREE.Object3D(), c = new THREE.Color(); m.frustumCulled = false; m.castShadow = cast; o.rotation.order = 'YXZ';
  for (let i = 0; i < n; i++) m.setColorAt(i, c.set(colors[i % colors.length])); k.scene.add(m);
  k.ups.push((dt, t) => { for (let i = 0; i < n; i++) { pose(i, t, o); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.instanceMatrix.needsUpdate = true; });
}

export function islandLife(k) {
  const { B, physics, rnd } = k;
  motes(k);
  // two flocks of egrets in loose V shapes
  [[10, 6, 58, 13, 0.085, 0], [-34, -14, 40, 15, -0.1, 2]].forEach(([cx, cz, r, y, w, p]) => flock(k, { n: 9, span: 0.85, chord: 0.42, body: 0.1, rate: 7.5, colors: ['#ffffff', '#fff1d6'], pose(i, t, o) {
    const row = Math.ceil(i / 2), side = i % 2 ? 1 : -1, a = t * w + p - row * 0.028 * Math.sign(w), R = r + side * row * 1.25; o.position.set(cx + Math.cos(a) * R, y + Math.sin(t * 0.6 + i) * 0.5, cz + Math.sin(a) * R); o.rotation.set(0, -a + (w > 0 ? 0 : Math.PI), w > 0 ? -0.18 : 0.18);
  } }));
  // butterflies around the flowers
  const nests = Array.from({ length: 26 }, () => [rnd(-22, 24), rnd(-18, 24), rnd(0, 9)]);
  flock(k, { n: 26, span: 0.2, chord: 0.22, body: 0.02, rate: 23, amp: 1.5, colors: ['#ffd24a', '#ff8a2a', '#7fd8ff', '#ff6fb0'], cast: false, pose(i, t, o) {
    const [x, z, p] = nests[i], a = t * 0.7 + p, X = x + Math.sin(a) * 2.2 + Math.sin(a * 2.7) * 0.6, Z = z + Math.cos(a * 0.8) * 2; o.position.set(X, height(X, Z) + 1 + Math.sin(a * 3.1) * 0.35, Z); o.rotation.set(0.2, a + Math.sin(a * 2) * 0.8, 0);
  } });

  // hot-air balloons
  [[-72, 8, 12, ['#ee4a4a', '#fff1d6']], [38, -48, 14, ['#f59a12', '#1c8a80']], [66, 46, 13, ['#5b78e0', '#ffd24a']]].forEach(([x, z, y, [a, b]], i) => {
    const g = new Builder(); for (let j = 0; j < 12; j++) g.add(new THREE.SphereGeometry(2.6, 3, 14, (j / 12) * 6.2832, 6.2832 / 12, 0, 2.5), j % 2 ? a : b, 0, 2.6, 0, { s: [1, 1.12, 1], glow: 0.35 });
    g.cyl(1.55, 0.75, 1.2, a, 0, -0.75, 0, { seg: 12 }); g.box(1, 0.75, 1, WOODL, 0, -2.5, 0); g.box(1.12, 0.14, 1.12, WOOD, 0, -1.85, 0); g.ball(0.18, '#ffb040', 0, -1.1, 0, { d: 1, glow: 3 }); for (const [p, q] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.beam([p * 0.45, -1.8, q * 0.45], [p * 0.5, -0.6, q * 0.5], 0.04, INK);
    const m = k.put(g.mesh(propsDouble), x, y, z); k.ups.push((dt, t) => { m.position.set(x + Math.sin(t * 0.11 + i) * 5, y + Math.sin(t * 0.45 + i * 2) * 0.9, z + Math.cos(t * 0.09 + i) * 4); m.rotation.y = t * 0.12 + i; });
  });

  // windmill pumping water for the farm
  const wx = -47.5, wz = -50, wy = height(wx, wz);
  B.at(wx, wy, wz, 0, () => { B.cyl(1.0, 1.5, 5.2, ['#e8b08a', '#fff1d6'], 0, -0.1, 0, { seg: 10 }); B.cone(1.35, 1.2, ['#8f2033', '#c22a3a'], 0, 5.1, 0, { seg: 10 }); B.box(0.8, 1.5, 0.2, '#1c8a80', 0.55, 0, 1.28, { r: [-0.1, 0.45, 0] }); B.cyl(1.7, 1.8, 0.3, STONE, 0, -0.12, 0, { seg: 10 }); });
  physics.cylinder(wx, wy + 2, wz, 2, 1.45);
  const s = new Builder(); for (let i = 0; i < 4; i++) { const a = i * HALF, c = Math.cos(a), d = Math.sin(a); s.beam([0, 0, 0], [c * 3.3, d * 3.3, 0], 0.13, WOOD); s.box(2.3, 0.75, 0.05, CREAM, c * 2 - d * 0.42, d * 2 + c * 0.42 - 0.375, 0.02, { r: [0, 0, a], bevel: 0 }); } s.ball(0.26, '#f59a12', 0, 0, 0.1, { d: 1 });
  const [sx, sz] = front(CAM_YAW, 1.35), sails = k.put(s.mesh(), wx + sx, wy + 4.7, wz + sz, CAM_YAW); k.ups.push((dt, t) => { sails.rotation.z = -t * 0.85; });

  // sailing boats circle the island, fish jump in the river
  const sea = []; for (let i = 0; i < 90; i++) { const a = (i / 90) * 6.2832, dx = Math.cos(a), dz = Math.sin(a); let r = 60; while (r < 113 && coast(dx * r, dz * r) > -13) r += 1; sea.push([dx * Math.min(r + 3, 113), dz * Math.min(r + 3, 113)]); }
  const round = loop(sea); [['#ff7a5a', '#ffd9a0'], ['#37b3a4', '#e6fff8'], ['#ffc43a', '#fff6d8']].forEach((col, i) => {
    const g = new Builder(), sail = new THREE.BufferGeometry().setFromPoints([[0, 4, 0.3], [0, 0.9, 0.3], [0, 0.9, -2.1], [0, 3.6, 0.5], [0, 0.9, 0.5], [0, 0.9, 1.9]].map((p) => new THREE.Vector3(...p))); sail.computeVertexNormals();
    g.add(new THREE.SphereGeometry(1, 12, 6, 0, 6.2832, HALF, HALF), ['#5f3b46', '#c9784c'], 0, 0.35, 0, { s: [0.95, 0.8, 2.6] }); g.box(1.5, 0.1, 3.4, WOODL, 0, 0.14, 0, { bevel: 0.04 }); g.cyl(0.06, 0.08, 3.9, WOOD, 0, 0.2, 0.4); g.add(sail, col);
    const m = new THREE.Group(), hull = g.mesh(propsDouble); m.add(hull); createMover(k, { mesh: m, path: round, speed: 1.7, start: i * round.length / 3, y: WATER + 0.05, onPose(_, t) { hull.rotation.z = Math.sin(t * 0.9 + i) * 0.07; hull.position.y = Math.sin(t * 1.2 + i) * 0.08; } });
  });
  const fg = new Builder(); fg.ball(0.22, ['#ff8a2a', '#ffd24a'], 0, 0, 0, { d: 1, s: [0.6, 0.8, 1.7] }); fg.cone(0.2, 0.32, '#ff8a2a', 0, -0.16, -0.42, { r: [HALF, 0, 0], seg: 4 });
  const fish = fg.mesh(); for (let i = 0; i < 3; i++) { const f = i ? fish.clone() : fish; k.scene.add(f); let at = 0, z = 0, p = 9 + i * 2, dir = 1;
    k.ups.push((dt) => { p += dt; if (p > 1.1) { f.visible = false; if (p > 3.5 + i * 1.7) { p = 0; z = rnd(-12, 12); at = riverX(z) + rnd(-1.6, 1.6); dir = rnd(0, 1) > 0.5 ? 1 : -1; k.particles?.splash(at, z, 8); } return; } const u = p / 1.1; f.visible = G.uReveal.value > 100; f.position.set(at, WATER + Math.sin(u * 3.14) * 1.5 - 0.1, z + dir * u * 2.2); f.rotation.set((u - 0.5) * 2.4 * dir, dir > 0 ? 0 : Math.PI, 0, 'YXZ'); if (u + dt / 1.1 >= 1) k.particles?.splash(f.position.x, f.position.z, 8); }); }

  // steam over the tea kettle
  let st = 0; k.ups.push((dt, t, car) => { st += dt; if (st > 0.22 && Math.hypot(car.x - 18, car.z + 13) < 45) { st = 0; k.particles?.steam(17.2, height(18, -13) + 2, -12.3); } });
}
