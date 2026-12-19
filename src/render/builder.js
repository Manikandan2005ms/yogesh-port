import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { props, statics } from './materials.js';

const E = new THREE.Euler(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const A = new THREE.Color(), C = new THREE.Color();

/** Collects coloured primitives and merges them, so a whole zone costs one draw call. */
export class Builder {
  constructor() { this.parts = []; this.m = new THREE.Matrix4(); }
  at(x, y, z, yaw, fn, scale = 1) {
    const keep = this.m.clone();
    this.m.multiply(new THREE.Matrix4().compose(V.set(x, y, z), Q.setFromEuler(E.set(0, yaw, 0)), S.setScalar(scale)));
    fn(this); this.m.copy(keep); return this;
  }
  // color: '#hex' or ['#bottom', '#top']. o: { r: [x,y,z], glow, s }
  add(geo, color, x = 0, y = 0, z = 0, o = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    g.computeBoundingBox();
    const { min, max } = g.boundingBox, n = g.attributes.position.count, col = new Float32Array(n * 3);
    const two = Array.isArray(color); A.set(two ? color[0] : color); if (two) C.set(color[1]);
    const p = g.attributes.position;
    for (let i = 0; i < n; i++) {
      const t = two ? (p.getY(i) - min.y) / (max.y - min.y || 1) : 0;
      col[i * 3] = two ? A.r + (C.r - A.r) * t : A.r; col[i * 3 + 1] = two ? A.g + (C.g - A.g) * t : A.g; col[i * 3 + 2] = two ? A.b + (C.b - A.b) * t : A.b;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', g.attributes.position.clone()); out.setAttribute('normal', g.attributes.normal.clone());
    out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    out.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(n).fill(o.glow || 0), 1));
    const r = o.r || [0, 0, 0], s = o.s || [1, 1, 1];
    const l = new THREE.Matrix4().compose(V.set(x, y, z), Q.setFromEuler(E.set(r[0], r[1], r[2])), S.set(s[0], s[1], s[2]));
    out.applyMatrix4(l.premultiply(this.m));
    this.parts.push(out); return this;
  }
  // y is the underside for box, cyl and cone; the centre for ball and torus.
  box(w, h, d, color, x = 0, y = 0, z = 0, o = {}) {
    const g = o.bevel === 0 ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, 1, Math.min(o.bevel ?? 0.05, w / 2.2, h / 2.2, d / 2.2));
    return this.add(g, color, x, y + h / 2, z, o);
  }
  cyl(rt, rb, h, color, x = 0, y = 0, z = 0, o = {}) { return this.add(new THREE.CylinderGeometry(rt, rb, h, o.seg || 10), color, x, y + h / 2, z, o); }
  cone(r, h, color, x = 0, y = 0, z = 0, o = {}) { return this.add(new THREE.ConeGeometry(r, h, o.seg || 10), color, x, y + h / 2, z, o); }
  ball(r, color, x = 0, y = 0, z = 0, o = {}) { return this.add(new THREE.IcosahedronGeometry(r, o.d ?? 2), color, x, y, z, o); }
  torus(r, t, color, x = 0, y = 0, z = 0, o = {}) { return this.add(new THREE.TorusGeometry(r, t, 6, o.seg || 20, o.arc || Math.PI * 2), color, x, y, z, o); }
  /** Round or flat bar between two points. */
  beam(p, q, w, color, o = {}) {
    const d = V.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]), L = d.length(); E.setFromQuaternion(Q.setFromUnitVectors(UP, d.normalize()));
    const g = o.round ? new THREE.CylinderGeometry(w / 2, w / 2, L, o.seg || 6) : new THREE.BoxGeometry(w, L, o.d2 || w);
    return this.add(g, color, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, { ...o, r: [E.x, E.y, E.z] });
  }
  /** Side profile of points [z, y] (or a Shape) pushed out to a width. taper narrows it towards the top. */
  side(outline, width, color, x = 0, y = 0, z = 0, o = {}) {
    const shape = !Array.isArray(outline) ? outline : new THREE.Shape(outline.map(([a, b]) => new THREE.Vector2(a, b))), bv = o.bevel ?? 0.05;
    const g = new THREE.ExtrudeGeometry(shape, { depth: width - bv * 2, curveSegments: 10, bevelEnabled: bv > 0, bevelThickness: bv, bevelSize: bv, bevelOffset: -bv, bevelSegments: 1 });
    g.translate(0, 0, -width / 2 + bv).rotateY(-Math.PI / 2);
    if (o.taper) { g.computeBoundingBox(); const { min, max } = g.boundingBox, p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 + (o.taper - 1) * ((p.getY(i) - min.y) / (max.y - min.y)))); g.computeVertexNormals(); }
    return this.add(g, color, x, y, z, o);
  }
  geometry() { const g = mergeGeometries(this.parts); this.parts = []; return g; }
  mesh(material = props) { const m = new THREE.Mesh(this.geometry(), material); m.castShadow = m.receiveShadow = true; return m; }
  // Split by map cell so off-screen areas are culled.
  chunks(scene, size = 34, material = statics) {
    const cells = new Map();
    for (const p of this.parts) { p.computeBoundingSphere(); const c = p.boundingSphere.center, k = `${Math.floor(c.x / size)},${Math.floor(c.z / size)}`; (cells.get(k) || cells.set(k, []).get(k)).push(p); }
    this.parts = [];
    for (const list of cells.values()) { const m = new THREE.Mesh(mergeGeometries(list), material); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m); }
  }
}
