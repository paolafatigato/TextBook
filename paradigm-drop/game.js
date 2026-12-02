// Paradigm Drop · a story line with a gap, the verbs fall, catch the right one with the basket.
// A mistake (wrong word caught, or the right one missed) freezes the corrected line at the top of the screen:
// the free space, and so the time you have, gets smaller. You lose when the stuck lines reach the basket.
(() => {
  'use strict';
  const D = window.PARADIGM_DROP;
  const $ = id => document.getElementById(id);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const KEY = 'paradigmDrop.v1';
  const store = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* private mode */ } };

  /* ---------- the questions ---------- */
  const regular = b => {
    if (/e$/.test(b)) return b + 'd';
    if (/^[^aeiou]*[aeiou][^aeiouwxy]$/.test(b)) return b + b.slice(-1) + 'ed';   // cut → cutted
    return b + 'ed';
  };
  const third = b => (b === 'be' ? 'is' : /(s|sh|ch|x|z|o)$/.test(b) ? b + 'es' : /[^aeiou]y$/.test(b) ? b.slice(0, -1) + 'ies' : b + 's');
  const ing = b => (b === 'be' ? 'being' : b === 'begin' ? 'beginning' : /[^e]e$/.test(b) ? b.slice(0, -1) + 'ing' : /^[^aeiou]*[aeiou][^aeiouwxy]$/.test(b) ? b + b.slice(-1) + 'ing' : b + 'ing');
  const VERBS = D.verbs.map(v => ({ gang: v[0], base: v[1], past: v[2], pp: v[3], lines: { past: v[4], pp: v[5] }, extra: v[6] || [] }));
  const paradigm = v => (v.base === 'be' ? 'be – was / were – been' : [...new Set([v.base, v.past, v.pp])].join(' – '));
  function optionsFor(v, form) {
    const right = form === 'pp' ? v.pp : v.past;
    const pool = [];
    const add = w => { if (w && !pool.includes(w) && w !== right) pool.push(w); };
    [v.past, v.pp, v.base, ...v.extra].forEach(add);
    add(regular(v.base));
    add(third(v.base)); add(ing(v.base));
    const wrong = pool.slice(0, Math.random() < .17 ? 3 : 2);   // almost always 3 words, now and then 4
    return shuffle([right, ...wrong]);
  }

  /* ---------- screens ---------- */
  const screens = { menu: $('menu'), game: $('game'), over: $('over') };
  const show = name => Object.entries(screens).forEach(([k, e]) => { e.hidden = k !== name; });

  // menu: form, gangs, speed
  const cfg = Object.assign({ form: 'mix', speed: 'normal', gangs: D.gangs.map(g => g.id) }, store.cfg || {});
  if (!['slow', 'normal', 'fast'].includes(cfg.speed)) cfg.speed = 'normal';
  const gangBox = $('gangs');
  D.gangs.forEach(g => {
    const b = el('button', 'chip', `<span>${g.icon}</span> ${g.name}<small>${g.hint}</small>`);
    b.type = 'button'; b.dataset.id = g.id;
    b.addEventListener('click', () => {
      const on = cfg.gangs.includes(g.id);
      cfg.gangs = on ? cfg.gangs.filter(x => x !== g.id) : [...cfg.gangs, g.id];
      paintMenu();
    });
    gangBox.append(b);
  });
  document.querySelectorAll('[data-form]').forEach(b => b.addEventListener('click', () => { cfg.form = b.dataset.form; paintMenu(); }));
  document.querySelectorAll('[data-speed]').forEach(b => b.addEventListener('click', () => { cfg.speed = b.dataset.speed; paintMenu(); }));
  $('allGangs').addEventListener('click', () => { cfg.gangs = D.gangs.map(g => g.id); paintMenu(); });
  $('noGangs').addEventListener('click', () => { cfg.gangs = []; paintMenu(); });
  function paintMenu() {
    gangBox.querySelectorAll('.chip').forEach(b => b.classList.toggle('on', cfg.gangs.includes(b.dataset.id)));
    document.querySelectorAll('[data-form]').forEach(b => b.classList.toggle('on', b.dataset.form === cfg.form));
    document.querySelectorAll('[data-speed]').forEach(b => b.classList.toggle('on', b.dataset.speed === cfg.speed));
    const n = VERBS.filter(v => cfg.gangs.includes(v.gang)).length;
    $('start').disabled = n === 0;
    $('count').textContent = n ? `${n} verb${n > 1 ? 's' : ''}` : 'choose at least one gang';
    $('best').textContent = store.best ? `Best: ${store.best}` : '';
    store.cfg = cfg; save();
  }

  /* ---------- sound (tiny, optional) ---------- */
  let audio = null, muted = !!store.muted;
  const beep = (f, d, type = 'sine', g = .07) => {
    if (muted) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      const o = audio.createOscillator(), a = audio.createGain();
      o.type = type; o.frequency.value = f; a.gain.value = g;
      o.connect(a); a.connect(audio.destination);
      a.gain.exponentialRampToValueAtTime(.0001, audio.currentTime + d);
      o.start(); o.stop(audio.currentTime + d);
    } catch { /* no sound */ }
  };
  const sfx = { ok: () => { beep(660, .12); setTimeout(() => beep(880, .14), 90); }, no: () => beep(150, .35, 'sawtooth', .06), over: () => { beep(300, .25, 'triangle'); setTimeout(() => beep(200, .4, 'triangle'), 200); } };
  const mute = $('mute');
  const paintMute = () => { mute.textContent = muted ? '🔇' : '🔊'; mute.setAttribute('aria-label', muted ? 'Sound off' : 'Sound on'); };
  mute.addEventListener('click', () => { muted = !muted; store.muted = muted; save(); paintMute(); });
  paintMute();

  /* ---------- the game ---------- */
  const laser = $('laser');
  const field = $('field'), top = $('top'), stackEl = $('stack'), activeEl = $('active'), wordsEl = $('words'), basket = $('basket');
  let S = null;       // game state
  let raf = 0, last = 0;

  const SPEEDS = { slow: .45, normal: .75, fast: 1 };
  const dims = () => {
    const r = field.getBoundingClientRect();
    const W = r.width, H = r.height;
    const bw = Math.max(86, Math.min(150, W * .22)), bh = Math.max(34, Math.min(48, H * .08));
    return { W, H, bw, bh, bTop: H - bh - 8 };
  };

  function newGame() {
    const pool = VERBS.filter(v => cfg.gangs.includes(v.gang));
    S = {
      pool, bag: [], score: 0, streak: 0, best: 0, right: 0, wrong: 0, missed: [], stuck: 0,
      words: [], q: null, lock: false, over: false, paused: false, bx: 0, keys: { l: false, r: false }, speedUp: 1,
    };
    stackEl.innerHTML = ''; wordsEl.innerHTML = ''; activeEl.innerHTML = '';
    const d = dims(); S.bx = d.W / 2;
    place(d);
    show('game');
    hud();
    nextRound();
    last = performance.now();
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
  }
  function place(d = dims()) {
    basket.style.width = d.bw + 'px'; basket.style.height = d.bh + 'px';
    basket.style.top = d.bTop + 'px';
    basket.style.left = Math.max(d.bw / 2, Math.min(d.W - d.bw / 2, S.bx)) - d.bw / 2 + 'px';
  }
  // the laser band comes out of the basket: click / tap / space shoots the word that is in it
  function aim(d = dims()) {
    const fallTop = top.offsetHeight;
    laser.style.left = Math.max(d.bw / 2, Math.min(d.W - d.bw / 2, S.bx)) - d.bw / 2 + 'px';
    laser.style.width = d.bw + 'px';
    laser.style.top = fallTop + 'px';
    laser.style.height = Math.max(0, d.bTop - fallTop) + 'px';
  }
  let cool = 0;
  function shoot() {
    if (!S || S.over || S.paused || S.lock || performance.now() < cool) return;
    cool = performance.now() + 260;
    laser.classList.remove('fire'); void laser.offsetWidth; laser.classList.add('fire');
    beep(1100, .09, 'square', .03);
    const d = dims();
    const bl = S.bx - d.bw / 2, br = S.bx + d.bw / 2;
    let hit = null;
    for (const o of S.words) {
      if (o.done) continue;
      const inBeam = o.x + o.cw / 2 > bl + 4 && o.x - o.cw / 2 < br - 4;
      if (inBeam && o.y + o.ch <= d.bTop + 6 && (!hit || o.y > hit.y)) hit = o;
    }
    if (hit) { hit.el.classList.add('zap'); resolve(hit, 'shot'); }
  }
  function hud() {
    $('score').textContent = S.score;
    $('streak').textContent = S.streak;
    $('lvl').textContent = Math.round(S.speedUp * 100) / 100;
    const d = dims();
    const usable = d.bTop - 56 - (d.bh + 90);                       // space with only the active line, down to the losing limit
    const free = Math.max(0, Math.min(1, (d.bTop - top.offsetHeight - (d.bh + 90)) / usable));
    $('space').style.width = free * 100 + '%';
    $('space').classList.toggle('low', free < .3);
  }
  function pick() {
    if (!S.bag.length) S.bag = shuffle(S.pool.map((_, i) => i));
    return S.pool[S.bag.pop()];
  }
  function nextRound() {
    const v = pick();
    const form = cfg.form === 'mix' ? (Math.random() < .5 ? 'past' : 'pp') : cfg.form;
    const right = form === 'pp' ? v.pp : v.past;
    S.q = { v, form, right, options: optionsFor(v, form) };
    const line = v.lines[form];
    activeEl.innerHTML = '';
    if (cfg.form !== 'mix') activeEl.append(el('span', 'tag', form === 'pp' ? 'participle' : 'past simple'));
    activeEl.append(el('span', 'txt', line.replace('___', '<span class="gap">_____</span>')));
    S.q.line = line;
    S.lock = false;
    requestAnimationFrame(() => {
      const d = dims();
      const fallTop = top.offsetHeight;
      if (d.bTop - fallTop < d.bh + 90) return gameOver();
      spawn(d, fallTop);
      hud();
    });
  }
  function spawn(d, fallTop) {
    wordsEl.innerHTML = '';
    S.words = [];
    const n = S.q.options.length;
    const slot = d.W / n;
    const base = d.H * .17 * SPEEDS[cfg.speed] * S.speedUp;
    S.q.options.forEach((w, i) => {
      const c = el('div', 'word', w);
      c.dataset.w = w;
      wordsEl.append(c);
      const cw = c.offsetWidth, ch = c.offsetHeight;
      const x = Math.max(cw / 2 + 4, Math.min(d.W - cw / 2 - 4, slot * (i + .5) + rnd(-slot * .18, slot * .18)));
      const y = fallTop + 6 + rnd(0, 18) + i * 4;
      const o = { el: c, w, x, y, cw, ch, v: base * rnd(.9, 1.12), right: w === S.q.right, done: false };
      c.style.transform = `translate(${x - cw / 2}px, ${y}px)`;
      S.words.push(o);
    });
  }

  function loop(t) {
    raf = requestAnimationFrame(loop);
    if (!S || S.over) return;
    const dt = Math.min(.05, (t - last) / 1000); last = t;
    if (S.paused) return;
    const d = dims();
    // basket: keys
    if (S.keys.l) S.bx -= d.W * 1.1 * dt;
    if (S.keys.r) S.bx += d.W * 1.1 * dt;
    S.bx = Math.max(d.bw / 2, Math.min(d.W - d.bw / 2, S.bx));
    place(d);
    aim(d);
    if (S.lock) return;
    const bl = S.bx - d.bw / 2, br = S.bx + d.bw / 2;
    for (const o of S.words) {
      if (o.done) continue;
      o.y += o.v * dt;
      o.el.style.transform = `translate(${o.x - o.cw / 2}px, ${o.y}px)`;
      const bottom = o.y + o.ch;
      const overlapX = o.x + o.cw / 2 > bl + 4 && o.x - o.cw / 2 < br - 4;
      if (bottom >= d.bTop + 6 && overlapX) { resolve(o, 'caught'); return; }
      if (o.y >= d.bTop + d.bh) {                       // fell on the floor
        o.done = true; o.el.classList.add('gone');
        if (o.right) { resolve(o, 'missed'); return; }
      }
    }
  }

  function resolve(o, how) {
    S.lock = true;
    const ok = (how === 'caught' || how === 'shot') && o.right;
    S.words.forEach(w => { w.el.classList.remove('gone'); if (w.right) w.el.classList.add('right'); });
    if (how !== 'missed' && !o.right) o.el.classList.add('wrong');
    if (how !== 'missed') o.el.classList.add('caught');
    const q = S.q;
    if (ok) {
      S.right++; S.streak++; S.score += 10 + Math.min(S.streak, 10) * 2;
      S.speedUp = Math.min(2, S.speedUp * 1.025);
      activeEl.innerHTML = '';
      activeEl.append(el('span', 'txt good', q.line.replace('___', `<b>${q.right}</b>`)));
      sfx.ok();
    } else {
      S.wrong++; S.streak = 0; S.stuck++;
      if (!S.missed.find(m => m.v === q.v)) S.missed.push({ v: q.v });
      const row = el('div', 'stuck', `<span class="txt">${q.line.replace('___', `<b>${q.right}</b>`)}</span><small>${paradigm(q.v)}</small>`);
      stackEl.append(row);                                // the corrected line stays at the top
      activeEl.innerHTML = '';
      sfx.no();
      field.classList.remove('shake'); void field.offsetWidth; field.classList.add('shake');
    }
    hud();
    setTimeout(() => { if (S && !S.over) nextRound(); }, ok ? 650 : 1100);
  }

  function gameOver() {
    if (!S || S.over) return;
    S.over = true;
    sfx.over();
    wordsEl.innerHTML = '';
    const newBest = S.score > (store.best || 0);
    if (newBest) { store.best = S.score; save(); }
    $('finalScore').textContent = S.score;
    $('finalRight').textContent = S.right;
    $('finalNew').hidden = !newBest;
    const box = $('review');
    box.innerHTML = '';
    const list = S.missed.length ? S.missed : [];
    $('reviewTitle').hidden = !list.length;
    list.forEach(m => box.append(el('div', 'rev', `<b>${m.v.base}</b> ${paradigm(m.v).split(' – ').slice(1).join(' – ')}`)));
    setTimeout(() => show('over'), 900);
  }

  /* ---------- controls ---------- */
  const setX = e => { const r = field.getBoundingClientRect(); if (S) S.bx = e.clientX - r.left; };
  field.addEventListener('pointerdown', e => {
    setX(e);
    try { field.setPointerCapture(e.pointerId); } catch { /* ok */ }
    if (e.pointerType === 'mouse') { aim(); shoot(); }
  });
  field.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) setX(e); });
  field.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') { setX(e); aim(); shoot(); } });
  document.addEventListener('keydown', e => {
    if (!S || screens.game.hidden) return;
    if (e.key === 'ArrowLeft' || e.key === 'a') { S.keys.l = true; e.preventDefault(); }
    if (e.key === 'ArrowRight' || e.key === 'd') { S.keys.r = true; e.preventDefault(); }
    if (e.key === ' ' && !e.repeat) { shoot(); e.preventDefault(); }
    if (e.key === 'p' || e.key === 'Escape') togglePause();
  });
  document.addEventListener('keyup', e => {
    if (!S) return;
    if (e.key === 'ArrowLeft' || e.key === 'a') S.keys.l = false;
    if (e.key === 'ArrowRight' || e.key === 'd') S.keys.r = false;
  });
  function togglePause(force) {
    if (!S || S.over) return;
    S.paused = force != null ? force : !S.paused;
    $('pause').hidden = !S.paused;
    last = performance.now();
  }
  $('pauseBtn').addEventListener('click', () => togglePause());
  $('resume').addEventListener('click', () => togglePause(false));
  $('quit').addEventListener('click', () => { togglePause(false); if (S) S.over = true; paintMenu(); show('menu'); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) togglePause(true); });
  window.addEventListener('resize', () => { if (S && !S.over) { place(); aim(); hud(); } });

  $('start').addEventListener('click', newGame);
  $('again').addEventListener('click', newGame);
  $('toMenu').addEventListener('click', () => { paintMenu(); show('menu'); });
  paintMenu();
  show('menu');
})();
