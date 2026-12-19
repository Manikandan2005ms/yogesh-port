import * as THREE from 'three';
import { Builder } from '../render/builder.js';
import { board, glowBoard, fitText, BODY } from '../render/text.js';
import { props, tower } from '../render/materials.js';
import { stampLamp, G } from '../render/env.js';
import { height, rng } from './terrain.js';
import { CAM_YAW, MAPS, WORLD } from './layout.js';

export const WOOD = ['#8a4a3a', '#c9784c'], WOODL = ['#b8683f', '#e89a5c'], STONE = ['#8b6f8e', '#cbaeb4'], CREAM = '#fff1d6', INK = '#2b2440', RED = ['#c22a3a', '#ee4a4a'], STEEL = ['#6d6488', '#9a90b5'], GREEN = '#0f6b4f';
export const right = (yaw, d) => [Math.cos(yaw) * d, -Math.sin(yaw) * d]; // offset along a yawed object's x axis
export const front = (yaw, d) => [Math.sin(yaw) * d, Math.cos(yaw) * d]; // offset along its z axis

/** Shared helpers for building zones: static props, dynamic props, signs. */
export function createKit({ scene, physics, foliage, hotspot }) {
  const CD = physics.RAPIER.ColliderDesc, B = new Builder(), T = new Builder(), R = rng(11), ups = [], steps = [], fx = [];
  const rnd = (a, b) => a + (b - a) * R();
  const kit = {
    scene, physics, foliage, hotspot, CD, B, T, R, rnd, ups, steps, hooks: {}, portals: [],
    /** Glows, beams and other effects that must stay hidden until the opening circle has passed them. */
    fx(m, x, z) { fx.push({ m, x: x ?? m.position.x, z: z ?? m.position.z }); m.visible = false; return m; },
    finish() { B.chunks(scene); if (T.parts.length) T.chunks(scene, 34, tower); },
    put(m, x, y, z, yaw = 0) { m.position.set(x, y, z); m.rotation.y = yaw; scene.add(m); return m; },
    solid: (x, y, z, hx, hy, hz, yaw) => physics.box(x, y + hy, z, hx, hy, hz, yaw), // y is the underside
    /** Build a dynamic prop from a Builder callback or geometry. */
    prop(make, colliders, o) {
      let m;
      if (make.isBufferGeometry) { m = new THREE.Mesh(make, props); m.castShadow = m.receiveShadow = true; } else { const g = new Builder(); make(g); m = g.mesh(); }
      scene.add(m); return physics.dynamic(m, colliders, o);
    },
    lamp(x, z, yaw = 0, color) {
      const y = height(x, z);
      if (WORLD.id === 'city') { // slim street light with a neon collar
        const c = color || ['#ffc98a', '#ff7ac0', '#6fd0ff'][Math.abs(Math.round(x * 3 + z)) % 3];
        B.at(x, y, z, yaw, () => { B.cyl(0.16, 0.22, 0.5, INK, 0, 0, 0, { seg: 8 }); B.cyl(0.06, 0.08, 4.6, STEEL, 0, 0.4, 0, { seg: 6 }); B.cyl(0.11, 0.11, 0.16, c, 0, 2.6, 0, { seg: 8, glow: 2.4 }); B.box(0.09, 0.09, 1.2, STEEL, 0, 4.9, 0.5); B.box(0.24, 0.08, 0.7, c, 0, 4.82, 0.95, { glow: 2.6, bevel: 0.02 }); });
        kit.solid(x, y, z, 0.16, 2.4, 0.16, yaw); stampLamp(x + Math.sin(yaw), z + Math.cos(yaw), 10, 0.9, c); return;
      }
      if (WORLD.id === 'moon') { // low bollard
        const c = color || ['#ffb36a', '#7fd8ff'][Math.abs(Math.round(x + z)) % 2];
        B.at(x, y, z, yaw, () => { B.cyl(0.3, 0.38, 0.24, STEEL, 0, -0.05, 0, { seg: 8 }); B.cyl(0.14, 0.18, 1.1, ['#8f86ad', '#e6dff2'], 0, 0.15, 0, { seg: 8 }); B.cyl(0.2, 0.2, 0.34, c, 0, 1.25, 0, { seg: 10, glow: 2.4 }); B.cyl(0.28, 0.24, 0.1, INK, 0, 1.59, 0, { seg: 10 }); });
        kit.solid(x, y, z, 0.2, 0.8, 0.2); stampLamp(x, z, 8, 0.9, c); return;
      }
      B.at(x, y, z, yaw, () => {
        B.box(0.5, 0.35, 0.5, STONE, 0, -0.05, 0); B.box(0.34, 0.5, 0.34, STONE, 0, 0.3, 0); B.cyl(0.075, 0.11, 1.9, WOOD, 0, 0.8, 0, { seg: 6 });
        B.box(0.5, 0.08, 0.5, INK, 0, 2.62, 0); B.cyl(0.2, 0.15, 0.48, ['#ffc65a', '#ffe6a0'], 0, 2.7, 0, { seg: 6, glow: 2.2 });
        for (let i = 0; i < 6; i++) B.box(0.04, 0.5, 0.04, INK, Math.cos(i * 1.047) * 0.21, 2.7, Math.sin(i * 1.047) * 0.21, { bevel: 0 });
        B.cone(0.38, 0.3, INK, 0, 3.18, 0, { seg: 6 }); B.ball(0.07, '#f59a12', 0, 3.52, 0, { d: 1 });
      });
      kit.solid(x, y, z, 0.24, 1.4, 0.24, yaw); stampLamp(x, z, 8);
    },
    bench(x, z, yaw) {
      const y = height(x, z);
      B.at(x, y, z, yaw, () => {
        for (const s of [-0.85, 0.85]) { B.box(0.12, 0.5, 0.5, INK, s, 0, 0); B.box(0.12, 0.75, 0.12, INK, s, 0.45, -0.24, { r: [-0.12, 0, 0] }); }
        for (let i = 0; i < 3; i++) B.box(2.1, 0.07, 0.15, WOODL, 0, 0.5, -0.14 + i * 0.18);
        for (let i = 0; i < 2; i++) B.box(2.1, 0.16, 0.06, WOODL, 0, 0.72 + i * 0.24, -0.27 - i * 0.03);
      });
      kit.solid(x, y, z, 1.05, 0.45, 0.3, yaw);
    },
    fence(x0, z0, x1, z1) {
      const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.7), yaw = Math.atan2(-(z1 - z0), x1 - x0);
      for (let i = 0; i <= n; i++) {
        const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, rail = i < n, post = CD.cuboid(0.07, 0.47, 0.07);
        kit.prop((g) => { g.box(0.14, 0.95, 0.14, WOOD, 0, -0.45, 0, { bevel: 0.03 }); if (rail) { g.box(1.6, 0.1, 0.06, WOODL, 0.85, -0.15, 0.04); g.box(1.6, 0.1, 0.06, WOODL, 0.85, 0.2, 0.04); } },
          rail ? [post, CD.cuboid(0.7, 0.22, 0.04).setTranslation(0.82, 0.07, 0.04)] : [post], { mass: 1.2, pos: [x, height(x, z) + 0.48, z], yaw, kind: 'wood' });
      }
    },
    /** Painted sign on two posts; y0 is the height of its lower edge. */
    sign(x, z, yaw, w, h, y0, draw, o = {}) {
      const y = height(x, z);
      B.at(x, y, z, yaw, () => {
        for (const s of [-1, 1]) B.box(0.16, y0 + h + 0.1, 0.16, o.post || WOOD, s * (w / 2 - 0.25), -0.1, -0.1);
        B.box(w + 0.18, h + 0.18, 0.12, o.frame || WOODL, 0, y0 - 0.09, -0.05);
      });
      const [fx, fz] = front(yaw, 0.03), m = kit.put(o.glow ? glowBoard(w, h, draw, o.glow) : board(w, h, draw, o.res || 110), x + fx, y + y0 + h / 2, z + fz, yaw);
      for (const s of [-1, 1]) { const [a, b] = right(yaw, s * (w / 2 - 0.25)); kit.solid(x + a, y, z + b, 0.12, (y0 + h) / 2, 0.12, yaw); }
      return m;
    },
    zoneSign: (x, z, title, sub, color = '#1d6f66') => kit.sign(x, z, CAM_YAW, 3.4, 1.25, 0.95, (g, w, h) => {
      g.fillStyle = color; g.fillRect(0, 0, w, h); g.strokeStyle = CREAM; g.lineWidth = 5; g.strokeRect(10, 10, w - 20, h - 20);
      g.fillStyle = CREAM; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, title, w / 2, h * 0.42, w - 50, 66);
      g.fillStyle = '#ffd27a'; fitText(g, sub, w / 2, h * 0.74, w - 50, 30, 700, BODY);
    }, WORLD.id === 'island' ? {} : { post: STEEL, frame: INK, glow: 0.55 }),
    /** Swirling gate to another map. Drive through it. */
    portal(x, z, to, yaw = CAM_YAW) {
      const y = height(x, z), [c0, c1] = { island: ['#ffb52e', '#2fc0ac'], city: ['#ff4fa8', '#40c8ff'], moon: ['#a98bff', '#ffe2a0'] }[to], M = MAPS[to];
      B.at(x, y, z, yaw, () => {
        B.cyl(3.3, 3.6, 0.18, STONE, 0, -0.08, 0, { seg: 24, s: [1, 1, 0.55] });
        for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.2832; B.box(0.72, 0.52, 0.62, i % 2 ? ['#4a3d66', '#75639c'] : ['#5b4c7c', '#8f7cba'], Math.sin(a) * 2.75, 2.75 - Math.cos(a) * 2.75 - 0.26, 0, { r: [0, 0, a], bevel: 0.08 }); }
        B.torus(2.42, 0.07, c0, 0, 2.75, 0.2, { seg: 40, glow: 2.6 }); B.torus(2.42, 0.07, c1, 0, 2.75, -0.2, { seg: 40, glow: 2.6 });
      });
      for (const s of [-1, 1]) { const [a, c] = right(yaw, s * 2.75); kit.solid(x + a, y, z + c, 0.34, 2.6, 0.34, yaw); }
      const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: G.uTime, a: { value: new THREE.Color(c0) }, b: { value: new THREE.Color(c1) }, near: { value: 0 } },
        vertexShader: 'varying vec2 v; void main(){ v = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'varying vec2 v; uniform float uTime, near; uniform vec3 a, b; void main(){ float r = length(v), t = atan(v.y, v.x); float s = sin(t * 3.0 + log(r + 0.04) * 5.0 + uTime * (2.2 + near * 3.0)), q = sin(t * 5.0 - log(r + 0.05) * 7.0 - uTime * 1.4); vec3 c = mix(a, b, 0.5 + 0.5 * s) * (0.35 + 0.75 * smoothstep(0.1, 1.0, s * 0.6 + q * 0.4 + 0.3)); c += vec3(1.0, 0.95, 0.85) * exp(-r * 5.5) * (1.1 + near); gl_FragColor = vec4(c * 1.25, smoothstep(1.0, 0.94, r) * (0.82 + 0.1 * s)); }' });
      const disc = kit.put(new THREE.Mesh(new THREE.CircleGeometry(2.42, 48), mat), x, y + 2.75, z, yaw); kit.fx(disc); stampLamp(x, z, 9, 1, c0);
      const [fx0, fz0] = front(yaw, 0.1), sign = kit.put(board(4.2, 0.9, (g, w, h) => { g.fillStyle = INK; g.beginPath(); g.roundRect(0, 0, w, h, 24); g.fill(); g.fillStyle = c0; g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, M.name, w / 2, h * 0.56, w - 50, 74); }), x + fx0, y + 6.25, z + fz0, yaw);
      sign.material.alphaTest = 0.5; B.at(x, y, z, yaw, () => B.box(4.3, 0.12, 0.2, c0, 0, 5.62, 0, { glow: 2 }));
      ups.push((dt, t, car) => { const d = Math.hypot(car.x - x, car.z - z); mat.uniforms.near.value += ((d < 8 ? 1 : 0) - mat.uniforms.near.value) * Math.min(1, dt * 3); disc.scale.setScalar(1 + Math.sin(t * 2.4) * 0.015); sign.position.y = y + 6.25 + Math.sin(t * 1.5 + x) * 0.08; });
      const [hx, hz] = front(yaw, 3.6); kit.portals.push({ x, z, to }); kit.hotspot({ id: `go-${to}`, title: M.name, action: 'Travel', x: x + hx, z: z + hz, r: 2.6 });
    },
    cone: (x, z) => kit.prop((g) => { g.box(0.6, 0.07, 0.6, '#e8541f', 0, -0.4, 0); g.cyl(0.07, 0.23, 0.72, '#ff6a2a', 0, -0.34, 0); g.cyl(0.135, 0.18, 0.2, CREAM, 0, -0.1, 0); },
      [CD.cuboid(0.3, 0.04, 0.3).setTranslation(0, -0.36, 0), CD.cylinder(0.34, 0.15)], { mass: 0.5, pos: [x, height(x, z) + 0.41, z], kind: 'light' }),
    crate: (x, z, y, s = 0.8) => kit.prop((k) => { k.box(s, s, s, WOODL, 0, -s / 2, 0); k.box(s + 0.06, 0.12, s + 0.06, WOOD, 0, -s / 2, 0); k.box(s + 0.06, 0.12, s + 0.06, WOOD, 0, s / 2 - 0.12, 0); },
      [CD.cuboid(s / 2, s / 2, s / 2)], { mass: 0.9, pos: [x, y, z], yaw: rnd(0, 1), kind: 'wood' }),
  };
  ups.push(() => { for (const f of fx) f.m.visible = f.off !== true && G.uReveal.value > Math.hypot(f.x - G.uRevealC.value.x, f.z - G.uRevealC.value.y) + 3; });
  return kit;
}
