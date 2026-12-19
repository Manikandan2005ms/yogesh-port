import * as THREE from 'three';
import { Builder } from '../render/builder.js';
import { board, DISPLAY } from '../render/text.js';
import { ROADS, WORLD } from '../world/layout.js';
import { sampleRoad, height } from '../world/terrain.js';

const COUNT = 14;
export const formatTime = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, '0')}`;

const KEY = WORLD.id === 'island' ? 'yogeshwaran-best' : `yogeshwaran-best-${WORLD.id}`;
/** Lap around the map on its ring road, against your own best time. */
export function createRace({ scene, physics, vehicle, ui, audio, particles, onFinish }) {
  const ring = sampleRoad(ROADS[0], 1), n = ring.length, [sx, sz] = WORLD.race.at, start = ring.reduce((b, [x, z], i) => (Math.hypot(x - sx, z - sz) < Math.hypot(ring[b][0] - sx, ring[b][1] - sz) ? i : b), 0);
  const gates = Array.from({ length: COUNT }, (_, i) => { const k = (start + Math.round((i * n) / COUNT)) % n, [x, z] = ring[k], [a, b] = ring[(k + 2) % n]; return { x, z, yaw: Math.atan2(a - x, b - z) }; });
  const S = gates[0], side = (g, d) => [g.x + Math.cos(g.yaw) * d, g.z - Math.sin(g.yaw) * d];

  const B = new Builder();
  for (const s of [-1, 1]) { const [x, z] = side(S, s * 4.4), y = height(x, z); B.box(0.5, 5.4, 0.5, ['#2b2440', '#5a4d7a'], x, y - 0.1, z, { r: [0, S.yaw, 0] }); for (let i = 0; i < 5; i++) B.box(0.54, 0.42, 0.54, '#fff1d6', x, y + 0.4 + i, z, { r: [0, S.yaw, 0] }); physics.box(x, y + 2.6, z, 0.28, 2.7, 0.28, S.yaw); }
  B.at(S.x, 0, S.z, S.yaw, () => B.box(9.4, 1.5, 0.34, ['#b5283a', '#ee4a4a'], 0, 4.3, 0)); scene.add(B.mesh());
  for (const r of [0, Math.PI]) { const b = board(8.8, 1.2, (g, w, h) => { g.fillStyle = '#fff1d6'; g.fillRect(0, 0, w, h); g.fillStyle = '#2b2440'; const q = h / 4; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) { g.fillRect(j * q, i * q, q, q); g.fillRect(w - (j + 1) * q, i * q, q, q); } g.font = `800 ${h * 0.72}px ${DISPLAY}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(WORLD.race.sign, w / 2, h * 0.57); }, 70); b.position.set(S.x + Math.sin(S.yaw + r) * 0.2, 5.05, S.z + Math.cos(S.yaw + r) * 0.2); b.rotation.y = S.yaw + r; scene.add(b); }

  const flag = new THREE.Group(), g = new Builder();
  for (const s of [-1, 1]) { g.cyl(0.07, 0.09, 3.6, '#fff1d6', s * 4, 0, 0, { seg: 6 }); g.box(0.9, 0.7, 0.06, '#ffb52e', s * 4 - s * 0.45, 2.8, 0, { glow: 1.2 }); } flag.add(g.mesh());
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(8, 3.2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: {}, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }', fragmentShader: 'varying vec2 vUv; void main(){ gl_FragColor = vec4(vec3(1.0,0.6,0.15) * pow(1.0 - vUv.y, 2.2) * 0.7, 1.0); }' }));
  veil.position.y = 1.6; flag.add(veil); flag.visible = false; scene.add(flag);
  const show = (i) => { const c = gates[i % COUNT]; flag.position.set(c.x, height(c.x, c.z), c.z); flag.rotation.y = c.yaw; flag.visible = true; };

  let state = 'idle', time = 0, next = 0, count = 0;
  const stop = () => { state = 'idle'; flag.visible = false; ui.race(null); };
  return {
    hotspot: { id: 'race', title: WORLD.race.name, action: 'Race', x: side(S, -8.6)[0], z: side(S, -8.6)[1], r: 3 },
    ring,
    get state() { return state; }, get locked() { return state === 'count'; }, get next() { return gates[next % COUNT]; }, gates,
    start() { const b = [S.x - Math.sin(S.yaw) * 4, S.z - Math.cos(S.yaw) * 4]; vehicle.place(b[0], height(...b) + 1, b[1], S.yaw); state = 'count'; count = 3.2; time = 0; next = 1; show(1); },
    stop,
    update(dt, p) {
      if (state === 'count') { const c = Math.ceil(count); count -= dt; const d = Math.ceil(count); if (d !== c && d >= 0) { audio.beep(d === 0); } ui.race({ big: d > 0 ? String(Math.min(3, d)) : 'GO' }); if (count <= 0) state = 'run'; return; }
      if (state !== 'run') return;
      time += dt; const c = gates[next % COUNT]; ui.race({ time: formatTime(time), gate: `${next}/${COUNT}`, big: time < 0.8 ? 'GO' : '' });
      if (Math.hypot(p.x - c.x, p.z - c.z) < 5.2) {
        if (next === COUNT) { const best = Number(localStorage.getItem(KEY) || 0), record = !best || time < best; if (record) localStorage.setItem(KEY, time.toFixed(2)); particles.confetti(p.x, p.y, p.z); stop(); onFinish(time, record, record ? time : best); } else { next++; show(next); audio.beep(true); }
      }
    },
  };
}
