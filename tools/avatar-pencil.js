// The soft, grainy, imprecise pencil of the avatars: used by avatar-draw.js (body, clothes, shoes) and avatar-marks.js.
// Points: [x, y], or [x, y, 1] for a corner.
const K = 2, M = 30, W = (312 + 2 * M) * K, H = (416 + 2 * M) * K; // drawn at double size, with a margin

/* ---------- the pencil ---------- */
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const j = d => (rnd() - .5) * 2 * d;
const lattice = Array.from({ length: 65536 }, rnd);
const at = (x, y) => lattice[((y & 255) << 8) | (x & 255)];
function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), s = t => t * t * (3 - 2 * t), u = s(x - xi), v = s(y - yi);
  return (at(xi, yi) * (1 - u) + at(xi + 1, yi) * u) * (1 - v) + (at(xi, yi + 1) * (1 - u) + at(xi + 1, yi + 1) * u) * v;
}
function curve(pts, closed) {
  pts = pts.flatMap(p => p[2] ? [p, p] : [p]);
  const n = pts.length, out = [], p = i => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let k = 0; k < 16; k++) {
    const t = k / 16, [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    out.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3)));
  }
  out.push(closed ? out[0] : pts[n - 1].slice(0, 2));
  return out.map(([x, y]) => [(x + M) * K, (y + M) * K]);
}
class Piece {
  constructor() { this.g = new Float32Array(W * H).fill(255); this.a = new Float32Array(W * H); this.mask = null; }
  // one pencil line; clip = only inside the last shape; white = the rubber
  stroke(line, { r = 2.9, clip = false, white = false, wob = 1.6, dark = 36 } = {}) {
    const cov = new Map(), s0 = rnd() * 200, R = r * K;
    let len = 0;
    for (let i = 0; i + 1 < line.length; i++) {
      const [x1, y1] = line[i], [x2, y2] = line[i + 1], d = Math.hypot(x2 - x1, y2 - y1);
      for (let t = 0; t < d; t += .8) {
        const q = (len + t) / K, x = x1 + (x2 - x1) * t / d + 2 * wob * K * (noise(q / 24 + s0, 3) - .5), y = y1 + (y2 - y1) * t / d + 2 * wob * K * (noise(q / 28 + s0, 40) - .5);
        const rr = R * (.62 + .72 * noise(q / 26 + s0, 90)); // the hand presses more, then less
        for (let py = Math.floor(y - rr - 2); py <= y + rr + 2; py++) for (let px = Math.floor(x - rr - 2); px <= x + rr + 2; px++) {
          if (px < 0 || py < 0 || px >= W || py >= H) continue;
          const e = rr - Math.hypot(px - x, py - y) + 2.4 * (noise(px * .55, py * .55) - .5), k = py * W + px;
          if (e > 0 && (!clip || this.mask[k]) && Math.min(1, e) > (cov.get(k) || 0)) cov.set(k, Math.min(1, e));
        }
      }
      len += d;
    }
    for (const [k, c0] of cov) {
      const x = k % W, y = (k / W) | 0, paper = noise(x * .42 + 9, y * .42), c = c0 * (paper < .16 ? .55 : 1), v = white ? 255 : dark + 50 * noise(x * .35 + 50, y * .35);
      const na = this.a[k] + c * (1 - this.a[k]);
      this.g[k] = (this.g[k] * this.a[k] * (1 - c) + v * c) / na; this.a[k] = na;
    }
    return this;
  }
  line(pts, o) { return this.stroke(curve(pts, false), o); }
  // a closed shape: white (or scribbled black) inside, then what is drawn on it, then its outline
  shape(pts, { black = false, on, outline = true, r, wob, rim } = {}) {
    const c = curve(pts, true), xs = c.map(p => p[0]), ys = c.map(p => p[1]);
    this.mask = new Uint8Array(W * H);
    this.b = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].map(v => v / K - M);
    for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(H - 1, Math.max(...ys)); y++) {
      const cut = [];
      for (let i = 0; i + 1 < c.length; i++) { const [x1, y1] = c[i], [x2, y2] = c[i + 1]; if ((y1 > y) !== (y2 > y)) cut.push(x1 + (y - y1) * (x2 - x1) / (y2 - y1)); }
      cut.sort((a, b) => a - b);
      for (let i = 0; i + 1 < cut.length; i += 2) for (let x = Math.max(0, Math.ceil(cut[i])); x <= Math.min(W - 1, cut[i + 1]); x++) { const k = y * W + x; this.mask[k] = 1; this.g[k] = 255; this.a[k] = 1; }
    }
    if (black) this.scribble();
    if (on) on(this, this.b);
    if (outline) this.stroke(c, { r, wob });
    if (rim) { // black on black: a scratch of white just inside the outline, so the arm and the knee can be seen
      const [x0, y0, x1, y1] = this.b, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, kx = 1 - 11 / (x1 - x0), ky = 1 - 11 / (y1 - y0);
      this.stroke(curve(pts.map(([x, y, q]) => [mx + (x - mx) * kx, my + (y - my) * ky, q]), true), { r: 1.7, white: true, clip: true });
    }
    return this;
  }
  scribble(step = 4.6, r = 2.5) { // the side of the pencil: some white scratches stay
    const [x0, y0, x1, y1] = this.b, h = y1 - y0;
    for (let x = x0 - h * .5; x < x1 + 6; x += step + j(.9)) this.line([[x + j(2), y1 + 3], [x + h * .24 + j(2), y1 - h / 2], [x + h * .48 + j(2), y0 - 3]], { r, clip: true, dark: 30 });
    return this;
  }
  dot(x, y, d) { return this.line([[x - d / 4, y], [x + d / 4, y + .5]], { r: d / 2, wob: .4 }); }
  ring(x, y, d, o) { return this.stroke(curve([0, 1, 2, 3, 4, 5].map(i => [x + Math.cos(i * 1.05) * d / 2 + j(.7), y + Math.sin(i * 1.05) * d / 2 + j(.7)]), true), { r: 1.9, wob: .5, ...o }); }
}
module.exports = { K, M, W, H, j, curve, Piece };
