// Draws the avatars' bare body, clothes and shoes with a soft, grainy, imprecise pencil: everything is drawn
// directly on the body, so it fits it, standing (pop-up) and sitting (home).
// Run:  node tools/avatar-draw.js <folder with node_modules/sharp>
// lock: what wins the piece → 'chapter', 'perfect', 'ticket1'…'ticket3', 'legend' (core/rewards.js).
// Writes img/avatar/d-*.webp and core/avatar-clothes.js (do not edit that file by hand).
// One stage for all: 312 × 416, the wall they sit on is at y = 262. Points: [x, y], or [x, y, 1] for a corner.
const fs = require('fs'), path = require('path');
const sharp = require(path.join(path.resolve(process.argv[2]), 'node_modules', 'sharp'));
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'img', 'avatar');
const { K, M, W, H, j, curve, Piece } = require('./avatar-pencil.js'); // 312 × 416 plus a margin, drawn at double size

const mir = (pts, d = 2.2) => pts.map(([x, y, c]) => [313 - x + j(d), y + j(d), c]).reverse(); // the other side is never the same

/* ---------- the bare body ---------- */
const TORSO = [[139, 62], [156, 58], [174, 62], [188, 90], [212, 142], [237, 206], [228, 252], [156, 265], [83, 251], [75, 204], [101, 144], [122, 92]];
const ARM_L = [[112, 98], [126, 107], [116, 146], [92, 196], [70, 246], [54, 257], [41, 245], [50, 203], [76, 148], [96, 110]];
const ARM_R = [[187, 107], [200, 97], [217, 111], [236, 148], [262, 198], [272, 240], [260, 256], [243, 248], [220, 196], [197, 147]];
// standing: from under the belly; sitting: the knee comes forward, round and big, and the rest hangs from it
const STAND_L = [[92, 232], [139, 236], [137, 290], [131, 332], [124, 358], [107, 368], [92, 357], [89, 324], [88, 280]];
const STAND_R = [[174, 236], [222, 232], [223, 284], [221, 330], [217, 356], [202, 366], [186, 355], [180, 324], [176, 282]];
const SIT_L = [[108, 200], [134, 209], [144, 236], [134, 268], [130, 300], [128, 334], [122, 358], [107, 368], [92, 357], [88, 330], [87, 298], [80, 266], [75, 236], [84, 209]];
const SIT_R = [[204, 202], [229, 212], [236, 238], [227, 268], [222, 300], [222, 332], [216, 356], [202, 366], [187, 355], [182, 330], [179, 298], [171, 268], [166, 238], [177, 211]];

const pieces = {}; // name → Piece
const make = (name, f) => { const p = new Piece(); f(p); pieces[name] = p; return name; };
for (const [skin, black] of [['light', false], ['dark', true]]) {
  make(`body-${skin}-torso`, p => p.shape(TORSO, { black }));
  make(`body-${skin}-arms`, p => p.shape(ARM_L, { black, rim: black }).shape(ARM_R, { black, rim: black }));
  make(`body-${skin}-stand`, p => p.shape(STAND_L, { black }).shape(STAND_R, { black }));
  make(`body-${skin}-sit0`, p => p.shape(SIT_L, { black, rim: black }));
  make(`body-${skin}-sit1`, p => p.shape(SIT_R, { black, rim: black }));
}

/* ---------- tops: cloth, then the arms, then the sleeves ---------- */
const cloth = (hem = 246, skew = 0) => [[131, 76], [156, 84], [182, 77], [198, 92], [217, 142], [242, 202], [240, hem + skew, 1], [200, hem + 5 + skew], [156, hem + 7], [112, hem + 5], [71, hem - skew, 1], [70, 204], [96, 142], [114, 92]];
const LONG = [[118, 88], [131, 106], [122, 150], [103, 198], [86, 236, 1], [70, 238], [47, 225, 1], [50, 204], [68, 164], [88, 118], [101, 95]];
const SHORT = [[118, 87], [131, 108], [124, 146], [116, 176, 1], [92, 170], [62, 156, 1], [76, 128], [92, 100]];
const cuffL = [[89, 224], [70, 227], [51, 214]], cuffS = [[118, 166], [95, 161], [67, 147]];
function top(id, name, o) {
  const v = { id, name, ...o.info };
  if (o.back) v.back = make(`d-top-${id}-back`, o.back);
  v.cloth = make(`d-top-${id}-cloth`, o.cloth);
  if (o.sleeve) v.sleeves = make(`d-top-${id}-sleeves`, p => { [0, 1].forEach(i => { const side = i ? q => mir(q) : q => q; p.shape(side(o.sleeve), { black: o.black, rim: o.black, on: (a, b) => o.onSleeve?.(a, side, b, i) }); }); });
  if (o.front) v.front = make(`d-top-${id}-front`, o.front);
  return v;
}
const stripes = (p, [x0, y0, x1, y1], gap = 17, r = 4.2, tilt = 5) => { for (let y = y0 + 8; y < y1 + 6; y += gap) p.line([[x0 - 4, y + j(2)], [(x0 + x1) / 2, y + tilt + j(2)], [x1 + 4, y + j(3)]], { r, clip: true, wob: 2 }); };
const ticks = (p, a, b, n, h = 11) => { for (let i = 0; i <= n; i++) { const x = a[0] + (b[0] - a[0]) * i / n + j(1.5), y = a[1] + (b[1] - a[1]) * i / n + 6 * Math.sin(i / n * Math.PI); p.line([[x, y], [x + j(2), y + h + j(2)]], { r: 1.8, clip: true }); } };
const locks = (p, list, o) => { list.forEach(l => p.line(l, { r: 2.2, clip: true, ...o })); return p; };
const button = (p, x, y, d = 9) => p.ring(x, y, d).dot(x + 1, y, 2.6);
const collar = p => p.line([[131, 77], [142, 93], [157, 98], [172, 92], [182, 78]], { r: 2.4 });

const TOPS = [
  top('jumper', 'Old sweater', {
    cloth: p => p.shape(cloth(246, 3), { on: a => { a.line([[70, 231], [156, 240], [242, 234]], { clip: true, r: 2.3 }); ticks(a, [80, 232], [234, 234], 13); [[176, 170], [186, 166], [196, 168]].forEach(([x, y]) => a.line([[x, y], [x - 5, y + 28]], { r: 2 })); [178, 187].forEach(y => a.line([[166, y], [200, y - 3]], { r: 2 })); } })
      .shape([[121, 74], [156, 84], [192, 72], [199, 86], [188, 100], [156, 107], [124, 101], [113, 87]], { on: a => ticks(a, [124, 82], [190, 80], 8, 20) }),
    sleeve: LONG, onSleeve: (p, side) => p.line(side(cuffL), { clip: true, r: 2.3 }),
  }),
  top('fish-tee', 'Fish T-shirt', {
    cloth: p => { p.shape(cloth(240, -4)); collar(p); p.line([[196, 184], [178, 166], [150, 162], [126, 178], [146, 196], [174, 193], [198, 168], [200, 192], [176, 176]], { r: 3 }).dot(139, 175, 6).line([[156, 167], [162, 179], [155, 191]], { r: 2.1 }); },
    sleeve: SHORT, onSleeve: (p, side) => p.line(side(cuffS), { clip: true, r: 1.9 }),
  }),
  top('raincoat', 'Raincoat', {
    cloth: p => p.shape(cloth(259, 2), { on: a => { a.line([[158, 92], [153, 140], [160, 200], [155, 270]], { r: 2.6, clip: true }); [122, 160, 201].forEach((y, i) => a.line([[142, y + i], [172, y - 4 + j(3)]], { r: 4.2 }).ring(143, y + i, 8).ring(171, y - 3, 7)); a.line([[180, 206, 1], [218, 202, 1], [224, 240, 1], [184, 244, 1], [180, 206, 1]], { r: 2.3 }).line([[178, 216], [222, 211]], { r: 2 }); } })
      .shape([[128, 68], [118, 84], [126, 104], [156, 116], [190, 102], [197, 84], [184, 68], [177, 84], [156, 94], [135, 85]]),
    sleeve: LONG, onSleeve: (p, side) => p.line(side([[95, 210], [74, 214], [54, 200]]), { clip: true, r: 2.3 }),
  }),
  top('cardigan', 'Wrong buttons cardigan', {
    cloth: p => p.shape(TORSO.map(q => q), { outline: false }).shape([[131, 76], [142, 104], [156, 146, 1], [172, 104], [182, 77], [198, 92], [217, 142], [242, 202], [241, 258, 1], [200, 262], [159, 258, 1], [154, 244, 1], [112, 246], [71, 238, 1], [70, 204], [96, 142], [114, 92]], { on: a => { a.line([[156, 146], [160, 190], [157, 262]], { r: 2.6 }); [[168, 164], [149, 188], [170, 212], [150, 234]].forEach(([x, y], i) => button(a, x, y, 9 + i % 2 * 3)); a.line([[92, 200, 1], [94, 222, 1], [124, 224, 1], [126, 203, 1]], { r: 2.3 }).line([[89, 200], [129, 203]], { r: 2.8 }); } }),
    sleeve: LONG, onSleeve: (p, side) => p.line(side(cuffL), { clip: true, r: 2.3 }),
  }),
  top('bee-jumper', 'Bee sweater', {
    info: { lock: 'chapter' },
    cloth: p => { p.shape(cloth(248, 2), { on: (a, b) => stripes(a, [b[0], b[1] + 16, b[2], b[3]], 24, 6) }); collar(p); },
    sleeve: LONG, onSleeve: (p, side) => [[[124, 126], [100, 124], [82, 110]], [[114, 162], [92, 160], [66, 144]], [[100, 198], [78, 198], [50, 184]]].forEach(l => p.line(side(l), { clip: true, r: 5.4 })),
  }),
  top('bib', 'Bib and stripes', {
    cloth: p => { p.shape(cloth(250), { on: (a, b) => stripes(a, b, 15, 2.6) }); p.shape([[114, 150, 1], [156, 155], [199, 148, 1], [206, 190], [238, 214], [239, 252, 1], [156, 260], [72, 252, 1], [73, 216], [106, 192]], { on: a => a.line([[134, 176, 1], [178, 174, 1], [176, 206], [156, 214], [137, 207], [134, 176, 1]], { r: 2.4 }).line([[132, 185], [179, 183]], { r: 1.9 }) }); p.shape([[116, 160], [108, 126], [118, 84], [131, 82], [124, 126], [131, 158]]).shape([[184, 160], [198, 132], [214, 126], [220, 138], [205, 146], [197, 162]]); button(p, 123, 162, 11); button(p, 190, 161, 9); },
    sleeve: SHORT, onSleeve: (p, side, b) => stripes(p, b, 15, 2.6, -8),
  }),
  top('zigzag-vest', 'Zigzag vest', {
    info: { lock: 'chapter' },
    cloth: p => p.shape(cloth(244, -2), { on: a => { [146, 178, 210].forEach((y, k) => a.line(Array.from({ length: 13 }, (_, i) => [62 + i * 16, y + (i % 2 ? 11 : -5) + j(3), 1]), { clip: true, r: k === 1 ? 4.6 : 2.7 })); ticks(a, [80, 234], [234, 234], 12, 14); } })
      .shape([[131, 74], [156, 100, 1], [140, 122, 1], [116, 96]]).shape([[182, 74], [157, 100, 1], [175, 124, 1], [198, 94]]),
    sleeve: LONG, onSleeve: (p, side) => p.line(side(cuffL), { clip: true, r: 2.3 }),
  }),
  top('hero-cape', 'Hero cape', {
    info: { lock: 'legend' },
    back: p => p.shape([[126, 82], [186, 80], [232, 130], [276, 214], [288, 288, 1], [250, 278], [214, 296], [156, 282], [104, 298], [62, 280], [24, 292, 1], [38, 210], [82, 128]], { on: a => { a.line([[62, 200], [50, 280]], { r: 2.2 }); a.line([[252, 200], [262, 276]], { r: 2.2 }); } }),
    cloth: p => p.shape(cloth(242, 3)).shape([[168, 130, 1], [138, 178, 1], [156, 176, 1], [143, 218, 1], [181, 164, 1], [161, 166, 1], [178, 132, 1]], { black: true }).shape([[116, 88], [156, 84], [196, 86], [198, 98], [156, 106], [114, 100]]).shape([[148, 92], [165, 91], [168, 106], [150, 108]]).shape([[150, 106], [134, 126], [146, 130], [158, 108]]).shape([[160, 106], [172, 128], [182, 122], [167, 104]]),
    sleeve: SHORT, onSleeve: (p, side) => p.line(side(cuffS), { clip: true, r: 1.9 }),
  }),
  top('skeleton', 'Skeleton shirt', {
    info: { lock: 'chapter' }, black: true,
    cloth: p => p.shape(cloth(246, 2), { black: true, on: a => { a.line([[156, 108], [158, 170], [155, 236]], { r: 5, white: true }); [[118, 40], [146, 47], [174, 45], [200, 34]].forEach(([y, w]) => a.line([[156 - w, y + 13], [156 - w * .6, y], [156, y + 5], [156 + w * .6, y - 2], [156 + w, y + 11]], { r: 4.6, white: true })); } }),
    sleeve: LONG, onSleeve: (p, side) => p.line(side([[112, 112], [92, 160], [72, 212]]), { r: 4.4, white: true }),
  }),
  top('astronaut', 'Astronaut suit', {
    info: { lock: 'ticket2' },
    cloth: p => p.shape(cloth(256, 2), { on: a => { a.line([[112, 134, 1], [201, 130, 1], [206, 188, 1], [109, 192, 1], [112, 134, 1]], { r: 2.8 }).ring(130, 152, 17, { r: 2.5 }).ring(158, 151, 12).dot(181, 150, 11).line([[122, 175], [146, 176]], { r: 3.4 }).line([[160, 175], [190, 172]], { r: 2 }).line([[70, 222], [156, 232], [242, 224]], { r: 2.6, clip: true }); } })
      .shape([[116, 80], [156, 90], [196, 78], [200, 92], [156, 108], [112, 94]]),
    sleeve: LONG, onSleeve: (p, side) => [cuffL, [[118, 146], [92, 148], [74, 132]], [[113, 160], [90, 162], [68, 146]]].forEach(l => p.line(side(l), { clip: true, r: 2.4 })),
  }),
  /* won with a chapter */
  top('soccer', 'Number 10 jersey', {
    info: { lock: 'chapter' },
    cloth: p => { p.shape(cloth(244, 3), { on: a => { [96, 216].forEach((x, i) => a.line([[x + (i ? -14 : 14), 110], [x, 180], [x + (i ? 6 : -6), 256]], { r: 5, clip: true })); } }); collar(p); p.line([[134, 138], [146, 128], [145, 190]], { r: 5 }).line([[176, 130], [164, 144], [165, 178], [178, 190], [190, 174], [188, 142], [176, 130]], { r: 5 }); },
    sleeve: SHORT, onSleeve: (p, side) => p.line(side(cuffS), { clip: true, r: 4 }),
  }),
  top('polka', 'Polka dot shirt', {
    info: { lock: 'chapter' },
    cloth: p => { p.shape(cloth(248, -3), { on: a => { for (let y = 112, k = 0; y < 250; y += 27, k++) for (let x = 78 + k % 2 * 17; x < 244; x += 34) a.stroke(curve([[x - 2 + j(3), y + j(3)], [x + 2, y + j(3)]], false), { r: 6.4 + j(1.2), clip: true, wob: 1 }); } }); collar(p); },
    sleeve: LONG, onSleeve: (p, side) => [[92, 128], [104, 158], [74, 172], [88, 204], [62, 212]].forEach(([x, y]) => p.line(side([[x - 2, y], [x + 2, y + 1]]), { r: 6, clip: true })),
  }),
  top('heart', 'Big heart sweater', {
    info: { lock: 'chapter' },
    cloth: p => { p.shape(cloth(246, 2), { on: a => ticks(a, [80, 234], [234, 235], 12, 13) }); collar(p); p.shape([[156, 142, 1], [170, 126], [192, 132], [194, 156], [176, 182], [157, 204, 1], [134, 180], [119, 154], [124, 130], [144, 127]], { black: true }); },
    sleeve: LONG, onSleeve: (p, side) => p.line(side(cuffL), { clip: true, r: 2.3 }),
  }),
  top('chef', 'Chef jacket', {
    info: { lock: 'chapter' },
    cloth: p => { p.shape(cloth(256, 2), { on: a => { a.line([[180, 90], [186, 140], [178, 200], [184, 270]], { r: 2.6, clip: true }); [136, 166, 196, 224].forEach((y, i) => { button(a, 134 + j(3), y, 10); button(a, 164 + j(3), y - 3, 9 + i % 2 * 2); }); } }); p.shape([[122, 82], [156, 92], [190, 80], [196, 94], [156, 110], [116, 98]], { black: true }).shape([[150, 100], [138, 128], [152, 134], [160, 108]]).shape([[158, 102], [170, 130], [182, 122], [168, 98]]); },
    sleeve: LONG, onSleeve: (p, side) => p.line(side([[95, 208], [74, 212], [54, 198]]), { clip: true, r: 2.3 }),
  }),
  top('ruff', 'Shakespeare ruff', {
    info: { lock: 'chapter' }, black: true,
    cloth: p => { p.shape(cloth(246, 3), { black: true, on: a => { [[142, 0], [168, 2], [194, -2], [220, 1]].forEach(([y, d]) => a.line([[155 + d, y], [158 + d, y + 1]], { r: 4.6, white: true })); [-1, 1].forEach(k => a.line([[156 + k * 34, 116], [156 + k * 26, 180], [156 + k * 34, 244]], { r: 2, white: true, clip: true })); } }); },
    front: p => p.shape([[88, 104], [104, 88], [118, 98], [134, 84], [150, 96], [168, 83], [182, 97], [200, 87], [212, 100], [228, 108], [214, 120], [206, 134], [190, 126], [176, 141], [160, 129], [144, 143], [130, 128], [112, 135], [104, 120]], { on: a => [[104, 96, 118, 108], [134, 92, 138, 106], [168, 91, 166, 106], [200, 95, 188, 108], [208, 124, 190, 115], [176, 133, 170, 118], [144, 135, 146, 119], [112, 127, 124, 116]].forEach(([a1, b1, c1, d1]) => a.line([[a1, b1], [c1, d1]], { r: 2.1, clip: true })) }),
    sleeve: LONG, onSleeve: (p, side) => p.line(side([[91, 216], [70, 220], [50, 206]]), { clip: true, r: 4.4, white: true }),
  }),
  top('toga', 'Roman toga', {
    info: { lock: 'chapter' },
    cloth: p => p.shape(cloth(262, 4)).shape([[116, 84], [136, 78], [172, 116], [222, 168], [246, 214], [244, 266, 1], [200, 268], [170, 226], [132, 170], [104, 128]], { on: a => [[[124, 92], [168, 150], [212, 262]], [[134, 86], [190, 152], [234, 240]], [[112, 112], [150, 180], [186, 250]]].forEach(l => a.line(l, { r: 2.3, clip: true })) }).shape([[108, 92], [120, 84], [128, 94], [120, 106], [109, 103]], { black: true }).line([[84, 250], [120, 258], [168, 254]], { r: 4 }),
  }),
  top('tuxedo', 'Tuxedo', {
    info: { lock: 'chapter' }, black: true,
    cloth: p => { p.shape(cloth(254, 2), { black: true }).shape([[130, 80, 1], [156, 88], [183, 80, 1], [176, 130], [157, 186, 1], [138, 132]], { on: a => [122, 142, 160].forEach(y => a.dot(157, y, 6)) }); p.line([[157, 188], [160, 220], [157, 256]], { r: 1.8, white: true }).shape([[156, 98], [134, 86], [131, 112], [156, 102], [182, 114], [180, 85]], { black: true }); },
    sleeve: LONG,
  }),
  /* won with the Alice chapter: after Ms. Fatigato's drawings */
  top('alice', 'Alice’s dress', {
    info: { lock: 'alice' },
    back: p => { p.shape([[150, 214], [96, 176], [40, 178], [22, 212], [44, 248], [100, 240]]).shape([[160, 214], [214, 174], [270, 176], [290, 210], [266, 246], [210, 240]]).shape([[96, 230], [52, 268], [30, 322, 1], [52, 316, 1], [66, 332, 1], [110, 262]]).line([[128, 210], [80, 200], [52, 208]], { r: 2.2 }).line([[184, 210], [232, 198], [262, 206]], { r: 2.2 }); },
    cloth: p => { p.shape(cloth(250, 2), { on: a => a.line([[72, 222], [156, 232], [240, 222]], { r: 2.4, clip: true }).line([[76, 206], [156, 216], [236, 206]], { r: 2.4, clip: true }) });
      p.shape([[126, 124, 1], [156, 129], [187, 123, 1], [194, 168], [200, 212, 1], [156, 218], [112, 213, 1], [119, 168]], { on: a => ticks(a, [122, 130], [190, 129], 8, 9) });
      p.shape([[132, 78], [112, 88], [114, 108], [138, 114], [155, 98], [150, 86]]).shape([[180, 78], [200, 88], [198, 108], [174, 114], [157, 98], [162, 86]]); button(p, 156, 146, 8); button(p, 157, 168, 9); },
    sleeve: [[118, 86], [132, 104], [130, 136], [120, 158, 1], [92, 156], [66, 142, 1], [58, 116], [76, 92], [98, 80]], onSleeve: (p, side) => p.line(side([[122, 146], [96, 144], [68, 130]]), { r: 2.4, clip: true }).line(side([[100, 96], [92, 116], [92, 136]]), { r: 2, clip: true }).line(side([[82, 104], [76, 120], [78, 132]]), { r: 2, clip: true }),
  }),
  top('white-rabbit', 'White Rabbit’s coat', {
    info: { lock: 'alice' },
    back: p => p.shape([[84, 170], [228, 170], [250, 240], [262, 312, 1], [226, 322], [196, 306, 1], [156, 250], [116, 308, 1], [86, 324], [50, 312, 1], [62, 240]], { on: a => locks(a, [[[80, 230], [74, 310]], [[232, 230], [238, 310]]]) }),
    cloth: p => { p.shape(cloth(232, 0), { on: a => { a.line([[156, 130], [158, 236]], { r: 2.4, clip: true }); [146, 168, 190, 212].forEach((y, i) => a.shape([[142, y], [148, y - 5], [153, y + 1], [147, y + 6]], { r: 1.9 })); } });
      [q => q, mir].forEach(m => p.shape(m([[130, 76], [112, 90], [94, 142], [70, 204], [66, 262, 1], [104, 272, 1], [124, 226], [138, 170], [142, 128, 1], [132, 104]]), { on: a => [196, 214, 232, 250].forEach(y => a.line(m([[100, y], [112, y - 4]]), { r: 3 })) }));
      [q => q, mir].forEach(m => p.shape(m([[130, 74], [108, 88], [96, 122], [116, 128, 1], [112, 142, 1], [142, 132], [140, 100]]))); },
    sleeve: LONG, onSleeve: (p, side) => p.shape(side([[98, 192, 1], [90, 238, 1], [66, 242], [40, 228, 1], [54, 178, 1], [76, 190]])).dot(...side([[84, 206]])[0].slice(0, 2), 6).dot(...side([[80, 222]])[0].slice(0, 2), 6),
    front: p => { p.shape([[138, 88], [156, 94], [176, 87], [184, 102], [176, 112], [186, 126], [172, 134], [174, 148], [156, 142], [142, 150], [138, 134], [126, 128], [136, 112], [128, 102]], { on: a => locks(a, [[[156, 96], [150, 116], [152, 140]], [[166, 96], [168, 114], [164, 136]]]) });
      p.line([[176, 170], [190, 190], [206, 186]], { r: 1.8 }).shape([0, 1, 2, 3, 4, 5].map(i => [214 + Math.cos(i * 1.05) * 19, 202 + Math.sin(i * 1.05) * 19])).ring(214, 202, 27, { r: 1.5 }).line([[214, 202], [214, 192]], { r: 2 }).line([[214, 202], [221, 205]], { r: 2 }).shape([[207, 182], [212, 175], [219, 181], [214, 185]], { r: 1.8 }); },
  }),
  /* won with the golden tickets */
  top('conductor', 'Train conductor jacket', {
    info: { lock: 'ticket1' }, black: true,
    cloth: p => p.shape(cloth(256, 2), { black: true, on: a => { a.line([[156, 88], [158, 170], [155, 268]], { r: 2, white: true, clip: true }); [126, 156, 186, 216].forEach(y => { [138, 175].forEach(x => a.line([[x - 1, y], [x + 1.5, y + 1]], { r: 5, white: true })); }); } }).shape([[184, 172, 1], [220, 166, 1], [224, 186, 1], [187, 192, 1]], { r: 2 }).line([[193, 182], [215, 177]], { r: 2 }),
    sleeve: LONG, onSleeve: (p, side) => [cuffL, [[94, 212], [73, 215], [54, 202]]].forEach(l => p.line(side(l), { clip: true, r: 2.6, white: true })),
  }),
];

/* ---------- bottoms: one drawing to stand, another one to sit ---------- */
const WAIST_L = [84, 206, 1], WAIST_R = [230, 205, 1];
// y = where the hem is, w = how wide the leg is there
const standing = (y, w = 0) => [WAIST_L, [156, 215], WAIST_R, [242, 240], [234 + w * .7, 280], [230 + w, y - 3, 1], [204, y + 5], [175 - w * .6, y + 2, 1], [168, 292], [157, 274, 1], [146, 292], [139 + w * .6, y + 6, 1], [110, y + 7], [81 - w, y + 1, 1], [79 - w * .7, 280], [72, 240]];
const HIP = [WAIST_L, [156, 215], WAIST_R, [241, 236], [231, 256], [156, 269], [81, 255], [72, 238]];
const tube = (y, w = 0) => [[108, 197], [137, 207], [148, 236], [139 + w * .4, 270], [136 + w * .6, y + 2, 1], [110, y + 8], [82 - w * .6, y, 1], [79 - w * .4, 268], [71, 236], [82, 206]];
const tubeR = (y, w = 0) => mir(tube(y, w), 1.6).map(([x, q, c]) => [x - 1, q, c]);
function legs(id, name, o) {
  const v = { id, name, ...o.info }, on = o.on || (() => {}), black = o.black;
  v.stand = make(`d-legs-${id}-stand`, p => { p.shape(o.stand || standing(o.y, o.w), { black, on: (a, b) => on(a, b, 'stand') }); (o.belt || belt)(p); o.after?.(p, 'stand'); });
  v.hip = make(`d-legs-${id}-hip`, p => { p.shape(HIP, { black, on: (a, b) => on(a, b, 'hip') }); (o.belt || belt)(p); });
  if (o.over) v.over = make(`d-legs-${id}-over`, p => { p.shape(o.over, { black, on: (a, b) => on(a, b, 'over') }); o.after?.(p, 'over'); });
  else [0, 1].forEach(i => { v[`sit${i}`] = make(`d-legs-${id}-sit${i}`, p => { p.shape((i ? tubeR : tube)(o.y, o.w), { black, rim: black, on: (a, b) => { on(a, b, i ? 'right' : 'left'); // the fold behind the knee
    a.line(i ? [[172, 262], [186, 271], [203, 270]] : [[112, 270], [128, 271], [143, 261]], { r: 2.1, clip: true, white: black }); } }); o.after?.(p, i ? 'right' : 'left'); }); });
  return v;
}
const belt = p => p.line([[82, 219], [156, 228], [232, 218]], { r: 2.3 });
const patch = (p, x, y, s = 25) => { p.line([[x, y, 1], [x + s, y - 3, 1], [x + s + 2, y + s, 1], [x - 2, y + s - 2, 1], [x, y, 1]], { r: 2.4, clip: true }); [[x + s / 2, y - 5, x + s / 2, y + 5], [x - 6, y + s / 2, x + 4, y + s / 2], [x + s - 4, y + s / 2, x + s + 7, y + s / 2 - 2], [x + s / 2, y + s - 6, x + s / 2 + 2, y + s + 5]].forEach(([a, b, c, d]) => p.line([[a, b], [c, d]], { r: 2, clip: true })); };
const moon = (p, x, y, s = 9) => p.line([[x + s * .5, y - s], [x - s * .6, y - s * .3], [x - s * .3, y + s * .8], [x + s * .8, y + s * .7], [x + s * .1, y], [x + s * .5, y - s]], { r: 2.3, clip: true, wob: .8 });
const hem = (p, w, y, d) => { if (w !== 'right') p.line([[74, y], [110, y + 7], [146, y + 2]], { r: 2.4, clip: true, ...d }); if (w !== 'left') p.line([[167, y + 1], [204, y + 5], [240, y - 3]], { r: 2.4, clip: true, ...d }); };
const SKIRT_ST = [WAIST_L, [156, 215], WAIST_R, [250, 262], [266, 306, 1], [238, 300], [212, 316], [182, 303], [156, 318], [128, 304], [98, 316], [74, 301], [46, 308, 1], [64, 262]];
const SKIRT_SIT = [[84, 207, 1], [112, 199], [156, 211], [202, 199], [230, 206, 1], [248, 240], [253, 288, 1], [226, 283], [202, 297], [178, 284], [156, 290], [133, 284], [108, 298], [84, 284], [59, 290, 1], [65, 240]];
const pleats = (p, b, w) => { if (w === 'hip') return; [[104, 80], [130, 118], [157, 158], [184, 196], [209, 234]].forEach(([a, c]) => p.line([[a, 222], [(a + c) / 2, 262], [c, b[3] - 8]], { r: 2.5, clip: true })); };
const LEGS = [
  legs('patch-shorts', 'Patched shorts', { y: 292, w: 5, on: (p, b, w) => { if (w !== 'hip') hem(p, w, 281, { r: 1.9 }); if (w === 'stand' || w === 'left') patch(p, 88, 243); if (w === 'stand' || w === 'right') patch(p, 194, 234, 28); } }),
  legs('rolled-jeans', 'Rolled jeans', { y: 336, w: 4, on: (p, b, w) => { if (w === 'stand') p.line([[157, 222], [158, 250], [146, 256]], { r: 2.2 }); if (w === 'stand' || w === 'left') p.line([[92, 290], [106, 300]], { r: 2 }).line([[90, 297], [101, 306]], { r: 2 }); },
    after: (p, w) => { if (w !== 'right') p.shape([[74, 318, 1], [110, 325], [146, 318, 1], [147, 341, 1], [110, 349], [73, 341, 1]]); if (w !== 'left') p.shape([[166, 308, 1], [204, 316], [240, 307, 1], [241, 334, 1], [204, 341], [165, 335, 1]]); } }),
  legs('corduroy', 'Corduroy pants', { y: 338, w: 0, on: (p, b) => { for (let x = b[0] + 8; x < b[2]; x += 13 + j(1)) p.line([[x, b[1] - 3], [x + j(3), (b[1] + b[3]) / 2], [x + j(3), b[3] + 4]], { r: 3, clip: true }); } }),
  legs('moon-pajamas', 'Moon pajamas', { y: 342, w: 8, on: (p, b, w) => { ({ stand: [[102, 248], [126, 292], [98, 322], [204, 246], [222, 290], [192, 326], [158, 250]], left: [[106, 232], [124, 288], [98, 318]], right: [[204, 230], [190, 286], [216, 316]] }[w] || []).forEach(([x, y]) => moon(p, x, y)); } }),
  legs('pumpkin', 'Pumpkin shorts', { info: { lock: 'chapter' }, y: 300, w: 0, stand: [WAIST_L, [156, 215], WAIST_R, [262, 250], [256, 292], [228, 306, 1], [182, 306, 1], [164, 290], [157, 276, 1], [148, 290], [132, 308, 1], [84, 307, 1], [54, 290], [50, 250]], w: 16, on: (p, b, w) => { const f = { stand: [[104, 66, 96], [118, 98, 112], [136, 130, 126], [178, 182, 188], [196, 214, 202], [212, 246, 218]], left: [[100, 86, 94], [114, 114, 112], [128, 134, 128]], right: [[186, 180, 186], [202, 204, 204], [216, 228, 220]] }[w] || []; f.forEach(([a, m, c]) => p.line([[a, w === 'stand' ? 226 : 214], [m, 264], [c, 300]], { r: 2.2, clip: true })); } }),
  legs('holey', 'Black holey pants', { info: { lock: 'chapter' }, y: 340, black: true, belt: p => p.line([[84, 220], [156, 229], [230, 219]], { r: 1.8, white: true }), after: (p, w) => { if (w === 'stand') p.line([[157, 274], [156, 240]], { r: 1.6, white: true }); if (w === 'stand' || w === 'right') p.shape([[190, 278], [206, 272], [222, 280], [218, 296], [204, 300], [188, 293]], { r: 1.6, on: a => [282, 290].forEach(y => a.line([[186, y], [224, y + 2]], { r: 1.6, clip: true })) }); } }),
  legs('pleated-skirt', 'Safety-pin skirt', { stand: SKIRT_ST, over: SKIRT_SIT, on: pleats, after: (p, w) => p.line([[196, 244], [214, 240], [220, 247], [212, 252], [196, 250], [193, 245]], { r: 2 }) }),
  legs('faun', 'Faun legs', { info: { lock: 'ticket3' }, y: 330, w: 6, belt: () => {}, on: (p, b, w) => { for (let y = b[1] + 10; y < b[3]; y += 15) for (let x = b[0] + 4 + (y % 2) * 7; x < b[2]; x += 15) p.line([[x + j(3), y + j(3)], [x + 2 + j(2), y + 9 + j(2)]], { r: 2.5, clip: true }); } }),
  legs('tutu', 'Tutu', { info: { lock: 'chapter' }, stand: SKIRT_ST.map(([x, y, c]) => [156 + (x - 156) * (y > 230 ? 1.16 : 1), y > 290 ? y - 12 : y, c]), over: SKIRT_SIT.map(([x, y, c]) => [156 + (x - 156) * (y > 230 ? 1.24 : 1), y > 270 ? y - 6 : y, c]), on: (p, b, w) => { if (w !== 'hip') [240, 264].forEach((y, k) => p.line(Array.from({ length: 11 }, (_, i) => [40 + i * 24 - k * 5, y + (i % 2 ? 11 : -3) + j(3)]), { r: 2.8, clip: true })); } }),
  legs('star-trousers', 'Night sky pants', { info: { lock: 'chapter' }, y: 342, w: 9, black: true, belt: p => p.line([[84, 220], [156, 229], [230, 219]], { r: 1.8, white: true }), on: (p, b, w) => ({ stand: [[104, 250], [122, 300], [96, 326], [208, 248], [190, 292], [218, 322]], left: [[108, 234], [96, 290], [122, 318]], right: [[204, 232], [214, 288], [192, 320]] }[w] || []).forEach(([x, y]) => [0, 1, 2].forEach(i => { const c = Math.cos(i * 1.05 + .3) * 9, s = Math.sin(i * 1.05 + .3) * 9; p.line([[x - c, y - s], [x + c, y + s]], { r: 2.1, white: true, wob: .5 }); })) }),
  legs('kilt', 'Kilt', { info: { lock: 'chapter' }, stand: SKIRT_ST, over: SKIRT_SIT, on: (p, b) => { for (let x = b[0] + 14, k = 0; x < b[2]; x += 24, k++) p.line([[156 + (x - 156) * .7, b[1] - 3], [x, b[3] + 4]], { r: k % 2 ? 5 : 2.2, clip: true }); for (let y = b[1] + 24, k = 0; y < b[3]; y += 22, k++) p.line([[b[0], y + 3], [156, y + 7], [b[2], y]], { r: k % 2 ? 2.2 : 5, clip: true }); } }),
  legs('checkered', 'Checkered pants', { info: { lock: 'chapter' }, y: 338, w: 4, on: (p, b) => { for (let y = b[1] - 2, r = 0; y < b[3] + 6; y += 17, r++) for (let x = b[0] - 2 + (r % 2) * 17; x < b[2] + 8; x += 34) p.line([[x + 3, y + 8 + j(1.5)], [x + 14, y + 8 + j(1.5)]], { r: 7.6, clip: true, wob: 1 }); } }),
  legs('soccer-shorts', 'Soccer shorts', { info: { lock: 'chapter' }, y: 294, w: 10, on: (p, b, w) => { if (w === 'stand' || w === 'left') p.line([[88, 214], [80, 250], [82, 300]], { r: 4.6, clip: true }); if (w === 'stand' || w === 'right') p.line([[225, 214], [232, 250], [230, 300]], { r: 4.6, clip: true }); if (w !== 'hip') hem(p, w, 284, { r: 2 }); }, belt: p => p.line([[82, 219], [156, 228], [232, 218]], { r: 2.3 }).line([[150, 224], [146, 244]], { r: 2 }).line([[160, 225], [166, 242]], { r: 2 }) }),
  legs('pirate', 'Pirate pants', { info: { lock: 'chapter' }, y: 326, w: 6, on: (p, b) => { for (let y = b[1] + 14; y < b[3] + 4; y += 22) p.line([[b[0] - 3, y + j(3)], [(b[0] + b[2]) / 2, y + 5], [b[2] + 3, y + j(3)]], { r: 5.6, clip: true }); } }),
  legs('dotted', 'Dotted pants', { info: { lock: 'chapter' }, y: 340, w: 7, black: true, belt: p => p.line([[84, 220], [156, 229], [230, 219]], { r: 1.8, white: true }), on: (p, b) => { for (let y = b[1] + 14, k = 0; y < b[3]; y += 22, k++) for (let x = b[0] + 10 + k % 2 * 13; x < b[2]; x += 26) p.line([[x + j(2), y + j(2)], [x + 2, y + 1 + j(2)]], { r: 4, white: true, clip: true }); } }),
  legs('alice', 'Alice’s skirt', { info: { lock: 'alice' }, stand: SKIRT_ST, over: SKIRT_SIT, on: (p, b, w) => { if (w === 'hip') return; const y = w === 'stand' ? 286 : 270; p.line([[104, 214], [86, 250], [84, y - 8], [110, y], [156, y + 4], [202, y], [230, y - 8], [226, 250], [210, 214]], { r: 2.6, clip: true });
    p.line(Array.from({ length: 21 }, (_, i) => { const t = i / 20, x = 78 + t * 158; return [x, y - 6 + Math.sin(t * Math.PI) * 11 + (i % 2 ? 9 : 0)]; }), { r: 2.1, clip: true }); p.line([[132, 222], [126, 262]], { r: 2, clip: true }).line([[182, 222], [190, 260]], { r: 2, clip: true }); } }),
  legs('white-rabbit', 'White Rabbit’s breeches', { info: { lock: 'alice' }, y: 312, w: 4, on: (p, b) => { for (let x = b[0] + 12; x < b[2]; x += 19 + j(1)) p.line([[x, b[1] - 3], [x + j(3), (b[1] + b[3]) / 2], [x + j(3), b[3] + 4]], { r: 2, clip: true }); },
    after: (p, w) => { if (w !== 'right') p.shape([[78, 304, 1], [110, 311], [144, 304, 1], [144, 320, 1], [110, 327], [78, 320, 1]]).dot(90, 315, 6); if (w !== 'left') p.shape([[170, 302, 1], [204, 309], [236, 301, 1], [236, 318, 1], [204, 325], [170, 319, 1]]).dot(224, 312, 6); } }),
  legs('conductor-pants', 'Train conductor pants', { info: { lock: 'ticket1' }, y: 342, w: 2, black: true, belt: p => p.line([[84, 220], [156, 229], [230, 219]], { r: 1.8, white: true }), on: (p, b, w) => { if (w === 'stand' || w === 'left') p.line([[90, 214], [84, 270], [90, 350]], { r: 2.4, white: true, clip: true }); if (w === 'stand' || w === 'right') p.line([[223, 214], [230, 270], [224, 350]], { r: 2.4, white: true, clip: true }); } }),
];

/* ---------- hair, hats and glasses drawn here too: hair and glasses of the sheets are in avatar-data.js ---------- */
// the head under the hair: center x = 156, 200 wide, top at y = 150, eyes at about y = 226
const HAIR = [], GLASSES = [];
const hair = (id, name, lock, f) => HAIR.push({ id, name, lock, x: 156, crown: 150, w: 200, file: make(`hair-${id}`, f) });
const glasses = (id, name, f) => GLASSES.push({ id, name, lock: 'perfect', lens: [108, 226, 204, 226], fit: true, file: make(`glasses-${id}`, f) });
// Hair is made of two drawings: the mass BEHIND the head and the fringe IN FRONT of it. They are drawn on a head that is
// 200 wide (x 56-256), with its top at y = 150 and its forehead ending at y = 210 (above the eyes); avatar.js stretches the
// fringe over the real forehead of each animal ("top" in avatar-data.js, measured by avatar-cut.js).
const wig = (id, name, lock, front, back) => HAIR.push({ id, name, ...(lock ? { lock } : {}), wig: true, file: make(`hair-${id}`, front), ...(back ? { back: make(`hair-${id}-back`, back) } : {}) });
const both = (p, f) => [q => q, mir].forEach((m, i) => f(m, i));
wig('tuft', 'Messy hair', '', p => locks(p.shape([[48, 222, 1], [44, 186], [60, 158], [44, 146, 1], [76, 140], [82, 112, 1], [112, 128], [128, 96, 1], [150, 122], [176, 98, 1], [186, 126], [220, 114, 1], [222, 140], [262, 138, 1], [254, 162], [270, 190], [264, 220, 1], [244, 196], [232, 214, 1], [214, 192], [196, 216, 1], [178, 192], [152, 214, 1], [138, 190], [112, 216, 1], [98, 192], [76, 216, 1], [68, 196]]), [[[128, 128], [108, 152], [100, 180]], [[168, 124], [172, 150], [166, 184]], [[204, 134], [218, 156], [222, 184]]]));
wig('bob', 'Bob', '', p => locks(p.shape([[46, 246, 1], [38, 200], [58, 158], [104, 136], [156, 130], [210, 136], [254, 160], [274, 202], [266, 248, 1], [248, 240], [242, 206], [216, 210], [186, 204], [156, 212], [124, 205], [94, 211], [70, 206], [64, 240]]), [[[118, 140], [104, 168], [100, 204]], [[150, 134], [146, 166], [148, 204]], [[186, 136], [194, 168], [192, 200]], [[224, 146], [232, 172], [230, 204]]]),
  p => p.shape([[156, 134], [218, 144], [264, 180], [282, 240], [290, 306, 1], [256, 318], [222, 310, 1], [206, 230], [156, 196], [106, 230], [90, 310, 1], [54, 320], [22, 304, 1], [30, 240], [48, 180], [94, 144]], { on: a => locks(a, [[[44, 230], [38, 300]], [[62, 240], [60, 306]], [[268, 230], [274, 300]], [[250, 240], [252, 306]]]) }));
const PART = [[48, 230, 1], [42, 192], [62, 156], [106, 136], [156, 134], [208, 135], [252, 156], [270, 194], [264, 232, 1], [246, 206], [206, 190], [156, 172, 1], [110, 188], [68, 208]]; // parted in the middle
const strands = [[[136, 142], [96, 162], [62, 200]], [[176, 142], [218, 164], [250, 200]]];
wig('braids', 'Braids', '', p => locks(p.shape(PART), strands),
  p => both(p, m => { for (let i = 0; i < 5; i++) { const y = 218 + i * 27, w = 19 - i * 1.5; p.shape(m([[46 - w + i * 1.5, y], [46 + i * 1.5, y - 12], [46 + w + i * 1.5, y], [48 + i * 1.5, y + 18]])); } p.shape(m([[42, 344], [62, 344], [66, 352], [40, 353]]), { black: true, r: 2 }).shape(m([[44, 354], [62, 354], [70, 380, 1], [56, 372], [48, 384, 1], [38, 374]])); }));
wig('curls', 'Big curls', '', p => locks(p.shape([[52, 226], [32, 204], [44, 176], [42, 150], [72, 142], [84, 116], [114, 122], [138, 102], [162, 118], [190, 104], [210, 124], [242, 120], [250, 146], [274, 160], [268, 186], [284, 208], [262, 228], [242, 208], [222, 214], [204, 194], [182, 208], [160, 192], [136, 208], [114, 194], [94, 214], [72, 206]]), [[[76, 170], [84, 158], [96, 166], [88, 176]], [[126, 150], [136, 138], [148, 148], [138, 158]], [[188, 150], [200, 140], [210, 152], [198, 160]], [[232, 176], [244, 168], [252, 180]]]),
  p => p.shape([[156, 116], [220, 130], [268, 156], [292, 188], [286, 214], [306, 240], [290, 264], [298, 292], [270, 302], [252, 318], [230, 300], [204, 230], [156, 196], [108, 230], [84, 300], [58, 318], [42, 300], [14, 290], [24, 264], [8, 240], [28, 214], [20, 188], [44, 156], [92, 130]], { on: a => locks(a, [[[30, 236], [42, 228], [50, 240]], [[44, 274], [56, 266], [62, 280]], [[262, 236], [274, 228], [282, 240]], [[252, 276], [264, 268], [270, 280]]]) }));
wig('punk', 'Punk crest', 'chapter', p => p.shape([[122, 206, 1], [116, 166], [92, 140, 1], [122, 140], [104, 96, 1], [134, 118], [132, 62, 1], [156, 106], [176, 54, 1], [182, 112], [212, 86, 1], [198, 136], [226, 130, 1], [200, 164], [194, 204, 1], [176, 186], [158, 208, 1], [140, 188]], { black: true, on: a => locks(a, [[[136, 100], [148, 170]], [[176, 92], [166, 170]], [[204, 104], [184, 168]]], { white: true, r: 1.8 }) }));
const WAVY = [[156, 134], [220, 144], [268, 184], [274, 224], [296, 256], [282, 286], [302, 318], [284, 352, 1], [262, 338], [240, 350], [220, 326, 1], [206, 240], [156, 196], [106, 240], [94, 328, 1], [72, 352], [50, 336], [26, 350, 1], [10, 318], [30, 286], [16, 256], [38, 224], [44, 184], [92, 144]];
const waves = [[[50, 220], [38, 256], [52, 288], [38, 326]], [[262, 220], [276, 256], [260, 288], [276, 326]], [[70, 250], [62, 290], [74, 324]], [[244, 250], [250, 290], [240, 324]]];
wig('waves', 'Long waves', 'chapter', p => locks(p.shape([[48, 234, 1], [40, 194], [60, 156], [106, 134], [158, 130], [214, 138], [256, 162], [272, 204], [264, 240, 1], [250, 210], [222, 186], [186, 160, 1], [160, 190], [116, 208], [72, 208]]), [[[176, 144], [140, 176], [88, 196]], [[196, 144], [232, 168], [256, 206]], [[150, 138], [110, 156], [70, 188]]]), p => p.shape(WAVY, { on: a => locks(a, waves) }));
wig('straight', 'Straight black hair', 'chapter', p => p.shape([[50, 236, 1], [42, 192], [62, 154], [108, 132], [156, 128], [206, 132], [250, 154], [270, 194], [262, 238, 1], [250, 236, 1], [248, 208, 1], [156, 214], [64, 208, 1], [62, 236, 1]], { black: true, on: a => locks(a, [[[124, 136], [106, 170], [104, 206]], [[156, 132], [154, 206]], [[190, 136], [206, 170], [206, 206]]], { white: true, r: 1.8 }) }),
  p => p.shape([[156, 132], [216, 142], [262, 180], [276, 250], [284, 352, 1], [252, 358], [226, 350, 1], [208, 240], [156, 196], [104, 240], [86, 350, 1], [58, 358], [28, 352, 1], [36, 250], [50, 180], [96, 142]], { black: true, on: a => locks(a, [[[46, 230], [44, 350]], [[64, 240], [66, 350]], [[266, 230], [268, 350]], [[248, 240], [246, 350]]], { white: true, r: 1.8 }) }));
wig('buns', 'Two buns', 'chapter', p => locks(p.shape([[48, 226, 1], [44, 190], [64, 156], [106, 136], [156, 131], [206, 136], [250, 156], [270, 192], [262, 224, 1], [240, 204], [214, 212, 1], [200, 190], [168, 208, 1], [148, 186], [118, 212, 1], [104, 192], [74, 212, 1], [68, 200]]), [[[140, 138], [118, 158], [106, 186]], [[172, 138], [190, 158], [200, 184]]]),
  p => both(p, m => { p.shape(m([[62, 88], [92, 96], [104, 124], [92, 152], [60, 160], [32, 146], [22, 116], [36, 94]])).line(m([[84, 122], [70, 106], [48, 112], [44, 132], [62, 142], [74, 130], [66, 120]]), { r: 2.4 }); }));
wig('bowl', 'Bowl cut', 'chapter', p => p.shape([[46, 230, 1], [38, 194], [58, 150], [106, 126], [156, 121], [208, 126], [254, 150], [274, 196], [266, 230, 1], [210, 212], [156, 214], [100, 212]], { black: true, on: a => locks(a, [[[150, 126], [108, 152], [86, 210]], [[156, 124], [154, 168], [156, 210]], [[164, 126], [208, 152], [228, 210]]], { white: true, r: 2 }) }));
wig('afro', 'Cloud afro', 'chapter', p => p.shape([[44, 220], [32, 196], [48, 172], [50, 146], [78, 138], [98, 116], [126, 122], [154, 106], [182, 120], [210, 114], [232, 136], [262, 146], [264, 172], [282, 196], [268, 220], [244, 204], [220, 212], [196, 196], [172, 210], [148, 196], [124, 212], [98, 198], [72, 212]], { on: a => locks(a, [[88, 168], [128, 150], [170, 156], [212, 158], [240, 184], [70, 192]].map(([x, y]) => [[x - 7, y + 3], [x, y - 6], [x + 7, y], [x + 1, y + 6]])) }),
  p => p.shape([[156, 44], [186, 56], [214, 50], [232, 74], [262, 82], [266, 110], [292, 128], [286, 156], [306, 184], [290, 212], [298, 242], [272, 262], [250, 288], [220, 278], [204, 230], [156, 196], [108, 230], [92, 278], [62, 288], [40, 262], [14, 242], [22, 212], [6, 184], [26, 156], [20, 128], [46, 110], [50, 82], [80, 74], [98, 50], [126, 56]], { on: a => locks(a, [[104, 86], [150, 72], [200, 82], [62, 128], [246, 124], [32, 192], [276, 192], [44, 240], [264, 238], [150, 100]].map(([x, y]) => [[x - 7, y + 3], [x, y - 6], [x + 7, y], [x + 1, y + 6]])) }));
wig('pigtails', 'Pigtails', 'chapter', p => locks(p.shape(PART), strands),
  p => both(p, m => { p.shape(m([[56, 172], [22, 150], [-6, 170], [-14, 216], [2, 270, 1], [14, 246], [28, 276, 1], [36, 236], [58, 208]]), { on: a => locks(a, [m([[38, 178], [14, 196], [10, 238]])]) }).shape(m([[42, 172], [58, 166], [64, 186], [48, 196]]), { black: true, r: 2 }); }));
hair('wizard-hat', 'Wizard hat', 'chapter', p => p.shape([[86, 158], [112, 96], [146, 40], [196, 0], [222, 8], [214, 28], [194, 44], [208, 104], [230, 160], [156, 172]], { black: true, on: a => [[140, 116], [178, 84], [196, 134], [160, 54]].forEach(([x, y]) => [0, 1, 2].forEach(i => { const c = Math.cos(i * 1.05) * 9, d = Math.sin(i * 1.05) * 9; a.line([[x - c, y - d], [x + c, y + d]], { r: 2, white: true, wob: .5 }); })) }).shape([[24, 172], [80, 150], [156, 156], [232, 148], [290, 170], [230, 188], [156, 192], [86, 190]], { black: true, rim: true }));
hair('paper-crown', 'Paper crown', 'chapter', p => p.shape([[84, 166, 1], [72, 96, 1], [110, 130, 1], [128, 76, 1], [156, 126, 1], [186, 72, 1], [202, 128, 1], [242, 94, 1], [230, 164, 1], [156, 176]], { on: a => { a.line([[82, 150], [156, 160], [232, 148]], { r: 2.3, clip: true }); [[112, 146], [156, 144], [200, 145]].forEach(([x, y]) => a.dot(x, y, 10)); } }));
hair('conductor-cap', 'Train conductor cap', 'ticket1', p => p.shape([[70, 142], [52, 104], [96, 74], [158, 66], [222, 76], [262, 106], [242, 144], [156, 134]], { black: true, rim: true }).shape([[72, 136], [156, 128], [242, 138], [240, 166], [156, 160], [74, 164]], { on: a => a.line([[74, 156], [156, 151], [240, 158]], { r: 2.2, clip: true }) }).shape([[82, 164], [156, 158], [232, 166], [218, 188], [156, 196], [96, 186]], { black: true }).shape([[140, 100], [157, 94], [173, 101], [172, 122], [156, 130], [142, 121]], { on: a => a.line([[149, 106], [164, 106]], { r: 2.4 }).line([[157, 106], [157, 120]], { r: 2.4 }) }));
glasses('monocle', 'Monocle', p => p.ring(204, 226, 78, { r: 4.2, wob: 1.6 }).ring(204, 227, 66, { r: 1.7, wob: 1.2 }).line([[240, 240], [258, 276], [250, 318], [262, 344]], { r: 2.2 }));
glasses('eye-patch', 'Eye patch', p => p.line([[36, 196], [90, 194], [150, 214], [204, 222], [276, 206]], { r: 3.2 }).shape([[70, 196], [108, 188], [146, 198], [146, 232], [126, 260], [104, 264], [80, 246], [68, 220]], { black: true }));
glasses('three-d', '3D glasses', p => { [[64, 148], [164, 250]].forEach(([x0, x1], i) => { p.line([[x0, 196, 1], [x1, 192, 1], [x1 + 2, 254, 1], [x0 - 2, 257, 1], [x0, 196, 1]], { r: 5 }); for (let x = x0 + 12; x < x1; x += 24) p.line(i ? [[x, 200], [x - 2, 250]] : [[x - 8, 202], [x + 6, 250]], { r: 1.5 }); }); p.line([[148, 214], [164, 213]], { r: 7 }).line([[62, 208], [34, 200]], { r: 5 }).line([[252, 206], [280, 198]], { r: 5 }); });
glasses('goggles', 'Swimming goggles', p => { [[108, 226], [204, 225]].forEach(([x, y]) => { p.line([[x - 44, y], [x - 30, y - 30], [x + 12, y - 33], [x + 40, y - 10], [x + 34, y + 24], [x, y + 33], [x - 34, y + 24], [x - 44, y]], { r: 5.6 }).line([[x - 24, y - 6], [x - 14, y - 18]], { r: 2.2 }); }); p.line([[146, 220], [168, 220]], { r: 5 }).line([[64, 224], [30, 212]], { r: 6 }).line([[246, 222], [284, 210]], { r: 6 }); });

/* ---------- shoes: they go around the end of the leg (the rim is in front of it) ---------- */
function shoes(id, name, draw, info = {}) {
  const v = { id, name, ...info };
  [0, 1].forEach(i => { v[`shoe${i}`] = make(`d-shoes-${id}-${i}`, p => draw(p, i ? q => mir(q, 1.8).map(([x, y, c]) => [x - 3, y - 2, c]) : q => q, i)); });
  return v;
}
const one = (s, x, y) => s([[x, y]])[0];
const LOW = [[84, 334, 1], [106, 342], [130, 333, 1], [134, 352], [136, 374], [122, 387], [92, 390], [66, 385], [59, 368], [70, 353]];
const TALL = [[82, 306, 1], [107, 314], [133, 305, 1], [134, 340], [137, 372], [122, 387], [92, 390], [64, 385], [57, 368], [72, 352], [82, 338]];
const SHOES = [
  shoes('sneakers', 'Sneakers', (p, s) => { p.shape(s(LOW)); p.line(s([[60, 375], [95, 380], [135, 372]]), { r: 2.4 }).line(s([[64, 360], [82, 362], [88, 378]]), { r: 2.2 }).line(s([[88, 350], [106, 346]]), { r: 2.2 }).line(s([[92, 359], [112, 353]]), { r: 2.2 }).line(s([[104, 343], [90, 332], [84, 342], [104, 345], [122, 333], [127, 343], [106, 346]]), { r: 2 }); }),
  shoes('boots', 'Black boots', (p, s) => { p.shape(s([[60, 378, 1], [136, 374, 1], [137, 388, 1], [128, 394, 1], [119, 386, 1], [110, 396, 1], [100, 387, 1], [90, 397, 1], [80, 388, 1], [70, 396, 1], [58, 390, 1]])); p.shape(s(TALL.map(([x, y, c]) => [x, y > 380 ? 380 : y, c])), { black: true, on: a => [[90, 322, 120, 330], [90, 334, 121, 340], [86, 346, 118, 351]].forEach(([a1, b1, c1, d1]) => a.line(s([[a1, b1], [c1, d1]]), { r: 1.9, white: true }).line(s([[a1 + 2, d1], [c1, b1]]), { r: 1.9, white: true })) }); }),
  shoes('frog-slippers', 'Frog slippers', (p, s) => { p.shape(s(LOW)); [[74, 352, 21], [103, 350, 25]].forEach(([x, y, d]) => { const [X, Y] = one(s, x, y); p.shape([0, 1, 2, 3, 4, 5].map(i => [X + Math.cos(i * 1.05) * d / 2, Y + Math.sin(i * 1.05) * d / 2]), { r: 2.4 }).dot(X + 1, Y + 1, d * .42); }); p.line(s([[72, 372], [90, 381], [120, 371]]), { r: 2.4 }); }),
  shoes('rain-boots', 'Rain boots', (p, s) => { p.shape(s(TALL)); p.line(s([[83, 318], [107, 325], [133, 317]]), { r: 2.3 }).line(s([[58, 376], [95, 381], [136, 374]]), { r: 2.3 }).line(s([[72, 360], [84, 356]]), { r: 2 }); }),
  shoes('high-tops', 'Star high-tops', (p, s) => { p.shape(s(TALL)); p.line(s([[58, 375], [95, 380], [136, 373]]), { r: 2.4 }).line(s([[64, 361], [84, 362], [90, 377]]), { r: 2.2 }); [[86, 322, 104, 328], [85, 333, 102, 338], [82, 345, 100, 349]].forEach(([a, b, c, d]) => p.line(s([[a, b], [c, d]]), { r: 2.2 })); p.shape(s([[118, 330, 1], [121, 338, 1], [130, 338, 1], [123, 344, 1], [127, 353, 1], [118, 347, 1], [110, 353, 1], [113, 344, 1], [107, 338, 1], [115, 338, 1]]), { black: true, r: 1.4 }); }),
  shoes('strap-shoes', 'Mary Janes', (p, s) => { p.shape(s([[86, 318, 1], [107, 324], [130, 317, 1], [131, 368], [88, 370]]), { on: a => a.line(s([[86, 328], [107, 334], [131, 327]]), { r: 2 }) }); p.shape(s([[84, 354, 1], [92, 366], [108, 369], [124, 364], [133, 352, 1], [137, 374], [122, 387], [92, 390], [66, 385], [60, 370], [70, 358]]), { black: true }); p.shape(s([[80, 346], [107, 351], [134, 344], [135, 353], [107, 361], [78, 356]]), { black: true, r: 2 }); const [x, y] = one(s, 79, 351); p.shape([[x - 5, y], [x, y - 5], [x + 5, y], [x, y + 5]], { r: 1.8 }); }),
  shoes('striped-socks', 'Striped socks', (p, s) => p.shape(s([[84, 290, 1], [108, 297], [135, 289, 1], [132, 332], [127, 360], [107, 373], [88, 361], [84, 328]]), { on: a => [308, 326, 344, 362].forEach(y => a.line(s([[78, y], [107, y + 6], [138, y - 1]]), { r: 4.4, clip: true })) })),
  shoes('alice', 'Alice’s striped socks', (p, s) => { p.shape(s([[84, 290, 1], [108, 297], [135, 289, 1], [132, 332], [130, 368], [107, 376], [88, 368], [84, 328]]), { on: a => [306, 325, 344].forEach(y => a.line(s([[78, y], [107, y + 6], [138, y - 1]]), { r: 5.4, clip: true })) }); p.shape(s([[84, 360, 1], [92, 370], [108, 373], [124, 369], [133, 358, 1], [137, 376], [122, 388], [92, 391], [66, 386], [60, 373], [70, 362]]), { black: true }).line(s([[84, 358], [108, 362], [132, 356]]), { r: 4.4 }); const [x, y] = one(s, 100, 361); p.shape([[x - 5, y], [x, y - 5], [x + 5, y], [x, y + 5]], { r: 1.8 }); }, { lock: 'alice' }),
  shoes('white-rabbit', 'White Rabbit’s shoes', (p, s) => { p.shape(s(LOW), { black: true }); p.shape(s([[80, 340], [98, 334], [116, 340], [118, 358], [98, 366], [80, 358]])).line(s([[90, 346], [108, 346], [108, 354], [90, 354], [90, 346]]), { r: 2 }); }, { lock: 'alice' }),
  shoes('paws', 'Paws', (p, s) => { p.shape(s([[86, 318], [97, 311, 1], [102, 319, 1], [110, 310, 1], [116, 319, 1], [125, 311, 1], [131, 320], [133, 348], [139, 370], [124, 387], [94, 390], [66, 385], [60, 367], [76, 350], [84, 336]])); [[82, 374, 80, 388], [101, 376, 101, 391]].forEach(([a, b, c, d]) => p.line(s([[a, b], [c, d]]), { r: 2.6 })); }),
  shoes('bunny-slippers', 'Bunny slippers', (p, s) => { p.shape(s([[72, 356], [56, 338], [44, 344], [48, 366], [66, 372]])).shape(s([[112, 352], [126, 322], [143, 322], [144, 342], [126, 364]])); p.shape(s(LOW)); [[82, 362], [108, 359]].forEach(([x, y]) => p.dot(...one(s, x, y).slice(0, 2), 5.5)); p.line(s([[91, 368], [96, 371], [100, 367]]), { r: 2.3 }).line(s([[96, 371], [96, 378]]), { r: 1.9 }); }, { lock: 'ticket1' }),
  shoes('roller-skates', 'Roller skates', (p, s) => { [[74, 397], [120, 396]].forEach(([x, y]) => { const [X, Y] = one(s, x, y); p.shape([0, 1, 2, 3, 4, 5].map(i => [X + Math.cos(i * 1.05) * 12, Y + Math.sin(i * 1.05) * 12]), { black: true, r: 2.4 }).dot(X, Y, 3); p.line([[X - 3, Y], [X + 3, Y]], { r: 2.4, white: true }); }); p.shape(s(TALL)); p.line(s([[57, 380], [95, 387], [138, 379]]), { r: 3.6 }); [[88, 322, 122, 328], [88, 335, 122, 340], [84, 348, 118, 352]].forEach(([a, b, c, d]) => p.line(s([[a, b], [c, d]]), { r: 2.2 })); }, { lock: 'ticket2' }),
  shoes('duck-feet', 'Duck feet', (p, s) => { p.shape(s([[92, 330], [107, 324], [122, 330], [124, 354], [146, 378], [134, 386], [122, 380, 1], [108, 394], [94, 383, 1], [74, 394], [62, 382], [88, 356]])); p.line(s([[100, 352], [88, 380]]), { r: 2.3 }).line(s([[112, 352], [120, 378]]), { r: 2.3 }); }, { lock: 'ticket3' }),
];

/* ---------- files ---------- */
(async () => {
  const box = {};
  await Promise.all(Object.entries(pieces).map(async ([name, p]) => {
    let b = [W, H, 0, 0];
    const px = Buffer.alloc(W * H * 4);
    for (let i = 0; i < W * H; i++) { const a = Math.round(p.a[i] * 255), v = Math.max(0, Math.min(255, p.g[i])); px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = v; px[i * 4 + 3] = a; if (a > 20) { const x = i % W, y = (i / W) | 0; b = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)]; } }
    const [x, y, w, h] = [b[0], b[1], b[2] - b[0] + 1, b[3] - b[1] + 1];
    await sharp(px, { raw: { width: W, height: H, channels: 4 } }).extract({ left: x, top: y, width: w, height: h }).webp({ quality: 80, alphaQuality: 90 }).toFile(path.join(OUT, `${name}.webp`));
    box[name] = [x / K - M, y / K - M, w / K, h / K];
  }));
  const L = (n, l) => `  ${n}: [\n${l.map(o => '    ' + JSON.stringify(o)).join(',\n')}\n  ]`;
  fs.writeFileSync(path.join(ROOT, 'core', 'avatar-clothes.js'), '// Made by tools/avatar-draw.js: change that, not this file.\nObject.assign(window.AVATAR_PIECES, {\n'
    + [L('top', TOPS), L('legs', LEGS), L('shoes', SHOES), `  box: ${JSON.stringify(box)}`].join(',\n') + '\n});\n'
    + [['hair', HAIR], ['glasses', GLASSES]].map(([k, l]) => `AVATAR_PIECES.${k}.${k === 'hair' ? 'unshift' : 'push'}(\n${l.map(({ file, back, ...o }) => '  ' + JSON.stringify({ ...o, box: box[file], ...(back ? { back: box[back] } : {}) })).join(',\n')}\n);\n`).join(''));
  console.log(Object.keys(pieces).length, 'drawings');
})();
