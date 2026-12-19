// Converts the display font into the JSON format three.js FontLoader reads.
import opentype from 'opentype.js';
import fs from 'node:fs';
const buf = fs.readFileSync('node_modules/@fontsource/baloo-thambi-2/files/baloo-thambi-2-latin-800-normal.woff');
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const s = 1000 / font.unitsPerEm, r = (v) => Math.round(v * s), glyphs = {};
for (const ch of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789+./%- ') {
  const g = font.charToGlyph(ch); let o = '';
  for (const c of g.path.commands) {
    if (c.type === 'M') o += `m ${r(c.x)} ${r(c.y)} `;
    else if (c.type === 'L') o += `l ${r(c.x)} ${r(c.y)} `;
    else if (c.type === 'Q') o += `q ${r(c.x)} ${r(c.y)} ${r(c.x1)} ${r(c.y1)} `;
    else if (c.type === 'C') o += `b ${r(c.x)} ${r(c.y)} ${r(c.x1)} ${r(c.y1)} ${r(c.x2)} ${r(c.y2)} `;
  }
  glyphs[ch] = { ha: r(g.advanceWidth), x_min: 0, x_max: r(g.advanceWidth), o };
}
fs.writeFileSync('src/render/display-font.json', JSON.stringify({ glyphs, familyName: 'Baloo Thambi 2', ascender: 800, descender: -200, underlinePosition: -100, underlineThickness: 50, boundingBox: { yMin: -200, yMax: 900, xMin: 0, xMax: 1000 }, resolution: 1000 }));
