// The pupil's avatar: a small creature in Ms. Fatigato's pencil style. It SITS on the edge of the home header with
// its legs swinging, and it STANDS in the pop-up where the pupil builds it (animal, eyes, hair, glasses, clothes, shoes).
// Heads, eyes, hair, glasses: avatar-data.js (tools/avatar-cut.js). Body, clothes, shoes: avatar-clothes.js
// (tools/avatar-draw.js), with one drawing to stand and another one to sit. Saved in the book's answers as
// saved.avatar = { head, eyes, hair, glasses, top, legs, shoes }, so it follows the account like any answer.
//
// Prizes: a piece with "lock" is shown in transparency with a padlock until it is won (rewards.js: all the exercises
// of a chapter, golden tickets). The admin has them all. window.avatar.unlock(['<kind>-<id>', …]) gives it from any other challenge too.
(() => {
  const P = window.AVATAR_PIECES;
  const seat = document.getElementById('homeAvatar');
  if (!P || !P.box || !seat) return;
  const makeBtn = document.getElementById('avatarBtn');

  const KINDS = [
    ['head', 'Animal'], ['eyes', 'Eyes'], ['hair', 'Hair'], ['glasses', 'Glasses'], ['top', 'Top'], ['legs', 'Bottoms'], ['shoes', 'Shoes'],
  ];
  // these can be left out: the creature starts bare, with its own eyes
  const NONE = { eyes: 'Its own eyes', hair: 'No hair', glasses: 'No glasses', top: 'No top', legs: 'No bottoms', shoes: 'Barefoot' };
  const START = { head: 'bat', eyes: '', hair: '', glasses: '', top: '', legs: '', shoes: '' };
  const LOCKED = { // the golden tickets; the pieces of the chapters and the glasses: rewards.js, hint()
    ticket1: 'Find all the golden tickets of the 1st year!',
    ticket2: 'Find all the golden tickets of the 2nd year!',
    ticket3: 'Find all the golden tickets of the 3rd year!',
    legend: 'Only for legends: find all the golden tickets of the whole book!',
  };

  /* ---------- the drawing ---------- */
  // Stage: 312 wide; sitting, the edge of the header is at y = 262; standing, the floor is at y = 388.
  const CX = 156, CHIN = 88, HEAD = .8, EYE = 1.12 / 50;
  const VIEW = { sit: '-44 -170 400 570', stand: '-44 -170 400 570' };
  const KNEE = [[110, 234], [201, 235]];
  const find = (kind, id) => P[kind].find(p => p.id === id);
  const mean = (a, b) => (a + b) / 2;
  let serial = 0;

  const image = (name, x, y, w, h, extra = '') =>
    `<image href="img/avatar/${name}.webp" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" ${extra}/>`;
  // a drawing made on the stage: it is already in its place
  const drawn = name => (name ? image(name, ...P.box[name]) : '');
  // a piece of a sheet, placed so that its point (px, py) falls on (x, y)
  const pic = (name, box, s, px, py, x, y, extra) => image(name, x + (box[0] - px) * s, y + (box[1] - py) * s, box[2] * s, box[3] * s, extra);

  function drawHead(state, n) {
    const head = find('head', state.head) || P.head[0];
    const hair = find('hair', state.hair), glasses = find('glasses', state.glasses), eyes = find('eyes', state.eyes) || find('eyes', head.own);
    const s = head.s * HEAD, hx = mean(...head.skull);
    const X = x => CX + (x - hx) * s, Y = y => CHIN + (y - head.chin) * s;
    // Wulf, Aemilia (hers): the whole drawing as it is in the book; without its eyes for other eyes, without its hair for a wig
    const own = head.hers && eyes?.id === head.own, bare = head.hers && (hair?.wig || hair?.whole);
    const face = pic(`head-${head.id}${bare ? '-bare' : head.hers && !own ? '-blank' : ''}`, head.box, s, hx, head.chin, CX, CHIN);
    // Alice's hair (whole): one drawing, all of it behind the shoulders and its front part again over the face
    const long = () => {
      const [l, r, top, brow] = head.top, k = (r - l) * s / hair.w, mid = X(mean(l, r)), y0 = Math.min(Y(brow), Y(top) + (hair.line - hair.top) * k);
      const all = pic(`hair-${hair.id}`, hair.box, k, hair.x, hair.line, mid, y0);
      return n === 'back' ? all : `<clipPath id="${n}f"><polygon points="${hair.front.map((v, i) => (i % 2 ? y0 + (v - hair.line) * k : mid + (v - hair.x) * k).toFixed(1)).join(' ')}"/></clipPath><g clip-path="url(#${n}f)">${all}</g>`;
    };
    if (n === 'back') return hair?.whole ? long() : '';
    const ears = () => (head.ears.length ? `<clipPath id="${n}e">${head.ears.map(e => `<polygon points="${e.map((v, i) => (i % 2 ? Y(v) : X(v)).toFixed(1)).join(' ')}"/>`).join('')}</clipPath><g clip-path="url(#${n}e)">${face}</g>` : '');
    let out = face;
    if (hair?.whole) out += long() + ears();
    else if (hair?.wig) { // the mass behind the head, the fringe stretched over this forehead (drawn 200 wide, from y = 150 to 210)
      const [l, r, top, brow] = head.top, wx = (r - l) * s / 200, tall = (brow - top) * s / 60;
      const wy = Math.max(wx * .78, Math.min(wx * 1.25, tall)), mid = X(mean(l, r));
      const layer = (name, b, sy, y) => image(name, mid + (b[0] - 156) * wx, y + (b[1] - 150) * sy, b[2] * wx, b[3] * sy, 'preserveAspectRatio="none"');
      const y0 = Math.min(Y(top), Y(brow) - 60 * wy); // a low forehead: the fringe stays above the eyes, the hair rises
      out = (hair.back ? layer(`hair-${hair.id}-back`, hair.back, wx, y0) : '') + face + layer(`hair-${hair.id}`, hair.box, wy, y0) + ears();
    } else if (hair) { // a hat
      const hs = (head.skull[1] - head.skull[0]) * s / hair.w;
      out += pic(`hair-${hair.id}`, hair.box, hs, hair.x, hair.crown, CX, Y(head.hairline ?? head.crown));
      out += ears(); // the ears again, so the hat never hides them
    }
    const eye = (i, x, y) => {
      if (own) return bare ? pic(`eyes-${eyes.id}-${i}`, eyes.box[i], s, eyes.at[i * 2], eyes.at[i * 2 + 1], X(x), Y(y)) : '';
      const es = head.r * s * EYE * (eyes.k || 1) * (i ? 1 : head.far || 1); // far: the head is turned, that eye is smaller
      if (!eyes.twin || i) return pic(`eyes-${eyes.id}-${i}`, eyes.box[i], es, eyes.at[i * 2], eyes.at[i * 2 + 1], X(x), Y(y));
      return `<g transform="translate(${(2 * X(x)).toFixed(1)} 0) scale(-1 1)">${pic(`eyes-${eyes.id}-1`, eyes.box[1], es, eyes.at[2], eyes.at[3], X(x), Y(y))}</g>`; // twin: the near eye in the mirror
    };
    if (eyes) out += eye(0, head.eyes[0], head.eyes[1]) + (head.profile ? '' : eye(1, head.eyes[2], head.eyes[3])); // from the side: one eye
    if (eyes && head.eye3) out += eye(0, ...head.eye3);
    if (glasses) {
      const [ax, ay, bx, by] = [X(head.eyes[0]), Y(head.eyes[1]), X(head.eyes[2]), Y(head.eyes[3])];
      const [cx, cy, dx, dy] = glasses.lens;
      let gs = Math.hypot(bx - ax, by - ay) / Math.hypot(dx - cx, dy - cy);
      if (glasses.fit) gs = Math.min(gs, (head.skull[1] - head.skull[0]) * s * 1.32 / glasses.box[2]); // eyes far apart: not much wider than the head
      const turn = (Math.atan2(by - ay, bx - ax) - Math.atan2(dy - cy, dx - cx)) * 180 / Math.PI;
      const mx = mean(ax, bx), my = mean(ay, by);
      out += pic(`glasses-${glasses.id}`, glasses.box, gs, mean(cx, dx), mean(cy, dy), mx, my, `transform="rotate(${turn.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)})"`);
    }
    return out;
  }

  function draw(state, { pose = 'sit', view = VIEW[pose] } = {}) {
    const n = `av${++serial}`;
    const skin = `body-${(find('head', state.head) || P.head[0]).skin || 'light'}`;
    const top = find('top', state.top) || {}, legs = find('legs', state.legs) || {}, shoes = find('shoes', state.shoes) || {};
    const part = (cls, html, [x, y] = [0, 0]) => (html ? `<g class="${cls}" style="transform-origin:${x}px ${y}px">${html}</g>` : '');
    const chest = drawn(top.cloth) + drawn(`${skin}-arms`) + drawn(top.sleeves) + drawn(top.front);
    let body;
    if (pose === 'stand') { // the foot goes into the shoe, the leg into the trousers
      body = part('av-still', drawn(top.back) + drawn(`${skin}-stand`) + drawn(shoes.shoe0) + drawn(shoes.shoe1) + drawn(`${skin}-torso`) + drawn(legs.stand) + chest);
    } else { // the knees come forward, in front of the belly; each leg swings from its knee, a skirt stays still over them
      body = part('av-still', drawn(top.back) + drawn(`${skin}-torso`) + drawn(legs.hip) + chest)
        + [0, 1].map(i => part(`av-leg av-leg${i}`, drawn(`${skin}-sit${i}`) + drawn(shoes[`shoe${i}`]) + drawn(legs[`sit${i}`]), KNEE[i])).join('')
        + part('av-still', drawn(legs.over));
    }
    return `<svg class="av-pic" viewBox="${view}" aria-hidden="true" focusable="false">${part('av-head', drawHead(state, 'back'), [CX, CHIN])}${body}${part('av-head', drawHead(state, n), [CX, CHIN])}</svg>`;
  }

  // the small picture of one piece, for its button
  function thumb(kind, p) {
    if (kind === 'hair' && p.back) {
      const b = [p.back, p.box], x = Math.min(...b.map(v => v[0])), y = Math.min(...b.map(v => v[1]));
      return `<svg viewBox="${x} ${y} ${Math.max(...b.map(v => v[0] + v[2])) - x} ${Math.max(...b.map(v => v[1] + v[3])) - y}" aria-hidden="true" focusable="false">${image(`hair-${p.id}-back`, ...p.back)}${image(`hair-${p.id}`, ...p.box)}</svg>`;
    }
    if (kind === 'hair' || kind === 'glasses') return `<img src="img/avatar/${kind}-${p.id}.webp" alt="">`;
    let html, boxes;
    if (kind === 'head') { html = drawHead({ head: p.id }, 'th'); const s = p.s * HEAD, hx = mean(...p.skull); boxes = [[CX + (p.box[0] - hx) * s, CHIN + (p.box[1] - p.chin) * s, p.box[2] * s, p.box[3] * s]]; }
    else if (kind === 'eyes' && p.twin) { const [x, y, w, h] = p.box[1]; html = image(`eyes-${p.id}-1`, x, y, w, h) + `<g transform="translate(${2 * x - w * .25} 0) scale(-1 1)">${image(`eyes-${p.id}-1`, x, y, w, h)}</g>`; boxes = [[x - w * 1.25, y, w * 2.25, h]]; }
    else if (kind === 'eyes') { html = [0, 1].map(i => image(`eyes-${p.id}-${i}`, ...p.box[i])).join(''); boxes = p.box; }
    else { const names = { top: [p.back, p.cloth, p.sleeves, p.front], legs: [p.stand], shoes: [p.shoe0, p.shoe1] }[kind].filter(Boolean); html = names.map(drawn).join(''); boxes = names.map(x => P.box[x]); }
    const x = Math.min(...boxes.map(b => b[0])), y = Math.min(...boxes.map(b => b[1]));
    const w = Math.max(...boxes.map(b => b[0] + b[2])) - x, h = Math.max(...boxes.map(b => b[1] + b[3])) - y;
    return `<svg viewBox="${[x, y, w, h].map(v => v.toFixed(1)).join(' ')}" aria-hidden="true" focusable="false">${html}</svg>`;
  }

  /* ---------- the saved avatar ---------- */
  const saved = () => window.book.getSaved();
  const won = p => !p.lock || window.book.isAdmin() || (saved()['avatar-unlocked'] || []).includes(p.key);
  KINDS.forEach(([k]) => P[k].forEach(p => { p.key = `${k}-${p.id}`; }));
  const mine = () => ({ ...START, ...saved().avatar });
  const pick = list => list[Math.floor(Math.random() * list.length)];
  function surprise() {
    const s = {};
    const out = { eyes: .4, hair: .25, glasses: .5, top: .05, legs: .05, shoes: .1 }; // how often a piece is left out
    KINDS.forEach(([k]) => { s[k] = Math.random() < (out[k] || 0) ? '' : pick(P[k].filter(won)).id; });
    return s;
  }

  function paintHome() {
    const has = !!saved().avatar;
    const label = has ? 'Change your avatar' : 'Make your avatar';
    seat.innerHTML = draw(mine());
    seat.setAttribute('aria-label', label);
    if (makeBtn) makeBtn.textContent = label;
  }

  /* ---------- the pop-up ---------- */
  let box, state, tab = 'head';
  function build() {
    box = document.createElement('dialog');
    box.className = 'av-panel';
    box.setAttribute('aria-labelledby', 'avTitle');
    box.innerHTML = `
      <div class="av-stage"><div class="av-ledge"></div><div class="av-now"></div></div>
      <div class="av-side">
        <h2 id="avTitle">Make your avatar</h2>
        <div class="av-tabs" role="tablist" aria-label="Parts of the avatar">${KINDS.map(([k, name]) => `<button type="button" role="tab" id="avTab-${k}" aria-controls="avItems" data-tab="${k}">${name}</button>`).join('')}</div>
        <div class="av-items" id="avItems" role="tabpanel" tabindex="-1"></div>
        <p class="av-note" role="status"></p>
        <div class="av-foot">
          <button type="button" class="av-dice">🎲 Surprise me</button>
          <button type="button" class="av-cancel">Cancel</button>
          <button type="button" class="av-save">Save</button>
        </div>
      </div>`;
    document.body.append(box);
    const tabs = [...box.querySelectorAll('[role=tab]')];
    box.addEventListener('click', e => {
      if (e.target === box) { box.close(); return; } // the dark part around the pop-up
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.tab) { tab = b.dataset.tab; paintItems(); }
      else if (b.dataset.id !== undefined) choose(b);
      else if (b.classList.contains('av-dice')) { state = surprise(); paintNow(); paintItems(); }
      else if (b.classList.contains('av-cancel')) box.close();
      else if (b.classList.contains('av-save')) { window.book.setKey('avatar', state); paintHome(); box.close(); }
    });
    box.querySelector('.av-tabs').addEventListener('keydown', e => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      const next = tabs[(tabs.findIndex(t => t.dataset.tab === tab) + d + tabs.length) % tabs.length];
      tab = next.dataset.tab; paintItems(); next.focus();
    });
  }
  function choose(b) {
    const p = find(tab, b.dataset.id);
    if (p && !won(p)) { note(`🔒 ${LOCKED[p.lock] || window.rewards?.hint(p) || ''}`); return; }
    state[tab] = b.dataset.id;
    note('');
    box.querySelectorAll('.av-items button').forEach(x => x.setAttribute('aria-pressed', x === b));
    paintNow();
  }
  const note = t => { box.querySelector('.av-note').textContent = t; };
  const paintNow = () => { box.querySelector('.av-now').innerHTML = draw(state, { pose: 'stand' }); };
  // a prize has the color of its chapter around it: dashed while it is locked, a full line once it is won
  const frame = p => { const c = window.rewards?.colorOf(p); return c ? ` style="--ch:${c}"` : ''; };
  function paintItems() {
    note('');
    box.querySelectorAll('[role=tab]').forEach(t => {
      const on = t.dataset.tab === tab;
      t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
    });
    const items = box.querySelector('.av-items');
    items.setAttribute('aria-labelledby', `avTab-${tab}`);
    items.innerHTML = (NONE[tab] ? `<button type="button" data-id="" aria-pressed="${!state[tab]}"><i aria-hidden="true">✕</i><span>${tab === 'hair' && find('head', state.head)?.hers ? 'Its own hair' : NONE[tab]}</span></button>` : '')
      + P[tab].map(p => `<button type="button" data-id="${p.id}"${frame(p)} aria-pressed="${state[tab] === p.id}"${won(p) ? '' : ' class="locked"'}>${thumb(tab, p)}<span>${won(p) ? '' : '🔒 '}${p.name}</span></button>`).join('');
    items.scrollTop = 0;
  }
  // wear (optional): pieces to try on, { top: 'chef', … }; nothing is saved until the pupil presses Save
  function open(wear) {
    if (!box) build();
    state = { ...mine(), ...(wear instanceof Event ? {} : wear) };
    tab = 'head';
    paintNow(); paintItems();
    box.showModal();
  }
  seat.addEventListener('click', open);
  makeBtn?.addEventListener('click', open);

  /* ---------- first login ---------- */
  // The first time a pupil signs in (and the cloud has no avatar for them) the pop-up opens by itself, once.
  const ASKED = 'libro-avatar-asked';
  let synced = false;
  function firstTime() {
    if (!synced || !window.book.signedIn() || saved().avatar || !document.body.classList.contains('at-home')) return;
    if (document.querySelector('dialog[open]')) return;
    try { if (localStorage.getItem(ASKED)) return; localStorage.setItem(ASKED, '1'); } catch { return; }
    open();
  }
  document.addEventListener('booksync', e => { if (e.detail === 'ok') { synced = true; firstTime(); } });
  document.addEventListener('spreadchange', firstTime);

  window.avatar = {
    draw, // draw(state, { pose: 'sit' | 'stand' }) → the SVG, to show the avatar in other places of the book
    state: mine,
    open,
    thumb,
    pieces: P,
    won,
    unlock(keys) {
      const list = saved()['avatar-unlocked'] || [], more = [keys].flat().filter(k => !list.includes(k));
      if (more.length) window.book.setKey('avatar-unlocked', [...list, ...more]);
    },
  };
  paintHome();
})();
