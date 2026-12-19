// Things that follow a path: traffic, trains, rovers, boats.
import { lerp } from './math.js';
import { STEP } from '../core/physics.js';

/** Closed loop of [x, z] or [x, y, z] points, resampled to even spacing. */
export function loop(pts, step = 0.5) {
  const P = pts.map((p) => (p.length === 2 ? [p[0], 0, p[1]] : p)), out = []; let carry = 0;
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); let d = carry;
    for (; d < L; d += step) out.push([0, 1, 2].map((c) => lerp(a[c], b[c], d / L))); carry = d - L;
  }
  return { p: out, n: out.length, step, length: out.length * step };
}
export function poseAt(path, s, o) {
  const at = (v, c) => { const u = (((v / path.step) % path.n) + path.n) % path.n, i = Math.floor(u), f = u - i; return lerp(path.p[i % path.n][c], path.p[(i + 1) % path.n][c], f); };
  o.x = at(s, 0); o.y = at(s, 1); o.z = at(s, 2); const dx = at(s + 0.9, 0) - at(s - 0.9, 0), dz = at(s + 0.9, 2) - at(s - 0.9, 2), dy = at(s + 0.9, 1) - at(s - 0.9, 1);
  o.yaw = Math.atan2(dx, dz); o.pitch = -Math.atan2(dy, Math.hypot(dx, dz)); return o;
}
/** Grid route with rounded corners, shifted to the left-hand lane. */
export function lane(nodes, off, r = 4.5) {
  const n = nodes.length, out = [], dir = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
  for (let i = 0; i < n; i++) {
    const p = nodes[i], d = dir(nodes[(i + n - 1) % n], p), e = dir(p, nodes[(i + 1) % n]), c = [p[0] + (d[1] + e[1]) * off, p[1] - (d[0] + e[0]) * off];
    for (let k = 0; k <= 8; k++) { const t = k / 8, A = [c[0] - d[0] * r, c[1] - d[1] * r], B = [c[0] + e[0] * r, c[1] + e[1] * r]; out.push([0, 1].map((m) => (1 - t) ** 2 * A[m] + 2 * t * (1 - t) * c[m] + t * t * B[m])); }
  }
  return out;
}

/** body: half extents of a box that pushes props and the car. Vehicles with a body stop for what is ahead of them. */
export function createMover(k, { mesh, path, speed, start = 0, y = 0, body, gap = 7.5, tilt = false, onPose }) {
  const m = { s: start, s0: start, v: speed, speed, path, held: 0, id: (k.movers ||= []).length }, o = {}; k.movers.push(m); poseAt(path, start, o); m.x = o.x; m.z = o.z;
  const rb = body && k.physics.mover(...body), ahead = (x, z, reach, wide) => { const dx = x - o.x, dz = z - o.z, f = dx * Math.sin(o.yaw) + dz * Math.cos(o.yaw), s = Math.abs(dx * Math.cos(o.yaw) - dz * Math.sin(o.yaw)); return f > 0 && f < reach && s < wide; };
  k.steps.push((car) => {
    let want = speed; poseAt(path, m.s, o); m.x = o.x; m.z = o.z;
    if (body) {
      if (ahead(car.x, car.z, gap, 2.3)) { want = 0; m.held += STEP; } else m.held = 0;
      for (const q of k.movers) if (q !== m && q.body && (q.path === path || q.id < m.id) && ahead(q.x, q.z, q.path === path ? gap : gap - 1, q.path === path ? 1.6 : 2.2)) want = 0;
    }
    m.v += Math.max(-14 * STEP, Math.min(6 * STEP, want - m.v)); m.s0 = m.s; m.s += m.v * STEP;
    if (rb) { poseAt(path, m.s, o); rb.setNextKinematicTranslation({ x: o.x, y: o.y + y + body[1] + 0.2, z: o.z }); rb.setNextKinematicRotation({ x: 0, y: Math.sin(o.yaw / 2), z: 0, w: Math.cos(o.yaw / 2) }); }
  });
  m.body = !!body; const q = {};
  k.ups.push((dt, t, car, a) => { poseAt(path, lerp(m.s0, m.s, a), q); mesh.position.set(q.x, q.y + y, q.z); mesh.rotation.set(tilt ? q.pitch : 0, q.yaw, 0, 'YXZ'); onPose?.(m, t, dt); });
  k.scene.add(mesh); return m;
}
