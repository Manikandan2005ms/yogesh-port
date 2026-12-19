import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { toon } from './materials.js';
import { G } from './env.js';
import { height } from '../world/terrain.js';
import { WORLD } from '../world/layout.js';

/** Small tumbling chips used for dust, splashes and confetti. */
export function createParticles(scene, max = 420) {
  const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), toon({}, { name: 'plain', soft: true }), max), o = new THREE.Object3D(), c = new THREE.Color(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
  const list = Array.from({ length: max }, () => ({ life: 0 })); let head = 0;
  for (let i = 0; i < max; i++) { mesh.setMatrixAt(i, zero); mesh.setColorAt(i, c.set('#fff')); }
  mesh.frustumCulled = false; scene.add(mesh);
  const emit = (p) => { const i = head; head = (head + 1) % max; Object.assign(list[i], { vx: 0, vy: 0, vz: 0, g: 0, drag: 2, flat: 1, floor: -99 }, p); list[i].max = p.life; mesh.setColorAt(i, c.set(p.color)); mesh.instanceColor.needsUpdate = true; };
  const r = (k) => (Math.random() - 0.5) * 2 * k;
  return {
    dust: (x, y, z, k = 1, color = '#ffb880') => emit({ x: x + r(0.2), y: y + 0.1, z: z + r(0.2), vx: r(1.1), vy: 0.7 + Math.random() * 1.1 * k, vz: r(1.1), life: 0.45 + Math.random() * 0.45, size: 0.17 * k + Math.random() * 0.1, color }),
    steam: (x, y, z) => emit({ x, y, z, vx: r(0.2), vy: 0.9, vz: r(0.2), drag: 0.3, life: 1.5, size: 0.17, color: '#fff6ee' }),
    smoke: (x, y, z, s = 1, color = '#f3e6ee', v = 6) => { const a = Math.random() * 6.28; emit({ x, y, z, vx: Math.cos(a) * v, vy: Math.random() * 1.2, vz: Math.sin(a) * v, drag: 1.5, life: 1.2 + Math.random() * 1.2, size: (0.5 + Math.random() * 0.6) * s, color }); },
    ring(x, y, z, color) { for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.283; emit({ x: x + Math.cos(a) * 1.1, y: y + 0.15, z: z + Math.sin(a) * 1.1, vx: Math.cos(a) * 5, vy: 0.6, vz: Math.sin(a) * 5, drag: 3.2, life: 0.75, size: 0.24, color }); } },
    splash(x, z, n = 46) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = 1 + Math.random() * 4; emit({ x, y: -0.8, z, vx: Math.cos(a) * s * (n < 20 ? 0.5 : 1), vy: (4 + Math.random() * 6) * (n < 20 ? 0.5 : 1), vz: Math.sin(a) * s, g: 15, drag: 0.4, life: 0.8 + Math.random() * 0.5, size: 0.1 + Math.random() * 0.15, color: i % 3 ? '#e9fffb' : '#7fe6d6' }); } },
    confetti(x, y, z) { const C = ['#ffc43a', '#ee4a6a', '#2fa8a0', '#5b78e0', '#8ac04a', '#fff1d6']; for (let i = 0; i < 90; i++) emit({ x: x + r(1), y: y + 0.6, z: z + r(1), vx: r(5), vy: 6 + Math.random() * 8, vz: r(5), g: 11, drag: 1.1, life: 1.7 + Math.random() * 1.3, size: 0.12, flat: 0.15, floor: 0.05, color: C[i % 6] }); },
    update(dt) {
      let any = false;
      for (let i = 0; i < max; i++) {
        const p = list[i]; if (p.life <= 0) continue; any = true; p.life -= dt;
        if (p.life <= 0) { mesh.setMatrixAt(i, zero); continue; }
        const d = Math.exp(-p.drag * dt); p.vx *= d; p.vz *= d; p.vy = p.vy * d - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        const k = p.life / p.max, s = p.size * Math.min(1, (1 - k) * 9 + 0.3) * Math.min(1, k * 2.2); o.position.set(p.x, p.y, p.z); o.rotation.set(p.life * 5 + i, p.life * 7, i); o.scale.set(s, s * p.flat, s); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix);
      }
      if (any) mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

/** Tyre marks: independent quads in a ring buffer, fading with age. */
export function createTracks(scene, max = 520) {
  const pos = new Float32Array(max * 12), birth = new Float32Array(max * 4).fill(-99), idx = [];
  for (let i = 0; i < max; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aBirth', new THREE.BufferAttribute(birth, 1)); g.setIndex(idx);
  const mat = toon({ color: { island: '#6e2a1c', city: '#07060f', moon: '#4a3460' }[WORLD.id], transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }, {
    name: 'tracks', grow: false, vHead: 'attribute float aBirth; varying float vB;', vNormal: 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);', vBegin: 'vB = aBirth;', fHead: 'varying float vB;', fColor: 'diffuseColor.a = 0.34 * (1.0 - smoothstep(4.0, 9.0, uTime - vB));',
  });
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 2; scene.add(m);
  let head = 0; const last = [null, null];
  return {
    add(side, x, z, dx, dz, on) {
      if (!on) { last[side] = null; return; }
      const L = last[side]; if (L && Math.hypot(L.x - x, L.z - z) < 0.35) return;
      const w = 0.15, n = { x, z, ax: x + dz * w, az: z - dx * w, bx: x - dz * w, bz: z + dx * w };
      if (L && Math.hypot(L.x - x, L.z - z) < 2.5) {
        const i = head; head = (head + 1) % max; const y = (a, b) => height(a, b) + 0.035;
        pos.set([L.ax, y(L.ax, L.az), L.az, L.bx, y(L.bx, L.bz), L.bz, n.ax, y(n.ax, n.az), n.az, n.bx, y(n.bx, n.bz), n.bz], i * 12); birth.fill(G.uTime.value, i * 4, i * 4 + 4);
        g.attributes.position.needsUpdate = g.attributes.aBirth.needsUpdate = true;
      }
      last[side] = n;
    },
  };
}

// Miniature look: soft blur towards the top and bottom edges, light vignette.
const TILT = {
  uniforms: { tDiffuse: { value: null }, uPx: { value: new THREE.Vector2() }, uBlur: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; uniform vec2 uPx; uniform float uBlur; varying vec2 vUv;
    void main(){
      float e = abs(vUv.y - 0.48) * 2.0, r = smoothstep(0.5, 1.15, e) * 5.0 * uBlur; vec4 c = texture2D(tDiffuse, vUv);
      if (r > 0.2) { float w = 1.0; for (int i = 1; i < 13; i++) { float a = float(i) * 2.39996, d = sqrt(float(i) / 12.0) * r; c += texture2D(tDiffuse, vUv + vec2(cos(a), sin(a)) * d * uPx); w += 1.0; } c /= w; }
      vec2 q = vUv - 0.5; c.rgb *= 1.0 - dot(q, q) * 0.28; gl_FragColor = vec4(c.rgb, 1.0);
    }`,
};

export function createPost(renderer, scene, camera) {
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 2 }), comp = new EffectComposer(renderer, rt);
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), WORLD.id === 'city' ? 0.24 : 0.3, 0.5, 1.15), tilt = new ShaderPass(TILT);
  const full = bloom.setSize.bind(bloom); bloom.setSize = (w, h) => full(w / 2, h / 2); // half-resolution glow
  comp.addPass(new RenderPass(scene, camera)); comp.addPass(bloom); comp.addPass(tilt); comp.addPass(new OutputPass());
  return {
    enabled: true,
    resize(w, h, dpr) { comp.setPixelRatio(dpr); comp.setSize(w, h); tilt.uniforms.uPx.value.set(1 / w, 1 / h); },
    render() { if (this.enabled) comp.render(); else renderer.render(scene, camera); },
  };
}
