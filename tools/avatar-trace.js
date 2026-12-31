// Alice, Wulf and Aemilia exactly as Ms. Fatigato drew them: her lines are traced (only read, her files never change) and
// gone over with the pencil of the other avatars, a little thicker because the avatar is small.
//   img/alice/falling.png (turned upright) · tools/avatar-sheets/wulf-frame.png (videos/WOLF (1).mp4, picture 90: he looks at you)
//   tools/avatar-sheets/aemilia-frame.png (videos/arriccia naso.mp4, picture 150)
// Writes tools/avatar-sheets/hers.jpg, one column of 800 px each: the whole head (y 0) · without its eyes, for other eyes
// (y 800) · also without its hair, for the wigs (y 1600) · the eyes alone (y 2400).
// Alice is in pieces, to put together: a round face with the tiny nose (y 0) · her hair (y 800) · her eyes (y 2400).
// avatar-cut.js cuts it.
// Run:  node tools/avatar-trace.js <folder with node_modules/sharp> [picture where the erased parts are shown in red]
const path = require('path');
const sharp = require(path.join(path.resolve(process.argv[2]), 'node_modules', 'sharp'));
const { curve, K, M } = require('./avatar-pencil.js');
const N = 800, Z = 2; // size of a column, and how much bigger the tracing is done
const rnd = (() => { let s = 11; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const lattice = Array.from({ length: 65536 }, rnd), at = (x, y) => lattice[((y & 255) << 8) | (x & 255)];
const noise = (x, y) => { const a = Math.floor(x), b = Math.floor(y), s = t => t * t * (3 - 2 * t), u = s(x - a), v = s(y - b); return (at(a, b) * (1 - u) + at(a + 1, b) * u) * (1 - v) + (at(a, b + 1) * (1 - u) + at(a + 1, b + 1) * u) * v; };

// src, turn (degrees), scale, the point of the drawing in the middle of the column; grow: how much thicker (px); lines
// thinner than 2 × thin stay thin (hatching); light: the glints in the eyes, which the pencil would close.
// off: what does not belong to the head (polygons); add: the bits of line that were hidden, [radius, points];
// eyes: around each eye (face, nose, jaw, under: only for Alice); hair: what the bare head has not; bare: its lines
const oval = (x, y, rx, ry) => Array.from({ length: 40 }, (_, i) => [x + Math.cos(i * Math.PI / 20) * rx, y + Math.sin(i * Math.PI / 20) * ry]);
const HERS = [
  { id: 'alice', src: 'img/alice/falling.png', turn: 35, scale: 1, mid: [345, 560], grow: .5, thin: .7, light: [oval(361, 345, 4, 5), oval(358, 371, 6, 9), oval(533, 342, 5, 10), oval(532, 365, 4, 6)],
    off: [[[318, 450], [345, 457], [368, 466], [400, 475], [445, 474], [485, 466], [600, 386], [632, 361], [760, 256], [800, 150], [800, 352], [718, 384], [694, 400], [600, 490], [528, 547], [512, 572], [490, 594], [470, 611], [446, 624], [440, 800], [210, 800], [215, 705], [256, 676], [240, 640], [240, 590], [290, 505], [318, 500]],
      [[440, 645], [474, 647], [525, 606], [588, 594], [604, 537], [668, 527], [720, 492], [800, 480], [800, 800], [440, 800]]],
    add: [[4.5, [[634, 358], [648, 374], [668, 387], [698, 393], [722, 399]]], [4.5, [[250, 665], [285, 676], [320, 655], [352, 670], [395, 650], [425, 655], [458, 632]]]],
    eyes: [oval(326.5, 351, 74, 75), oval(499, 353, 72, 73)],
    nose: [[395, 370], [430, 370], [430, 400], [395, 400]], jaw: [[304, 414], [395, 395], [492, 418], [494, 480], [300, 480]],
    face: [[5, [[404, 148], [472, 158], [533, 194], [569, 256], [577, 330], [558, 396], [510, 438], [452, 463], [396, 467], [336, 450], [280, 414], [244, 362], [235, 296], [251, 228], [296, 176], [350, 153], [406, 148]]]],
    under: [[4.5, [[362, 285], [322, 293], [287, 308], [260, 327], [244, 344]]], [4.5, [[539, 290], [555, 324], [562, 358], [559, 386]]]] }, // the hairline behind her eyes
  { id: 'wulf', src: 'tools/avatar-sheets/wulf-frame.png', turn: 0, scale: 1.4, mid: [330, 340], grow: 3, thin: 1.3, paper: 45,
    off: [[[240, 800], [250, 780], [296, 755], [318, 764], [345, 765], [372, 762], [386, 760], [390, 743], [403, 735], [460, 712], [508, 700], [508, 678], [522, 670], [540, 674], [560, 683], [604, 690], [650, 740], [800, 730], [800, 800]]],
    add: [[2.6, [[502, 692], [530, 685], [562, 677]]]],
    eyes: [[[234, 515], [246, 504], [284, 495], [298, 499], [309, 525], [310, 566], [298, 580], [280, 593], [260, 590], [242, 570], [233, 540]], [[390, 574], [403, 520], [416, 480], [440, 457], [490, 457], [543, 465], [545, 480], [513, 546], [480, 563], [402, 586]]],
    hair: [[[0, 298], [198, 298], [232, 318], [210, 268], [290, 282], [304, 194], [345, 165], [462, 210], [462, 310], [474, 345], [530, 430], [545, 455], [440, 455], [413, 480], [400, 520], [387, 574], [350, 562], [312, 562], [312, 520], [300, 494], [284, 492], [244, 500], [231, 516], [231, 552], [204, 556], [201, 600], [0, 600]]],
    bare: [[2.6, [[234, 314], [214, 360], [206, 420], [208, 480], [212, 530], [222, 575]]], [2.6, [[502, 692], [530, 685], [562, 677]]], [2.6, [[304, 197], [350, 226], [410, 240], [474, 272]]]] },
  { id: 'aemilia', src: 'tools/avatar-sheets/aemilia-frame.png', turn: 0, scale: 1.5, mid: [404, 420], grow: 2.1, thin: .8, paper: 45,
    off: [[[306, 676], [352, 699], [385, 716], [424, 729], [424, 800], [270, 800]]],
    add: [[2.4, [[440, 236], [452, 262], [474, 294]]], [2.4, [[246, 246], [252, 230]]]],
    eyes: [[[262, 526], [320, 500], [352, 506], [384, 556], [388, 628], [356, 626], [296, 616], [266, 570]], [[474, 540], [492, 508], [512, 502], [534, 516], [548, 522], [544, 570], [534, 586], [526, 606], [500, 619], [473, 619], [473, 580]]],
    hair: [[[234, 246], [274, 330], [214, 408], [150, 424], [100, 424], [100, 740], [262, 740], [258, 624], [272, 612], [262, 520], [290, 462], [284, 452], [320, 446], [396, 398], [396, 436], [420, 436], [440, 390], [500, 428], [536, 430], [536, 500], [552, 590], [610, 590], [610, 450], [556, 434], [556, 390], [545, 365], [508, 322], [500, 190], [240, 190]]],
    bare: [[3.2, [[256, 314], [266, 330], [330, 296], [400, 286], [460, 294], [514, 326]]], [3.2, [[130, 415], [172, 428], [214, 438]]], [3.2, [[214, 438], [238, 470], [250, 520], [252, 570], [266, 622]]], [3.2, [[514, 326], [534, 350], [549, 382], [552, 432], [549, 480], [543, 530], [538, 570], [541, 600]]]] },
];

const inside = (x, y, p) => { let on = false; for (let i = 0, k = p.length - 1; i < p.length; k = i++) if ((p[i][1] > y) !== (p[k][1] > y) && x < (p[k][0] - p[i][0]) * (y - p[i][1]) / (p[k][1] - p[i][1]) + p[i][0]) on = !on; return on; };
const any = (x, y, list) => list.some(p => inside(x, y, p));

async function read(h) { // her ink, 0…255, in the column at double size
  const { data, info: { width: w, height: ht } } = await sharp(path.join(__dirname, '..', h.src)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const px = (x, y) => { if (x < 0 || y < 0 || x >= w || y >= ht) return 0; const i = (y * w + x) * 4; return data[i + 3] / 255 * (255 - Math.max(data[i], data[i + 1], data[i + 2])); };
  const a = h.turn * Math.PI / 180, c = Math.cos(a), d = Math.sin(a), S = N * Z, out = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = (x / Z - N / 2) / h.scale, v = (y / Z - N / 2) / h.scale, X = h.mid[0] + u * c + v * d, Y = h.mid[1] - u * d + v * c;
    const x0 = Math.floor(X), y0 = Math.floor(Y), p = X - x0, q = Y - y0;
    out[y * S + x] = (px(x0, y0) * (1 - p) + px(x0 + 1, y0) * p) * (1 - q) + (px(x0, y0 + 1) * (1 - p) + px(x0 + 1, y0 + 1) * p) * q;
  }
  return out;
}
const dense = c => c.flatMap(([x, y], i) => (c[i + 1] ? [0, .2, .4, .6, .8].map(t => [x + (c[i + 1][0] - x) * t, y + (c[i + 1][1] - y) * t]) : [[x, y]]));
// the same lines with the pencil of the avatars: every point of the middle of a line is a round tip, as thick as hers + grow
function pencil(ink, keep, lines, { grow, thin, light = [] }) {
  const S = N * Z, on = new Uint8Array(S * S), dist = new Float32Array(S * S);
  for (let i = 0; i < on.length; i++) if (ink[i] > 70 && keep((i % S) / Z, Math.floor(i / S) / Z)) on[i] = 1;
  const D = Math.SQRT2;
  for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) { const i = y * S + x; if (on[i]) dist[i] = Math.min(dist[i - 1] + 1, dist[i - S] + 1, dist[i - S - 1] + D, dist[i - S + 1] + D); }
  for (let y = S - 2; y > 0; y--) for (let x = S - 2; x > 0; x--) { const i = y * S + x; if (on[i]) dist[i] = Math.min(dist[i], dist[i + 1] + 1, dist[i + S] + 1, dist[i + S + 1] + D, dist[i + S - 1] + D); }
  const field = new Float32Array(S * S).fill(-9);
  const tip = (x, y, r) => { for (let b = Math.max(0, Math.floor(y - r - 3)); b <= Math.min(S - 1, y + r + 3); b++) for (let a = Math.max(0, Math.floor(x - r - 3)); a <= Math.min(S - 1, x + r + 3); a++) { const e = r - Math.hypot(a - x, b - y); if (e > field[b * S + a]) field[b * S + a] = e; } };
  for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) {
    const i = y * S + x, d = dist[i];
    if (!d || d < dist[i - 1] || d < dist[i + 1] || d < dist[i - S] || d < dist[i + S]) continue; // only the middle of the line
    tip(x, y, d - .5 + grow * Z * Math.max(.2, Math.min(1, (d / Z - thin) / 1.4))); // the thin hatching stays thin
  }
  for (const [r, pts] of lines) for (const [x, y] of dense(curve(pts).map(p => p.map(v => (v / K - M) * Z)))) tip(x + 2 * noise(x / 30, y / 30), y + 2 * noise(y / 30, x / 30), (r + (grow > 1 ? grow * .5 : 0)) * Z * (.75 + .5 * noise(x / 60, y / 60)));
  const out = Buffer.alloc(S * S, 255);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, e = field[i] + 3.4 * (noise(x * .5, y * .5) - .5);
    if (e <= 0 || any(x / Z, y / Z, light)) continue;
    const c = Math.min(1, e / 1.6) * (noise(x * .33 + 9, y * .33) < .17 ? .55 : 1), v = 34 + 52 * noise(x * .27 + 50, y * .27);
    out[i] = Math.round(255 * (1 - c) + v * c);
  }
  return sharp(out, { raw: { width: S, height: S, channels: 1 } }).resize(N, N).png().toBuffer();
}

(async () => {
  const cols = await Promise.all(HERS.map(async h => {
    const ink = await read(h);
    if (h.paper) for (let i = 0; i < ink.length; i++) ink[i] = Math.max(0, ink[i] - h.paper) * 255 / (255 - h.paper); // the grey of the video
    const head = (x, y) => !any(x, y, h.off), eye = (x, y) => any(x, y, h.eyes);
    const rows = h.face ? [
      await pencil(ink, (x, y) => inside(x, y, h.nose), h.face, h),
      await pencil(ink, (x, y) => head(x, y) && !eye(x, y) && !inside(x, y, h.nose) && !inside(x, y, h.jaw), [...h.add, ...h.under], h),
      null,
      await pencil(ink, eye, [], h),
    ] : [
      await pencil(ink, head, h.add, h),
      await pencil(ink, (x, y) => head(x, y) && !eye(x, y), h.add, h),
      await pencil(ink, (x, y) => head(x, y) && !eye(x, y) && !any(x, y, h.hair), h.bare, h),
      await pencil(ink, eye, [], h),
    ];
    if (process.argv[3]) {
      const S = N * Z, red = Buffer.alloc(S * S * 3);
      for (let i = 0; i < ink.length; i++) { const x = (i % S) / Z, y = Math.floor(i / S) / Z, v = 255 - ink[i]; red.set(any(x, y, h.off) ? [255, v * .8, v * .8] : any(x, y, h.eyes) ? [v * .8, v * .8, 255] : any(x, y, h.hair || [h.nose, h.jaw]) ? [v * .8, 255, v * .8] : [v, v, v], i * 3); }
      await sharp(red, { raw: { width: S, height: S, channels: 3 } }).resize(N, N).toFile(process.argv[3].replace('.png', `-${h.id}.png`));
    }
    return rows;
  }));
  await sharp({ create: { width: N * HERS.length, height: N * 4, channels: 3, background: '#fff' } })
    .composite(cols.flatMap((rows, i) => rows.map((input, k) => input && ({ input, left: i * N, top: k * N })).filter(Boolean))).jpeg({ quality: 95 }).toFile(path.join(__dirname, 'avatar-sheets', 'hers.jpg'));
  console.log('hers.jpg');
})();
