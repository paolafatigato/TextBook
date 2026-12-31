// 1. The six crooked heads: takes away Gemini's little decorations and draws fat, goofy ones like Ms. Fatigato's own
//    flowers (five lumps, a scribble in the middle). heads5-gemini.jpg → heads5.jpg
// 2. Two pairs of eyes from a reference of hers (a black cat, a small octopus) → eyes2.jpg
// 3. Six heads drawn from scratch from a reference of hers (soft black and white shapes) → heads6.jpg, their eyes → eyes3.jpg;
//    kid, duck, dog and camel in the same style → heads7.jpg
//    (Alice, Wulf and Aemilia: avatar-trace.js)
// Run:  node tools/avatar-marks.js <folder with node_modules/sharp>, then avatar-cut.js
const path = require('path');
const sharp = require(path.join(path.resolve(process.argv[2]), 'node_modules', 'sharp'));
const { K, M, W, H, j, Piece } = require('./avatar-pencil.js');
const SHEETS = path.join(__dirname, 'avatar-sheets');

const LINE = { r: 3, wob: 1.3 };
// a lumpy flower: n petals, none like the others
function flower(p, x, y, d, turn = 0, n = 5) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const t = turn + i * 2 * Math.PI / n + j(.12), out = d * (.5 + j(.05)), w = Math.PI / n * .56;
    for (const k of [-w, 0, w]) pts.push([x + Math.cos(t + k) * out * (k ? .93 : 1.04), y + Math.sin(t + k) * out * (k ? .93 : 1.04)]);
    const m = t + Math.PI / n; pts.push([x + Math.cos(m) * d * .27, y + Math.sin(m) * d * .27]);
  }
  p.shape(pts, LINE);
  blot(p, x, y, d * .15, turn);
}
// the scribble in the middle: a small black star
const tallies = (p, x, y, n = 3) => { for (let i = 0; i < n; i++) p.line([[x + i * 9, y + j(2)], [x + i * 9 + j(1.5), y + 13 + j(3)]], { r: 2, wob: .5 }); };
const blot = (p, x, y, d, turn = 0) => { for (let i = 0; i < 5; i++) { const t = turn + i * 1.257 + .5; p.line([[x, y], [x + Math.cos(t) * d + j(1), y + Math.sin(t) * d + j(1)]], { r: 3, wob: .4 }); } };

// at: the corner of the head on the sheet; rub: what goes away (ellipses x, y, rx, ry); draw: x and y of the sheet minus "at"
const HEADS = [
  { at: [40, 30], rub: [[237, 192, 42, 45]], draw: p => { flower(p, 198, 160, 72, -.5); } },
  { at: [455, 90], rub: [[638, 200, 36, 36], [692, 240, 15, 26]], draw: p => {
    p.shape([[186, 78], [170, 88], [160, 110], [170, 134], [194, 143], [216, 132], [221, 120], [206, 121], [192, 111], [190, 95], [196, 82]], LINE); // a croissant of a moon
    p.line([[172, 104], [170, 112]], { r: 2 }).line([[176, 122], [183, 128]], { r: 2 });
    p.shape([[238, 128], [250, 150], [247, 166], [234, 170], [222, 161], [226, 144]], LINE).line([[232, 158], [237, 161]], { r: 2.2 });
  } },
  { at: [895, 20], rub: [[1003, 272, 36, 46]], draw: p => { // a fat flame with three tongues
    p.shape([[108, 290], [86, 283], [76, 262], [81, 241], [91, 233], [98, 246], [101, 226], [112, 205], [123, 212], [121, 232], [126, 246], [135, 235], [143, 248], [141, 270], [130, 285]], LINE);
    blot(p, 109, 265, 9, .2);
  } },
  { at: [95, 395], rub: [[240, 553, 30, 42], [250, 657, 32, 72]], draw: p => {
    flower(p, 146, 156, 60, .3);
    // a lightning made of dough
    p.shape([[143, 203], [160, 199], [178, 207], [174, 226], [166, 241], [184, 241], [192, 252], [180, 275], [160, 303], [144, 320], [136, 311], [143, 290], [149, 271], [132, 271], [122, 260], [129, 235]], LINE);
    p.line([[146, 219], [141, 236]], { r: 2 }).line([[155, 218], [151, 230]], { r: 2 }).line([[172, 255], [164, 270]], { r: 2 });
  } },
  null, // the hedgehog's dashes are already hers
  { at: [875, 445], rub: [[1008, 548, 47, 46]], draw: p => { // three lumps of hair instead of the flames
    p.shape([[88, 130], [84, 112], [94, 98], [108, 104], [113, 118], [112, 92], [124, 74], [142, 82], [144, 106], [142, 118], [152, 100], [168, 98], [176, 112], [172, 130], [152, 140], [130, 143], [106, 140]], LINE);
    blot(p, 129, 106, 8, .4); p.line([[99, 116], [101, 126]], { r: 2 }).line([[162, 112], [159, 124]], { r: 2 });
  } },
];

// The soft heads: black ones are scribbled like the patches of her cow. Each is drawn on its own 340 x 440 square.
const INK = { black: true, r: 3.6, wob: 1.5 }, PAPER = { r: 3.6, wob: 1.5 }, CHALK = { white: true, r: 2.6, wob: .7 };
const hatch = (p, x, y, n = 3) => { for (let i = 0; i < n; i++) p.line([[x + i * 8, y + j(2)], [x + i * 8 - 6, y + 13 + j(3)]], { r: 1.8, wob: .5 }); };
const SOFT = [
  p => { // chick, from the side: three black feathers and one eye
    p.shape([[172, 160], [120, 138], [92, 82], [106, 42], [140, 44], [172, 90], [188, 140]], INK);
    p.shape([[136, 176], [84, 164], [46, 140], [48, 110], [84, 102], [132, 134]], INK);
    p.shape([[116, 206], [78, 210], [54, 196], [58, 174], [92, 166], [124, 182]], INK);
    p.shape([[240, 226], [270, 222], [298, 233], [300, 247], [278, 257], [242, 256]], PAPER);
    p.shape([[166, 134], [216, 146], [247, 186], [251, 236], [228, 284], [174, 306], [114, 293], [81, 250], [80, 200], [110, 152]], PAPER);
    p.line([[212, 262], [226, 268], [238, 260]], { r: 2.6 }); hatch(p, 116, 262); hatch(p, 150, 152, 2);
  },
  p => { // little giraffe: a snout on one side, two horns like pins
    p.line([[136, 156], [131, 126], [126, 100]], { r: 4.4 }).line([[202, 152], [208, 126], [216, 104]], { r: 4.4 });
    p.shape([[124, 72], [139, 80], [140, 96], [126, 104], [111, 96], [110, 80]], INK).shape([[218, 78], [234, 86], [233, 102], [219, 109], [204, 101], [205, 86]], INK);
    p.shape([[92, 184], [78, 146], [84, 124], [100, 126], [116, 158]], INK).shape([[236, 176], [250, 144], [270, 130], [280, 143], [270, 172], [252, 192]], INK);
    p.shape([[86, 176], [128, 150], [190, 144], [240, 164], [260, 206], [259, 264], [238, 302], [172, 317], [102, 314], [62, 298], [56, 270], [74, 252], [72, 212]], INK);
    p.line([[76, 284], [96, 294], [122, 288], [134, 276]], CHALK).line([[160, 158], [160, 172]], CHALK).line([[172, 156], [173, 171]], CHALK).line([[184, 157], [185, 170]], CHALK);
  },
  p => { // black cat: ears like two gloves
    p.shape([[92, 206], [104, 138], [128, 78], [143, 72], [151, 102], [148, 186]], INK).shape([[196, 186], [201, 102], [213, 68], [229, 74], [248, 132], [256, 208]], INK);
    p.shape([[38, 236], [70, 200], [112, 176], [160, 170], [212, 176], [252, 198], [280, 234], [260, 270], [216, 296], [160, 305], [100, 296], [56, 268]], INK);
    p.shape([[148, 262], [160, 259], [168, 265], [160, 272], [149, 270]], { outline: false }).line([[142, 278], [152, 285], [160, 279], [171, 285], [182, 276]], CHALK);
  },
  p => { // sleepy white cat, all cheeks
    p.shape([[84, 204], [78, 128], [92, 90], [112, 92], [140, 134], [152, 190]], PAPER).shape([[186, 188], [204, 128], [232, 94], [250, 98], [254, 136], [240, 208]], PAPER);
    p.line([[98, 150], [103, 168]], { r: 1.8 }).line([[107, 142], [113, 166]], { r: 1.8 }).line([[230, 142], [222, 168]], { r: 1.8 }).line([[238, 150], [232, 168]], { r: 1.8 });
    p.shape([[158, 168], [206, 174], [238, 194], [264, 188], [276, 203], [260, 216], [284, 224], [284, 242], [260, 247], [268, 268], [252, 282], [228, 270], [200, 294], [156, 301], [108, 294], [82, 270], [60, 284], [44, 271], [51, 250], [28, 244], [30, 225], [54, 218], [38, 204], [48, 188], [76, 195], [108, 174]], PAPER);
    p.shape([[146, 240], [160, 237], [170, 241], [159, 251]], { ...INK, r: 2.4 }).line([[132, 256], [143, 265], [157, 256], [171, 266], [184, 255]], { r: 3 });
    tallies(p, 148, 184);
  },
  p => { // octopus: four fat arms and a flower on its head
    p.shape([[156, 88], [216, 106], [247, 154], [245, 206], [234, 236], [264, 250], [279, 276], [264, 300], [232, 295], [213, 284], [220, 320], [204, 344], [176, 338], [158, 306], [140, 339], [110, 346], [92, 322], [100, 285], [78, 297], [46, 299], [32, 276], [48, 250], [80, 237], [67, 206], [66, 154], [97, 106]], PAPER);
    p.line([[140, 262], [152, 273], [168, 271], [177, 259]], { r: 3 });
    flower(p, 196, 140, 48, .4); hatch(p, 96, 128, 3);
    for (const [x, y] of [[62, 272], [80, 276], [116, 318], [122, 302], [196, 320], [246, 276]]) p.ring(x, y, 8, { r: 1.5 });
  },
  p => { // black flower: eleven petals, none like the others
    const pts = [];
    for (let i = 0; i < 11; i++) {
      const t = i * 2 * Math.PI / 11 - 1.4 + j(.05), out = 122 + j(9);
      for (const k of [-.17, 0, .17]) pts.push([158 + Math.cos(t + k) * out * (k ? .94 : 1.03), 200 + Math.sin(t + k) * out * (k ? .94 : 1.03)]);
      const m = t + Math.PI / 11; pts.push([158 + Math.cos(m) * 88, 200 + Math.sin(m) * 88]);
    }
    p.shape(pts, INK);
    for (let i = 0; i < 11; i++) { const m = (i + .5) * 2 * Math.PI / 11 - 1.4 + j(.05), a = 84, b = 66 + j(7); p.line([[158 + Math.cos(m) * a, 200 + Math.sin(m) * a], [158 + Math.cos(m + .05) * b, 200 + Math.sin(m + .05) * b]], { ...CHALK, r: 1.9 }); }
    p.line([[142, 256], [153, 266], [168, 265], [178, 254]], CHALK);
  },
];
const SOFT2 = [
  p => { // kid: a curl, a plaster, a tooth on its own
    p.shape([[70, 186], [44, 172], [24, 188], [26, 220], [46, 240], [70, 232]], PAPER).shape([[246, 178], [272, 160], [294, 176], [294, 210], [274, 232], [248, 226]], PAPER);
    p.line([[42, 190], [38, 206], [50, 218]], { r: 2.2 }).line([[278, 180], [282, 198], [268, 210]], { r: 2.2 });
    p.shape([[152, 112], [210, 120], [250, 156], [264, 210], [246, 264], [200, 296], [148, 302], [98, 290], [62, 254], [52, 204], [66, 150], [102, 120]], PAPER);
    p.line([[150, 114], [134, 92], [142, 68], [166, 66], [174, 84], [160, 94], [152, 84]], { r: 3.2 }).line([[164, 114], [180, 96], [198, 94]], { r: 3 });
    p.line([[152, 222], [146, 234], [158, 237]], { r: 2.8 });
    p.shape([[146, 264], [147, 280], [160, 281], [162, 265]], { ...PAPER, r: 2.4 }).line([[116, 250], [138, 265], [168, 265], [198, 246]], { r: 3.2 });
    for (const [x, y] of [[84, 238], [94, 248], [80, 251], [222, 234], [234, 240], [224, 247]]) p.dot(x, y, 4.5);
    p.shape([[186, 150], [212, 138], [221, 144], [220, 154], [194, 166], [185, 160]], { ...PAPER, r: 2.2 }).line([[199, 146], [205, 159]], { r: 1.6 }).line([[207, 142], [213, 155]], { r: 1.6 });
  },
  p => { // duck: the beak goes its own way
    p.shape([[166, 112], [142, 92], [132, 64], [148, 57], [166, 84]], INK).shape([[170, 112], [164, 74], [176, 42], [192, 52], [188, 88], [184, 114]], INK).shape([[182, 114], [196, 86], [218, 72], [226, 86], [210, 106], [194, 118]], INK);
    p.shape([[174, 104], [226, 118], [254, 158], [258, 206], [272, 244], [262, 286], [216, 309], [160, 311], [112, 296], [90, 256], [84, 206], [92, 152], [124, 116]], PAPER);
    p.shape([[128, 216], [158, 204], [188, 214], [190, 238], [164, 256], [122, 274], [76, 290], [36, 286], [24, 264], [44, 246], [88, 236]], PAPER);
    p.line([[34, 268], [74, 268], [118, 252], [160, 234], [196, 226], [204, 212]], { r: 3 });
    p.line([[110, 240], [118, 236]], { r: 2.6 }).line([[134, 230], [142, 225]], { r: 2.6 });
    hatch(p, 228, 262); hatch(p, 146, 134, 2);
  },
  p => { // dog: one ear up, one down, tongue out
    p.shape([[108, 148], [70, 128], [36, 152], [22, 206], [34, 254], [62, 262], [84, 226], [96, 184]], INK);
    p.shape([[196, 146], [206, 100], [240, 68], [276, 78], [290, 112], [272, 126], [252, 122], [240, 160]], INK);
    p.shape([[156, 124], [206, 132], [238, 164], [244, 210], [258, 246], [240, 286], [196, 306], [140, 308], [90, 298], [62, 262], [72, 216], [78, 170], [108, 136]], PAPER);
    p.shape([[176, 272], [178, 300], [190, 318], [206, 312], [208, 288], [202, 266]], { ...PAPER, r: 3 }).line([[192, 276], [194, 298]], { r: 1.8 });
    p.shape([[128, 226], [156, 216], [184, 224], [182, 242], [158, 254], [134, 244]], INK).line([[146, 226], [160, 224]], CHALK);
    p.line([[158, 252], [157, 268]], { r: 3 }).line([[108, 256], [128, 275], [157, 268], [184, 276], [214, 254]], { r: 3.2 });
    tallies(p, 144, 146); for (const [x, y] of [[98, 246], [106, 238], [220, 238], [228, 246]]) p.dot(x, y, 4);
  },
  p => { // camel: a long face, a mop of hair, a split lip and two teeth
    p.shape([[108, 132], [76, 104], [50, 106], [52, 128], [78, 148], [106, 154]], PAPER).shape([[202, 124], [230, 88], [254, 86], [258, 108], [234, 136], [206, 148]], PAPER);
    p.shape([[156, 76], [196, 86], [212, 122], [208, 170], [214, 208], [236, 238], [242, 276], [220, 306], [178, 318], [130, 316], [90, 300], [74, 268], [84, 232], [104, 204], [102, 168], [94, 126], [114, 88]], PAPER);
    p.shape([[98, 106], [90, 80], [104, 62], [120, 68], [126, 44], [148, 36], [162, 54], [182, 40], [204, 54], [202, 76], [220, 86], [214, 106], [194, 98], [180, 116], [162, 100], [144, 118], [128, 98], [114, 114]], INK);
    p.line([[136, 228], [126, 234], [130, 243]], { r: 3.4 }).line([[178, 226], [188, 232], [184, 241]], { r: 3.4 });
    p.shape([[140, 278], [141, 295], [153, 296], [155, 279]], { ...PAPER, r: 2.4 }).shape([[157, 279], [158, 292], [170, 291], [171, 277]], { ...PAPER, r: 2.4 });
    p.line([[156, 244], [154, 262], [140, 279]], { r: 3 }).line([[154, 262], [172, 278]], { r: 3 }).line([[92, 262], [112, 279], [142, 279]], { r: 3.4 }).line([[170, 279], [200, 274], [224, 252]], { r: 3.4 });
    hatch(p, 100, 286, 2); hatch(p, 214, 280, 2);
  },
];
const png = async (p, w, h) => { // the drawing alone, at the size of the sheet
  const px = Buffer.alloc(W * H * 4);
  for (let i = 0; i < W * H; i++) { px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = Math.max(0, Math.min(255, p.g[i])); px[i * 4 + 3] = p.a[i] * 255; }
  return sharp(px, { raw: { width: W, height: H, channels: 4 } }).extract({ left: M * K, top: M * K, width: Math.min(w * K, W - M * K), height: Math.min(h * K, H - M * K) }).resize(Math.min(w, (W / K) - M)).png().toBuffer();
};

(async () => {
  const gemini = path.join(SHEETS, 'heads5-gemini.jpg'), { width, height } = await sharp(gemini).metadata();
  const rub = HEADS.flatMap(h => h?.rub || []).map(([x, y, a, b]) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="#fff"/>`).join('');
  // the sloth's eyelids go under its black patches: its eyes can be chosen like the others
  const lids = [[941, 634, 25, 16, -18], [1062, 637, 27, 14, 12]].map(([x, y, a, b, t]) => `<ellipse transform="translate(${x} ${y}) rotate(${t})" rx="${a}" ry="${b}" fill="#1c1c1c"/>`).join('');
  const { data, info } = await sharp(gemini).composite([{ input: Buffer.from(`<svg width="${width}" height="${height}">${rub}${lids}</svg>`) }]).greyscale().raw().toBuffer({ resolveWithObject: true });
  // Gemini's black is too clean: the grain of the pencil
  let q = 11;
  const lat = Array.from({ length: 65536 }, () => (q = q * 16807 % 2147483647) / 2147483647), at = (x, y) => lat[((y & 255) << 8) | (x & 255)];
  const grain = (x, y) => { const i = Math.floor(x), k = Math.floor(y), u = x - i, v = y - k; return (at(i, k) * (1 - u) + at(i + 1, k) * u) * (1 - v) + (at(i, k + 1) * (1 - u) + at(i + 1, k + 1) * u) * v; };
  for (let i = 0; i < data.length; i++) if (data[i] < 150) { const x = i % info.width, y = (i / info.width) | 0, n = grain(x * .55, y * .55); data[i] = Math.min(165, data[i] + 14 + (n < .3 ? (.3 - n) * 330 : 0) + grain(x * .2 + 70, y * .2) * 26); }
  const layers = [];
  for (const h of HEADS) if (h) { const p = new Piece(); h.draw(p); layers.push({ input: await png(p, 340, 440), left: h.at[0], top: h.at[1] }); }
  await sharp(data, { raw: info }).composite(layers.map(l => ({ ...l }))).jpeg({ quality: 94 }).toFile(path.join(SHEETS, 'heads5.jpg'));

  let p = new Piece();
  const oval = (x, y, a, b, t) => [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const u = Math.cos(i * .785) * a + j(1.2), v = Math.sin(i * .785) * b + j(1.2), c = Math.cos(t), s = Math.sin(t); return [x + u * c - v * s, y + u * s + v * c]; });
  // pressed hard: twice black, one pupil inside the other
  const ink = (x, y, a, b, t) => p.shape(oval(x, y, a, b, t), { black: true, r: 4 }).shape(oval(x, y, a * .9, b * .92, t), { black: true, r: 3 });
  // the black cat: big white eyes, a fat upright pupil looking to one side
  const lid = { r: 5.2, wob: 1.4 };
  p.shape([[24, 88], [36, 58], [70, 46], [106, 62], [124, 98], [117, 125], [94, 132], [56, 120], [30, 106]], lid); ink(92, 92, 11, 27, .06);
  p.shape([[164, 104], [178, 68], [212, 47], [248, 49], [268, 82], [255, 114], [218, 129], [180, 128], [166, 118]], lid); ink(230, 84, 11.5, 28, -.04);
  // the octopus: fat black ovals leaning on each other, a white hole inside
  ink(75, 235, 36, 50, -.22); p.shape(oval(78, 238, 12, 26, -.24), { outline: false });
  ink(215, 238, 36, 51, .26); p.shape(oval(214, 236, 13, 27, .32), { outline: false });
  await sharp({ create: { width: 300, height: 320, channels: 3, background: '#fff' } }).composite([{ input: await png(p, 300, 320), left: 0, top: 0 }]).jpeg({ quality: 94 }).toFile(path.join(SHEETS, 'eyes2.jpg'));

  const soft = [];
  for (const [i, draw] of SOFT.entries()) { const h = new Piece(); draw(h); soft.push({ input: await png(h, 340, 440), left: i % 3 * 350, top: (i / 3 | 0) * 430 }); }
  await sharp({ create: { width: 1050, height: 880, channels: 3, background: '#fff' } }).composite(soft).jpeg({ quality: 94 }).toFile(path.join(SHEETS, 'heads6.jpg'));
  p = new Piece();
  ink(80, 55, 21, 33, -.1); ink(210, 56, 22, 32, .12); // beans
  p.line([[36, 146], [50, 164], [78, 170], [104, 162], [116, 146]], { r: 5 }).line([[176, 148], [190, 165], [214, 169], [242, 160], [254, 144]], { r: 5 }); // closed
  p.shape(oval(80, 250, 47, 49, 0), lid); ink(86, 250, 13, 29, -.42); p.shape(oval(212, 250, 48, 50, 0), lid); ink(208, 251, 13, 29, .5); // slanted
  p.shape(oval(80, 372, 27, 45, -.45), lid); ink(80, 372, 7, 21, -.5); p.shape(oval(212, 374, 27, 45, .8), lid); ink(212, 374, 7, 21, .85); // seeds
  await sharp({ create: { width: 300, height: 430, channels: 3, background: '#fff' } }).composite([{ input: await png(p, 300, 430), left: 0, top: 0 }]).jpeg({ quality: 94 }).toFile(path.join(SHEETS, 'eyes3.jpg'));
  const soft2 = [];
  for (const [i, draw] of SOFT2.entries()) { const h = new Piece(); draw(h); soft2.push({ input: await png(h, 340, 440), left: i * 350, top: 0 }); }
  await sharp({ create: { width: 1400, height: 440, channels: 3, background: '#fff' } }).composite(soft2).jpeg({ quality: 94 }).toFile(path.join(SHEETS, 'heads7.jpg'));
  console.log('heads7.jpg, heads5.jpg, eyes2.jpg, heads6.jpg, eyes3.jpg');
})();
