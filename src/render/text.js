import * as THREE from 'three';
import { FontLoader } from 'three/addons/loaders/FontLoader.js';
import { TextGeometry } from 'three/addons/geometries/TextGeometry.js';
import json from './display-font.json';
import { labelMat } from './materials.js';

export const DISPLAY = '"Baloo Thambi 2"', BODY = '"Mukta Malar"';
export const font = new FontLoader().parse(json);

/** Extruded text, centred on x, sitting on y = 0. */
export function textGeo(str, size = 1, depth = 0.4, bevel = 0.05) {
  const g = new TextGeometry(str, { font, size, depth, curveSegments: 4, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel * 0.7, bevelSegments: 1 });
  g.computeBoundingBox(); const b = g.boundingBox;
  g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
  g.deleteAttribute('uv'); g.computeBoundingBox();
  return g;
}

export function canvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
export function fitText(g, str, x, y, max, size, weight = 800, family = DISPLAY) {
  do { g.font = `${weight} ${size}px ${family}`; size -= 2; } while (g.measureText(str).width > max && size > 8);
  g.fillText(str, x, y); return size;
}
export function wrap(g, str, x, y, max, lh) {
  let line = '';
  for (const w of str.split(' ')) { if (g.measureText(line + w).width > max) { g.fillText(line.trim(), x, y); line = ''; y += lh; } line += w + ' '; }
  g.fillText(line.trim(), x, y); return y + lh;
}

/** Painted board: plane facing +z. */
export function board(w, h, draw, res = 128) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), labelMat(canvas(Math.round(w * res), Math.round(h * res), draw)));
  m.receiveShadow = true; return m;
}
/** Board that lights itself: screens and neon signs. */
export function glowBoard(w, h, draw, k = 1, res = 110, extra = {}) {
  const m = board(w, h, draw, res), map = m.material.map; m.material.dispose(); m.material = labelMat(map, { emissive: '#ffffff', emissiveMap: map, emissiveIntensity: k, ...extra }); return m;
}
/** Paint on the floor. */
export function decal(w, h, draw, res = 64) {
  const mat = labelMat(canvas(Math.round(w * res), Math.round(h * res), draw), { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const g = new THREE.PlaneGeometry(w, h); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.renderOrder = 1; return m;
}
