// Moon Base: the resume as a small settlement on a floating slab of moon.
import * as THREE from 'three';
import { Builder } from '../render/builder.js';
import { toon } from '../render/materials.js';
import { board, glowBoard, decal, fitText, DISPLAY, BODY } from '../render/text.js';
import { stampLamp, G } from '../render/env.js';
import { height, rng, clearing, roadDistance, coast } from './terrain.js';
import { CAM_YAW } from './layout.js';
import { MOUND } from './maps/moon.js';
import { STONE, CREAM, INK, STEEL, right, front } from './kit.js';
import { nameLetters, teaStall } from './zones-centre.js';
import { skillYard, awards } from './zones-about.js';
import { watcher } from './zones-projects.js';
import { motes } from './ambient.js';
import { createMover, loop } from './movers.js';
import { carGeometry } from './car.js';
import { experience } from '../content.js';

const HALF = Math.PI / 2, TAU = Math.PI * 2, WHITE = ['#bfb4d8', '#ffffff'], ORANGE = ['#e8601a', '#ff9a3c'], GOLD = ['#c9780c', '#ffd24a'], CYAN = '#59d8ff', PANEL = ['#1d2f6f', '#3d66c0'];
const additive = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });

/** Pressurised module lying on legs, with lit windows and an airlock facing +z. */
function habitat(k, x, z, yaw, L = 8, r = 1.9, accent = ORANGE) {
  const { B } = k, y = height(x, z);
  B.at(x, y, z, yaw, () => {
    B.cyl(r, r, L, WHITE, 0, r + 0.5 - L / 2, 0, { r: [0, 0, HALF], seg: 20 }); for (const s of [-1, 1]) { B.ball(r, WHITE, s * L / 2, r + 0.5, 0, { s: [0.42, 1, 1] }); B.torus(r + 0.04, 0.12, accent, s * (L / 2 - 0.5), r + 0.5, 0, { r: [0, HALF, 0], seg: 24 }); for (const q of [-1, 1]) B.beam([s * L * 0.34, r + 0.3, q * r * 0.7], [s * L * 0.38, 0, q * (r + 0.3)], 0.2, STEEL); }
    for (let i = 0; i < Math.floor(L / 1.5); i++) { const a = -L / 2 + 1.1 + i * 1.5; if (Math.abs(a) > 1.1) { B.cyl(0.36, 0.36, 0.14, INK, a, r + 0.7, r * 0.93, { r: [HALF, 0, 0], seg: 14 }); B.cyl(0.27, 0.27, 0.18, '#ffe0a0', a, r + 0.69, r * 0.95, { r: [HALF, 0, 0], seg: 14, glow: 1.6 }); } }
    B.box(1.7, 2.1, 1.3, WHITE, 0, 0.3, r + 0.3, { bevel: 0.2 }); B.box(1.1, 1.6, 0.1, accent, 0, 0.4, r + 0.96, { bevel: 0.04 }); B.box(0.6, 0.3, 0.06, CYAN, 0, 1.45, r + 1.02, { glow: 2 }); B.box(1.5, 0.14, 1, STEEL, 0, 0.05, r + 1.4);
    B.box(1.6, 0.4, 0.9, ['#8f86ad', '#d8cce8'], L * 0.2, r * 2 + 0.4, 0); B.cyl(0.04, 0.06, 1.5, STEEL, -L * 0.26, r * 2 + 0.4, 0, { seg: 5 }); B.ball(0.1, '#ff4a4a', -L * 0.26, r * 2 + 1.95, 0, { d: 1, glow: 4 });
  });
  k.solid(x, y, z, L / 2 + 0.5, r + 0.2, r, yaw); stampLamp(x + Math.sin(yaw) * 3, z + Math.cos(yaw) * 3, 7, 0.9, '#ffd9a0');
}

function space(k) {
  // stars and nebula far below the slab
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600).rotateX(-HALF), new THREE.ShaderMaterial({ uniforms: { uTime: G.uTime, uFog: G.uFog, uNoise: G.uNoise, uReveal: G.uReveal, uRevealC: G.uRevealC }, depthWrite: false,
    vertexShader: 'varying vec2 p; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); p = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */ `varying vec2 p; uniform float uTime, uReveal; uniform vec3 uFog; uniform sampler2D uNoise;
      float h(vec2 q){ return fract(sin(dot(q, vec2(41.3, 289.1))) * 43758.5); }
      float stars(vec2 q, float d){ vec2 i = floor(q), f = fract(q) - 0.5, o = vec2(h(i), h(i + 7.0)) * 0.7 - 0.35; float r = h(i + 3.0); return step(d, r) * smoothstep(0.12 * r, 0.0, length(f - o)) * (0.6 + 0.4 * sin(uTime * (1.0 + r * 3.0) + r * 60.0)); }
      void main(){ float n = texture2D(uNoise, p * 0.0036).b, m = texture2D(uNoise, p * 0.0071 + 0.3).r; vec3 c = uFog * 0.55 + vec3(0.30, 0.10, 0.42) * smoothstep(0.45, 0.8, n) * 0.55 + vec3(0.05, 0.22, 0.42) * smoothstep(0.5, 0.85, m) * 0.5;
        c += vec3(1.0, 0.95, 0.9) * (stars(p * 0.16, 0.45) * 1.3 + stars(p * 0.37 + 11.0, 0.35) * 0.7) + vec3(0.6, 0.8, 1.4) * stars(p * 0.07 + 5.0, 0.75) * 1.6; gl_FragColor = vec4(c, 1.0); }` }));
  sky.position.y = -70; sky.renderOrder = -2; k.scene.add(sky); k.ups.push(() => { sky.visible = G.uReveal.value > 60; });
  const earth = new THREE.Mesh(new THREE.SphereGeometry(22, 48, 32), new THREE.ShaderMaterial({ uniforms: { uTime: G.uTime, uNoise: G.uNoise },
    vertexShader: 'varying vec3 o, n; varying vec3 v; void main(){ o = normalize(position); n = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); v = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */ `varying vec3 o, n, v; uniform float uTime; uniform sampler2D uNoise;
      float f(vec3 q, float s){ return texture2D(uNoise, q.xy * s + q.z * 0.31).b * 0.5 + texture2D(uNoise, q.yz * s * 2.1 + 0.4).b * 0.5; }
      void main(){ float a = uTime * 0.02, ca = cos(a), sa = sin(a); vec3 q = vec3(o.x * ca - o.z * sa, o.y, o.x * sa + o.z * ca); float land = smoothstep(0.50, 0.53, f(q, 0.22)), cloud = smoothstep(0.60, 0.74, f(q.zxy + uTime * 0.002, 0.34));
        vec3 c = mix(mix(vec3(0.03, 0.20, 0.55), vec3(0.05, 0.45, 0.72), f(q, 0.5)), mix(vec3(0.16, 0.42, 0.12), vec3(0.72, 0.52, 0.22), f(q, 0.6)), land); c = mix(c, vec3(0.92), cloud * 0.7); c = mix(c, vec3(1.0), smoothstep(0.86, 0.93, abs(o.y)));
        float l = smoothstep(-0.15, 0.75, dot(n, normalize(vec3(-0.4, 0.82, 0.5)))), rim = pow(1.0 - max(0.0, dot(n, v)), 2.6); gl_FragColor = vec4(c * mix(vec3(0.05, 0.06, 0.22), vec3(0.86), l) + vec3(0.10, 0.34, 0.95) * rim * 0.7, 1.0); }` }));
  earth.position.set(14, -52, -136); earth.rotation.z = 0.35; k.scene.add(earth); k.ups.push(() => { earth.visible = sky.visible; });
  // rocks adrift around the rim
  const R = rng(8), n = 34, geo = new Builder(), g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const s = 0.8 + Math.abs(Math.sin(p.getX(i) * 4 + p.getY(i) * 3 + p.getZ(i) * 5)) * 0.35; p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * 0.7, p.getZ(i) * s); } g.computeVertexNormals(); geo.add(g, ['#5d4674', '#c9a3b4']);
  const m = new THREE.InstancedMesh(geo.geometry(), toon({ vertexColors: true }, { name: 'drift', glow: true, grow: false }), n), o = new THREE.Object3D(), D = Array.from({ length: n }, () => [R() * TAU, 106 + R() * 16, -9 + R() * 12, 0.6 + R() * 2.2, R() * 9]); m.frustumCulled = false; k.scene.add(m);
  k.ups.push((dt, t) => { D.forEach(([a, r, y, s, q], i) => { const b = a + t * 0.006; o.position.set(Math.cos(b) * r, y + Math.sin(t * 0.4 + q) * 0.9, Math.sin(b) * r); o.rotation.set(t * 0.1 + q, t * 0.07, q); o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; });
}

function landingPad(k) {
  const { B, put, rnd } = k; nameLetters(k, 4.6, 2.2, ['#a9b8ff', '#ffffff'], 0.35);
  put(decal(8.6, 8.6, (g, w) => { const c = w / 2; g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 12; g.beginPath(); g.arc(c, c, w * 0.46, 0, 7); g.stroke(); g.setLineDash([34, 22]); g.lineWidth = 7; g.strokeStyle = 'rgba(255,154,60,.95)'; g.beginPath(); g.arc(c, c, w * 0.39, 0, 7); g.stroke(); g.setLineDash([]); g.fillStyle = 'rgba(255,255,255,.92)'; g.font = `800 ${w * 0.5}px ${DISPLAY}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Y', c, c * 1.1); }, 80), 0, height(0, 12) + 0.03, 12, 0.25);
  for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.2, x = Math.sin(a) * 4.4, z = 12 + Math.cos(a) * 4.4; B.cyl(0.12, 0.16, 0.12, i % 2 ? CYAN : '#ffb36a', x, height(x, z), z, { seg: 8, glow: 2.4 }); }
  // flag, held out by a rod because there is no wind
  const fx = -3.2, fz = 9.9, fy = height(fx, fz); B.cyl(0.05, 0.07, 3.1, CREAM, fx, fy, fz); B.cyl(0.4, 0.5, 0.14, STEEL, fx, fy, fz, { seg: 10 });
  const flag = board(1.9, 1.2, (g, w, h) => { ['#ff9933', '#ffffff', '#138808'].forEach((c, i) => { g.fillStyle = c; g.fillRect(0, (i * h) / 3, w, h / 3 + 1); }); g.strokeStyle = '#000080'; g.lineWidth = 3; g.beginPath(); g.arc(w / 2, h / 2, h * 0.14, 0, 7); g.stroke(); for (let i = 0; i < 24; i++) { const a = (i * Math.PI) / 12; g.lineWidth = 1; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + Math.cos(a) * h * 0.14, h / 2 + Math.sin(a) * h * 0.14); g.stroke(); } }, 130);
  flag.geometry = new THREE.PlaneGeometry(1.9, 1.2, 10, 1).translate(0.97, 0, 0); flag.material.side = THREE.DoubleSide; flag.castShadow = true; put(flag, fx, fy + 2.45, fz, CAM_YAW - 0.15); const fp = flag.geometry.attributes.position; k.ups.push((dt, t) => { for (let i = 0; i < fp.count; i++) fp.setZ(i, Math.sin(fp.getX(i) * 4.2 + t * 0.6) * 0.07); fp.needsUpdate = true; });
  k.lamp(-2.7, 14.4); k.lamp(8.8, 13.2); k.lamp(-8.4, 13.4); k.lamp(12.2, 10); k.crate(3.3, 14.6, height(3.3, 14.6) + 0.42);
  // lander
  const lx = -10.4, lz = 2.6, ly = height(lx, lz); B.at(lx, ly, lz, 0.6, () => { B.cyl(1.9, 1.9, 1.3, GOLD, 0, 1.1, 0, { seg: 8 }); B.cyl(0.5, 0.9, 0.7, INK, 0, 0.5, 0, { seg: 12 }); B.cyl(1.1, 1.5, 1.5, WHITE, 0, 2.4, 0, { seg: 8 }); B.ball(0.95, WHITE, 0, 4, 0, { s: [1, 0.7, 1] }); B.box(0.9, 0.5, 0.2, '#ffe0a0', 0, 2.95, 1.2, { glow: 1.6, r: [-0.25, 0, 0] }); for (let i = 0; i < 4; i++) { const a = i * HALF + 0.785, c = Math.cos(a), d = Math.sin(a); B.beam([c * 1.6, 2, d * 1.6], [c * 3, 0.15, d * 3], 0.14, STEEL); B.beam([c * 1.7, 1.2, d * 1.7], [c * 3, 0.15, d * 3], 0.1, STEEL); B.cyl(0.45, 0.5, 0.12, GOLD, c * 3, 0, d * 3, { seg: 10 }); } B.beam([0.6, 4.4, 0], [0.9, 5.6, 0], 0.05, CREAM); B.ball(0.12, CYAN, 0.9, 5.6, 0, { d: 1, glow: 4 }); }); k.physics.cylinder(lx, ly + 2, lz, 2, 2);
  teaStall(k, 13, -6.5); for (let i = 0; i < 4; i++) k.foliage.rock(rnd(-15, -7), rnd(-12, -9), rnd(0.3, 0.6));
}

function missionLog(k) {
  experience.forEach((job, i) => {
    const x = [23, 38, 53][i], z = -3, accent = [['#1277b8', '#49c0f0'], ['#2c8a5a', '#6ee0a0'], ORANGE][i]; habitat(k, x - 0.6, z - 4.4, 0.18, 8.6, 1.9, accent);
    k.sign(x + 3.6, z + 1.2, CAM_YAW, 5, 2.5, 1, (g, w, h) => { g.fillStyle = '#171433'; g.fillRect(0, 0, w, h); g.strokeStyle = accent[1]; g.lineWidth = 9; g.beginPath(); g.roundRect(14, 14, w - 28, h - 28, 22); g.stroke(); g.fillStyle = accent[1]; g.font = `700 32px ${BODY}`; g.fillText(`MISSION ${i + 1}`, 44, h * 0.2); g.fillStyle = '#fff'; fitText(g, (job.sign || job.company).toUpperCase(), 44, h * 0.48, w - 88, 104); g.fillStyle = '#ffd98a'; fitText(g, job.role, 44, h * 0.68, w - 88, 38, 700, BODY); g.fillStyle = '#d8d2f4'; g.font = `700 30px ${BODY}`; g.fillText(job.dates, 44, h * 0.87); }, { post: STEEL, frame: INK, glow: 0.7 });
    k.hotspot({ id: job.id, title: job.sign || job.company, action: 'Read', x: x - 2, z: z + 2.4, r: 3 }); k.lamp(x + 7.4, 0.4);
  });
}

function greenhouse(k) {
  const { B, rnd } = k, x = -81, z = -9, y = height(x, z), r = 9; B.cyl(r + 0.5, r + 0.8, 0.7, ['#8f86ad', '#d8cce8'], x, y - 0.1, z, { seg: 36 }); B.cyl(r - 0.4, r - 0.4, 0.2, ['#5f3b46', '#7a4a4a'], x, y + 0.55, z, { seg: 36 });
  for (let a = 0; a < 4; a++) for (let i = 0; i < 9 + a * 7; i++) { if (a === 3 && i % 4 === 0) continue; const q = (i / (9 + a * 7)) * TAU, d = 1.6 + a * 1.9, px = x + Math.cos(q) * d, pz = z + Math.sin(q) * d, c = [['#3f9a3a', '#9be03a'], ['#2c8a4a', '#6fe08a'], ['#c0306a', '#ff7ab0'], ['#d98a1a', '#ffd24a']][a]; B.ball(rnd(0.36, 0.6), c, px, y + 1 + rnd(0, 0.25), pz, { d: 1 }); }
  B.cyl(0.16, 0.2, 3.2, '#a8735a', x, y + 0.6, z, { seg: 7 }); for (let i = 0; i < 8; i++) B.ball(0.9, ['#4fa03a', '#a8e04a'], x + Math.cos(i * 0.785) * 1.1, y + 4.1 + (i % 2) * 0.4, z + Math.sin(i * 0.785) * 1.1, { d: 1, s: [1, 0.6, 1] });
  // frame from the edges of a sphere of triangles
  const e = new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(r, 2), 1).attributes.position; for (let i = 0; i < e.count; i += 2) { const p = [e.getX(i), e.getY(i), e.getZ(i)], q = [e.getX(i + 1), e.getY(i + 1), e.getZ(i + 1)]; if (p[1] < -0.2 || q[1] < -0.2) continue; B.beam([x + p[0], y + 0.6 + p[1], z + p[2]], [x + q[0], y + 0.6 + q[1], z + q[2]], 0.13, WHITE); }
  const glass = new THREE.Mesh(new THREE.SphereGeometry(r - 0.05, 32, 14, 0, TAU, 0, HALF), additive('#7fb8ff', 0.1)); k.put(glass, x, y + 0.6, z); k.fx(glass);
  B.torus(r - 0.6, 0.08, '#ff5fd0', x, y + 0.95, z, { r: [HALF, 0, 0], seg: 48, glow: 2.6 }); k.physics.cylinder(x, y + 3, z, 3, r + 0.4); stampLamp(x, z, 17, 1, '#ff8ae0');
  // sensor drone circles the dome
  const b = new Builder(); b.box(0.9, 0.3, 0.7, CREAM, 0, 0, 0, { bevel: 0.1 }); b.ball(0.15, '#4de3ff', 0, 0, 0.4, { glow: 3, d: 1 }); for (const s of [-1, 1]) { b.box(0.8, 0.04, 0.5, PANEL, s * 0.95, 0.12, 0); b.cyl(0.12, 0.18, 0.3, ORANGE, s * 0.3, -0.3, -0.2); } const drone = b.mesh(), beam = new THREE.Mesh(new THREE.ConeGeometry(1.5, 5, 18, 1, true).translate(0, -2.5, 0), additive('#59f0ff', 0.16)); drone.add(beam); k.put(drone, x, y + 6, z); k.fx(beam, x, z);
  k.ups.push((dt, t) => { const a = t * 0.3; drone.position.set(x + Math.cos(a) * 6.6, y + 11.4 + Math.sin(t * 1.3) * 0.3, z + Math.sin(a) * 6.6); drone.rotation.y = -a; beam.material.opacity = 0.13 + Math.sin(t * 6) * 0.04; });
  habitat(k, -69.4, -17.6, 0.9, 6, 1.6); k.zoneSign(-66.6, -13.2, 'GREENHOUSE', 'Seed to Circuit', '#2c6b3a'); k.hotspot({ id: 'farm', title: 'Seed to Circuit', action: 'Open', x: -69, z: -3.6, r: 3.2 }); k.lamp(-67.4, 0.2);
}

function certificateLab(k) {
  const { B } = k; habitat(k, -66, -58.6, 0.45, 9, 2, ['#1277b8', '#49c0f0']);
  // glass column with floating samples
  const x = -57.4, z = -59.4, y = height(x, z); B.cyl(2, 2.3, 0.7, ['#6d6488', '#c4bdd2'], x, y - 0.05, z, { seg: 24 }); B.cyl(2, 2, 0.5, WHITE, x, y + 6, z, { seg: 24 }); for (let i = 0; i < 6; i++) B.beam([x + Math.cos(i * 1.047) * 1.85, y + 0.6, z + Math.sin(i * 1.047) * 1.85], [x + Math.cos(i * 1.047) * 1.85, y + 6, z + Math.sin(i * 1.047) * 1.85], 0.14, STEEL); for (const h of [0.75, 5.9]) B.torus(1.7, 0.08, CYAN, x, y + h, z, { r: [HALF, 0, 0], seg: 32, glow: 2.4 });
  const tube = k.put(new THREE.Mesh(new THREE.CylinderGeometry(1.72, 1.72, 5.3, 28, 1, true), additive('#7fd8ff', 0.1)), x, y + 3.3, z); k.fx(tube); k.physics.cylinder(x, y + 3, z, 3, 2.1); stampLamp(x, z, 10, 1, CYAN);
  const n = 9, blobs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 3), toon({ emissive: '#bfe6ff', emissiveIntensity: 0.25 }, { name: 'blob', soft: true, vBegin: 'float bp = float(gl_InstanceID) * 1.7; transformed += normal * (sin(position.x * 3.0 + uTime * 1.6 + bp) * 0.09 + sin(position.y * 4.0 - uTime * 1.3 + bp) * 0.08);' }), n), o = new THREE.Object3D(), c = new THREE.Color(); blobs.frustumCulled = false; k.scene.add(blobs);
  k.ups.push((dt, t) => { for (let i = 0; i < n; i++) { const u = (t * 0.035 * (1 + (i % 3) * 0.35) + i / n) % 1, a = i * 2.4 + t * 0.2; o.position.set(x + Math.cos(a) * 0.75 * (i % 4) * 0.4, y + 1.2 + u * 4.2, z + Math.sin(a) * 0.75 * (i % 4) * 0.4); o.scale.setScalar((0.26 + (i % 4) * 0.1) * Math.min(1, u * 8, (1 - u) * 8)); o.updateMatrix(); blobs.setMatrixAt(i, o.matrix); blobs.setColorAt(i, c.set(i % 4 === 1 && u > 0.5 ? '#ff8a8a' : '#ffffff')); } blobs.instanceMatrix.needsUpdate = blobs.instanceColor.needsUpdate = true; });
  // centrifuge
  const cx = -50.6, cz = -56.4, cy = height(cx, cz), arm = new Builder(); B.cyl(0.9, 1.3, 0.9, ['#6d6488', '#c4bdd2'], cx, cy - 0.05, cz, { seg: 14 }); arm.cyl(0.4, 0.4, 0.5, ORANGE, 0, 0, 0, { seg: 12 }); for (let i = 0; i < 6; i++) { const a = i * 1.047, p = Math.cos(a), q = Math.sin(a); arm.beam([0, 0.25, 0], [p * 2.1, 0.25, q * 2.1], 0.14, STEEL); arm.cyl(0.26, 0.26, 0.85, i % 3 ? '#ffffff' : '#ff9a9a', p * 2.2, -0.2, q * 2.2, { seg: 10 }); arm.cyl(0.28, 0.28, 0.16, CYAN, p * 2.2, 0.6, q * 2.2, { seg: 10, glow: 1.4 }); } const spin = k.put(arm.mesh(), cx, cy + 1, cz); k.physics.cylinder(cx, cy + 0.8, cz, 0.8, 2.3); k.ups.push((dt, t) => { spin.rotation.y = t * 2.6 + Math.sin(t * 0.4) * 2; });
  k.zoneSign(-51.4, -44.6, 'CERT LAB', 'OCR and QR verification', '#1d5f8a'); k.hotspot({ id: 'verify', title: 'AI Certificate Verification', action: 'Open', x: -60, z: -50, r: 3.2 }); k.lamp(-64.4, -46.4);
}

function tracking(k) {
  const { B } = k, x = 66, z = -60, y = height(x, z); B.at(x, y, z, 0, () => { B.cyl(2.4, 3, 1.2, ['#6d6488', '#c4bdd2'], 0, -0.1, 0, { seg: 8 }); B.cyl(1, 1.5, 3.6, WHITE, 0, 1, 0, { seg: 12 }); B.torus(1.2, 0.1, '#ff5a6a', 0, 4.2, 0, { r: [HALF, 0, 0], seg: 24, glow: 2.2 }); }); k.physics.cylinder(x, y + 2.6, z, 2.6, 2.4);
  watcher(k, { x, z, sign: [54, -45.6], range: 46, eye(e) { // a big dish instead of a camera
    e.add(new THREE.SphereGeometry(4.6, 28, 8, 0, TAU, 0, 0.95).scale(1, 0.75, 1).rotateX(-HALF).translate(0, 0, 4.1), ['#d8cce8', '#ffffff']); e.add(new THREE.SphereGeometry(4.5, 28, 8, 0, TAU, 0, 0.95).scale(1, 0.75, 1).rotateX(-HALF).rotateY(Math.PI).scale(1, 1, -1).translate(0, 0, 4.12), '#c9bfe0'); e.torus(3.72, 0.1, '#ff9a3c', 0, 0, 2.1, { seg: 40, glow: 1.2 });
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; e.beam([Math.cos(a) * 3.4, Math.sin(a) * 3.4, 2], [0, 0, 4.9], 0.1, STEEL); } e.ball(0.34, '#ff3a4a', 0, 0, 4.9, { glow: 3 }); e.box(1.4, 1.4, 1.6, ['#6d6488', '#a79fc0'], 0, -0.7, -0.4); } });
  habitat(k, 55.4, -60.4, 0.35, 7, 1.7, ['#6a4fd0', '#b39bff']); k.zoneSign(51.4, -50.6, 'TRACKING STATION', 'Gen-Z SaaS Task Tracker', '#4a3d86'); k.hotspot({ id: 'tasks', title: 'Gen-Z SaaS Task Tracker', action: 'Open', x: 60.6, z: -50.4, r: 3.2 }); k.lamp(69, -49.4);
}

function observatory(k) {
  const { B } = k, x = MOUND.x, z = MOUND.z - 1.5, y = height(x, z); B.cyl(4, 4.4, 2, ['#bfb4d8', '#f4effa'], x, y - 0.2, z, { seg: 24 }); B.torus(4.05, 0.1, '#ffb36a', x, y + 1.7, z, { r: [HALF, 0, 0], seg: 40, glow: 2.2 }); for (let i = 0; i < 10; i++) { const a = i * 0.628; B.box(0.8, 0.7, 0.12, '#ffe0a0', x + Math.sin(a) * 4.1, y + 0.6, z + Math.cos(a) * 4.1, { r: [0, a, 0], glow: 1.4 }); } B.box(1.5, 1.7, 0.3, ORANGE, x, y - 0.1, z + 4.15);
  const d = new Builder(), gap = 0.36; d.add(new THREE.SphereGeometry(3.9, 28, 12, gap, TAU - gap * 2, 0, HALF).rotateY(-HALF), ['#c4bdd2', '#ffffff']); for (const s of [-1, 1]) d.add(new THREE.TorusGeometry(3.94, 0.13, 6, 16, HALF).rotateY(-HALF + s * gap + Math.PI * 0), '#ff9a3c'); d.cyl(0.62, 0.8, 5, ['#1f2a5f', '#4460c0'], 0, -1, 0, { seg: 16 }); d.parts[d.parts.length - 1].applyMatrix4(new THREE.Matrix4().makeRotationX(0.75).setPosition(0, 1.6, 0.4)); d.cyl(0.6, 0.6, 0.1, '#8fe0ff', 0, 4, 0, { seg: 16, glow: 2 }); d.parts[d.parts.length - 1].applyMatrix4(new THREE.Matrix4().makeRotationX(0.75).setPosition(0, 1.6, 0.4));
  const dome = k.put(d.mesh(), x, y + 1.8, z); k.ups.push((dt, t) => { dome.rotation.y = Math.sin(t * 0.13) * 1.1 + 0.3; }); k.physics.cylinder(x, y + 2, z, 2.4, 4.3);
  const gx = x + 6.2, gz = z + 4.6, gy = height(gx, gz); B.at(gx, gy, gz, CAM_YAW, () => { B.cyl(0.8, 1, 0.9, STONE, 0, -0.2, 0, { seg: 8 }); B.cyl(0.5, 0.56, 0.45, ['#1f2a5f', '#33458f'], 0, 0.7, 0, { seg: 16 }); B.box(1.6, 0.1, 1.6, ['#2a3a80', '#4460c0'], 0, 1.15, 0, { r: [0, 0.78, 0] }); B.box(0.04, 0.6, 0.04, '#ffc43a', 0.8, 0.7, 0.3); }); k.physics.cylinder(gx, gy + 0.6, gz, 0.6, 1);
  stampLamp(x, z, 13, 1, '#ffc98a'); k.zoneSign(17.2, -12.6, 'OBSERVATORY', 'Education, CGPA 8.02', '#8a3d63'); k.hotspot({ id: 'education', title: 'Education', action: 'Read', x: x - 1.4, z: z + 7, r: 3.2 });
}

function launchPad(k) {
  const { B } = k, x = -32, z = -20, y = height(x, z), H = k.hooks;
  B.cyl(5.2, 5.6, 0.36, ['#5b4c7c', '#8f86ad'], x, y - 0.1, z, { seg: 8 }); B.cyl(3.4, 3.4, 0.08, INK, x, y + 0.26, z, { seg: 24 }); B.torus(3.6, 0.1, '#ff9a3c', x, y + 0.34, z, { r: [HALF, 0, 0], seg: 40, glow: 2.4 }); k.physics.cylinder(x, y + 0.1, z, 0.16, 5);
  // service tower
  const tx = x - 4, tz = z - 2.4; for (const a of [-0.8, 0.8]) for (const c of [-0.8, 0.8]) B.box(0.2, 11, 0.2, ['#c9480c', '#ff8a2a'], tx + a, y, tz + c); for (let i = 0; i < 6; i++) { const h = y + 0.6 + i * 1.8; B.box(1.8, 0.14, 1.8, '#8f86ad', tx, h, tz); for (const s of [-0.8, 0.8]) { B.beam([tx - 0.8, h, tz + s], [tx + 0.8, h + 1.8, tz + s], 0.1, '#ff8a2a'); B.beam([tx + s, h, tz + 0.8], [tx + s, h + 1.8, tz - 0.8], 0.1, '#ff8a2a'); } } B.ball(0.2, '#ff3a4a', tx, y + 11.6, tz, { glow: 4, d: 1 }); k.solid(tx, y, tz, 1, 5, 1);
  const arm = new Builder(); arm.box(3, 0.3, 0.6, ['#c9480c', '#ff8a2a'], 1.5, 0, 0); arm.box(0.3, 0.6, 0.9, STEEL, 3, -0.15, 0); const swing = k.put(arm.mesh(), tx + 0.8, y + 7, tz + 0.4, -0.45);
  // rocket
  const r = new Builder(), S = { seg: 22 }; r.cyl(1.05, 1.15, 5.4, ['#e0d6ec', '#ffffff'], 0, 1.3, 0, S); r.cyl(1.07, 1.07, 0.7, ORANGE, 0, 3.4, 0, S); const nose = new THREE.LatheGeometry([[1.05, 0], [0.95, 0.8], [0.7, 1.6], [0.36, 2.3], [0, 2.8]].map(([a, b]) => new THREE.Vector2(a, b)), 22); r.add(nose, ORANGE, 0, 6.7, 0); r.cyl(0.6, 0.95, 0.8, INK, 0, 0.6, 0, S);
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4, w = new THREE.Shape([[0, 0], [1.5, -1.3], [1.5, -0.4], [0, 2.4]].map((p) => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(w, { depth: 0.18, bevelEnabled: false }).translate(1, 1.7, -0.09).rotateY(a); r.add(g, ORANGE); }
  for (const [h, rr] of [[5.6, 0.44], [4.6, 0.3]]) { r.cyl(rr, rr, 0.16, ORANGE, 0, h - 0.08, 1.03, { r: [HALF, 0, 0], seg: 18 }); r.cyl(rr * 0.72, rr * 0.72, 0.2, '#8fe0ff', 0, h - 0.1, 1.06, { r: [HALF, 0, 0], seg: 18, glow: 1.6 }); }
  const rocket = new THREE.Group(), body = r.mesh(); body.rotation.y = CAM_YAW; rocket.add(body); const label = board(0.7, 2.2, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f2a5f'; g.save(); g.translate(w / 2, h / 2); g.rotate(-HALF); g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, 'YOGESH-1', 0, 6, h * 0.94, 90); g.restore(); }, 120); label.position.set(Math.sin(CAM_YAW) * 1.16, 2.3, Math.cos(CAM_YAW) * 1.16); label.rotation.y = CAM_YAW; rocket.add(label);
  const flame = new THREE.Group(), outer = new THREE.Mesh(new THREE.ConeGeometry(0.85, 6, 16, 1, true).translate(0, 3, 0), additive('#ff8a2a', 0.75)), inner = new THREE.Mesh(new THREE.ConeGeometry(0.48, 3.6, 16, 1, true).translate(0, 1.8, 0), additive('#fff0c0', 0.95)); flame.add(outer, inner); flame.position.y = 0.7; flame.scale.set(1, -1, 1); rocket.add(flame); flame.visible = false; k.put(rocket, x, y + 0.3, z); k.physics.cylinder(x, y + 4, z, 4, 1.2);
  stampLamp(x, z, 13, 1, '#ffb36a'); for (const s of [0, 1, 2, 3]) { const a = s * HALF + 0.5; k.lamp(x + Math.cos(a) * 9.6, z + Math.sin(a) * 9.6, 0, '#ff8a5a'); }
  let t0 = -1, last = -1; const smoke = (n, s) => { for (let i = 0; i < n; i++) k.particles.smoke(x, y + 0.4, z, s, ['#ffffff', '#e9dcee', '#ffd9b8'][i % 3], 7 + Math.random() * 5); };
  k.ups.push((dt, t) => {
    if (t0 < 0) { rocket.position.y = y + 0.3; return; } t0 += dt; const T = t0 - 3.2, sec = Math.ceil(-T);
    if (T < 0) { if (sec !== last) { last = sec; if (sec <= 3) { H.ui.race({ big: String(sec) }); H.audio.beep(false); } } swing.rotation.y = -0.45 - Math.min(1, t0 / 2) * 1.5; if (T > -1.4) { flame.visible = true; flame.scale.set(0.6, -0.4 - Math.random() * 0.2, 0.6); H.shake(0.12); if (Math.random() < 0.8) smoke(2, 1); } return; }
    if (last !== 0) { last = 0; H.ui.race({ big: 'LIFT-OFF' }); H.audio.beep(true); H.audio.rumble(8); setTimeout(() => H.ui.race(null), 1300); H.unlock('launch'); H.wide(1.5); }
    const up = T < 9, h = up ? 0.9 * T * T * (1 + T * 0.13) : Math.max(0, 0.62 * (19 - T) ** 2); // goes up, then comes back and lands on its tail
    rocket.position.y = y + 0.3 + h; rocket.rotation.y = up ? Math.sin(T) * 0.05 : 0; rocket.visible = h < 110; const burn = up || T < 18.9; flame.visible = burn; flame.scale.set(1 + Math.random() * 0.2, -(up ? 1.15 : 0.85) - Math.random() * 0.3, 1 + Math.random() * 0.2);
    if (h < 16 && burn) { smoke(h < 8 ? 3 : 1, 1.15); H.shake(0.32 * (1 - h / 16)); H.blast?.(x, z, dt); } else if (up && h < 60) k.particles.smoke(x, rocket.position.y, z, 0.8, '#fff1e2', 1);
    if (H.look) H.look.y = Math.min(18, h); if (T > 4.5 && last === 0) { last = -2; H.wide(1); H.look = null; } if (T > 14.6 && last === -2) { last = -3; H.audio.rumble(4.4); } if (T >= 19) { t0 = -1; last = -1; flame.visible = false; rocket.visible = true; H.audio.hit('stone', 10); H.shake(0.3); smoke(10, 1); }
    if (T > 19 - 1) swing.rotation.y = -0.45;
  });
  k.zoneSign(-22.4, -12.6, 'LAUNCH PAD', 'Press Enter to launch', '#b5482a'); k.hotspot({ id: 'launch', title: 'Rocket YOGESH-1', action: 'Launch', x: -23.4, z: -8.6, r: 3.2, run: () => { if (t0 < 0) { t0 = 0; last = -1; H.look = { x, y: 0, z }; } } });
}

function antenna(k) {
  const { B } = k, x = 5.6, z = 80, y = height(x, z), H = 15; B.cyl(3, 3.4, 0.6, ['#6d6488', '#c4bdd2'], x, y - 0.1, z, { seg: 6 });
  const at = (i, h) => { const w = 2 * (1 - h / H) + 0.22, a = i * 2.094 + 0.3; return [x + Math.cos(a) * w, y + 0.4 + h, z + Math.sin(a) * w]; }; for (let i = 0; i < 3; i++) { B.beam(at(i, 0), at(i, H), 0.2, i % 2 ? ORANGE[1] : CREAM); for (let h = 0; h < H - 1; h += 2.1) { B.beam(at(i, h), at((i + 1) % 3, h), 0.12, CREAM); B.beam(at(i, h), at((i + 1) % 3, h + 2.1), 0.1, '#ff9a3c'); } } B.ball(0.42, '#ff5a6a', x, y + H + 1, z, { glow: 4 }); k.physics.cylinder(x, y + 3, z, 3, 2); stampLamp(x, z, 12, 1, '#ff9a8a');
  const rings = Array.from({ length: 4 }, () => { const m = k.put(new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 6, 64).rotateX(HALF), additive('#7fd8ff', 0.6)), x, y + H + 1, z); return k.fx(m); }); k.ups.push((dt, t) => rings.forEach((m, i) => { const u = (t * 0.28 + i / 4) % 1; m.scale.set(0.6 + u * 12, 1, 0.6 + u * 12); m.material.opacity = 0.75 * (1 - u) ** 1.5; m.position.y = y + H + 1 - u * 3.5; }));
  for (const [a, c, s, q] of [[-7, 79, 1, 0.5], [-3.6, 82.6, 0.7, 0.2]]) { const h = height(a, c); B.at(a, h, c, q, () => { B.cyl(0.18 * s, 0.3 * s, 1.8 * s, STEEL, 0, 0, 0); B.add(new THREE.SphereGeometry(1.9 * s, 20, 6, 0, TAU, 0, 0.9), WHITE, 0, 3.1 * s, 0.9 * s, { r: [Math.PI + 0.85, 0, 0] }); B.beam([0, 2 * s, 0], [0, 2.7 * s, 1.5 * s], 0.08, STEEL); B.ball(0.14, CYAN, 0, 2.7 * s, 1.5 * s, { glow: 3, d: 1 }); }); k.physics.cylinder(a, h + 1, c, 1, 0.5); }
  habitat(k, -6.6, 70.4, 0.8, 5.4, 1.5); k.zoneSign(6.2, 63.6, 'ANTENNA', 'Say hello', '#1d5f8a'); k.hotspot({ id: 'contact', title: 'Get in touch', action: 'Open', x: 0.6, z: 73, r: 3.4 }); k.lamp(-4.6, 62.6); k.lamp(9.8, 71.4);
}

function solarField(k) {
  const { B } = k, P = [[-13, -24], [-13.6, -29], [-14.4, -34], [-15.4, -39], [34, 18], [39.6, 17.4], [45, 16], [-36, 18], [-42, 16]], g = new Builder(); g.box(4.4, 0.12, 2.5, ['#e9e2f2', '#ffffff'], 0, -0.1, 0); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) g.box(0.98, 0.06, 1.1, PANEL, -1.56 + i * 1.04, 0.02, -0.58 + j * 1.16, { bevel: 0.01, glow: 0.25 });
  const geo = g.geometry(), m = new THREE.InstancedMesh(geo, toon({ vertexColors: true }, { name: 'solar', glow: true }), P.length), o = new THREE.Object3D(); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; k.scene.add(m); P.forEach(([x, z]) => { const y = height(x, z); B.cyl(0.1, 0.14, 1.9, STEEL, x, y - 0.2, z); k.physics.cylinder(x, y + 1, z, 1, 0.5); });
  k.ups.push((dt, t) => { P.forEach(([x, z], i) => { o.position.set(x, height(x, z) + 1.8, z); o.rotation.set(0.5 + Math.sin(t * 0.12 + i * 0.1) * 0.2, 0.5 + Math.sin(t * 0.09 + i * 0.13) * 0.7, 0, 'YXZ'); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; });
}

function wilds(k) { // crystals, boulders, rovers, satellites and meteors
  const { rnd, R } = k, spots = []; const free = (x, z, r) => coast(x, z) > 5 && roadDistance(x, z) > r && clearing(x, z) > r && Math.hypot(x - MOUND.x, z - MOUND.z) > 9;
  const geo = new THREE.ConeGeometry(0.34, 1.5, 5, 1).translate(0, 0.7, 0), list = []; for (let i = 0; i < 900 && spots.length < 34; i++) { const x = rnd(-95, 95), z = rnd(-90, 90); if (!free(x, z, 1.6) || spots.some((s) => Math.hypot(s[0] - x, s[1] - z) < 9)) continue; const c = ['#6fe0ff', '#c08aff', '#ff7ad0', '#7dffc8'][Math.floor(R() * 4)]; spots.push([x, z]); stampLamp(x, z, 5.5, 1, c); for (let j = 0; j < 6; j++) list.push([x + rnd(-0.8, 0.8), z + rnd(-0.8, 0.8), rnd(0.5, 1.7) * (j ? 0.7 : 1.25), rnd(-0.45, 0.45), rnd(-0.45, 0.45), c]); k.physics.cylinder(x, height(x, z) + 0.5, z, 0.5, 0.8); }
  const m = new THREE.InstancedMesh(geo, toon({ flatShading: true }, { name: 'crystal', fColor: 'gEmit += diffuseColor.rgb * (0.35 + 0.75 * uNight) * (0.75 + 0.45 * sin(uTime * 1.5 + vWPos.x * 0.35 + vWPos.z * 0.27));' }), list.length), o = new THREE.Object3D(), c = new THREE.Color(); list.forEach(([x, z, s, a, b, col], i) => { o.position.set(x, height(x, z) - 0.1, z); o.rotation.set(a, i, b); o.scale.set(s * 0.8, s, s * 0.8); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(col)); }); m.castShadow = true; m.computeBoundingSphere(); k.scene.add(m);
  for (let i = 0, n = 0; i < 1500 && n < 170; i++) { const x = rnd(-100, 100), z = rnd(-96, 96); if (!free(x, z, 0.8)) continue; k.foliage.rock(x, z, n % 9 ? rnd(0.15, 0.6) : rnd(0.8, 1.7)); n++; }
  // service rovers on their rounds
  [['rover', 'white'], ['rover', 'yellow']].forEach(([s, p], i) => { const [cx, cz, r, n] = i ? [24, -25, 11.4, 1] : [-32, -20, 16.6, 1], pts = Array.from({ length: 48 }, (_, j) => { const a = (j / 48) * TAU * (i ? 1 : -1), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; return [x, height(x, z), z]; }), path = loop(pts), g = carGeometry(s, p); for (let q = 0; q < n; q++) { const b = new THREE.Mesh(g, new Builder().box(1, 1, 1, '#fff').mesh().material); b.castShadow = b.receiveShadow = true; createMover(k, { mesh: b, path, speed: 3.4, start: (q * path.length) / n, body: [0.95, 0.75, 1.75], tilt: true }); } });
  // satellites overhead
  for (let i = 0; i < 3; i++) { const b = new Builder(); b.box(0.9, 0.9, 1.3, GOLD, 0, -0.45, 0); for (const s of [-1, 1]) for (let j = 0; j < 3; j++) b.box(0.95, 0.06, 1.2, PANEL, s * (1.2 + j * 1.05), 0, 0, { bevel: 0.01, glow: 0.4 }); b.ball(0.12, '#ff4a5a', 0, -0.6, 0.4, { d: 1, glow: 4 }); b.add(new THREE.SphereGeometry(0.6, 14, 5, 0, TAU, 0, 0.9), WHITE, 0, -0.9, 0); const s = b.mesh(); s.scale.setScalar(0.6); k.scene.add(s); k.ups.push((dt, t) => { const a = t * 0.07 + i * 2.1, r = 46 + i * 13; s.position.set(Math.cos(a) * r, 12 + i * 1.5, Math.sin(a * (i % 2 ? -1 : 1)) * r); s.rotation.set(0.2, -a, 0.25); }); }
  // meteors
  const trail = new THREE.Mesh(new THREE.ConeGeometry(0.32, 11, 8, 1, true).translate(0, 5.5, 0), additive('#ffc98a', 0.8)), head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 1), new THREE.MeshBasicMaterial({ color: '#fff6e0' })), met = new THREE.Group(), dir = new THREE.Vector3(0.45, 1, -0.5).normalize(); met.add(trail, head); trail.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); k.scene.add(met); let at = new THREE.Vector3(), u = 9, wait = 4;
  k.ups.push((dt, t, car) => { if (u >= 1) { met.visible = false; wait -= dt; if (wait < 0 && G.uReveal.value > 500) { for (let i = 0; i < 12; i++) { const a = Math.random() * TAU, r = 13 + Math.random() * 14; at.set(car.x + Math.cos(a) * r, 0, car.z + Math.sin(a) * r); if (coast(at.x, at.z) > 6 && roadDistance(at.x, at.z) > 3 && clearing(at.x, at.z) > 2) { at.y = height(at.x, at.z); u = 0; break; } } wait = 4.5 + Math.random() * 5; } return; }
    u += dt / 0.8; met.visible = true; met.position.copy(at).addScaledVector(dir, (1 - u) * 42); if (u >= 1) { for (let i = 0; i < 16; i++) k.particles.dust(at.x, at.y, at.z, 2.4, i % 3 ? '#e6cfd2' : '#ffb36a'); k.particles.ring(at.x, at.y, at.z, '#ffd9b0'); k.hooks.audio.hit('stone', 7); k.hooks.shake(0.1); } });
}

export const MOON = [space, landingPad, missionLog, greenhouse, certificateLab, tracking, observatory, launchPad, (k) => skillYard(k, 68, 45, { name: 'CARGO YARD', sign: [-9.4, -9.2], spot: [-2, -8.6], lamps: [[9.4, -9.6], [-11.6, 2], [11, 8]] }), (k) => awards(k, -56, 53, { name: 'CRATER ARENA', suits: true, sign: [10.4, -8.4] }), antenna, solarField, wilds, (k) => motes(k, 200)];
