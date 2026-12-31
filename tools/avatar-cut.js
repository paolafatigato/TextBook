// Cuts the avatar sheets (made with Gemini in Ms. Fatigato's pencil style) into single transparent pieces.
// Heads (without eyes), eyes and glasses; body, clothes, shoes and hair are drawn by avatar-draw.js.
// Needs `sharp`. Run:  node tools/avatar-cut.js tools/avatar-sheets <folder with node_modules/sharp>
// Writes img/avatar/<kind>-<id>.webp and core/avatar-data.js (positions of every piece: do not edit that file by hand).
// All the numbers below are pixels of the sheet.
const fs = require('fs');
const path = require('path');
const [, , SRC, MODS] = process.argv;
const sharp = require(path.join(path.resolve(MODS), 'node_modules', 'sharp'));
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'img', 'avatar');
fs.mkdirSync(OUT, { recursive: true });
const CFG = JSON.parse(fs.readFileSync(path.join(__dirname, 'avatar-pieces.json'), 'utf8'));

async function load(file) {
  const { data, info } = await sharp(path.join(SRC, file)).greyscale().raw().toBuffer({ resolveWithObject: true });
  return { px: data, w: info.width, h: info.height };
}

// white outside the drawing → transparent; white inside stays white. The pencil outlines have small openings:
// the outside may not pass through gaps narrower than 2 × gap pixels.
const EDGE = 14; // white added around the cell: a line close to its border must not hold the white in
function cut(img, [cx0, cy0, cx1, cy1], opt = {}) {
  const x0 = cx0 - EDGE, y0 = cy0 - EDGE, x1 = cx1 + EDGE, y1 = cy1 + EDGE;
  const w = x1 - x0, h = y1 - y0, gap = opt.gap ?? 5;
  const lum = new Uint8Array(w * h).fill(255);
  for (let y = EDGE; y < h - EDGE; y++) for (let x = EDGE; x < w - EDGE; x++) lum[y * w + x] = img.px[(y + y0) * img.w + x + x0];
  for (const p of opt.erase || []) for (let y = p[1]; y < p[3]; y++) for (let x = p[0]; x < p[2]; x++) lum[(y - y0) * w + x - x0] = 255;
  for (const c of opt.copy || []) { // [sx0, sy0, sx1, sy1, dy]: a strip of the same sheet, moved down
    for (let y = c[1]; y < c[3]; y++) for (let x = c[0]; x < c[2]; x++) {
      const i = (y + c[4] - y0) * w + x - x0;
      lum[i] = Math.min(lum[i], img.px[y * img.w + x]);
    }
  }
  for (const l of opt.ink || []) for (let k = 0; k + 3 < l.length; k += 2) { // a missing bit of pencil line: x, y, x, y…
    const n = Math.hypot(l[k + 2] - l[k], l[k + 3] - l[k + 1]) * 2;
    for (let t = 0; t <= n; t++) {
      const px = l[k] + (l[k + 2] - l[k]) * t / n - x0, py = l[k + 1] + (l[k + 3] - l[k + 1]) * t / n - y0;
      for (let y = Math.ceil(py - 2.6); y <= py + 2.6; y++) for (let x = Math.ceil(px - 2.6); x <= px + 2.6; x++) if (Math.hypot(x - px, y - py) <= 2.6) lum[y * w + x] = Math.min(lum[y * w + x], 40);
    }
  }
  const wall = new Uint8Array(w * h);
  for (let i = 0; i < lum.length; i++) if (lum[i] < 170) wall[i] = 1;
  for (const [ax, ay, bx, by] of opt.walls || []) { // closes an open neck: only for the fill, never drawn
    const n = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
    for (let k = 0; k <= n; k++) {
      const x = Math.round(ax + (bx - ax) * k / n) - x0, y = Math.round(ay + (by - ay) * k / n) - y0;
      if (x >= 0 && y >= 0 && x < w && y < h) wall[y * w + x] = 1;
    }
  }
  const near = grow(wall, w, h, gap);
  const out = new Uint8Array(w * h), stack = [];
  const push = i => { if (!near[i] && !out[i]) { out[i] = 1; stack.push(i); } };
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x); }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
  for (const [x, y] of opt.holes || []) push((y - y0) * w + x - x0); // closed empty holes (lenses, inside of a wig)
  while (stack.length) {
    const i = stack.pop(), x = i % w;
    if (x) push(i - 1); if (x < w - 1) push(i + 1); if (i >= w) push(i - w); if (i < w * (h - 1)) push(i + w);
  }
  // back to the real line
  let outside = out;
  for (let k = 0; k < gap + 2; k++) {
    const g = grow(outside, w, h, 1);
    for (let i = 0; i < g.length; i++) if (g[i] && lum[i] < 170) g[i] = 0;
    outside = g;
  }
  const rgba = Buffer.alloc(w * h * 4);
  const ring = opt.rim && [opt.rim, opt.rim + 1].map(n => grow(outside.map(v => 1 - v), w, h, n)); // rim: some white around black eyes, for black patches and black heads
  let a = [w, h, 0, 0];
  for (let i = 0; i < w * h; i++) {
    let alpha = 255, v = lum[i] > 238 ? 255 : lum[i];
    if (outside[i]) { alpha = lum[i] > 225 ? 0 : 255 - lum[i]; v = 35; }
    if (outside[i] && ring?.[1][i]) { v = Math.round(255 - alpha * .86); alpha = ring[0][i] ? 255 : Math.max(alpha, 120); }
    rgba[i * 4] = rgba[i * 4 + 1] = rgba[i * 4 + 2] = v; rgba[i * 4 + 3] = alpha;
    if (alpha > 60) { const x = i % w, y = (i / w) | 0; a = [Math.min(a[0], x), Math.min(a[1], y), Math.max(a[2], x), Math.max(a[3], y)]; }
  }
  return { rgba, w, h, box: a };
}
// where the hair goes: [left, right, top, bottom] of the forehead, above the eyes and without the ears
function forehead(c, [cx, cy], p) {
  const inside = (x, y, e) => { let on = false; for (let i = 0, k = e.length - 2; i < e.length; k = i, i += 2) if ((e[i + 1] > y) !== (e[k + 1] > y) && x < (e[k] - e[i]) * (y - e[i + 1]) / (e[k + 1] - e[i + 1]) + e[i]) on = !on; return on; };
  const top = p.hairline ?? p.crown, eyes = p.profile ? [p.eyes[1]] : [p.eyes[1], p.eyes[3]];
  const brow = p.brow ?? Math.max(Math.min(...eyes) - p.r * .95, top + (p.chin - top) * .2);
  let l = p.skull[1], r = p.skull[0];
  for (let y = Math.round((top + brow) / 2); y <= brow; y++) for (let x = p.skull[0] - 12; x <= p.skull[1] + 12; x++) {
    if (c.rgba[((y - cy + EDGE) * c.w + x - cx + EDGE) * 4 + 3] < 128 || (p.ears || []).some(e => inside(x, y, e))) continue;
    l = Math.min(l, x); r = Math.max(r, x);
  }
  return p.wig || [l, r, top, brow].map(Math.round);
}
function grow(src, w, h, r) {
  const t = new Uint8Array(w * h), o = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (src[y * w + x]) for (let k = Math.max(0, x - r); k <= Math.min(w - 1, x + r); k++) t[y * w + k] = 1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (t[y * w + x]) for (let k = Math.max(0, y - r); k <= Math.min(h - 1, y + r); k++) o[k * w + x] = 1;
  return o;
}

(async () => {
  const data = {}, sheets = {};
  for (const [kind, list] of Object.entries(CFG)) {
    data[kind] = [];
    for (const p of list) {
      if (!fs.existsSync(path.join(SRC, p.sheet))) { console.log('no sheet yet:', p.sheet, p.id); continue; }
      const img = sheets[p.sheet] ||= await load(p.sheet);
      const boxes = [];
      for (const [i, cell] of (p.cells || [p.cell]).entries()) { // a pair of eyes has two cells: each eye is a picture
      const c = cut(img, cell, p);
      if (kind === 'head') p.top = forehead(c, cell, p);
      const pad = 2, bx = Math.max(0, c.box[0] - pad), by = Math.max(0, c.box[1] - pad);
      const bw = Math.min(c.w, c.box[2] + pad + 1) - bx, bh = Math.min(c.h, c.box[3] + pad + 1) - by;
      const file = `${kind}-${p.id}${p.cells ? '-' + i : ''}.webp`;
      const save = (c, file) => sharp(c.rgba, { raw: { width: c.w, height: c.h, channels: 4 } }).extract({ left: bx, top: by, width: bw, height: bh }).webp({ quality: 88, alphaQuality: 95 }).toFile(path.join(OUT, file));
      await save(c, file);
      if (p.hers) for (const [k, name] of ['blank', 'bare'].entries()) { // avatar-trace.js: the same head without eyes, and without hair (800 px below)
        const down = 800 * (k + 1), other = cut(img, [cell[0], cell[1] + down, cell[2], cell[3] + down], p);
        await save(other, `head-${p.id}-${name}.webp`);
        if (name === 'bare') p.top = forehead(other, cell, p);
      }
      boxes.push([bx + cell[0] - EDGE, by + cell[1] - EDGE, bw, bh]);
      }
      // box = where the picture sits on the sheet: every other number of the piece uses the same pixels
      const { sheet, cell, cells, walls, ink, erase, copy, holes, gap, rim, wig, brow, ...keep } = p;
      data[kind].push({ ...keep, box: p.cells ? boxes : boxes[0] });
    }
  }
  const js = '// Made by tools/avatar-cut.js from tools/avatar-pieces.json: change those, not this file.\n'
    + 'window.AVATAR_PIECES = {\n' + Object.entries(data).map(([k, l]) => `  ${k}: [\n${l.map(o => '    ' + JSON.stringify(o)).join(',\n')}\n  ]`).join(',\n') + '\n};\n';
  fs.writeFileSync(path.join(ROOT, 'core', 'avatar-data.js'), js);
  console.log(Object.entries(data).map(([k, l]) => k + ' ' + l.length).join(', '));
})();
