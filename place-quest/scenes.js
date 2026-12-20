// Place Quest: the backgrounds. Everything here is SVG (tiles that repeat every 960 px and slide at different speeds),
// painted flat and pastel so that the user's black-outline drawings stand out in front of it.
const SVG_LINE = '#2a2a2a';
const svgURL = s => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
const svgTag = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;

// a seamless wave: k whole periods over 960 px
const hillPath = (base, amp, k, ph, bottom) => {
  let d = '';
  for (let x = 0; x <= 960; x += 8) d += (x ? 'L' : 'M') + x + ' ' + (base + amp * Math.sin(2 * Math.PI * k * x / 960 + ph)).toFixed(1);
  return d + `L960 ${bottom}L0 ${bottom}Z`;
};
const lolli = (x, y, h, col, trunk) =>
  `<rect x="${x - h * .05}" y="${y - h * .45}" width="${h * .1}" height="${h * .45}" rx="3" fill="${trunk}"/>` +
  `<circle cx="${x}" cy="${y - h * .62}" r="${h * .3}" fill="${col}"/><circle cx="${x - h * .2}" cy="${y - h * .5}" r="${h * .2}" fill="${col}"/><circle cx="${x + h * .2}" cy="${y - h * .52}" r="${h * .2}" fill="${col}"/>`;
const cloud = (x, y, s) =>
  `<g fill="#fff" opacity=".9"><ellipse cx="${x}" cy="${y}" rx="${60 * s}" ry="${20 * s}"/><ellipse cx="${x - 26 * s}" cy="${y - 14 * s}" rx="${28 * s}" ry="${20 * s}"/><ellipse cx="${x + 14 * s}" cy="${y - 20 * s}" rx="${34 * s}" ry="${24 * s}"/></g>`;

const PALS = {
  forest: { sky: ['#bfe6f2', '#fdf3c8'], h1: '#cfe7b8', h2: '#aedb97', h3: '#8ccd7d', tree: '#78bd6a', trunk: '#a98259', g: '#9ad66f', edge: '#74bd54', path: '#ecd9a2', tuft: '#6cb04d' },
  farm:   { sky: ['#ffd7a6', '#fff2cc'], h1: '#f0dca0', h2: '#d8cf84', h3: '#b9c46d', tree: '#a3b45a', trunk: '#a98259', g: '#c4d273', edge: '#a3b75b', path: '#efd9a0', tuft: '#92a54c' },
};

// each layer: url of a 960-wide tile, speed (1 = same as the things), y where the tile starts
function sceneLayers(scene) {
  if (PALS[scene]) {
    const p = PALS[scene];
    const clouds = svgTag(960, 200, cloud(130, 80, 1) + cloud(470, 50, .8) + cloud(780, 100, 1.1));
    const far = svgTag(960, 540, `<path d="${hillPath(330, 22, 2, 0, 540)}" fill="${p.h1}"/>`);
    const treesNear = [90, 250, 430, 610, 790].map((x, i) => lolli(x, 398 + (i % 2) * 6, 80 + (i * 17) % 40, p.tree, p.trunk)).join('');
    const mid = svgTag(960, 540, `<path d="${hillPath(366, 16, 3, 1, 540)}" fill="${p.h2}"/>` + treesNear.replace(/<g/g, '<g'));
    const near = svgTag(960, 540, `<path d="${hillPath(396, 9, 4, 2, 540)}" fill="${p.h3}"/>`);
    let tufts = '';
    for (let x = 30; x < 960; x += 74) tufts += `<path d="M${x} ${40 + (x * 7) % 70} l5 -9 m-5 9 l-1 -11 m1 11 l-8 -7" stroke="${p.tuft}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    let scallop = 'M0 0 H960 V16';
    for (let x = 960; x > 0; x -= 40) scallop += ` q-20 22 -40 0`;
    const ground = svgTag(960, 142, `<rect width="960" height="142" fill="${p.g}"/><rect x="-30" y="34" width="1020" height="86" rx="43" fill="${p.path}" opacity=".6"/><path d="${scallop}Z" fill="${p.edge}"/>${tufts}`);
    return { sky: p.sky, layers: [{ url: svgURL(clouds), speed: .08, y: 30 }, { url: svgURL(far), speed: .2, y: 0 }, { url: svgURL(mid), speed: .4, y: 0 }, { url: svgURL(near), speed: .7, y: 0 }, { url: svgURL(ground), speed: 1, y: 398 }] };
  }
  // rooms
  const R = {
    bedroom: { wall: '#cfe6f1', stripe: '#bcdcec', dot: '#ffffff', floor: '#ebc796', plank: '#d3ab78' },
    living:  { wall: '#fbd9d1', stripe: '#f6c6bb', dot: '#ffffff', floor: '#dfae78', plank: '#c4925c' },
    kitchen: { wall: '#dff0d2', stripe: '#cfe6c0', dot: '#ffffff', floor: '#e9d3a5', plank: '#cdb27e' },
    bathroom:{ wall: '#d6eef2', stripe: '#c3e3ea', dot: '#ffffff', floor: '#c9dbe0', plank: '#a9c2ca' },
    study:   { wall: '#e6ddf3', stripe: '#d8cceb', dot: '#ffffff', floor: '#d4a97a', plank: '#b98d5c' },
    attic:   { wall: '#ead4a9', stripe: '#d8bb86', dot: '#ead4a9', floor: '#c79f6c', plank: '#aa8250' },
  }[scene];
  let stripes = '', dots = '';
  for (let x = 0; x < 960; x += 80) stripes += `<rect x="${x}" y="0" width="40" height="400" fill="${R.stripe}"/>`;
  if (scene !== 'attic') for (let y = 40; y < 380; y += 60) for (let x = 20; x < 960; x += 80) dots += `<circle cx="${x + ((y / 60) % 2 ? 40 : 0)}" cy="${y}" r="4" fill="${R.dot}" opacity=".7"/>`;
  let beams = '';
  if (scene === 'attic') { for (let x = 0; x < 960; x += 80) beams += `<path d="M${x} 0V400" stroke="#c4a56f" stroke-width="3"/>`; beams += `<rect x="0" y="0" width="960" height="26" fill="#9b6b43"/><rect x="120" y="0" width="30" height="400" fill="#a87a50"/><rect x="600" y="0" width="30" height="400" fill="#a87a50"/>`; }
  const wall = svgTag(960, 410, `<rect width="960" height="410" fill="${R.wall}"/>${stripes}${dots}${beams}<rect y="384" width="960" height="26" fill="#fff"/><rect y="404" width="960" height="6" fill="#00000018"/>`);
  let planks = '';
  for (let y = 0; y < 140; y += 34) { planks += `<path d="M0 ${y}H960" stroke="${R.plank}" stroke-width="3"/>`; for (let x = (y / 34 % 2) * 120 + 60; x < 960; x += 240) planks += `<path d="M${x} ${y}v34" stroke="${R.plank}" stroke-width="3"/>`; }
  const floor = svgTag(960, 140, `<rect width="960" height="140" fill="${R.floor}"/>${planks}`);
  return { sky: [R.wall, R.wall], layers: [{ url: svgURL(wall), speed: 1, y: 0 }, { url: svgURL(floor), speed: 1, y: 404 }] };
}

// things hung on the wall or lying on the floor
function decorSVG(kind) {
  const L = SVG_LINE;
  if (kind === 'window') return { w: 200, h: 250, svg: svgTag(200, 250,
    `<rect x="8" y="8" width="184" height="234" rx="14" fill="#fff" stroke="${L}" stroke-width="5"/><rect x="22" y="22" width="156" height="206" rx="6" fill="#bfe6f2"/><circle cx="142" cy="70" r="22" fill="#ffe36b"/>${cloud(70, 90, .6)}<path d="M0 190 Q50 150 100 185 T200 180 V228 H22 Z" fill="#aedb97" opacity=".9"/><path d="M100 22V228M22 125H178" stroke="#fff" stroke-width="9"/><path d="M14 14 Q40 90 14 236 H52 Q40 120 62 14Z" fill="#f6a8a0" stroke="${L}" stroke-width="3"/><path d="M186 14 Q160 90 186 236 H148 Q160 120 138 14Z" fill="#f6a8a0" stroke="${L}" stroke-width="3"/>`) };
  if (kind === 'nightwindow') return { w: 200, h: 250, svg: svgTag(200, 250,
    `<rect x="8" y="8" width="184" height="234" rx="14" fill="#fff" stroke="${L}" stroke-width="5"/><rect x="22" y="22" width="156" height="206" rx="6" fill="#26306e"/><circle cx="135" cy="68" r="22" fill="#fff3b0"/><circle cx="146" cy="62" r="19" fill="#26306e"/><g fill="#fff3b0"><circle cx="50" cy="55" r="2.5"/><circle cx="80" cy="90" r="2"/><circle cx="60" cy="150" r="2.5"/><circle cx="150" cy="130" r="2"/></g><path d="M0 190 Q50 160 100 190 T200 185 V228 H22 Z" fill="#1c2456"/><path d="M100 22V228M22 125H178" stroke="#fff" stroke-width="9"/><path d="M14 14 Q40 90 14 236 H52 Q40 120 62 14Z" fill="#f6a8a0" stroke="${L}" stroke-width="3"/><path d="M186 14 Q160 90 186 236 H148 Q160 120 138 14Z" fill="#f6a8a0" stroke="${L}" stroke-width="3"/>`) };
  if (kind === 'note') return { w: 34, h: 40, svg: svgTag(34, 40,
    `<path d="M3 3 H23 L31 11 V37 H3Z" fill="#fff" stroke="${L}" stroke-width="2.5" stroke-linejoin="round"/><path d="M23 3 V11 H31" fill="#ffe9a8" stroke="${L}" stroke-width="2.5" stroke-linejoin="round"/><g stroke="#8a8a8a" stroke-width="2" stroke-linecap="round"><path d="M8 17H26M8 23H26M8 29H20"/></g>`) };
  if (kind === 'roundwindow') return { w: 170, h: 170, svg: svgTag(170, 170,
    `<circle cx="85" cy="85" r="78" fill="#fff" stroke="${L}" stroke-width="5"/><circle cx="85" cy="85" r="62" fill="#bfe6f2"/><circle cx="110" cy="58" r="14" fill="#ffe36b"/>${cloud(70, 100, .45)}<path d="M85 23V147M23 85H147" stroke="#fff" stroke-width="7"/>`) };
  if (kind === 'frame') return { w: 130, h: 160, svg: svgTag(130, 160,
    `<rect x="6" y="6" width="118" height="148" rx="6" fill="#fff" stroke="${L}" stroke-width="5"/><rect x="20" y="20" width="90" height="120" fill="#fdf3c8" stroke="${L}" stroke-width="2"/><circle cx="82" cy="52" r="13" fill="#f6a8a0"/><path d="M20 140 Q50 84 75 110 Q92 92 110 120 V140Z" fill="#aedb97"/>`) };
  if (kind === 'clock') return { w: 96, h: 96, svg: svgTag(96, 96,
    `<circle cx="48" cy="48" r="42" fill="#fff" stroke="${L}" stroke-width="5"/><path d="M48 48V22M48 48L66 58" stroke="${L}" stroke-width="5" stroke-linecap="round"/><circle cx="48" cy="48" r="4" fill="${L}"/><g stroke="${L}" stroke-width="3" stroke-linecap="round"><path d="M48 10v6M48 80v6M10 48h6M80 48h6"/></g>`) };
  if (kind === 'rug') return { w: 440, h: 64, floor: true, svg: svgTag(440, 64,
    `<ellipse cx="220" cy="32" rx="214" ry="28" fill="#f6a8a0"/><ellipse cx="220" cy="32" rx="170" ry="21" fill="#fff6d6"/><ellipse cx="220" cy="32" rx="120" ry="14" fill="#8ed3c4"/><ellipse cx="220" cy="32" rx="60" ry="7" fill="#f6a8a0"/>`) };
  if (kind === 'bunting') {
    let flags = ''; const cols = ['#f06054', '#ffd84a', '#8e3db5', '#58b9a8', '#f6a8a0'];
    for (let i = 0; i < 10; i++) { const x = 20 + i * 54, y = 18 + 26 * Math.sin(Math.PI * (x - 20) / 500); flags += `<path d="M${x} ${y} l22 4 l-8 30Z" fill="${cols[i % 5]}"/>`; }
    return { w: 560, h: 90, svg: svgTag(560, 90, `<path d="M10 14 Q280 66 550 14" stroke="${L}" stroke-width="3" fill="none"/>${flags}`) };
  }
  if (kind === 'book') return { w: 200, h: 120, svg: svgTag(200, 120,
    `<path d="M8 28 Q55 14 100 36 Q145 14 192 28 V104 Q145 90 100 112 Q55 90 8 104Z" fill="#f06054" stroke="${L}" stroke-width="6" stroke-linejoin="round"/><path d="M14 16 Q57 2 100 24 Q143 2 186 16 V92 Q143 78 100 100 Q57 78 14 92Z" fill="#fff" stroke="${L}" stroke-width="6" stroke-linejoin="round"/><path d="M100 24V100" stroke="${L}" stroke-width="4"/><g stroke="#8a8a8a" stroke-width="3" stroke-linecap="round"><path d="M30 36q25-8 52 4M30 50q25-8 52 4M30 64q25-8 52 4M118 40q27-12 52-4M118 54q27-12 52-4M118 68q27-12 52-4"/></g>`) };
  return null;
}
