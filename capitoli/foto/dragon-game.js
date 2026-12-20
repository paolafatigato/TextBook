// "Hide from the dragon!" — prepositions of place (Describing photos, step 4).
// An order appears at the top (“John hides behind the tree to escape the dragon.”) and the pupil moves the little
// character before the time ends: ← → walk · ↑ jump (on / in) · ↓ duck (under) · space = in front of / behind.
// Three orders make a story; survive it and the next one has a new place, new things, new colours, a new character.
// Opens from a button on the page ([data-dragon]) and from the toolbar (window.BAR_GAMES, core/pupil-links.js).
(() => {
  const C = n => `var(--pal-${n})`;
  // flat drawings, no black outlines; a darker shade of the same colour separates the parts
  const shade = (c, n = 22) => `color-mix(in srgb, ${c} ${100 - n}%, var(--pal-night))`;
  const HEROES = [
    { n: 'John', he: 'he', him: 'him', his: 'his', who: 'He is eleven, he lives next door to a noisy baker and he wants to be a chef.', col: C('sky'), hat: C('coral') },
    { n: 'Eleanor', he: 'she', him: 'her', his: 'her', who: 'She is a young scientist, she always wears a hat and she never stops asking questions.', col: C('magenta'), hat: C('lime') },
    { n: 'Leo', he: 'he', him: 'him', his: 'his', who: 'He is the youngest of five children, so he is very good at finding hiding places.', col: C('steel-blue'), hat: C('mustard') },
    { n: 'Maya', he: 'she', him: 'her', his: 'her', who: 'She loves mystery books and she is staying with her grandmother for the summer.', col: C('lilac'), hat: C('aqua') },
  ];
  const PER_STORY = 3;
  const BASE = 470; // the floor line where the things stand

  /* ---------- the drawings ---------- */
  const shape = (d, fill) => `<path d="${d}" style="fill:${fill}"/>`;
  const rect = (x, y, w, h, fill, r = 6) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" style="fill:${fill}"/>`;
  const oval = (cx, cy, rx, ry, fill) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" style="fill:${fill}"/>`;
  const stroke = (d, col, w) => `<path d="${d}" fill="none" style="stroke:${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

  // every thing is drawn with its middle at x = 0 and standing on y = 0.
  // w = how wide it is · top = how high you stand on it (or in it) · rel = the prepositions it can be used with
  const THINGS = {
    tree: { w: 110, rel: ['behind', 'front', 'next'],
      draw: c => shape('M-22 0 Q-8 -60 -16 -130 H16 Q8 -60 24 0 Z', C('brown')) +
        shape('M-70 -150 Q-100 -205 -50 -230 Q-55 -285 2 -282 Q60 -294 60 -228 Q102 -208 68 -152 Q60 -104 8 -120 Q-52 -98 -70 -150 Z', c[0]) +
        [[-45, -205], [30, -230], [10, -158], [50, -172]].map(p => oval(p[0], p[1], 10, 10, c[1])).join('') },
    table: { w: 200, top: 96, rel: ['on', 'under', 'behind', 'front', 'next'],
      draw: c => rect(-88, -92, 14, 92, C('brown'), 4) + rect(74, -92, 14, 92, C('brown'), 4) +
        shape('M-92 -90 H92 V-56 Q69 -42 46 -56 Q23 -42 0 -56 Q-23 -42 -46 -56 Q-69 -42 -92 -56 Z', c[0]) + rect(-100, -100, 200, 16, c[1]) },
    bed: { w: 220, top: 76, rel: ['on', 'under', 'behind', 'front', 'next'],
      draw: c => rect(-110, -132, 18, 132, C('brown')) + rect(92, -80, 16, 80, C('brown')) + rect(-100, -78, 204, 40, c[0], 10) +
        rect(-90, -96, 60, 24, C('white'), 10) + rect(-20, -78, 124, 40, c[1], 10) },
    box: { w: 130, top: 50, rel: ['in', 'behind', 'front', 'next'],
      draw: c => shape('M-64 -78 L-90 -104 L-40 -108 L0 -92 L40 -108 L90 -104 L64 -78 Z', shade(c[0], 14)) + oval(0, -78, 64, 12, shade(c[0], 48)) +
        `<g class="dg-front">` + rect(-64, -78, 128, 78, c[0]) + rect(-4, -78, 8, 78, shade(c[0], 18), 2) + '</g>' },
    sofa: { w: 220, top: 62, rel: ['on', 'behind', 'front', 'next'],
      draw: c => rect(-92, -116, 184, 70, shade(c[0]), 24) + rect(-100, -66, 200, 50, c[0], 14) + rect(-112, -86, 36, 72, c[1], 16) +
        rect(76, -86, 36, 72, c[1], 16) + rect(-90, -18, 14, 18, C('brown'), 3) + rect(76, -18, 14, 18, C('brown'), 3) },
    rock: { w: 160, top: 80, rel: ['on', 'behind', 'front', 'next'],
      draw: c => shape('M-84 0 Q-84 -62 -40 -74 Q-12 -102 30 -82 Q80 -70 84 0 Z', c[0]) + shape('M10 -84 Q70 -66 70 -4 L84 0 Q80 -70 30 -82 Z', shade(c[0], 16)) },
  };

  // what the character does with each thing
  const DO = {
    tree: { behind: 'hides <b>behind</b> the tree to escape the dragon.', front: 'stands <b>in front of</b> the tree to pick an apple.', next: 'sits <b>next to</b> the tree to read a book.' },
    table: { on: 'steps <b>on</b> the table to change the light bulb.', under: 'goes <b>under</b> the table to look for a key.', behind: 'runs <b>behind</b> the table.', front: 'stands <b>in front of</b> the table to have lunch.', next: 'stands <b>next to</b> the table to serve the soup.' },
    bed: { on: 'jumps <b>on</b> the bed.', under: 'slides <b>under</b> the bed to find a sock.', behind: 'goes <b>behind</b> the bed to hide from the dragon.', front: 'stands <b>in front of</b> the bed to make it.', next: 'stands <b>next to</b> the bed to say good night.' },
    box: { in: 'jumps <b>in</b> the box. The dragon can’t find {him} there.', behind: 'hides <b>behind</b> the box.', front: 'stands <b>in front of</b> the box to open it.', next: 'stands <b>next to</b> the box to read the label.' },
    sofa: { on: 'climbs <b>on</b> the sofa to watch TV.', behind: 'hides <b>behind</b> the sofa from the dragon.', front: 'stands <b>in front of</b> the sofa to dance.', next: 'stands <b>next to</b> the sofa to water a plant.' },
    rock: { on: 'climbs <b>on</b> the rock to see far away.', behind: 'hides <b>behind</b> the rock from the dragon.', front: 'stands <b>in front of</b> the rock to take a photo.', next: 'waits <b>next to</b> the rock.' },
  };
  // the later the story, the longer the reading: why the character goes there…
  const WHY = {
    tree: { behind: 'Something with big wings is making a terrible noise in the sky.', front: '{He} is very hungry because {he} didn’t have any breakfast this morning.', next: '{He} has a new book from the library and {he} wants some shade.' },
    table: { on: 'The room is very dark and {his} grandfather can’t read the newspaper.', under: '{His} little brother has dropped something very important on the floor.', behind: '{His} mother is looking for {him} because it is time to do the dishes.', front: 'It is one o’clock and the whole family is ready to eat.', next: 'There are some guests tonight and {he} is helping {his} father.' },
    bed: { on: 'It is the first day of the vacation and {he} is very excited.', under: 'One of {his} feet is very cold this morning.', behind: '{He} can hear a strange roar outside the window.', front: 'The sheets are on the floor and {his} aunt is coming to visit.', next: '{His} little sister is already under the blanket and she is very sleepy.' },
    box: { in: '{He} needs a really good hiding place, and {he} needs it now.', behind: '{His} friends are playing hide-and-seek and they are counting to ten.', front: 'A big present with {his} name on it has just arrived.', next: '{He} doesn’t know who sent this mysterious package.' },
    sofa: { on: '{His} favorite show starts in one minute.', behind: 'The ground is shaking and the windows are rattling.', front: 'The radio is playing {his} favorite song.', next: 'The poor flowers in the pot haven’t had any water for a week.' },
    rock: { on: '{He} is lost and {he} is trying to find the way home.', behind: 'A huge shadow is covering the whole path.', front: 'The view is beautiful and {he} has {his} camera with {him}.', next: '{His} friends are late, but {he} promised to stay there.' },
  };
  const WHY_OTHER = { between: '{He} is playing a game and there isn’t much space to move.', dragon: 'There is nowhere to hide, but {he} has a very clever idea.' };
  // …and, at the end, a place where the character does NOT go
  const BUT = ['there is a big spider there', 'the floor is wet there', 'a cat is sleeping there', 'there is a smelly old sock there', 'it is too cold there'];

  const WORDS = { on: 'on', under: 'under', in: 'in', behind: 'behind', front: 'in front of', next: 'next to' };

  // the places: background, floor, what stands there and its colours (only the book's palette)
  const SCENES = [
    { name: 'in the garden', sky: C('aqua'), floor: C('pale-lime'), things: ['tree', 'table', 'box'], col: { tree: [C('green'), C('coral')], table: [C('salmon'), C('wheat')], box: [C('mustard')] } },
    { name: 'in the bedroom', sky: C('blush'), floor: C('wheat'), things: ['bed', 'box', 'table'], col: { bed: [C('sky'), C('lilac')], box: [C('salmon')], table: [C('aqua'), C('purple')] } },
    { name: 'in the living room', sky: C('lilac-light'), floor: C('cream'), things: ['sofa', 'table', 'box'], col: { sofa: [C('coral'), C('magenta')], table: [C('lime'), C('steel-blue')], box: [C('sky')] } },
    { name: 'in the woods', sky: C('cream'), floor: C('lime'), things: ['rock', 'tree', 'box'], col: { rock: [C('cool-grey')], tree: [C('forest'), C('mustard')], box: [C('plum')] } },
    { name: 'at night in the park', sky: C('steel-blue'), floor: C('cool-grey'), things: ['tree', 'sofa', 'rock'], col: { tree: [C('purple'), C('lemon')], sofa: [C('mustard'), C('coral')], rock: [C('lavender')] } },
  ];

  // the little walker: a round body in profile, two long legs, a tiny hat. Feet at 0,0, it looks to the left
  const hero = h => `<g class="dg-face">` +
    `<g class="dg-leg back">${stroke('M8 -52 L22 -7 L9 -7', shade(h.col), 13)}</g>` +
    `<g class="dg-leg front">${stroke('M-6 -52 L-17 -7 L-31 -7', h.col, 13)}</g>` +
    oval(0, -80, 35, 35, h.col) +
    shape('M-9 -112 Q-8 -128 5 -128 Q18 -128 19 -112 Z', h.hat) + stroke('M-13 -113 H23', shade(h.hat), 5) +
    oval(-27, -86, 2.8, 4, C('night')) + oval(-13, -86, 2.8, 4, C('night')) +
    oval(-23, -73, 5, 4, C('pink')) + '</g>';

  const ash = shape('M-42 0 Q-36 -26 -14 -24 Q-4 -46 14 -28 Q38 -30 44 0 Z', C('slate')) +
    oval(-8, -16, 7, 7, C('white')) + oval(12, -16, 7, 7, C('white')) +
    oval(-8, -15, 2.8, 2.8, C('night')) + oval(12, -15, 2.8, 2.8, C('night'));

  // the dragon, middle at 0,0, looking down
  const dragon =
    shape('M-42 -20 Q-110 -70 -120 -20 Q-96 -28 -88 -6 Q-70 -18 -58 4 Q-48 -8 -36 6 Z', C('plum')) +
    shape('M42 -20 Q110 -70 120 -20 Q96 -28 88 -6 Q70 -18 58 4 Q48 -8 36 6 Z', C('plum')) +
    shape('M-34 -40 L-40 -72 L-12 -50 Z', C('mustard')) + shape('M34 -40 L40 -72 L12 -50 Z', C('mustard')) +
    oval(0, -6, 52, 48, C('green')) +
    oval(-19, -16, 13, 13, C('mustard')) + oval(19, -16, 13, 13, C('mustard')) +
    oval(-19, -13, 4.5, 4.5, C('coral')) + oval(19, -13, 4.5, 4.5, C('coral')) +
    shape('M-30 12 L-18 22 L-8 12 L2 22 L12 12 L22 22 L30 12 Q24 38 0 38 Q-24 38 -30 12 Z', C('plum'));

  const SCENE = `<svg class="dg-svg" viewBox="0 0 1000 600" tabindex="0" role="application" aria-label="Arrow keys to walk, jump and duck; space to go in front or behind.">
    <rect class="dg-sky" width="1000" height="600"/>
    <rect class="dg-floor" y="370" width="1000" height="230"/>
    <g class="dg-lamp"></g>
    <g class="dg-dragon"><g class="dg-hover">${dragon}</g></g>
    <g class="dg-world"></g>
    <path class="dg-fire" d="" style="fill:${C('coral')};stroke:${C('mustard')}" stroke-width="14" stroke-linejoin="round"/>
  </svg>`;

  /* ---------- where is the character? ---------- */
  // p = { x, up: on/in a thing, low: ducking, back: behind } · t = a thing placed at t.x
  const over = (p, t) => Math.abs(p.x - t.x) < t.w / 2;
  const IS = {
    on: (p, t) => p.up && over(p, t),
    in: (p, t) => p.up && over(p, t),
    under: (p, t) => !p.up && p.low && over(p, t),
    behind: (p, t) => !p.up && p.back && over(p, t) && !(p.low && t.rel.includes('under')),
    front: (p, t) => !p.up && !p.back && !p.low && over(p, t),
    next: (p, t) => !p.up && Math.abs(p.x - t.x) > t.w / 2 + 8 && Math.abs(p.x - t.x) < t.w / 2 + 110,
  };
  const fits = (o, p, dx) => o.rel === 'between' ? !p.up && p.x > o.a.x + o.a.w / 2 && p.x < o.b.x - o.b.w / 2
    : o.rel === 'dragon' ? !p.up && Math.abs(p.x - dx) < 80
    : IS[o.rel](p, o.t);

  // every order that can be given in a place (things in their order from left to right)
  function ordersFor(things) {
    const list = [];
    things.forEach(t => t.rel.forEach(rel => list.push({ rel, t, why: WHY[t.id][rel], do: DO[t.id][rel], say: `${WORDS[rel]} the ${t.id}`,
      dragon: DO[t.id][rel].includes('dragon') })));
    things.slice(1).forEach((b, i) => {
      const a = things[i];
      list.push({ rel: 'between', a, b, why: WHY_OTHER.between, do: `walks <b>between</b> the ${a.id} and the ${b.id}.`, say: `between the ${a.id} and the ${b.id}` });
    });
    list.push({ rel: 'dragon', why: WHY_OTHER.dragon, do: 'goes <b>under</b> the dragon, so the dragon can’t see {him}.', say: 'under the dragon', dragon: true });
    return list;
  }

  // the three things of a place, in a new order every time, with the same space between them
  function place(scene) {
    const ids = [...scene.things].sort(() => Math.random() - .5);
    const gap = (1000 - ids.reduce((n, id) => n + THINGS[id].w, 0)) / 4;
    let x = gap;
    return ids.map(id => {
      const t = { id, ...THINGS[id], x: x + THINGS[id].w / 2 };
      x += THINGS[id].w + gap;
      return t;
    });
  }

  /* ---------- the game ---------- */
  let dlg, svg, world, heroEl, raf = 0, wait = 0, s = null;
  const held = { left: false, right: false };
  const $ = q => dlg.querySelector(q);
  const NS = 'http://www.w3.org/2000/svg';
  const rnd = list => list[Math.floor(Math.random() * list.length)];
  const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'jump', ArrowDown: 'duck', ' ': 'depth' };

  function build() {
    dlg = document.createElement('dialog');
    dlg.className = 'dg';
    dlg.innerHTML = `
      <header class="dg-head"><h2>🐉 Hide from the dragon!</h2><span class="dg-story"></span><span class="dg-lives"></span><button type="button" class="dg-close" aria-label="Close">✕</button></header>
      <div class="dg-order" role="status" aria-live="assertive"></div>
      <div class="dg-time"><i></i></div>
      <div class="dg-stage">${SCENE}
        <div class="dg-cover"><div><p class="dg-msg"></p><button type="button" class="dg-start">▶ Play</button></div></div>
      </div>
      <div class="dg-pad">
        <button type="button" data-key="left">◀<small>←</small></button>
        <button type="button" data-key="right">▶<small>→</small></button>
        <button type="button" data-key="jump">⤴ jump<small>↑</small></button>
        <button type="button" data-key="duck">⤵ duck<small>↓</small></button>
        <button type="button" data-key="depth" class="dg-depth"><span></span><small>space bar</small></button>
      </div>`;
    document.body.append(dlg);
    svg = $('.dg-svg');
    world = $('.dg-world');
    heroEl = document.createElementNS(NS, 'g');
    heroEl.classList.add('dg-hero');

    $('.dg-close').onclick = () => dlg.close();
    $('.dg-start').onclick = () => (s && s.between) ? newStory() : start();
    dlg.addEventListener('close', stop);
    dlg.addEventListener('keydown', e => {
      e.stopPropagation(); // the book must not turn its pages while the game is open
      const key = KEYS[e.key];
      if (!key || !s?.live) return;
      e.preventDefault();
      if (!e.repeat) press(key);
    });
    dlg.addEventListener('keyup', e => {
      const key = KEYS[e.key];
      if (!key) return;
      if (s?.live) e.preventDefault(); // space must not click the button that has the focus
      release(key);
    });
    // the same five keys as buttons, for phones and the whiteboard
    dlg.querySelectorAll('[data-key]').forEach(b => {
      b.addEventListener('pointerdown', e => { e.preventDefault(); svg.focus(); press(b.dataset.key); });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(n => b.addEventListener(n, () => release(b.dataset.key)));
    });
  }

  function press(key) {
    if (!s?.live) return;
    const p = s.p, under = s.things.find(t => over(p, t));
    s.still = 0;
    if (key === 'left' || key === 'right') held[key] = true;
    else if (key === 'jump') {
      if (under?.top) { p.up = under; p.low = false; p.back = false; }
      else p.low = false;
    } else if (key === 'duck') {
      if (p.up) p.up = false; else p.low = !p.low;
    } else { p.up = false; p.back = !p.back; }
    draw();
  }
  const release = key => { if (key in held) held[key] = false; };

  // the character, in the right layer: behind the things, in front of them, or on / in / under one
  function draw() {
    const p = s.p, t = s.things.find(t => over(p, t));
    const under = !p.up && p.low && t?.rel.includes('under');
    const behind = !p.up && p.back && !under;
    const y = p.up ? BASE - p.up.top : behind ? BASE - 34 : under ? BASE : BASE + 46;
    const inBox = p.up?.id === 'box'; // drawn inside the box, so from the middle of the box
    heroEl.setAttribute('transform', `translate(${inBox ? p.x - p.up.x : p.x} ${inBox ? y - BASE : y})${p.low ? ' scale(1 .62)' : ''}`);
    heroEl.classList.toggle('walking', held.left !== held.right);
    const target = p.up || (under ? t : null);
    const at = target ? world.querySelector(`[data-thing="${target.id}"]`) : null;
    // in a box: between its back and its front · on a thing: in front of it · under it: behind its top
    if (inBox) at.insertBefore(heroEl, at.querySelector('.dg-front'));
    else if (at) world.insertBefore(heroEl, under ? at : at.nextSibling);
    else if (behind) world.prepend(heroEl);
    else world.append(heroEl);
    const depth = $('.dg-depth');
    depth.querySelector('span').textContent = p.back ? '◐ you are at the back' : '● you are at the front';
    depth.classList.toggle('back', p.back);
  }

  const face = right => heroEl.firstElementChild?.setAttribute('transform', right ? 'scale(-1 1)' : '');

  // the dragon flies in from the nearest side, and goes away when nobody talks about it
  function fly(show) {
    const out = s.dx < 500 ? -170 : 1170;
    $('.dg-dragon').style.transform = `translate(${show ? s.dx : out}px, 90px)`;
  }

  function paint(scene) {
    $('.dg-sky').style.fill = scene.sky;
    $('.dg-floor').style.fill = scene.floor;
    world.innerHTML = '';
    s.things.forEach(t => {
      const g = document.createElementNS(NS, 'g');
      g.dataset.thing = t.id;
      g.setAttribute('transform', `translate(${t.x} ${BASE})`);
      g.innerHTML = t.draw(scene.col[t.id]);
      world.append(g);
    });
    const table = s.things.find(t => t.id === 'table');
    $('.dg-lamp').innerHTML = table ? `<g transform="translate(${table.x} 0)">` + rect(-2, 0, 4, 150, C('slate'), 2) +
      shape('M-32 182 Q-26 148 0 148 Q26 148 32 182 Z', C('sky')) + oval(0, 190, 11, 11, C('mustard')) + '</g>' : '';
  }

  function hud() {
    $('.dg-lives').textContent = '❤️'.repeat(s.lives) + '🖤'.repeat(3 - s.lives);
    $('.dg-story').textContent = `story ${s.story + 1}/${s.scenes.length} · ${Math.min(s.n, PER_STORY)}/${PER_STORY}`;
  }

  function start() {
    stop();
    s = { lives: 3, story: -1, scenes: [...SCENES].sort(() => Math.random() - .5), heroes: [...HEROES].sort(() => Math.random() - .5), live: false };
    newStory();
  }

  function newStory() {
    s.between = false;
    s.story++;
    s.n = 0;
    s.hero = s.heroes[s.story % s.heroes.length];
    s.scene = s.scenes[s.story];
    s.things = place(s.scene);
    s.orders = ordersFor(s.things);
    s.used = new Set();
    s.p = { x: 500, up: false, low: false, back: false };
    s.dx = 830;
    paint(s.scene);
    heroEl.innerHTML = hero(s.hero);
    $('.dg-cover').hidden = true;
    next();
    svg.focus();
  }

  // stories 1: the order only · stories 2–3: why, then the order · stories 4–5: why, where NOT to go, then the order
  function sentence() {
    const h = s.hero, o = s.order, level = s.story === 0 ? 0 : s.story < 3 ? 1 : 2;
    const fill = t => t.replace(/\{(he|him|his)\}/gi, (m, w) => {
      const word = h[w.toLowerCase()];
      return w[0] === 'H' ? word[0].toUpperCase() + word.slice(1) : word;
    });
    const lamp = o.rel === 'on' && o.t.id === 'table' ? ` The lamp is above ${h.him}.` : '';
    const first = s.n === 1 ? `<small>${h.n} is ${s.scene.name}. ${level ? h.who : ''}</small>` : '';
    const name = s.n === 1 ? h.n : h.he[0].toUpperCase() + h.he.slice(1);
    let text = s.n === 1 ? `${h.n} ${o.do}` : `Now ${h.he} ${o.do}`;
    if (level === 1) text = `${o.why} ${text}`;
    if (level === 2) {
      // a place in the same scene that is not the right one
      const no = rnd(s.orders.filter(x => x.t && x.t !== o.t));
      text = `${o.why} ${name} would like to go ${no.say}, but ${rnd(BUT)}. So ${h.he} ${o.do}`;
    }
    return first + fill(text) + lamp;
  }

  function next() {
    const h = s.hero, p = s.p;
    held.left = held.right = false;
    heroEl.innerHTML = hero(h);
    Object.assign(p, { up: false, low: false, back: false });
    s.dx = rnd([150, 330, 670, 850]);
    // a preposition not used in this story yet, and not where the character already is
    const open = s.orders.filter(o => !fits(o, p, s.dx) && o !== s.order);
    const fresh = open.filter(o => !s.used.has(o.rel));
    s.order = rnd(fresh.length ? fresh : open);
    s.used.add(s.order.rel);
    s.n++;
    fly(s.order.dragon);
    $('.dg-order').className = 'dg-order';
    $('.dg-order').innerHTML = sentence();
    $('.dg-fire').setAttribute('d', '');
    draw();
    hud();
    const words = $('.dg-order').textContent.split(/\s+/).length;
    s.total = s.left = 8 + words * [.5, .45, .4, .35, .32][s.story];
    s.still = 0;
    s.live = true;
    let last = performance.now();
    const tick = now => {
      const dt = Math.max(0, Math.min(.1, (now - last) / 1000)); last = now;
      const way = held.right - held.left;
      if (way) {
        face(way > 0);
        p.x = Math.max(36, Math.min(964, p.x + way * 330 * dt));
        if (p.up && !over(p, p.up)) p.up = false; // walked off
        s.still = 0;
      } else s.still += dt;
      draw();
      s.left -= dt;
      $('.dg-time i').style.width = `${Math.max(0, s.left / s.total) * 100}%`;
      // right place, and standing still for a moment: saved
      if (fits(s.order, p, s.dx) && (s.still > .7 || s.left <= 0)) return good();
      if (s.left <= 0) return burn();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }

  function halt() {
    s.live = false; cancelAnimationFrame(raf);
    held.left = held.right = false;
    heroEl.classList.remove('walking');
  }

  // after an order: another one of the same story, or the story is over
  function go() {
    if (s.n < PER_STORY) return next();
    if (s.story + 1 >= s.scenes.length) return end(`🏆 You win! You survived all the stories. The dragon gives up and flies home.`);
    s.between = true;
    $('.dg-msg').textContent = `🎉 ${s.hero.n} survived! A new story is waiting.`;
    $('.dg-start').textContent = 'Next story ▶';
    $('.dg-cover').hidden = false;
    wait = setTimeout(() => $('.dg-start').focus(), 500);
  }

  function good() {
    halt(); hud();
    const o = $('.dg-order');
    o.className = 'dg-order yes';
    o.innerHTML = `✓ Great! ${s.hero.n} is <b>${s.order.say}</b>.`;
    wait = setTimeout(go, 1500);
  }

  // too slow: the dragon arrives (if it is not there) and breathes fire
  function burn() {
    halt();
    s.lives--; hud();
    const o = $('.dg-order');
    o.className = 'dg-order no';
    o.innerHTML = `🔥 Too slow! ${s.hero.n} had to be <b>${s.order.say}</b>.`;
    const arrive = s.order.dragon ? 0 : 750;
    fly(true);
    wait = setTimeout(() => {
      const ax = s.dx, ay = 118, bx = s.p.x, by = BASE - 30;
      const len = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / len, ny = (bx - ax) / len;
      $('.dg-fire').setAttribute('d', `M${ax} ${ay} L${bx + nx * 62} ${by + ny * 62} L${bx + nx * 20} ${by + ny * 20 + 18} L${bx} ${by + 70} L${bx - nx * 22} ${by - ny * 22 + 16} L${bx - nx * 62} ${by - ny * 62} Z`);
      wait = setTimeout(() => {
        $('.dg-fire').setAttribute('d', '');
        heroEl.innerHTML = ash;
        heroEl.setAttribute('transform', `translate(${s.p.x} ${BASE + 46})`);
        world.append(heroEl);
        wait = setTimeout(() => s.lives ? go() : end(`💀 Game over! The dragon wins.`), 1600);
      }, 700);
    }, arrive);
  }

  function end(text) {
    stop();
    s.between = false;
    $('.dg-msg').textContent = text;
    $('.dg-start').textContent = '↻ Play again';
    $('.dg-cover').hidden = false;
    $('.dg-start').focus();
  }

  function stop() {
    cancelAnimationFrame(raf); clearTimeout(wait);
    held.left = held.right = false;
    if (s) s.live = false;
  }

  function open() {
    if (!dlg) build();
    stop();
    s = { lives: 3, things: place(SCENES[0]), p: { x: 500, up: false, low: false, back: false }, dx: 830, live: false };
    $('.dg-msg').innerHTML = 'Read the sentence and move the character. Too slow? The dragon burns it to ash!<br><b>← →</b> walk · <b>↑</b> jump on / in · <b>↓</b> duck (under)<br><b>space bar</b>: go to the back (behind) or to the front (in front of)';
    $('.dg-start').textContent = '▶ Play';
    $('.dg-cover').hidden = false;
    $('.dg-order').className = 'dg-order';
    $('.dg-order').textContent = 'on · in · under · behind · in front of · next to · between';
    $('.dg-time i').style.width = '100%';
    $('.dg-lives').textContent = $('.dg-story').textContent = '';
    $('.dg-fire').setAttribute('d', '');
    paint(SCENES[0]);
    heroEl.innerHTML = hero(HEROES[0]);
    draw();
    fly(false);
    dlg.showModal();
  }

  (window.BAR_GAMES ||= []).push({ chapters: ['dp-intro'], emoji: '🐉', name: 'Game: Hide from the dragon!', color: '#67288a', open });
  document.addEventListener('click', e => { if (e.target.closest('[data-dragon]')) open(); });
})();
