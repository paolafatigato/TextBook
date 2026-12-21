// Place Quest: a side-scrolling game about prepositions of place.
// ← → walk · ↑ ↓ step to the back / to the front lane · Space jump · E (or H) use: open a chest or a book, switch on a lamp, hide inside a barrel / box / wardrobe
// Levels 1-4: one instruction at a time, the thing is marked.  Levels 5-9: a list in a chest or a book, then it disappears.
(() => {
  'use strict';
  const W = 960, H = 540, GY = 440;
  const LANE_Y = [424, 440, 458], LANE_S = [.9, 1, 1.1];       // back, middle, front
  const IMG = '../img/place-quest/';
  const CS = .62;                                              // size of the character sprites
  const SPEED = 270, JUMP_V = 880, GRAV = 2100, DWELL = .8;
  const FRAMES = 14;
  const $ = id => document.getElementById(id);
  const cv = $('cv'), ctx = cv.getContext('2d');

  /* ---------- saved progress ---------- */
  const KEY = 'place-quest-v1';
  let save = { stars: {}, ch: 0, mute: false };
  try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* private mode */ }
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } };
  const ALL = /[?&]all\b/.test(location.search);               // ?all opens every level and character (for the teacher)
  const finished = () => Object.keys(save.stars).filter(k => save.stars[k]).length;
  const levelOpen = id => { const t = window.Team && Team.levelOpen(id); return t !== null && t !== undefined ? t : (ALL || id === 1 || !!save.stars[id - 1]); };
  const charsOpen = () => ALL ? 9 : Math.min(9, 1 + finished());

  /* ---------- images ---------- */
  const cache = {};
  const loadImg = src => cache[src] || (cache[src] = new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(i); i.src = src; }));
  const objImg = o => o.svg ? loadImg(svgURL(decorSVG(o.img).svg)) : loadImg(o.src || IMG + o.img + '.png');
  const charFrames = c => Promise.all(Array.from({ length: FRAMES }, (_, k) => loadImg(`${IMG}chars/c${c}-${k}.webp`)));

  /* ---------- sound ---------- */
  let ac = null;
  const tone = (f, d, type = 'sine', v = .07, at = 0) => {
    if (save.mute) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
      o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d);
    } catch (e) { /* no audio */ }
  };
  const sfx = {
    jump: () => { tone(380, .12, 'triangle', .05); tone(560, .1, 'triangle', .04, .06); },
    ok: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, .22, 'triangle', .07, i * .08)),
    wrong: () => { tone(220, .2, 'sawtooth', .04); },
    pop: () => tone(700, .08, 'square', .03),
    open: () => [392, 523, 659].forEach((f, i) => tone(f, .3, 'sine', .06, i * .1)),
    win: () => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, .3, 'triangle', .07, i * .11)),
  };

  /* ---------- the stage scales to the window ---------- */
  const stage = $('stage');
  const fit = () => { const s = Math.min(innerWidth / W, innerHeight / H); stage.style.transform = `translate(-50%,-50%) scale(${s})`; };
  addEventListener('resize', fit); fit();

  /* ---------- state ---------- */
  let S = null;          // the level being played
  let screen = 'menu';
  const norm = s => Array.isArray(s) ? (s[1] === 'between' ? { v: s[0], p: 'between', o: s[2], o2: s[3] } : { v: s[0], p: s[1], o: s[2] }) : s;
  const sent = (step) => {
    const nm = k => OBJ[k].name;
    if (step.p === 'between') return `${step.v} <b>between</b> ${nm(step.o)} <b>and</b> ${nm(step.o2)}.`;
    if (step.p === 'use') return `<b>${step.v}</b> ${nm(step.o)}.`;
    return `${step.v} <b>${PREP[step.p]}</b> ${nm(step.o)}.`;
  };
  const sentPlain = step => sent(step).replace(/<\/?b>/g, '');

  /* ---------- screens ---------- */
  function show(name) {
    screen = name;
    for (const id of ['menu', 'loading', 'hud', 'read', 'end', 'touch']) $(id).hidden = true;
    if (name === 'menu') $('menu').hidden = false;
    if (name === 'loading') $('loading').hidden = false;
    if (name === 'play') { $('hud').hidden = false; $('touch').hidden = !matchMedia('(pointer: coarse)').matches; }
    if (name === 'read') { $('hud').hidden = false; $('read').hidden = false; }
    if (name === 'end') { $('hud').hidden = false; $('end').hidden = false; }
  }

  const portraits = {};
  async function buildMenu() {
    const lv = $('levels'); lv.innerHTML = '';
    LEVELS.forEach(L => {
      const open = levelOpen(L.id), st = save.stars[L.id] || 0;
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'lvl' + (open ? '' : ' locked') + (L.mode === 'mission' ? ' mission' : '');
      b.disabled = !open;
      b.innerHTML = `<i>${open ? (L.mode === 'mission' ? '📜' : '🧭') : '🔒'}</i><b>${L.id}</b><span>${L.title}</span><em>${'★'.repeat(st)}${'☆'.repeat(3 - st)}</em>`;
      b.onclick = () => startLevel(L.id);
      lv.append(b);
    });
    const pk = $('chars'); pk.innerHTML = '';
    const n = charsOpen();
    if (save.ch >= n) save.ch = 0;
    CHARS.forEach((name, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'chr' + (i < n ? '' : ' locked') + (i === save.ch ? ' on' : '');
      b.disabled = i >= n;
      b.setAttribute('aria-label', i < n ? name : 'Locked character');
      const im = document.createElement('img'); im.alt = ''; im.src = `${IMG}chars/c${i}-0.webp`;
      b.append(im);
      const sp = document.createElement('span'); sp.textContent = i < n ? name : `Level ${i}`; b.append(sp);
      b.onclick = () => { save.ch = i; persist(); buildMenu(); };
      pk.append(b);
    });
    $('menuNote').textContent = n < 9 ? `Finish a level to unlock a new character (${n}/9).` : 'All the characters are unlocked!';
  }

  /* ---------- starting a level ---------- */
  async function startLevel(id) {
    show('loading');
    const L = LEVELS[id - 1];
    const steps = L.stages ? L.stages.flatMap((st, i) => st.steps.map(s => ({ ...norm(s), stage: i }))) : L.steps.map(norm);
    const keys = [...new Set([...L.objs.map(o => o[0]), ...(L.stages ? L.stages.map(s => s.mission[0]) : [])])];
    const [frames, noteImg] = await Promise.all([charFrames(save.ch), loadImg(svgURL(decorSVG('note').svg)), ...keys.map(k => objImg(OBJ[k]))]);
    const sc = sceneLayers(L.scene);
    const layers = await Promise.all(sc.layers.map(async l => ({ ...l, img: await loadImg(l.url) })));
    const deco = await Promise.all((L.deco || []).map(async d => { const s = decorSVG(d[0]); return { ...d, s, img: await loadImg(svgURL(s.svg)) }; }));
    const objs = [];
    const mk = async (k, x) => {
      const def = OBJ[k], img = await objImg(def);
      return { k, def, img, x, h: def.h, w: def.h * (img.naturalWidth || 100) / (img.naturalHeight || 100) };
    };
    for (const [k, x] of L.objs) objs.push(await mk(k, x));
    const stageObjs = L.stages ? await Promise.all(L.stages.map(async st => { const m = await mk(st.mission[0], st.mission[1]); m.isMission = true; return m; })) : [];
    const mission = stageObjs[0] || null;
    if (mission) objs.push(mission);
    objs.sort((a, b) => a.x - b.x);
    const byKey = {}; objs.forEach(o => { if (!o.def.deco) byKey[o.k] = o; });
    const f0 = frames[0];
    S = {
      L, steps, stageObjs, stage: 0, noteImg, sc, layers, deco, objs, byKey, mission, frames, dark: !!L.dark, light: 0, lightOn: false, carry: false, notes: [], lamp: objs.find(o => o.def.switch) || null, charH: (f0.naturalHeight || 130) * CS,
      cam: 0, t: 0, step: 0, dwell: 0, mistakes: 0, peeks: 0, wrongT: 0, wrongRel: null, toastT: 0,
      opened: !mission, started: false, flash: 0, parts: [], hintT: 0, done: false,
      g: L.guard ? { x: L.guard.x1 - 150, dir: -1, mode: 'walk', t: 0, next: 5, caught: false, alpha: 1 } : null,
      p: { x: L.start, h: 0, vh: 0, lane: 1, ly: LANE_Y[1], face: 1, vx: 0, t: 0, sq: 1, inside: null, on: null, under: null, grounded: true },
    };
    keys_.clear();
    show('play');
    renderHud();
    if (L.story && L.story.intro) openCard(`Level ${L.id} · ${L.title}`, L.story.intro, "Let's go!");
    if (L.guard && !(L.story && L.story.intro)) toast('Dad is at home! If he stops and says “Hmm?”, hide!', 5000);
    if (id === 1) toast('← → walk · ↑ ↓ go to the back or the front · Space jump · E use · run + ↓ slide', 8000);
    if (L.stages && !(L.story && L.story.intro)) toast('Find the ' + kind() + ' and press E next to it!', 6000);
  }

  /* ---------- input ---------- */
  const keys_ = new Set();
  const KEYMAP = { ArrowLeft: 'L', a: 'L', A: 'L', ArrowRight: 'R', d: 'R', D: 'R', ArrowUp: 'U', w: 'U', W: 'U', ArrowDown: 'D', s: 'D', S: 'D', ' ': 'J', e: 'A', E: 'A', h: 'A', H: 'A' };
  addEventListener('keydown', e => {
    const k = KEYMAP[e.key];
    if (screen === 'read' && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); if (!e.repeat) closeRead(); return; }
    if (screen === 'end' && e.key === 'Enter') { e.preventDefault(); $('endMain').click(); return; }
    if (screen !== 'play' || !S) return;
    if (e.key === 'Escape') { show('menu'); buildMenu(); return; }
    if ((e.key === 'p' || e.key === 'P') && S.L.stages && S.opened) { peek(); return; }
    if (!k) return;
    e.preventDefault();
    if (!keys_.has(k) && !e.repeat) press(k);
    keys_.add(k);
  });
  addEventListener('keyup', e => { const k = KEYMAP[e.key]; if (k) keys_.delete(k); });
  addEventListener('blur', () => keys_.clear());
  // touch buttons
  document.querySelectorAll('#touch button').forEach(b => {
    const k = b.dataset.k;
    const down = e => { e.preventDefault(); if (!keys_.has(k)) press(k); keys_.add(k); b.classList.add('on'); };
    const up = e => { e.preventDefault(); keys_.delete(k); b.classList.remove('on'); };
    b.addEventListener('pointerdown', down); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('pointerleave', up);
  });

  function press(k) {
    if (screen !== 'play' || !S) return;
    const p = S.p;
    if (k === 'J') return jump();
    if (k === 'A') return act();
    if (p.inside) return;
    // slide: run and press ↓ together (↓ first, then a direction, also works). Standing still, ↓ still steps to the front.
    if (k === 'D') S.dT = S.t;
    if (k === 'D' && (keys_.has('L') || keys_.has('R'))) return slide();
    if ((k === 'L' || k === 'R') && keys_.has('D') && S.t - (S.dT || -9) < .5) return slide(k);
    if ((k === 'U' || k === 'D') && p.grounded && p.h < 2) {
      const nl = Math.max(0, Math.min(2, p.lane + (k === 'U' ? -1 : 1)));
      if (nl !== p.lane) { p.lane = nl; sfx.pop(); }
    }
  }

  /* ---------- the world ---------- */
  const platX = (o) => [o.x - o.w / 2 + o.def.tx0 * o.w, o.x - o.w / 2 + o.def.tx1 * o.w];
  // Space = jump, always (also from the top of a chest of drawers: a running jump reaches the wardrobe)
  function jump() {
    const p = S.p;
    if (p.inside) return leave();
    if (!p.grounded || p.under) return;
    p.vh = JUMP_V; p.grounded = false; sfx.jump();
  }
  // E (or H) = use what is here: the lamp, the chest / the book, or hide inside a barrel, a box, a wardrobe
  function act() {
    const p = S.p;
    if (p.inside) return leave();
    if (!p.grounded || p.h > 2 || p.lane !== 1) return;
    const st = S.steps[S.step];
    if (S.opened && st && st.p === 'use') { const lo = S.byKey[st.o]; if (Math.abs(p.x - lo.x) < lo.w / 2 + 50) return success(); }
    const m = S.mission;
    if (m && !S.opened && Math.abs(p.x - m.x) < m.w / 2 + 50) return openMission();
    for (const o of S.objs) if (o.def.inside && Math.abs(p.x - o.x) < o.w * .45) { p.inside = o; p.vx = 0; sfx.pop(); S.bounce = { o, t: 0 }; burst(o.x, GY - o.h * .5, 6, '#fff'); return; }
  }
  function slide(dirKey) {
    const p = S.p;
    if (!p.grounded || p.h > 2 || p.inside || p.slide > 0) return;
    const dir = dirKey ? (dirKey === 'R' ? 1 : -1) : keys_.has('R') ? 1 : keys_.has('L') ? -1 : p.face;
    p.face = dir; p.sdir = dir; p.slide = .6; sfx.pop(); burst(p.x, p.ly - 4, 7, '#e8d9b0');
  }
  function leave() {
    const p = S.p, o = p.inside;
    p.inside = null; p.x = o.x + (keys_.has('L') ? -1 : 1) * (o.w / 2 + 26); p.h = 0; p.vh = 0; sfx.pop();
  }

  function update(dt) {
    const p = S.p;
    S.t += dt;
    if (p.inside) {
      if (keys_.has('L') || keys_.has('R')) leave();
    } else {
      let dir = (keys_.has('R') ? 1 : 0) - (keys_.has('L') ? 1 : 0);
      if (p.slide > 0) { dir = p.sdir; p.slide -= dt; }
      const sp = p.slide > 0 ? SPEED * 1.6 : SPEED * (p.under ? .6 : 1);
      p.vx += (dir * sp - p.vx) * Math.min(1, dt * 12);
      if (dir) p.face = dir;
      let nx = Math.max(40, Math.min(S.L.width - 40, p.x + p.vx * dt));
      // a low gap (a bed) can only be entered with a slide: otherwise Frank stops in front of it
      if (p.lane === 1 && p.grounded && p.h < 2 && !(p.slide > 0) && !p.under) for (const o of S.objs) {
        const u = o.def.under; if (!u || u.clear * o.h >= S.charH + 6) continue;
        const a = o.x - o.w / 2 + u.x0 * o.w, b = o.x - o.w / 2 + u.x1 * o.w;
        if ((p.x < a && nx >= a) || (p.x > b && nx <= b)) {
          nx = p.x < a ? a - 1 : b + 1; p.vx = 0;
          if (S.t - (S.hintT || -9) > 5) { S.hintT = S.t; toast('Too low to walk! Run and press <b>↓</b> together to <b>slide</b> under it.', 3500); }
        }
      }
      p.x = nx;
      p.ly += (LANE_Y[p.lane] - p.ly) * Math.min(1, dt * 14);
      // the thing you stand on: only a surface you were above a moment ago
      let sup = 0, on = null;
      if (p.lane === 1) for (const o of S.objs) {
        if (!o.def.top) continue;
        const t = o.def.top * o.h, [x0, x1] = platX(o);
        if (p.x >= x0 && p.x <= x1 && p.h >= t - 1 && t > sup) { sup = t; on = o; }
      }
      p.vh -= GRAV * dt;
      p.h += p.vh * dt;
      if (p.h <= sup) { p.h = sup; if (p.vh < 0) p.vh = 0; }
      p.grounded = p.h <= sup + .5 && p.vh <= 0;
      p.on = p.grounded && sup > 0 ? on : null;
      // crawling under a bed, walking under a table
      p.under = null;
      if (p.grounded && p.h < 2 && p.lane === 1) for (const o of S.objs) {
        const u = o.def.under; if (!u) continue;
        const l = o.x - o.w / 2;
        if (p.x >= l + u.x0 * o.w && p.x <= l + u.x1 * o.w) { p.under = o; p.clear = u.clear * o.h; }
      }
      let target = p.under && p.clear < S.charH + 6 ? Math.max(.4, (p.clear - 4) / S.charH) : 1;
      if (p.slide > 0) target = Math.min(target, .55);
      p.sq += (target - p.sq) * Math.min(1, dt * 14);
      if (p.grounded && Math.abs(p.vx) > 25) p.t += dt;
    }
    S.cam += (Math.max(0, Math.min(S.L.width - W, p.x - W * .4)) - S.cam) * Math.min(1, dt * 4);
    if (S.bounce) { S.bounce.t += dt; if (S.bounce.t > .4) S.bounce = null; }
    if (S.g) guardUpdate(dt);
    judge(dt);
    for (const q of S.parts) { q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 700 * dt; q.life -= dt; q.r += q.vr * dt; }
    S.parts = S.parts.filter(q => q.life > 0);
    if (S.flash > 0) S.flash -= dt;
    if (S.toastT > 0) { S.toastT -= dt * 1000; if (S.toastT <= 0) $('toast').classList.remove('on'); }
  }

  /* ---------- Dad: walks around; when he stops and says "Hmm?" Frank must hide. If he sees the page, he takes it ---------- */
  const GSEE = 540;                                            // how far Dad sees
  const hidden = () => {
    const p = S.p;
    if (p.inside || p.under) return true;
    return p.lane === 0 && S.objs.some(o => !o.def.deco && !o.isMission && Math.abs(p.x - o.x) < o.w * .42 && o.h >= S.charH * .9);
  };
  function guardUpdate(dt) {
    const g = S.g, G = S.L.guard, p = S.p;
    if (g.mode === 'gone') { g.alpha = Math.max(0, g.alpha - dt * .8); return; }
    if (S.done) return;
    g.t += dt;
    if (g.mode === 'walk') {
      g.x += g.dir * 62 * dt;
      if (g.x > G.x1) g.dir = -1; if (g.x < G.x0) g.dir = 1;
      if (S.carry && !S.p.inside && g.t > g.next) { g.mode = 'wonder'; g.t = 0; g.dir = p.x >= g.x ? 1 : -1; sfx.pop(); toast('Dad stops: <b>“Hmm?”</b> Hide now! Go behind something, slide under it or hop inside.', 2600); }
    } else if (g.mode === 'wonder') {
      if (g.t > 1.7) { g.mode = 'look'; g.t = 0; }
    } else if (g.mode === 'look') {
      if (g.t > .9) {
        const d = p.x - g.x, seen = Math.sign(d) === g.dir && Math.abs(d) < GSEE && !hidden();
        if (seen) return guardCaught();
        g.mode = 'walk'; g.t = 0; g.next = 5 + Math.random() * 3; sfx.ok();
        toast('Dad did not see Frank. Phew!', 1800);
      }
    }
  }
  function guardCaught() {
    const g = S.g, G = S.L.guard;
    g.caught = true; g.mode = 'gone'; S.carry = false; S.mistakes += 2; sfx.wrong();
    const pen = G.penalties[Math.floor(Math.random() * G.penalties.length)];
    const add = pen.steps.map(x => ({ ...norm(x), stage: S.stage }));
    S.steps.splice(S.step, 0, ...add);
    S.dwell = 0; S.wrongT = 0; S.wrongRel = null;
    renderHud(true);
    $('readTitle').textContent = 'Dad saw the page!';
    $('readList').hidden = false; $('readBody').hidden = false; $('readBody').textContent = pen.text;
    $('readList').innerHTML = add.map(x => `<li>${sent(x)}${x.why ? ` <span class="why">${x.why}</span>` : ''}</li>`).join('');
    $('readHint').textContent = 'New steps for your list, before the others. Remember them! You cannot see them again.'; $('readHint').hidden = false;
    $('readGo').textContent = 'I remember!';
    S.cardCb = null; show('read');
  }
  // Dad is made of simple shapes, like Frank: white body, dark pencil line, a few flat colours
  function drawGuard() {
    const g = S.g; if (!g || g.alpha <= 0) return;
    const sc = S.charH / 118 * 1.0, y0 = LANE_Y[1] + 2, t = S.t;
    const walking = g.mode === 'walk', sw = walking ? Math.sin(t * 7) : 0, look = g.mode === 'look', wonder = g.mode === 'wonder';
    ctx.save(); ctx.globalAlpha = g.alpha;
    if (wonder || look) {                                   // what Dad sees: a soft yellow cone
      const fx = g.x + g.dir * 18, ey = y0 - 150 * sc;
      const gr = ctx.createLinearGradient(fx, 0, fx + g.dir * GSEE, 0); gr.addColorStop(0, look ? 'rgba(255,230,90,.5)' : 'rgba(255,230,90,.25)'); gr.addColorStop(1, 'rgba(255,230,90,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(fx, ey); ctx.lineTo(fx + g.dir * GSEE, y0 - 280); ctx.lineTo(fx + g.dir * GSEE, y0 + 20); ctx.closePath(); ctx.fill();
    }
    ctx.translate(g.x, y0); ctx.scale(g.dir * sc, sc);
    ctx.lineWidth = 4.5; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = '#2a2a2a';
    const box = (x, y, w, h, r, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); ctx.stroke(); };
    // shadow
    ctx.fillStyle = 'rgba(40,30,20,.2)'; ctx.beginPath(); ctx.ellipse(0, 2, 38, 8, 0, 0, 7); ctx.fill();
    // legs + slippers
    for (const [dx, ph] of [[-14, 1], [14, -1]]) { const lift = Math.max(0, sw * ph) * 8; box(dx - 7, -44 - lift, 14, 42, 6, '#fff'); box(dx - 10 + 6 * (dx > 0 ? 1 : 0), -8 - lift, 24, 12, 6, '#ef7a4b'); }
    // arm behind
    ctx.save(); ctx.translate(-30, -112); ctx.rotate(-sw * .35 + (wonder ? -.4 : 0)); box(-6, 0, 12, 52, 6, '#fff'); ctx.restore();
    // body, shirt, tie
    box(-34, -124, 68, 86, 20, '#fff');
    ctx.fillStyle = '#9fd3d6'; ctx.beginPath(); ctx.moveTo(-34, -96); ctx.quadraticCurveTo(0, -84, 34, -96); ctx.lineTo(34, -78); ctx.quadraticCurveTo(0, -66, -34, -78); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ef7a4b'; ctx.beginPath(); ctx.moveTo(-7, -118); ctx.lineTo(7, -118); ctx.lineTo(10, -70); ctx.lineTo(0, -60); ctx.lineTo(-10, -70); ctx.closePath(); ctx.fill(); ctx.stroke();
    // arm in front
    ctx.save(); ctx.translate(30, -112); ctx.rotate(sw * .35 + (wonder ? -1.1 : 0)); box(-6, 0, 12, 52, 6, '#fff'); ctx.restore();
    // head, hair, ears, glasses, moustache
    const hy = -158;
    ctx.fillStyle = '#fff'; for (const ex of [-31, 31]) { ctx.beginPath(); ctx.arc(ex, hy + 4, 7, 0, 7); ctx.fill(); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(0, hy, 31, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2a2a2a'; ctx.beginPath(); ctx.arc(0, hy - 2, 32, Math.PI * 1.08, Math.PI * 1.92); ctx.lineTo(0, hy - 26); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 3.5; ctx.fillStyle = 'rgba(191,224,226,.5)';
    for (const ex of [-13, 13]) { ctx.beginPath(); ctx.arc(ex, hy + 2, 10, 0, 7); ctx.fill(); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-3, hy + 2); ctx.lineTo(3, hy + 2); ctx.stroke();
    ctx.fillStyle = '#2a2a2a'; const wide = look ? 4.6 : 3; for (const ex of [-13, 13]) { ctx.beginPath(); ctx.arc(ex + 2, hy + 2, wide, 0, 7); ctx.fill(); }
    if (wonder || look) { ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-22, hy - 16); ctx.lineTo(-5, hy - 10); ctx.moveTo(22, hy - 16); ctx.lineTo(5, hy - 10); ctx.stroke(); }
    ctx.fillStyle = '#2a2a2a'; ctx.beginPath(); ctx.ellipse(0, hy + 18, 17, 6, 0, 0, 7); ctx.fill();
    ctx.restore();
    // speech bubble
    if (wonder || look) {
      const txt = look ? '!' : 'Hmm?', bx = g.x, by = y0 - 232 * sc + Math.sin(t * 8) * 3;
      ctx.save(); ctx.font = '700 22px Fredoka, sans-serif'; ctx.textAlign = 'center';
      const tw = ctx.measureText(txt).width + 28;
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2a2a2a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(bx - tw / 2, by - 22, tw, 34, 17); ctx.fill(); ctx.stroke();
      ctx.fillStyle = look ? '#e8195a' : '#2a2a2a'; ctx.fillText(txt, bx, by + 3); ctx.restore();
    }
  }

  /* ---------- what is the player doing in relation to a thing? ---------- */
  function rel(o) {
    const p = S.p;
    if (p.inside === o) return 'in';
    if (p.inside) return null;
    if (p.on === o) return 'on';
    if (p.under === o) return 'under';
    if (!p.grounded || p.h > 2) return null;
    const l = o.x - o.w / 2, r = o.x + o.w / 2;
    if (Math.abs(p.x - o.x) < o.w * .36) return p.lane === 0 ? 'behind' : p.lane === 2 ? 'front' : null;
    const gap = p.x < l ? l - p.x : p.x > r ? p.x - r : -1;
    if (gap >= 0 && gap <= 170) return 'next';
    return null;
  }
  function between(a, b) {
    const p = S.p; if (p.inside || !p.grounded || p.h > 2) return false;
    const [A, B] = a.x < b.x ? [a, b] : [b, a];
    return p.x > A.x + A.w / 2 + 8 && p.x < B.x - B.w / 2 - 8;
  }

  function judge(dt) {
    if (S.done || !S.opened) return;
    const st = S.steps[S.step], p = st.p;
    if (p === 'use') { S.dwell = 0; $('bar').style.width = '0%'; return; }
    const o = S.byKey[st.o];
    const ok = p === 'between' ? between(o, S.byKey[st.o2]) : rel(o) === p;
    S.dwell = ok ? S.dwell + dt : Math.max(0, S.dwell - dt * 2);
    $('bar').style.width = Math.min(100, S.dwell / DWELL * 100) + '%';
    // standing still in a wrong place: say what it is (this is where the learning happens)
    const r = p === 'between' ? null : rel(o);
    if (r && r !== p) {
      S.wrongT += dt;
      if (S.wrongT > 1.2 && S.wrongRel !== r) {
        S.wrongRel = r; S.mistakes++; sfx.wrong();
        const nm = OBJ[st.o].name;
        toast(S.L.mode === 'guide' ? `You are <b>${PREP[r]}</b> ${nm}. Read the instruction again!` : `That is not what the list says! You are <b>${PREP[r]}</b> ${nm}.`, 3200);
      }
    } else { S.wrongT = 0; if (!r) S.wrongRel = null; }
    if (S.dwell >= DWELL) success();
  }

  function success() {
    const p = S.p;
    const st = S.steps[S.step];
    S.dwell = 0; S.wrongT = 0; S.wrongRel = null; S.step++; S.flash = .9;
    burst(p.x, GY - 50, 22, null); sfx.ok();
    let reading = false;
    for (const f of st.fx || []) {
      if (f === 'find') { S.carry = true; toast(`📄 Frank finds <b>page ${S.L.id - 1}</b>!`, 3000); }
      if (f === 'light') { S.lightOn = true; sfx.open(); }
      if (f === 'hide') { S.carry = false; S.notes.push({ x: p.x, y: p.ly - p.h }); toast('Frank hides the page. Nobody can find it!', 3000); }
      if (f === 'read') { reading = true; }
    }
    if (S.step >= S.steps.length) return finish();
    if (S.L.stages && S.steps[S.step].stage !== S.stage) {          // the list is done: a new chest / book appears
      S.stage = S.steps[S.step].stage; S.opened = false; S.mission = S.stageObjs[S.stage];
      S.objs.push(S.mission); S.objs.sort((a, b) => a.x - b.x);
      burst(S.mission.x, GY - S.mission.h, 24, '#ffd84a'); sfx.open();
      toast(`A new list! Find the <b>${kind()}</b> and press E next to it.`, 5000);
    }
    renderHud(true);
    if (reading) setTimeout(() => { if (S && !S.done) openCard(S.L.page.t, S.L.page.x, 'OK, I have read it!'); }, 500);
  }

  function finish() {
    S.done = true; sfx.win();
    const pen = S.mistakes + S.peeks * 2;
    const stars = pen <= 1 ? 3 : pen <= 4 ? 2 : 1;
    const wasNew = !save.stars[S.L.id];
    const before = charsOpen();
    save.stars[S.L.id] = Math.max(save.stars[S.L.id] || 0, stars);
    persist();
    const after = charsOpen();
    const newCh = after > before ? after - 1 : -1;
    setTimeout(() => {
      $('endTitle').textContent = S.L.id === 9 ? 'Quest complete!' : 'Level complete!';
      $('endStory').textContent = (S.L.story && S.L.story.outro) || '';
      const pg = $('endPage'); pg.hidden = !S.L.page;
      if (S.L.page) pg.innerHTML = `<b>${S.L.page.t}</b><br>${S.L.page.x}`;
      $('endStars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
      $('endInfo').textContent = !!S.L.stages
        ? `${S.mistakes} mistake${S.mistakes === 1 ? '' : 's'} · ${S.peeks} peek${S.peeks === 1 ? '' : 's'} at the list`
        : `${S.mistakes} mistake${S.mistakes === 1 ? '' : 's'}`;
      const tc = window.Team && Team.clueFor(S.L.id), ec = $('endClue');
      ec.hidden = !tc;
      if (tc) ec.innerHTML = `🔎 <b>Mia left you these clues</b> · team ${tc.team.name}, PC ${tc.pc}<br>${tc.texts.map(t => `“${t}”`).join('<br>')}<br><small>Remember them! Your teammates have other clues. Now go to “Team race” in the menu and think together.</small>`;
      const nc = $('endNew');
      if (newCh >= 0) {
        nc.hidden = false;
        nc.innerHTML = `<img alt="" src="${IMG}chars/c${newCh}-0.webp"><span>New character: <b>${CHARS[newCh]}</b>!<br><small>You keep your character, unless you want to change.</small></span><button type="button" class="chip" id="useNew">Use it</button>`;
        $('useNew').onclick = () => { save.ch = newCh; persist(); $('useNew').textContent = 'Done!'; $('useNew').disabled = true; };
      } else nc.hidden = true;
      const next = LEVELS[S.L.id];
      $('endMain').textContent = next ? 'Next level' : 'Back to the menu';
      $('endMain').onclick = () => next ? startLevel(next.id) : (show('menu'), buildMenu());
      show('end');
      $('hud').hidden = true;
    }, 900);
  }

  const kind = () => (S.stageObjs[S.stage] && S.stageObjs[S.stage].k === 'book') ? 'book' : 'chest';
  /* ---------- the mission list ---------- */
  function openMission() {
    S.opened = true; sfx.open();
    burst(S.mission.x, GY - S.mission.h, 18, '#ffd84a');
    openRead(false);
  }
  function openRead(isPeek) {
    $('readTitle').textContent = isPeek ? 'Your list again' : (S.L.stages[S.stage].title || (kind() === 'book' ? 'The book says…' : 'The chest says…'));
    $('readList').hidden = false; $('readBody').hidden = true;
    $('readList').innerHTML = S.steps.map((s, i) => s.stage === S.stage ? `<li class="${i < S.step ? 'done' : ''}">${sent(s)}${s.why ? ` <span class="why">${s.why}</span>` : ''}</li>` : '').join('');
    $('readHint').textContent = isPeek ? 'Peeking costs you points. Remember the list this time!' : 'Read it carefully and remember it. After you close it, you cannot see it again!';
    $('readHint').hidden = false;
    $('readGo').textContent = isPeek ? 'Back to the game' : 'I remember!';
    S.cardCb = null;
    show('read');
  }
  // a card with a story or a page of the notebook
  function openCard(title, text, btn) {
    $('readTitle').textContent = title;
    $('readList').hidden = true; $('readBody').hidden = false; $('readBody').textContent = text;
    $('readHint').hidden = true;
    $('readGo').textContent = btn;
    S.cardCb = S.mission && !S.opened ? () => toast('Find the ' + kind() + ' and press E next to it!', 6000) : null;
    show('read');
  }
  function closeRead() { const cb = S && S.cardCb; if (S) S.cardCb = null; show('play'); renderHud(); keys_.clear(); if (cb) cb(); }
  function peek() { S.peeks++; openRead(true); }
  $('readGo').onclick = closeRead;
  $('peek').onclick = () => { if (S && S.opened && S.L.stages && screen === 'play') peek(); };

  /* ---------- the HUD ---------- */
  function renderHud(pop) {
    if (!S) return;
    const L = S.L, n = S.steps.length;
    $('lvlName').textContent = `${L.id} · ${L.title}`;
    const sIdx = S.steps.map((s, i) => s.stage === S.stage ? i : -1).filter(i => i >= 0), k0 = sIdx[0] || 0, kn = sIdx.length;
    $('count').textContent = L.stages ? (S.opened ? `List ${S.stage + 1}/${L.stages.length} · ${Math.min(S.step - k0 + 1, kn)}/${kn}` : `List ${S.stage + 1}/${L.stages.length}`) : `${Math.min(S.step + 1, n)}/${n}`;
    if (L.mode === 'guide') $('instr').innerHTML = sent(S.steps[S.step]);
    else $('instr').innerHTML = S.opened ? `Mission: do the list in order! <small>(step ${S.step + 1})</small>` : `Find the ${kind()} to get ${S.stage ? 'the next list' : 'your mission'}.`;
    $('peek').hidden = !(L.stages && S.opened);
    $('pages').hidden = L.id < 2; $('pages').textContent = '📄 ' + Math.min(8, Math.max(0, L.id - 2 + (S.carry || S.step >= n ? 1 : 0))) + '/8';
    $('banner').classList.toggle('pop', !!pop);
    if (pop) { void $('banner').offsetWidth; $('banner').classList.remove('pop'); $('banner').classList.add('pop'); }
    $('bar').style.width = '0%';
  }
  function toast(html, ms) { const t = $('toast'); t.innerHTML = html; t.classList.add('on'); S.toastT = ms; }
  $('menuBtn').onclick = () => { if (screen === 'play') { show('menu'); buildMenu(); } };
  $('mute').onclick = () => { save.mute = !save.mute; persist(); $('mute').textContent = save.mute ? '🔇' : '🔊'; };
  $('mute').textContent = save.mute ? '🔇' : '🔊';

  /* ---------- drawing ---------- */
  function burst(x, y, n, col) {
    const cols = ['#f06054', '#ffd84a', '#8e3db5', '#58b9a8', '#f6a8a0', '#ffffff'];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = 120 + Math.random() * 260;
      S.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 180, life: .8 + Math.random() * .6, r: Math.random() * 6, vr: Math.random() * 8 - 4, c: col || cols[i % cols.length], s: 5 + Math.random() * 6 });
    }
  }

  let grainPat = null;
  { const gi = new Image(); gi.onload = () => { grainPat = ctx.createPattern(gi, 'repeat'); }; gi.src = GRAIN_URL; }
  function drawBack() {
    const sc = S.sc;
    const g = ctx.createLinearGradient(0, 0, 0, GY); g.addColorStop(0, sc.sky[0]); g.addColorStop(1, sc.sky[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (const l of S.layers) {
      const iw = l.img.naturalWidth || 960;
      let x = -((S.cam * l.speed) % iw);
      for (; x < W; x += iw) ctx.drawImage(l.img, Math.round(x), l.y);
      if (l.y + (l.img.naturalHeight || 0) < H && l.speed === 1 && l.y > 0) { /* ground tile already reaches the bottom */ }
    }
    if (grainPat) { ctx.globalAlpha = .22; ctx.fillStyle = grainPat; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }   // paper grain on the background only
    // the floor / ground of the world beyond the tile is always covered by the tile (tile height reaches the bottom)
  }

  function charPos(p) { return p.ly - p.h; }
  function drawChar(p) {
    if (p.inside) return;
    const ls = LANE_S[p.lane] * (1 + (p.ly - LANE_Y[1]) * 0.0); // the lane scale follows the lane position smoothly
    const t = (p.ly - LANE_Y[0]) / (LANE_Y[2] - LANE_Y[0]);      // 0 back … 1 front
    const sc = .9 + t * .2;
    // shadow
    ctx.fillStyle = 'rgba(40,30,20,.2)';
    ctx.beginPath(); ctx.ellipse(p.x, p.ly + 1, 30 * sc * (1 - Math.min(.5, p.h / 400)), 7 * sc, 0, 0, 7); ctx.fill();
    let k = 0;
    if (!p.grounded) k = 5;
    else if (Math.abs(p.vx) > 25) k = Math.floor(p.t * 14) % FRAMES;
    const im = S.frames[k];
    if (!im || !im.naturalWidth) return;
    const w = im.naturalWidth * CS * sc, h = im.naturalHeight * CS * sc;
    const sq = p.sq, sx = 1 + (1 - sq) * .55;
    ctx.save();
    ctx.translate(p.x, p.ly - p.h);
    ctx.scale(p.face * sx, sq);
    ctx.drawImage(im, -w / 2, -h, w, h);
    ctx.restore();
  }

  function drawObj(o) {
    const sh = S.bounce && S.bounce.o === o ? 1 + Math.sin(S.bounce.t * 25) * .04 * (1 - S.bounce.t / .4) : 1;
    ctx.save();
    ctx.translate(o.x, GY); ctx.scale(sh, 1 / sh * (sh > 1 ? 1 : 1));
    ctx.drawImage(o.img, -o.w / 2, -o.h, o.w, o.h);
    ctx.restore();
    if (S.p.inside === o) { // two eyes peeking out
      const ey = GY - o.h * .55, bl = (Math.floor(S.t * 2.2) % 5 === 0) ? .2 : 1;
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2a2a2a'; ctx.lineWidth = 3;
      for (const dx of [-11, 11]) { ctx.beginPath(); ctx.ellipse(o.x + dx, ey, 9, 11 * bl, 0, 0, 7); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = '#2a2a2a';
      for (const dx of [-9, 13]) { ctx.beginPath(); ctx.arc(o.x + dx, ey, 3.5, 0, 7); ctx.fill(); }
    }
  }

  function draw() {
    drawBack();
    const p = S.p;
    ctx.save(); ctx.translate(-Math.round(S.cam), 0);
    // things hung on the wall, rugs on the floor
    for (const d of S.deco) {
      const w = d.s.w, h = d.s.h;
      if (d.s.floor) ctx.drawImage(d.img, d[1] - w / 2, LANE_Y[1] - h / 2 + 4, w, h);
      else ctx.drawImage(d.img, d[1] - w / 2, d[2], w, h);
    }
    const backL = p.ly < LANE_Y[1] - 4, frontL = p.ly > LANE_Y[1] + 4;
    if (backL) drawChar(p);
    if (!backL && !frontL && p.under) drawChar(p);       // crawling under: behind the bed / the table
    for (const o of S.objs) drawObj(o);
    drawGuard();
    if (!backL && !frontL && !p.under) drawChar(p);
    if (frontL) drawChar(p);
    // the arrows that mark the target of the instruction
    if (S.L.mode === 'guide' && !S.done) {
      const st = S.steps[S.step];
      for (const k of st.p === 'between' ? [st.o, st.o2] : [st.o]) {
        const o = S.byKey[k]; const y = GY - o.h - 26 + Math.sin(S.t * 5) * 7;
        ctx.fillStyle = '#f06054'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(o.x, y + 22); ctx.lineTo(o.x - 16, y - 4); ctx.lineTo(o.x + 16, y - 4); ctx.closePath(); ctx.stroke(); ctx.fill();
      }
    }
    // "press Space" above the chest / the book
    if (S.mission && !S.opened) {
      const m = S.mission, near = Math.abs(p.x - m.x) < m.w / 2 + 50;
      const y = GY - m.h - 34 + Math.sin(S.t * 5) * 5;
      ctx.font = '700 20px Fredoka, sans-serif'; ctx.textAlign = 'center';
      const txt = near ? 'Press E' : '?';
      const tw = ctx.measureText(txt).width + 26;
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2a2a2a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(m.x - tw / 2, y - 20, tw, 32, 16); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f06054'; ctx.fillText(txt, m.x, y + 3);
    }
    // the lamp: "Press SPACE"
    const stu = S.steps[S.step];
    if (S.opened && stu && stu.p === 'use' && !S.done) {
      const lo = S.byKey[stu.o], near = Math.abs(p.x - lo.x) < lo.w / 2 + 50, y = GY - lo.h - 30 + Math.sin(S.t * 5) * 5;
      ctx.font = '700 20px Fredoka, sans-serif'; ctx.textAlign = 'center';
      const txt = near ? 'Press E' : '💡', tw = ctx.measureText(txt).width + 26;
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#2a2a2a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(lo.x - tw / 2, y - 20, tw, 32, 16); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f06054'; ctx.fillText(txt, lo.x, y + 3);
    }
    // the page: hidden on a wardrobe, or in Frank's hands
    for (const n of S.notes) ctx.drawImage(S.noteImg, n.x - 17, n.y - 40, 34, 40);
    if (S.carry && !p.inside) ctx.drawImage(S.noteImg, p.x - 17, p.ly - p.h - S.charH * p.sq - 42 + Math.sin(S.t * 6) * 3, 34, 40);
    for (const q of S.parts) { ctx.save(); ctx.globalAlpha = Math.min(1, q.life * 2); ctx.translate(q.x, q.y); ctx.rotate(q.r); ctx.fillStyle = q.c; ctx.fillRect(-q.s / 2, -q.s / 3, q.s, q.s * .66); ctx.restore(); }
    ctx.restore();
    if (S.dark) drawDark();
  }
  // night: everything is dark, only a small circle around Frank is lit, until the lamp is on
  function drawDark() {
    const dk = S.dkc || (S.dkc = Object.assign(document.createElement('canvas'), { width: W, height: H })), d = dk.getContext('2d'), p = S.p;
    const hole = (x, y, r, a) => { const g = d.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = g; d.fillRect(x - r, y - r, r * 2, r * 2); };
    d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, W, H);
    d.fillStyle = 'rgba(10,14,58,.66)'; d.fillRect(0, 0, W, H);
    d.globalCompositeOperation = 'destination-out';
    hole(p.x - S.cam, p.ly - 45, 150, .75);
    S.light += ((S.lightOn ? 1 : 0) - S.light) * .04;
    if (S.lamp && S.light > .01) hole(S.lamp.x - S.cam, GY - S.lamp.h * .7, 640, .98 * S.light);
    ctx.drawImage(dk, 0, 0);
    if (S.lamp && S.light > .01) {
      const x = S.lamp.x - S.cam, y = GY - S.lamp.h * .75, g = ctx.createRadialGradient(x, y, 0, x, y, 260);
      g.addColorStop(0, `rgba(255,214,110,${.35 * S.light})`); g.addColorStop(1, 'rgba(255,214,110,0)');
      ctx.fillStyle = g; ctx.fillRect(x - 260, y - 260, 520, 520);
    }
  }

  /* ---------- the loop ---------- */
  let last = 0;
  function frame(t) {
    const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
    if (S && (screen === 'play' || screen === 'end')) { if (screen === 'play') update(dt); draw(); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  $('howBtn').onclick = () => { $('how').hidden = !$('how').hidden; };
  $('endMenu').onclick = () => { show('menu'); buildMenu(); };
  $('endAgain').onclick = () => startLevel(S.L.id);
  buildMenu();
  show('menu');
  window.__pq = { get S() { return S; }, keys_, startLevel, press, show, buildMenu };
})();
