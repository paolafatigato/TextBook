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

/* ---- the outdoor look: flat, minimal, grainy, like a riso print ---- */
// rough edges (a tiny displacement) so the flat shapes look printed, not vector
const rough = body => `<defs><filter id="r" x="-1%" y="-1%" width="102%" height="102%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="3.5"/></filter></defs><g filter="url(#r)">${body}</g>`;
// the paper grain: light and dark specks, drawn over the background (not over the characters)
const GRAIN_URL = svgURL(svgTag(420, 420, `<filter id="g" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="11" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 .95  0 0 0 -9 3.9"/></filter><filter id="d" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="5" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .2  0 0 0 0 .15  0 0 0 0 .25  0 0 0 -9 3.1"/></filter><rect width="420" height="420" filter="url(#g)"/><rect width="420" height="420" filter="url(#d)" opacity=".5"/>`));
const blob = (x, y, w, h, col) =>   // a soft cloud-like bush standing on y
  `<g fill="${col}"><ellipse cx="${x}" cy="${y - h * .33}" rx="${w * .5}" ry="${h * .33}"/><circle cx="${x - w * .24}" cy="${y - h * .52}" r="${h * .3}"/><circle cx="${x + w * .2}" cy="${y - h * .6}" r="${h * .34}"/><circle cx="${x - w * .02}" cy="${y - h * .72}" r="${h * .27}"/></g>`;
const pill = (x, y, w, h, col) => `<rect x="${x - w / 2}" y="${y - h}" width="${w}" height="${h}" rx="${w / 2}" fill="${col}"/>`;
const dome = (x, y, w, h, col, dot) => {
  let d = '';
  if (dot) for (let i = 0; i < 6; i++) d += `<circle cx="${x + (i % 3 - 1) * w * .22 + (i > 2 ? w * .1 : 0)}" cy="${y - h * (.3 + (i > 2 ? .22 : 0))}" r="${w * .035}" fill="${dot}"/>`;
  return `<path d="M${x - w / 2} ${y}A${w / 2} ${h} 0 0 1 ${x + w / 2} ${y}Z" fill="${col}"/>` + d;
};
const flower = (x, y, h, col, stem) => `<path d="M${x} ${y}V${y - h}" stroke="${stem}" stroke-width="5" stroke-linecap="round"/><circle cx="${x}" cy="${y - h}" r="${h * .16}" fill="${col}"/>`;
const mountainPath = (base, amp, ph, bottom, k = 1) => {
  let d = '';
  for (let x = 0; x <= 960; x += 6) { const t = 2 * Math.PI * x / 960; d += (x ? 'L' : 'M') + x + ' ' + (base - amp * (Math.sin(k * t + ph) * .5 + .5) ** 1.3 - 14 * Math.sin(3 * k * t + ph * 2)).toFixed(1); }
  return d + `L960 ${bottom}L0 ${bottom}Z`;
};

const PALS = {
  forest: { sky: ['#b7d1ea', '#c9dcee'], sun: '#f26b9a', mtn: '#4a62c4', snow: '#f4efe0', h1: '#b5c43a', h2: '#8ba33f', dark: '#2f3548', teal: '#3d7f86', pink: '#f2a9c4', path: '#f9e3e6', ground: '#f0a3bf', roof: '#e8195a' },
  farm:   { sky: ['#f7f1df', '#f7f1df'], coral: '#ef6f4b', mint: '#9fd3d6', blue: '#4f78b8', green: '#3f8a52', yellow: '#f0c445', pink: '#f3b3bd', hill: '#cfe08a', hill2: '#b9d173', ground: '#c9de86', path: '#e9f0b3', stem: '#2f7a4a' },
};

// each layer: url of a 960-wide tile, speed (1 = same as the things), y where the tile starts
function sceneLayers(scene) {
  if (scene === 'forest') {
    const p = PALS.forest;
    const sun = svgTag(960, 240, rough(`<circle cx="640" cy="110" r="38" fill="${p.sun}"/>`));
    const far = svgTag(960, 540, rough(`<path d="${mountainPath(366, 150, 1.2, 540)}" fill="${p.snow}"/><path d="${mountainPath(392, 150, 1.2, 540)}" fill="${p.mtn}"/>`));
    const mid = svgTag(960, 540, rough(`<path d="${hillPath(372, 26, 1, 2, 540)}" fill="${p.h1}"/><path d="${hillPath(404, 14, 2, 0, 540)}" fill="${p.h2}"/><g transform="translate(330 395)"><rect width="74" height="48" y="-48" fill="#f7e2e6"/><path d="M-6 -46L37 -72L80 -46Z" fill="${p.roof}"/><rect x="48" y="-26" width="10" height="26" fill="#3a2a35"/></g>` + blob(700, 420, 150, 96, p.dark) + blob(60, 424, 130, 70, p.dark) + blob(800, 426, 110, 60, p.teal)));
    const near = svgTag(960, 540, rough(`<path d="${hillPath(428, 10, 2, 1, 540)}" fill="${p.pink}"/>`));
    let sc = ''; for (let x = 40; x < 960; x += 120) sc += `<path d="M${x} ${46 + (x * 7) % 50} l5 -10 m-5 10 l-2 -12 m2 12 l-9 -8" stroke="#e48aab" stroke-width="3" fill="none" stroke-linecap="round"/>`;
    const ground = svgTag(960, 142, rough(`<path d="${hillPath(24, 8, 2, 0, 142)}" fill="${p.ground}"/><path d="M-20 78C200 40 380 110 560 70S840 40 990 76V96C840 64 700 112 540 92S220 60 -20 100Z" fill="${p.path}"/>${sc}`));
    return { sky: p.sky, layers: [{ url: svgURL(sun), speed: .03, y: 10 }, { url: svgURL(far), speed: .15, y: 0 }, { url: svgURL(mid), speed: .4, y: 0 }, { url: svgURL(near), speed: .7, y: 0 }, { url: svgURL(ground), speed: 1, y: 398 }] };
  }
  if (scene === 'farm') {
    const p = PALS.farm;
    const far = svgTag(960, 540, rough(dome(150, 400, 230, 150, p.pink, '#e86c78') + dome(520, 400, 280, 120, p.mint, '#7fb9bd') + pill(730, 400, 70, 230, p.blue) + pill(800, 400, 90, 290, p.green) + dome(900, 400, 150, 140, '#6a98a0')));
    const mid = svgTag(960, 540, rough(`<path d="${hillPath(392, 12, 2, 1, 540)}" fill="${p.hill}"/>` + blob(290, 420, 190, 150, p.coral) + dome(70, 424, 160, 110, '#e08a3a') + dome(630, 428, 230, 130, p.yellow, '#d9a828')));
    const near = svgTag(960, 540, rough(`<path d="${hillPath(420, 9, 3, 0, 540)}" fill="${p.hill2}"/>`));
    let fl = '';
    [[110, 70, 58, p.coral], [200, 78, 40, '#e8688a'], [470, 74, 52, p.blue], [560, 82, 36, p.blue], [850, 72, 54, p.coral]].forEach(([x, y, h, c]) => { fl += flower(x, y + 40, h, c, p.stem); });
    let gr = ''; for (let x = 60; x < 960; x += 150) gr += `<path d="M${x} 60l4 -26m-4 26l-8 -22m8 22l14 -20" stroke="${p.stem}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    const ground = svgTag(960, 142, rough(`<path d="${hillPath(22, 7, 2, 1, 142)}" fill="${p.ground}"/><path d="M-20 82C220 52 400 108 580 76S860 56 990 82V98C850 76 720 110 560 94S230 70 -20 102Z" fill="${p.path}"/>${fl}${gr}`));
    return { sky: p.sky, layers: [{ url: svgURL(far), speed: .15, y: 0 }, { url: svgURL(mid), speed: .4, y: 0 }, { url: svgURL(near), speed: .7, y: 0 }, { url: svgURL(ground), speed: 1, y: 398 }] };
  }
  // rooms
  const R = {
    bedroom: { wall: '#cddff0', stripe: '#cddff0', dot: '', floor: '#e6c692', plank: '#d8b47c' },
    living:  { wall: '#f3d3c6', stripe: '#f3d3c6', dot: '', floor: '#dcb07c', plank: '#cb9a64' },
    kitchen: { wall: '#f2e6c8', stripe: '#f2e6c8', dot: '', floor: '#e4c58a', plank: '#d8b676' },
    bathroom:{ wall: '#d3e8e4', stripe: '#d3e8e4', dot: '', floor: '#c4d9dc', plank: '#aac6ca' },
    study:   { wall: '#e3dcef', stripe: '#e3dcef', dot: '', floor: '#d6ae80', plank: '#c19662' },
    attic:   { wall: '#ead4a9', stripe: '#d8bb86', dot: '#ead4a9', floor: '#c79f6c', plank: '#aa8250' },
  }[scene];
  let stripes = '', dots = '';
  for (let x = 0; x < 960; x += 80) stripes += `<rect x="${x}" y="0" width="40" height="400" fill="${R.stripe}"/>`;
  if (false) for (let y = 40; y < 380; y += 60) for (let x = 20; x < 960; x += 80) dots += `<circle cx="${x + ((y / 60) % 2 ? 40 : 0)}" cy="${y}" r="4" fill="${R.dot}" opacity=".7"/>`;
  let beams = '';
  if (scene === 'attic') { for (let x = 0; x < 960; x += 80) beams += `<path d="M${x} 0V400" stroke="#c4a56f" stroke-width="3"/>`; beams += `<rect x="0" y="0" width="960" height="26" fill="#9b6b43"/><rect x="120" y="0" width="30" height="400" fill="#a87a50"/><rect x="600" y="0" width="30" height="400" fill="#a87a50"/>`; }
  let dado = '';   // the kitchen: a green tiled band, like the reference
  if (scene === 'bathroom') { dado = `<rect y="250" width="960" height="136" fill="#a9d3d6"/><rect y="244" width="960" height="10" fill="#f4e6bd"/>`; for (let x = 0; x < 960; x += 24) dado += `<path d="M${x} 254V386" stroke="#e6f4f2" stroke-width="1.5" opacity=".6"/>`; for (let y = 278; y < 386; y += 24) dado += `<path d="M0 ${y}H960" stroke="#e6f4f2" stroke-width="1.5" opacity=".6"/>`; }
  if (scene === 'kitchen') { dado = `<rect y="262" width="960" height="124" fill="#6f9a4e"/><rect y="256" width="960" height="10" fill="#e9c98f"/>`; for (let x = 0; x < 960; x += 24) dado += `<path d="M${x} 266V386" stroke="#d9e8b8" stroke-width="1.5" opacity=".55"/>`; for (let y = 290; y < 386; y += 24) dado += `<path d="M0 ${y}H960" stroke="#d9e8b8" stroke-width="1.5" opacity=".55"/>`; }
  const wall = svgTag(960, 410, `<rect width="960" height="410" fill="${R.wall}"/>${stripes}${dots}${beams}${dado}<rect y="384" width="960" height="26" fill="#fff"/><rect y="404" width="960" height="6" fill="#00000018"/>`);
  let planks = '';
  for (let y = 0; y < 140; y += 34) { planks += `<path d="M0 ${y}H960" stroke="${R.plank}" stroke-width="3"/>`; for (let x = (y / 34 % 2) * 120 + 60; x < 960; x += 240) planks += `<path d="M${x} ${y}v34" stroke="${R.plank}" stroke-width="3"/>`; }
  const floor = svgTag(960, 140, `<rect width="960" height="140" fill="${R.floor}"/>${planks}`);
  return { sky: [R.wall, R.wall], layers: [{ url: svgURL(wall), speed: 1, y: 0 }, { url: svgURL(floor), speed: 1, y: 404 }] };
}

// things hung on the wall or lying on the floor
function decorSVG(kind) {
  const L = SVG_LINE;

  /* ---- shared wall things for every room: same hand-drawn look (flat colours, wobbly edges) ---- */
  if (kind === 'window' || kind === 'nightwindow') {
    const night = kind === 'nightwindow';
    return { w: 190, h: 250, svg: svgTag(190, 250, rough(
      `<path d="M10 240V95A85 85 0 0 1 180 95V240Z" fill="${night ? '#c9879a' : '#e9a6ae'}"/><path d="M26 228V96A69 69 0 0 1 164 96V228Z" fill="${night ? '#2b3677' : '#bfe0e2'}"/>` +
      (night ? `<circle cx="128" cy="86" r="20" fill="#f7e7a8"/><circle cx="138" cy="80" r="18" fill="#2b3677"/><g fill="#f7e7a8"><circle cx="54" cy="70" r="3"/><circle cx="76" cy="118" r="2.5"/><circle cx="48" cy="160" r="3"/></g><path d="M26 200C60 170 100 195 164 165V228H26Z" fill="#1d2557"/>`
             : `<circle cx="128" cy="92" r="20" fill="#ef7a4b"/><path d="M26 200C60 160 100 190 164 150V228H26Z" fill="#8fbf6a"/>`) +
      `<path d="M95 30V228M26 128H164" stroke="${night ? '#c9879a' : '#e9a6ae'}" stroke-width="8"/><rect x="0" y="226" width="190" height="16" rx="5" fill="#9a4a22"/>`)) };
  }
  if (kind === 'roundwindow') return { w: 170, h: 170, svg: svgTag(170, 170, rough(
    `<circle cx="85" cy="85" r="80" fill="#e9a6ae"/><circle cx="85" cy="85" r="64" fill="#bfe0e2"/><circle cx="108" cy="60" r="14" fill="#ef7a4b"/><path d="M21 110C50 90 80 118 149 96A64 64 0 0 1 21 110Z" fill="#8fbf6a"/><path d="M85 21V149M21 85H149" stroke="#e9a6ae" stroke-width="7"/>`)) };
  if (kind === 'frame') return { w: 120, h: 150, svg: svgTag(120, 150, rough(
    `<rect x="6" y="6" width="108" height="138" fill="#e9a6ae"/><rect x="18" y="18" width="84" height="114" fill="#f4e6bd"/><circle cx="74" cy="50" r="13" fill="#ef7a4b"/><path d="M18 132Q46 80 70 104Q86 88 102 112V132Z" fill="#8fbf6a"/>`)) };
  if (kind === 'clock') return decorSVG('kclock');
  if (kind === 'rug') return { w: 440, h: 64, floor: true, svg: svgTag(440, 64, rough(
    `<ellipse cx="220" cy="32" rx="214" ry="28" fill="#e9a6ae"/><ellipse cx="220" cy="32" rx="170" ry="21" fill="#f4e6bd"/><ellipse cx="220" cy="32" rx="120" ry="14" fill="#8fbf9a"/><ellipse cx="220" cy="32" rx="60" ry="7" fill="#ef7a4b"/>`)) };
  /* ---- the kitchen things: hand-drawn look, flat colours, wobbly edges, few and simple ---- */
  if (kind === 'kwindow') return { w: 190, h: 250, svg: svgTag(190, 250, rough(
    `<path d="M10 240V95A85 85 0 0 1 180 95V240Z" fill="#e9a6ae"/><path d="M26 228V96A69 69 0 0 1 164 96V228Z" fill="#bfe0e2"/><circle cx="128" cy="92" r="20" fill="#ef7a4b"/><path d="M26 200C60 160 100 190 164 150V228H26Z" fill="#8fbf6a"/><path d="M95 30V228M26 128H164" stroke="#e9a6ae" stroke-width="8"/><rect x="0" y="226" width="190" height="16" rx="5" fill="#9a4a22"/>`)) };
  if (kind === 'kshelf') return { w: 272, h: 122, svg: svgTag(272, 122, rough('<g transform="scale(.68)">' + (
    `<rect x="6" y="86" width="388" height="11" rx="3" fill="#9a4a22"/>` +
    `<path d="M28 86V62Q28 48 46 48H56Q72 48 72 62V86Z" fill="#d8332a"/><circle cx="50" cy="68" r="6" fill="#f4d9c6"/>` +
    `<path d="M90 86L100 62H152L162 86Z" fill="#9a9aa2"/><path d="M86 56Q126 40 166 56Q126 66 86 56Z" fill="#9a9aa2"/><g fill="#e9e6df"><circle cx="112" cy="70" r="3.5"/><circle cx="126" cy="73" r="3.5"/><circle cx="140" cy="70" r="3.5"/></g>` +
    `<rect x="186" y="42" width="40" height="44" rx="4" fill="#a995e0"/><path d="M194 44L190 14M206 44V10M218 44L224 16" stroke="#2f4fa8" stroke-width="5" stroke-linecap="round"/>` +
    `<path d="M250 86Q252 62 282 60Q312 62 314 86Z" fill="#2f4fa8"/><ellipse cx="268" cy="54" rx="13" ry="17" fill="#7d8f3a"/><circle cx="288" cy="52" r="12" fill="#d8332a"/><path d="M302 58Q298 34 308 30Q318 44 312 62Z" fill="#f2cf3a"/>` +
    `<path d="M332 86V70H366V86Z" fill="#e8863a"/>` +
    `<g stroke="#2f4fa8" stroke-width="4" fill="none" stroke-linecap="round"><path d="M70 97q0 10 8 8"/><path d="M158 97q0 10 8 8"/><path d="M250 97q0 10 8 8"/><path d="M340 97q0 10 8 8"/></g>` +
    `<path d="M60 106Q56 104 56 118V160Q56 172 70 172H86Q98 172 98 160V118Q98 104 92 106Z" fill="#e8863a"/>` +
    `<path d="M150 108L170 108L178 140L158 160L142 142Z" fill="#d8332a"/><path d="M238 108H262V150Q262 160 250 160Q238 160 238 150Z" fill="#d8332a"/><circle cx="250" cy="138" r="7" fill="#f4b8b0"/>` +
    `<path d="M348 108V118" stroke="#ef7a4b" stroke-width="9" stroke-linecap="round"/><circle cx="348" cy="146" r="26" fill="#9a9aa2"/><circle cx="348" cy="146" r="18" fill="#c9c9cf"/>`) + '</g>')) };
  if (kind === 'klamps') return { w: 330, h: 230, svg: svgTag(330, 230, rough(
    `<path d="M70 0V120M250 0V150" stroke="#9a2a24" stroke-width="5"/><path d="M26 164Q26 124 70 122Q114 124 114 164Z" fill="#8a2a1e"/><ellipse cx="70" cy="170" rx="18" ry="9" fill="#ef7a4b"/><path d="M196 190Q196 152 250 150Q304 152 304 190Z" fill="#b8261f"/><ellipse cx="250" cy="196" rx="20" ry="10" fill="#ef7a4b"/>`)) };
  if (kind === 'kframe') return { w: 120, h: 160, svg: svgTag(120, 160, rough(
    `<rect x="6" y="6" width="108" height="148" fill="#e9a6ae"/><rect x="18" y="18" width="84" height="124" fill="#e8c98e"/><rect x="48" y="52" width="26" height="36" rx="6" fill="#2f2fb0"/><path d="M52 60q10 10 6 22" stroke="#e8c98e" stroke-width="5" fill="none"/>`)) };
  if (kind === 'kplant') return { w: 180, h: 150, svg: svgTag(180, 150, rough(
    `<rect x="4" y="124" width="172" height="10" rx="3" fill="#2a2a2a"/><path d="M60 124V98H118V124Z" fill="#3f8a52"/><g stroke="#3f8a52" stroke-width="9" stroke-linecap="round" fill="none"><path d="M90 100Q60 40 28 50"/><path d="M90 100Q92 24 100 14"/><path d="M90 100Q124 40 156 54"/><path d="M90 100Q70 60 50 20"/></g>`)) };
  if (kind === 'kbottles') return { w: 150, h: 120, svg: svgTag(150, 120, rough(
    `<path d="M10 118V50Q10 40 20 40V22H34V40Q44 40 44 50V118Z" fill="#9fd3d6"/><rect x="58" y="20" width="26" height="98" rx="8" fill="#f3b3bd"/><rect x="62" y="6" width="18" height="16" rx="5" fill="#ef7a4b"/><path d="M98 118V60H142V118Z" fill="#b8261f"/><path d="M98 80H142V92H98Z" fill="#8a2a1e"/>`)) };
  if (kind === 'kclock') return { w: 96, h: 96, svg: svgTag(96, 96, rough(
    `<circle cx="48" cy="48" r="44" fill="#e9a6ae"/><circle cx="48" cy="48" r="34" fill="#f8f0da"/><path d="M48 48V24M48 48L64 58" stroke="#8a2a1e" stroke-width="5" stroke-linecap="round"/>`)) };
  if (kind === 'note') return { w: 34, h: 40, svg: svgTag(34, 40,
    `<path d="M3 3 H23 L31 11 V37 H3Z" fill="#fff" stroke="${L}" stroke-width="2.5" stroke-linejoin="round"/><path d="M23 3 V11 H31" fill="#ffe9a8" stroke="${L}" stroke-width="2.5" stroke-linejoin="round"/><g stroke="#8a8a8a" stroke-width="2" stroke-linecap="round"><path d="M8 17H26M8 23H26M8 29H20"/></g>`) };
  if (kind === 'bunting') {
    let flags = ''; const cols = ['#ef7a4b', '#f0c445', '#a995e0', '#8fbf9a', '#e9a6ae'];
    for (let i = 0; i < 10; i++) { const x = 20 + i * 54, y = 18 + 26 * Math.sin(Math.PI * (x - 20) / 500); flags += `<path d="M${x} ${y} l22 4 l-8 30Z" fill="${cols[i % 5]}"/>`; }
    return { w: 560, h: 90, svg: svgTag(560, 90, `<path d="M10 14 Q280 66 550 14" stroke="${L}" stroke-width="3" fill="none"/>${flags}`) };
  }
  if (kind === 'book') return { w: 200, h: 120, svg: svgTag(200, 120,
    `<path d="M8 28 Q55 14 100 36 Q145 14 192 28 V104 Q145 90 100 112 Q55 90 8 104Z" fill="#f06054" stroke="${L}" stroke-width="6" stroke-linejoin="round"/><path d="M14 16 Q57 2 100 24 Q143 2 186 16 V92 Q143 78 100 100 Q57 78 14 92Z" fill="#fff" stroke="${L}" stroke-width="6" stroke-linejoin="round"/><path d="M100 24V100" stroke="${L}" stroke-width="4"/><g stroke="#8a8a8a" stroke-width="3" stroke-linecap="round"><path d="M30 36q25-8 52 4M30 50q25-8 52 4M30 64q25-8 52 4M118 40q27-12 52-4M118 54q27-12 52-4M118 68q27-12 52-4"/></g>`) };
  return null;
}
