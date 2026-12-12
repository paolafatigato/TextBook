/* Healthy relationships, "One marriage, two stories" (p.79): the DALE / MAUREEN street sign,
   traced frame by frame from the user's video Street_signs_spinning_in_video.mp4.
   All coordinates below are pixels of the video at rest (1280 x 720). Each board is turned into
   a flat panel standing in 3D, so at rest it has exactly the video's perspective, and it can
   really turn round the pole. A click: the lower board makes two turns and the pole sways. */
(() => {
  const host = document.querySelector('[data-signpost]');
  if (!host) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const NS = 'http://www.w3.org/2000/svg';
  const AXIS = 631, F = 1800, FOOT = 760, HALF = 6; /* pole, focal length, foot of the pole, half thickness */

  /* horizon: where the board's top and bottom edges would meet; edges: [x, top, bottom] of two upright lines */
  const BOARDS = [
    { name: 'DALE', cls: 'dale', horizon: 451, edges: [[380, 98, 288], [907, 163, 318]],
      body: [[262, 182], [380, 98], [907, 163], [908, 318], [380, 288]],
      rim: [[278, 182], [386, 108], [897, 170], [898, 309], [383, 278]],
      word: [[524, 204], [740, 222]], cap: 89 },
    { name: 'MAUREEN', cls: 'maureen', horizon: 616, edges: [[319, 349, 514], [905, 315, 501]],
      body: [[318, 349], [905, 315], [1033, 404], [922, 500], [320, 514]],
      rim: [[327, 357], [902, 324], [1021, 404], [917, 491], [328, 505]],
      word: [[397, 429], [884, 408]], cap: 87 },
  ];

  /* screen -> panel: s = distance from the pole along the board, h = height */
  const build = b => {
    const hs = b.edges.map(e => e[2] - e[1]), mean = (hs[0] + hs[1]) / 2;
    const [A, B] = b.edges.map((e, i) => { const z = F * mean / hs[i]; return [(e[0] - AXIS) * z / F, z]; });
    const len = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / len, uz = (B[1] - A[1]) / len;
    b.z = A[1] - A[0] * uz / ux;
    b.turn = Math.atan2(uz, ux);
    b.flat = ([x, y]) => {
      const k = (x - AXIS) / F, s = k * b.z / (ux - k * uz);
      return [s, (y - b.horizon) * (b.z + s * uz) / F];
    };
    b.bodyP = b.body.map(b.flat);
    b.rimP = b.rim.map(b.flat);
    const ss = b.bodyP.map(p => p[0]);
    b.mirror = Math.min(...ss) + Math.max(...ss);
  };
  /* panel -> screen, with the board turned by "a" radians; n is the depth inside the board */
  const project = (b, a, s, h, n) => {
    const c = Math.cos(b.turn + a), d = Math.sin(b.turn + a);
    const z = b.z + s * d - n * c;
    return [AXIS + F * (s * c + n * d) / z, b.horizon + F * h / z];
  };
  const pts = list => list.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');

  const el = (tag, attrs, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    parent?.append(e);
    return e;
  };

  host.innerHTML = `<button type="button" class="rl-sp-btn" aria-label="Spin the street sign">
  <svg viewBox="252 90 790 670" aria-hidden="true">
    <defs><linearGradient id="rlPole"><stop offset="0" style="stop-color:var(--pal-slate)"/><stop offset=".3" style="stop-color:var(--pal-cool-grey)"/><stop offset=".48" style="stop-color:var(--pal-white)"/><stop offset=".72" style="stop-color:var(--pal-cool-grey)"/><stop offset="1" style="stop-color:var(--pal-slate)"/></linearGradient></defs>
    <g class="sway">
      <rect x="598" y="560" width="67" height="${FOOT - 560}" fill="url(#rlPole)"/>
      <path d="M592 538 Q631 532 670 538 V583 Q631 589 592 583 Z" fill="url(#rlPole)"/>
      <path d="M608 496 H654 L652 538 H610 Z" fill="url(#rlPole)"/>
      <path d="M608 292 H654 V342 H608 Z" fill="url(#rlPole)"/>
      <g class="dale"></g><g class="maureen"></g>
    </g>
  </svg></button>`;
  const btn = host.firstElementChild, svg = btn.querySelector('svg'), sway = svg.querySelector('.sway');

  const make = b => {
    build(b);
    const g = svg.querySelector('.' + b.cls);
    b.sides = b.body.map(() => el('polygon', { class: 'sp-edge' }, g));
    b.face = el('polygon', { class: 'sp-board' }, g);
    b.line = el('polygon', { class: 'sp-rim' }, g);
    b.letters = [...b.name].map(ch => { const t = el('text', { 'text-anchor': 'middle' }, g); t.textContent = ch; return t; });
    b.shade = el('polygon', { class: 'sp-shade' }, g);
  };

  /* letters sit on the panel one by one, so the word follows the perspective */
  const layout = b => {
    const size = b.cap / .7, ctx = document.createElement('canvas').getContext('2d');
    ctx.font = `700 ${size}px Fredoka, Nunito, sans-serif`;
    const gap = size * .05, w = [...b.name].map(ch => ctx.measureText(ch).width + gap);
    const total = w.reduce((a, c) => a + c, 0) - gap;
    const p = b.flat(b.word[0]), q = b.flat(b.word[1]);
    b.fit = (q[0] - p[0]) / total;
    b.mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    let x = -total / 2;
    b.at = w.map(v => { const c = x + (v - gap) / 2; x += v; return c * b.fit; });
    b.letters.forEach(t => { t.style.fontSize = size + 'px'; t.setAttribute('y', b.cap / 2); });
  };

  const draw = (b, a, speed) => {
    const mid = b.mirror / 2;
    const c = Math.cos(b.turn + a), d = Math.sin(b.turn + a);
    const front = (mid * c) * d - (b.z + mid * d) * c < 0; /* does the front look at us? */
    /* as in the video, the back shows the same arrow, still pointing its own way */
    const S = s => front ? s : b.mirror - s;
    const n = front ? HALF : -HALF;
    const near = b.bodyP.map(([s, h]) => project(b, a, S(s), h, n));
    const far = b.bodyP.map(([s, h]) => project(b, a, S(s), h, -n));
    b.sides.forEach((side, i) => { const j = (i + 1) % near.length; side.setAttribute('points', pts([near[i], near[j], far[j], far[i]])); });
    b.face.setAttribute('points', pts(near));
    b.shade.setAttribute('points', pts(near));
    b.line.setAttribute('points', pts(b.rimP.map(([s, h]) => project(b, a, S(s), h, n))));
    b.letters.forEach((t, i) => {
      /* from behind, "left to right" on screen is the other way along the panel */
      const dir = front ? 1 : -1;
      const s = front ? b.mid[0] + b.at[i] : b.mirror - b.mid[0] - b.at[i], h = b.mid[1];
      const o = project(b, a, s, h, n), u = project(b, a, s + dir * b.fit, h, n), v = project(b, a, s, h + 1, n);
      t.setAttribute('transform', `matrix(${u[0] - o[0]} ${u[1] - o[1]} ${v[0] - o[0]} ${v[1] - o[1]} ${o[0]} ${o[1]})`);
    });
    /* darker on the back and when edge on, a flash of light while it turns fast */
    const gloss = .5 * Math.abs(Math.sin(2 * a)) ** 3 * Math.min(1, speed / 4);
    const dark = (front ? 0 : .2) + .25 * (1 - Math.abs(c));
    b.shade.style.fill = !front && gloss > dark ? 'var(--pal-white)' : 'var(--pal-night)';
    b.shade.style.opacity = Math.abs((front ? 0 : gloss) - dark).toFixed(3);
  };

  BOARDS.forEach(make);
  const restAll = () => BOARDS.forEach(b => { layout(b); draw(b, 0, 0); });
  restAll();
  document.fonts?.load('700 100px Fredoka').then(restAll);

  /* ---- the movement, timed on the video: [seconds after the push, degrees turned] ---- */
  const KEYS = [[0, 0], [.22, 85], [.46, 180], [.72, 320], [.95, 362], [1.14, 375], [1.38, 450], [1.7, 545], [2.02, 690], [2.3, 720]];
  /* smooth curve through the keys that never turns back */
  const slope = KEYS.map(([t, v], i) => {
    if (!i || i === KEYS.length - 1) return 0;
    const l = (v - KEYS[i - 1][1]) / (t - KEYS[i - 1][0]), r = (KEYS[i + 1][1] - v) / (KEYS[i + 1][0] - t);
    return 2 * l * r / (l + r);
  });
  const degrees = t => {
    const i = KEYS.findIndex(k => k[0] > t);
    if (i < 0) return 720;
    const [t0, v0] = KEYS[i - 1], [t1, v1] = KEYS[i], d = t1 - t0, u = (t - t0) / d;
    return (2 * u ** 3 - 3 * u ** 2 + 1) * v0 + (u ** 3 - 2 * u ** 2 + u) * d * slope[i - 1] + (-2 * u ** 3 + 3 * u ** 2) * v1 + (u ** 3 - u ** 2) * d * slope[i];
  };
  /* the pole: pushed to the left, then it rocks twice a second, less and less */
  const END = 3.2;
  const lean = t => -2 * Math.sin(2 * Math.PI * t / .5) * Math.exp(-t / 1.15) * Math.min(1, (END - t) / .6);

  const low = BOARDS[1];
  let frame = 0;
  btn.addEventListener('click', () => {
    if (reduced.matches) { btn.animate([{ opacity: 1 }, { opacity: .4 }, { opacity: 1 }], 300); return; }
    if (frame) return;
    const start = performance.now();
    let before = 0;
    const tick = now => {
      const t = Math.min(END, Math.max(0, (now - start) / 1000));
      const a = -degrees(t) * Math.PI / 180; /* the right end comes towards us first */
      draw(low, t >= KEYS.at(-1)[0] ? 0 : a, Math.abs(a - before) * 60);
      before = a;
      sway.setAttribute('transform', t < END ? `rotate(${lean(t).toFixed(3)} ${AXIS} ${FOOT})` : '');
      frame = t < END ? requestAnimationFrame(tick) : 0;
    };
    frame = requestAnimationFrame(tick);
  });
})();
