/**
 * SOLITERARY - interface. The rules are in engine.js, the stories in stories.js.
 * Click a sentence and then where it goes (or drag it); double-click sends it to its story pile.
 */
(() => {
  'use strict';
  const E = StoryEngine;
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const SEEN_KEY = 'soliterary-seen';

  let games = [];          // the 4 stories of this deal: { id, title, emoji, lines }
  let S = null;            // the state of the table
  let visited = new Set(), hist = [], moves = 0, sel = null, drag = null, won = false;
  let classMode = null;     // a class game (class.js): { hooks: { change(info), win(info) } }
  let msgTimer = 0, hintTimer = 0;
  const LEVEL_KEY = 'soliterary-level';
  const level = 'medium';       // easy and hard are switched off for now (their texts are still in levels.js / stories.js)
  let dim = { down: 14 };
  let t0 = 0, tEnd = 0, clockTimer = 0;     // the clock starts with the first move (or at "Go!" in a challenge)
  const elapsed = () => (t0 ? ((tEnd || Date.now()) - t0) / 1000 : 0);
  const tickClock = () => { const el = $('clock'); if (el) el.textContent = Progress.fmt(elapsed()); };
  let tutorial = false;     // the guided tutorial (tutorial.js) is running on a fixed deal: no clock, no stats
  function startClock() { if (t0 || tutorial) return; t0 = Date.now(); Progress.recordStart(); clockTimer = setInterval(tickClock, 500); }
  function stopClock() { clearInterval(clockTimer); t0 = 0; tEnd = 0; }

  // ------------------------------------------------------------ choosing the stories (the ones not played yet come first)
  const readSeen = () => { try { return JSON.parse(localStorage.getItem(SEEN_KEY)) || []; } catch (e) { return []; } };
  const writeSeen = a => { try { localStorage.setItem(SEEN_KEY, JSON.stringify(a)); } catch (e) { /* no storage: fine */ } };

  // the stories the player has completed (cloud.js merges this list with the account's one)
  const SOLVED_KEY = 'soliterary-solved';
  const readSolved = () => { try { return JSON.parse(localStorage.getItem(SOLVED_KEY)) || []; } catch (e) { return []; } };
  function markSolved(id) {
    const a = readSolved();
    if (a.includes(id)) return;
    a.push(id);
    try { localStorage.setItem(SOLVED_KEY, JSON.stringify(a)); } catch (e) { /* no storage: fine */ }
    window.dispatchEvent(new CustomEvent('soliterary:solved', { detail: id }));
  }
  // conquered = the exercises of the story were passed (cloud.js saves the list in the account)
  const CONQ_KEY = 'soliterary-conquered';
  const readConquered = () => { try { return JSON.parse(localStorage.getItem(CONQ_KEY)) || []; } catch (e) { return []; } };
  function markConquered(id) {
    const a = readConquered();
    if (a.includes(id)) return;
    a.push(id);
    try { localStorage.setItem(CONQ_KEY, JSON.stringify(a)); } catch (e) { /* no storage: fine */ }
    window.dispatchEvent(new CustomEvent('soliterary:conquered', { detail: id }));
  }
  window.addEventListener('soliterary:synced', () => { if (S) renderDrawer(); });

  // the home page can open the game with ?stories=a,b,c (stories chosen by the player) and ?cat=authors:Oscar Wilde (new stories come from this category)
  const params = new URLSearchParams(location.search);
  const mode = params.get('week') !== null ? 'weekly' : params.get('duel') ? 'duel' : params.get('room') ? 'room' : '';
  function catIds() {
    if (params.get('deck') === 'giulia' && window.GIULIA_IDS) return window.GIULIA_IDS;
    const room = params.get('set') && window.Rooms && Rooms.get(params.get('set'));       // a theme room (rooms.js): only its stories
    if (room) return room.ids;
    const c = params.get('cat'); if (!c) return null;
    const k = c.split(':')[0], g = window.CATALOG && CATALOG.group(k, c.slice(k.length + 1));
    return g ? g.ids : null;
  }
  // Giulia's deck: only her stories, two of 12 cards and two of 11 in the order 12, 11, 12, 11 (her birthday, 12/11).
  // Stories she already finished come back only when there are no new ones of that length.
  function giuliaGames() {
    const pool = STORIES.filter(s => window.GIULIA_IDS.includes(s.id)), done = new Set(Progress.solved());       // like a Pro player: a finished story comes back only when all the others are done
    const take = (list, n) => E.shuffle(list.filter(s => !done.has(s.id))).concat(E.shuffle(list.filter(s => done.has(s.id)))).slice(0, n);
    const twelve = take(pool.filter(s => s.sets[level].length === 12), 2), eleven = take(pool.filter(s => s.sets[level].length === 11), 2);
    const four = twelve.length === 2 && eleven.length === 2 ? [twelve[0], eleven[0], twelve[1], eleven[1]] : take(pool, 4);
    return four.map(g => Object.assign({}, g));
  }
  function pickStories(first) {
    if (params.get('deck') === 'giulia' && window.GIULIA_IDS) { games = giuliaGames(); applyLevel(); return; }
    const pool = catIds(), base = pool ? STORIES.filter(s => pool.includes(s.id)) : STORIES;
    const chosen = first ? (params.get('stories') || '').split(',').filter((id, i, a) => STORIES.some(s => s.id === id) && a.indexOf(id) === i).slice(0, 4) : [];
    const need = 4 - chosen.length;
    // free player: always random, a story already conquered can come back. Pro player: a conquered story never comes back in a
    // normal game (stories unlocked but not conquered, or started, can); it only returns in challenges, duels and rooms, which are the same for everybody
    const inRoom = !!(params.get('set') && window.Rooms && Rooms.get(params.get('set')));       // in a theme room everybody leaves out the conquered stories: you play to conquer the rest
    const done = new Set(Progress.isPro() || inRoom ? Progress.conquered() : []);      // Pro: only the CONQUERED stories stay out (an unlocked one can still come)
    const ok = s => !chosen.includes(s.id) && !done.has(s.id);
    const tiers = inRoom ? [base.filter(ok), base.filter(s => !chosen.includes(s.id)), STORIES.filter(ok)] : [base.filter(ok), STORIES.filter(ok), STORIES.filter(s => !chosen.includes(s.id))];     // the category first, then the others, and only when everything is done the finished ones
    const extra = [];
    tiers.forEach(t => E.shuffle(t.slice()).forEach(s => { if (extra.length < need && !extra.includes(s)) extra.push(s); }));
    games = E.shuffle(chosen.map(id => STORIES.find(s => s.id === id)).concat(extra)).map(g => Object.assign({}, g));
    applyLevel();
  }

  // every story has its text for the three levels (levels.js): the cards show the one of the chosen level
  function applyLevel() {
    games.forEach(g => { g.lines = g.sets[level]; });
    E.setLens(games.map(g => g.lines.length));       // 10 cards each, or 12/11/12/11 in Giulia's deck
    // medium: on the columns, two halves that make a good sentence together fit even from different stories
    E.cfg.compat = (x, y) => midFits(games, x, y);
    document.body.classList.remove('lvl-easy', 'lvl-medium', 'lvl-hard');
    document.body.classList.add('lvl-' + level);
    document.querySelectorAll('.lvl').forEach(b => b.classList.toggle('on', b.dataset.level === level));
  }

  function newStories(first) { pickStories(first === true); dealAgain(); }

  // ------------------------------------------------------------ class game (class.js): the same deal for everybody
  const info = () => ({ moves, piles: S ? S.found.reduce((a, b) => a + b, 0) : 0, won, time: Math.round(elapsed() * 10) / 10 });
  function mulberry32(a) {              // a seed gives always the same numbers: every device makes the same deal
    return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  window.SSGame = {
    stories: () => STORIES,
    info,
    debugState: () => S,        // for the tests
    startClass(ids, seed, hooks) {
      if (ids.some(id => !STORIES.some(s => s.id === id))) return false;       // this device does not know one of the stories
      classMode = { hooks: hooks || {} };
      document.body.classList.add('class-mode');
      games = ids.map(id => Object.assign({}, STORIES.find(s => s.id === id)));
      applyLevel();
      S = E.winnableDeal(mulberry32(seed));
      hist = []; visited = new Set(); moves = 0; sel = null; won = false; stopClock();
      $('modal').hidden = true; say('');
      render();
      return true;
    },
    // the guided tutorial: the stories and a table made by tutorial.js (the same rules, the same cards and the same drawing as a real game)
    startTutorial(ids, st) {
      tutorial = true; document.body.classList.add('tutorial');
      games = ids.map(id => Object.assign({}, STORIES.find(s => s.id === id)));
      applyLevel();
      S = st; hist = []; visited = new Set(); moves = 0; sel = null; won = false; stopClock();
      $('modal').hidden = true; say('');
      render();
    },
    endTutorial() { tutorial = false; document.body.classList.remove('tutorial'); newStories(); },
    leaveClass() { classMode = null; document.body.classList.remove('class-mode'); newStories(); },
  };
  function dealAgain() {
    S = E.winnableDeal();
    hist = []; visited = new Set(); moves = 0; sel = null; won = false; stopClock();
    $('modal').hidden = true; $('modal').classList.remove('lock');
    say('');
    render();
  }

  // ------------------------------------------------------------ messages
  function say(t, ms) {
    const m = $('msg');
    clearTimeout(msgTimer);
    if (!t) { m.classList.remove('show'); return; }
    m.textContent = t; m.classList.add('show');
    msgTimer = setTimeout(() => m.classList.remove('show'), ms || 3200);
  }
  function read(c) {
    const r = $('reader');
    if (c === null || c === undefined) { r.textContent = TOUCH ? 'Tap a card: its sentence appears here in big letters.' : 'Point at a sentence to read it in big letters.'; r.classList.add('hole'); return; }
    r.classList.remove('hole');
    r.textContent = games[E.story(c)].lines[E.beat(c) - 1];
  }

  // ------------------------------------------------------------ size
  function size() {
    const t = $('table'), root = document.documentElement.style;
    // phones in portrait ("tiny"): all 7 columns fit, the cards are small (emoji + first words) and a tap shows the sentence in big letters at the bottom.
    // phones on their side and bigger screens: the cards are readable and the table fits (or scrolls a little)
    const phone = innerWidth < 700 || innerHeight < 520, tiny = innerWidth < 560, minCw = tiny ? 40 : phone ? 92 : 124;
    document.body.classList.toggle('phone', phone); document.body.classList.toggle('tiny', tiny);
    const W = Math.max(t.clientWidth - (tiny ? 12 : 24), 7 * minCw + 6 * 8);
    const gap = tiny ? 4 : Math.max(phone ? 6 : 8, Math.min(16, W * 0.012));
    const cw = Math.max(minCw, Math.min(190, (W - 6 * gap) / 7));
    const fs = tiny ? 8.5 : Math.max(11.5, Math.min(14.5, cw * 0.075)), lh = tiny ? 10 : fs * 1.25;
    const strip = tiny ? 27 : Math.round(lh * 3 + 14), ch = tiny ? 74 : Math.round(strip + lh + 10);
    dim = { down: tiny ? 5 : Math.round(cw * 0.085), strip, ch };
    root.setProperty('--cw', cw + 'px'); root.setProperty('--ch', ch + 'px'); root.setProperty('--gap', gap + 'px');
    root.setProperty('--fs', fs + 'px'); root.setProperty('--lh', lh + 'px'); root.setProperty('--strip', strip + 'px');
  }

  // ------------------------------------------------------------ drawing
  const TOUCH = matchMedia('(pointer: coarse)').matches;      // fingers tap (drag and drop does not work well there)
  const card = (c, o = {}) => {
    const g = games[E.story(c)];
    return `<div class="card c${E.story(c)}${o.cut ? ' cut' : ''}${o.sel ? ' sel' : ''}${o.good !== undefined ? ' good r' + o.good : ''}" data-c="${c}"${o.i !== undefined ? ` data-i="${o.i}"` : ''}
      ${o.top !== undefined ? `style="top:${o.top}px;z-index:${o.z || 1}"` : ''} ${TOUCH ? '' : 'draggable="true"'}><i class="em">${g.emoji}</i><span class="tx">${esc(g.lines[E.beat(c) - 1])}</span></div>`;
  };
  const back = (top, z) => `<div class="card back" style="top:${top || 0}px;z-index:${z || 1}"></div>`;

  function render() {
    size();
    const wasteTop = S.waste.length ? S.waste[S.waste.length - 1] : null;
    const selWaste = sel && sel.t === 'w';
    let h = '<div class="grid top-row">';
    h += `<div class="pile stock" data-pile="stock" style="grid-column:1">${S.stock.length
      ? back(0) + `<b class="cnt">${S.stock.length}</b>`
      : (S.waste.length ? '<div class="recycle" title="Turn the cards over again">↻</div>' : '')}</div>`;
    h += `<div class="pile waste" data-pile="waste" style="grid-column:2">${wasteTop !== null ? card(wasteTop, { sel: selWaste, top: 0 }) : ''}</div>`;
    for (let i = 0; i < 4; i++) {
      const n = S.found[i], g = games[i];
      const top = n ? E.first(i) + n - 1 : null;
      h += `<div class="pile found c${i}${n === E.len(i) ? ' done' : ''}" data-pile="found:${i}" style="grid-column:${4 + i}">`
        + (n ? card(top, { top: 0 }) + `<b class="cnt">${n}/${E.len(i)}</b>`
             : `<div class="ghost"><em>${g.emoji}</em><small>${esc(g.title)}</small></div>`) + '</div>';
    }
    h += '</div><div class="grid">';
    for (let c = 0; c < E.COLS; c++) {
      const col = S.tab[c];
      let y = 0, inner = '';
      // groups of cards in the right story order (top = first, bottom = next) glow; every group has its own colour,
      // so two good groups put one after the other can't be mistaken for one good pile
      const good = new Map();
      for (let i = S.hid[c], run = 0; i < col.length - 1; i++) {
        if (E.story(col[i]) === E.story(col[i + 1]) && E.beat(col[i + 1]) === E.beat(col[i]) + 1) {
          let j = i; while (j < col.length - 1 && E.story(col[j]) === E.story(col[j + 1]) && E.beat(col[j + 1]) === E.beat(col[j]) + 1) j++;
          for (let k = i; k <= j; k++) good.set(k, run % 3);
          run++; i = j;
        }
      }
      col.forEach((x, i) => {
        if (i < S.hid[c]) { inner += back(y, i + 1); y += dim.down; return; }
        const last = i === col.length - 1;
        const isSel = sel && sel.t === 't' && sel.col === c && i >= sel.idx;
        inner += card(x, { i, top: y, z: i + 1, cut: !last, sel: isSel, good: good.get(i) });
        y += last ? 0 : dim.strip;
      });
      const height = col.length ? y + dim.ch : dim.ch;
      h += `<div class="col${col.length ? '' : ' col-empty'}" data-pile="col:${c}" style="height:${height}px">${inner}</div>`;
    }
    h += '</div>';
    $('board').innerHTML = h;

    visited.add(E.stateKey(S));
    const done = S.found.filter((n, i) => n === E.len(i)).length;
    $('stats').innerHTML = `<span>⏱ <b id="clock">${Progress.fmt(elapsed())}</b></span><span><i class="ic">👆</i><em class="lbl">Moves </em><b>${moves}</b></span><span><i class="ic">📚</i><em class="lbl">Stories </em><b>${done}/4</b></span>`;
    $('undoBtn').disabled = !hist.length;
    renderDrawer();
    read(sel ? (sel.t === 'w' ? S.waste[S.waste.length - 1] : S.tab[sel.col][sel.idx]) : null);
    if (classMode && classMode.hooks.change) classMode.hooks.change(info());
  }

  // a story that comes from a book sends the pupils to the original
  const srcLine = g => g.source ? `<p class="src">📖 Inspired by <b>“${esc(g.source.book)}”</b> by ${esc(g.source.author)}. Read the original!</p>` : '';

  // what is on a story pile so far, as a text
  const told = (g, n) => g.lines.slice(0, n).join(' ') + (n < g.lines.length ? ' …' : '');
  function showStory(i) {
    const g = games[i], n = S.found[i];
    $('modalBox').innerHTML = `<h2>${g.emoji} ${esc(g.title)} <small style="font:700 15px Nunito">${n}/${E.len(i)}</small></h2><div class="story c${i}"><p class="told big">${esc(told(g, n))}</p>${srcLine(g)}</div><div class="row"><button class="btn btn-main" data-action="close">Back to the table</button></div>`;
    $('modal').hidden = false;
  }

  function renderDrawer() {
    $('drawerBody').innerHTML = games.map((g, i) => {
      const n = S.found[i];
      return `<div class="story c${i}"><h3>${g.emoji} ${esc(g.title)} <small>${n}/${E.len(i)}</small></h3>
        ${n ? `<p class="told">${esc(told(g, n))}</p>${n === E.len(i) ? srcLine(g) : ''}` : '<div class="empty">Waiting for the first card…</div>'}</div>`;
    }).join('') + pendingList() + unlockedList();
  }

  // stories of a won game that still wait for their exercises
  function pendingList() {
    const ids = readPending(); if (!ids.length) return '';
    const li = ids.map(id => { const s = STORIES.find(x => x.id === id); return `<li><button class="rd" data-practice="${id}">${s.emoji} ${esc(s.title)} <small>practice</small></button></li>`; }).join('');
    return `<div class="unlocked pending"><h3>📝 Unlocked, not conquered yet: ${ids.length}</h3><p class="none">Read the story and pass its exercises to conquer it.</p><ul class="rdl">${li}</ul>${ids.length > 1 ? '<button class="btn" data-practice="all">📖 Practice them all</button>' : ''}</div>`;
  }

  // all the stories conquered so far (saved in the account when signed in)
  function unlockedList() {
    const ids = readConquered().filter(id => STORIES.some(s => s.id === id));
    const pro = Progress.isPro();       // reading a conquered story again is a Pro feature
    const li = ids.map(id => { const s = STORIES.find(x => x.id === id); return `<li class="cq"><span class="nm">🏵️ ${s.emoji} ${esc(s.title)}</span>${pro ? `<button class="rd" data-read="${id}">read</button>` : ''}</li>`; }).join('');
    const who = window.SoliteraryCloud && window.SoliteraryCloud.user();
    return `<div class="unlocked"><h3>🏵️ Conquered stories: ${ids.length}</h3>
      ${li ? `<ul class="rdl">${li}</ul>` : '<p class="none">Win a game, then pass the exercises: the stories you conquer appear here.</p>'}
      ${pro || !ids.length ? '' : '<p class="none">🔒 Reading your conquered stories again is a Pro feature.</p>'}
      ${window.BookLink && BookLink.signed() ? '' : '<p class="none">Sign in in the book (top right) to keep them forever.</p>'}</div>`;
  }

  // ------------------------------------------------------------ moves
  const snapshot = () => ({ s: JSON.stringify(S), moves });
  function remember() { hist.push(snapshot()); if (hist.length > 300) hist.shift(); }

  function why(x, dest) {
    if (dest.kind === 'found') {
      if (E.story(x) !== dest.i) return 'That sentence belongs to a different story.';
      return 'Not yet: an earlier sentence of this story is still missing.';
    }
    const d = S.tab[dest.i];
    if (!d.length) return '';
    const y = d[d.length - 1];
    if (E.story(x) === E.story(y)) return 'Same story, but another card comes in between.';
    return midWhy(games, y, x);       // the card on the column is above, the moved one goes under it
  }

  function shake(el) { if (!el) return; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }

  function tryMove(from, dest, quiet) {
    const cs = E.cardsOf(S, from);
    if (!cs.length) return false;
    const x = cs[0];
    const to = dest.kind === 'found' ? { t: 'f' } : { t: 't', col: dest.i };
    const ok = !(dest.kind === 'found' && E.story(x) !== dest.i) && E.canMove(S, { from, to });
    if (!ok) {
      if (!quiet) {
        say(cs.length > 1 && dest.kind === 'found' && !E.inOrder(cs) ? 'Only cards in the right story order (golden frame) go to the pile together.' : why(x, dest));
        shake(document.querySelector(`[data-pile="${dest.kind}:${dest.i}"]`));
      }
      return false;
    }
    startClock();
    remember();
    E.apply(S, { from, to });
    moves++; sel = null; clearHint();
    // a finished pile UNLOCKS its story; it is CONQUERED later, by passing its exercises (see below)
    if (!tutorial) S.found.forEach((n, i) => { if (n === E.len(i)) markSolved(games[i].id); });
    const finished = E.won(S) && !won;
    if (finished) { won = true; tEnd = Date.now(); clearInterval(clockTimer); }
    render();
    if (finished) {
      const rec = Progress.recordWin(elapsed(), moves);
      if (classMode && classMode.hooks.win) classMode.hooks.win(Object.assign(info(), { rec }));
      else setTimeout(() => showWin(rec), 500);
    }
    return true;
  }

  function drawCard() {
    sel = null; clearHint();
    remember();
    if (!E.draw(S)) { hist.pop(); return; }
    startClock();
    render();
  }

  function fromOf(el) {                      // which cards does this element mean?
    const c = el.closest('.card'); if (!c || c.classList.contains('back')) return null;
    const pile = c.closest('[data-pile]').dataset.pile.split(':');
    if (pile[0] === 'waste') return { t: 'w' };
    if (pile[0] === 'col') return { t: 't', col: +pile[1], idx: +c.dataset.i };
    return null;                             // the story piles cannot be moved
  }
  const destOf = el => {
    const p = el.closest('[data-pile]'); if (!p) return null;
    const [k, i] = p.dataset.pile.split(':');
    return k === 'found' ? { kind: 'found', i: +i } : k === 'col' ? { kind: 'col', i: +i } : null;
  };

  function onClick(e) {
    const pile = e.target.closest('[data-pile]');
    if (!pile) { sel = null; render(); return; }
    clearHint();
    if (pile.dataset.pile === 'stock') { drawCard(); return; }
    const from = fromOf(e.target), dest = destOf(e.target);
    if (!sel && dest && dest.kind === 'found') { if (S.found[dest.i]) showStory(dest.i); return; }   // click on a story pile: read it
    if (sel) {
      const same = from && from.t === sel.t && from.col === sel.col && from.idx === sel.idx;
      if (same) {                       // a second tap: straight to its story pile if it fits (the phone has no double-click), else deselect
        const x = E.cardsOf(S, sel)[0];
        if (x !== undefined && tryMove(sel, { kind: 'found', i: E.story(x) }, true)) return;
        sel = null; render(); return;
      }
      if (dest && tryMove(sel, dest, !!from)) return;   // when another card was clicked, a failed move just changes the selection
      if (!from) return;
    }
    if (from) { sel = from; render(); }
  }

  function onDouble(e) {                    // double-click: straight to the story pile
    const from = fromOf(e.target); if (!from) return;
    const x = E.cardsOf(S, from)[0];
    if (x === undefined) return;
    sel = null;
    tryMove(from, { kind: 'found', i: E.story(x) });
  }

  // drag and drop (desktop)
  function onDragStart(e) {
    const from = fromOf(e.target);
    if (!from || (from.t === 't' && from.idx < S.hid[from.col])) { e.preventDefault(); return; }
    drag = from; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', 'card');
    clearHint();
  }
  function onDrop(e) {
    e.preventDefault();
    const dest = destOf(e.target);
    if (drag && dest) tryMove(drag, dest);
    drag = null;
  }

  // ------------------------------------------------------------ undo, hint
  function undo() {
    const h = hist.pop(); if (!h) return;
    S = JSON.parse(h.s); moves = classMode ? moves + 1 : h.moves; sel = null; clearHint();   // in a class game an undo counts as a move
    if (!classMode) won = false;
    render();
  }
  function clearHint() { clearTimeout(hintTimer); document.querySelectorAll('.hint').forEach(el => el.classList.remove('hint')); }
  function hint() {
    clearHint();
    if (E.won(S)) return;
    const m = E.hint(S, visited);
    const mark = el => el && el.classList.add('hint');
    const wasteTop = S.waste.length ? S.waste[S.waste.length - 1] : null;
    if (m.from.t === 's' || (m.from.t === 'c' && m.card !== wasteTop)) {
      mark(document.querySelector('[data-pile="stock"]'));
      say('Draw from the stock: a sentence you need is in there.', 4000);
    } else {
      if (m.from.t === 't') mark(document.querySelector(`[data-pile="col:${m.from.col}"] [data-i="${m.from.idx}"]`));
      else mark(document.querySelector('[data-pile="waste"] .card'));
      const x = m.card !== undefined ? m.card : E.cardsOf(S, m.from)[0];
      mark(document.querySelector(m.to.t === 'f' ? `[data-pile="found:${E.story(x)}"]` : `[data-pile="col:${m.to.col}"]`));
      say(m.to.t === 'f' ? 'This sentence can go to its story pile.' : 'Try this move.', 4000);
    }
    hintTimer = setTimeout(clearHint, 3500);
  }

  // ------------------------------------------------------------ windows
  function showRules() {
    if (params.get('deck') === 'giulia') {         // the rules of Giulia's secret deck are in Italian
      $('modalBox').innerHTML = `<h2>Come si gioca</h2>
      <p>Quattro storie si sono mescolate nelle carte. Ogni storia ha il suo <span class="chip c0">colore</span> e la sua emoji. Rimetti ogni frase al suo posto per <b>pulire il tavolo</b>!</p>
      <ul>
        <li><b>I mazzetti delle storie</b> (in alto a destra): costruisci ogni storia dalla <b>prima</b> all’<b>ultima</b> frase. Gli spazi vuoti mostrano quali storie ci sono in questa partita.</li>
        <li><b>Le colonne si leggono dall’alto in basso, come un testo.</b> Metti una carta <b>sotto</b> quella che viene subito <b>prima</b> nella storia. Quando le carte sono nell’ordine giusto si accende una <b>cornice luminosa</b> ✨. Ogni gruppo ha il suo colore: se due gruppi vicini hanno colori diversi, insieme non sono nell’ordine giusto!</li>
        <li><b>Provale insieme:</b> una carta può andare anche sotto una carta di <i>un’altra</i> storia, se le due leggendole di seguito fanno una frase inglese corretta. Ricorda: dopo un <b>punto</b> c’è la <b>lettera maiuscola</b>; dopo una virgola (o niente) la <b>minuscola</b>, a meno che sia un nome. È solo provvisorio: la cornice si accende solo se le carte sono nell’ordine della <i>loro</i> storia. Un gruppo illuminato si sposta tutto insieme e va al suo mazzetto se la sua prima carta è la prossima che serve.</li>
        <li>Puoi spostare un intero gruppo di carte. Quando scopri una carta coperta, si gira.</li>
        <li>Una <b>colonna vuota</b> accetta qualsiasi frase (o gruppo).</li>
        <li>Clicca il <b>mazzo</b> (in alto a sinistra) per pescare una frase. Quando è finito, cliccalo ancora per rigirare le carte.</li>
        <li>Per muovere: clicca una frase e poi il suo posto, oppure trascinala. Il <b>doppio clic</b> la manda al suo mazzetto (sul telefono: tocca di nuovo la carta selezionata).</li>
        <li>Leggi gli indizi! <i>Once upon a time, then, suddenly, after that, the next day, finally…</i> ti dicono quando succedono le cose. La frase che indichi appare a lettere grandi in basso.</li>
        <li>Sei bloccata? Usa <b>Hint</b> (suggerimento) o <b>Undo</b> (annulla). Ogni partita si può risolvere! 💪</li>
        <li>Quando completi una storia, puoi rileggerla nella tua pagina. Buon compleanno, Giulia! 🎂</li>
      </ul>
      <div class="row"><button class="btn btn-main" data-action="close">Giochiamo!</button></div>`;
      $('modal').hidden = false;
      return;
    }
    $('modalBox').innerHTML = `<h2>How to play</h2>
      <p>Four short stories got mixed up in the cards. Each story has its own <span class="chip c0">color</span> and emoji. Put every sentence back in the right order to <b>clear the table</b>!</p>
      <ul>
        <li><b>The story piles</b> (top right): build each story from its <b>first</b> sentence to its <b>last</b>. The empty spaces show which stories are in this deal.</li>
        <li><b>The columns read from top to bottom, like a text.</b> Put a card <b>under</b> the card that comes right <b>before</b> it in the story. When cards are in the right order they get a <b>glowing frame</b> ✨. Every group has its own glow color: if two groups next to each other have different colors, they are not in the right order together!</li>
        <li><b>Try them together:</b> a card can also go under a card of <i>another</i> story if the two make good English one after the other (<i>At lunch, Anna</i> + <i>built a time machine.</i>). Remember: after a <b>full stop</b> comes a <b>capital letter</b>; after a comma (or nothing) a <b>small letter</b>, unless it is a name. It is only temporary: the glow only shines when the cards are in the right order of their <i>own</i> story. A group that glows moves together, and goes to its story pile if its first card is the next one the pile needs.</li>
        <li>You can move a whole group of cards together. When you uncover a face-down card, it turns over.</li>
        <li>An <b>empty column</b> takes any sentence (or group).</li>
        <li>Click the <b>stock</b> (top left) to draw a sentence. When it is empty, click it again to turn the cards over.</li>
        <li>To move: click a sentence and then its place, or drag it. <b>Double-click</b> sends it to its story pile.</li>
        <li>Read the clues! <i>Once upon a time, then, suddenly, after that, the next day, finally…</i> tell you when things happen. The sentence you point at appears in big letters at the bottom.</li>
        <li>Stuck? Use <b>Hint</b> or <b>Undo</b>. Every deal can be solved!</li>
      </ul>
      <div class="row"><button class="btn btn-main" data-action="close">Let’s play</button><button class="btn" data-action="tutorial">👆 Show me, step by step</button></div>`;
    $('modal').hidden = false;
  }
  function showWin(rec) {
    const best = rec ? [rec.time ? '⚡ new fastest time!' : '', rec.moves ? '🎯 new fewest moves!' : ''].filter(Boolean).join(' ') : '';
    const ids = games.map(g => g.id);
    const todo = tutorial ? [] : ids.filter(id => !readConquered().includes(id));      // the ones still to conquer
    $('modalBox').innerHTML = `<h2>🎉 Table cleared in ${Progress.fmt(elapsed())}, ${moves} moves!</h2>
      ${best ? `<p><b>${best}</b></p>` : ''}
      <p>You put all the stories back together: they are <b>unlocked</b>. ${todo.length ? 'Now <b>read them one by one</b> and answer a few questions: a story is <b>conquered</b> only when you pass its exercises.' : 'You had already conquered all of them.'}</p>
      <ul class="pr-conq">${games.map(g => `<li>${g.emoji} ${esc(g.title)}${readConquered().includes(g.id) ? ' 🏵️' : ''}</li>`).join('')}</ul>
      <div class="row">${todo.length ? '<button class="btn btn-main" data-practice="win">📖 Read & practice</button>' : ''}<button class="btn" data-action="new">Play with new stories</button><button class="btn" data-action="close">Later</button><button class="btn" data-bk="close">🏠 Close</button></div>`;
    $('modal').classList.add('lock'); $('modal').hidden = false;       // a click outside does not close it: the exercises are how a story is conquered
    // if the pupil chooses Later, the exercises stay one tap away until the next deal
    const old = document.getElementById('practiceFab'); if (old) old.remove();
    if (todo.length) document.body.insertAdjacentHTML('beforeend', '<button class="btn btn-main" id="practiceFab" data-practice="win">📖 Read & practice: conquer the stories</button>');
  }
  // the button goes away when the pupil starts the exercises or a new deal
  document.addEventListener('click', e => { if (e.target.closest('[data-practice],[data-action="new"],[data-action="again"]') && !e.target.closest('#practiceFab[hidden]')) document.getElementById('practiceFab')?.remove(); }, true);

  // ------------------------------------------------------------ comprehension exercises
  // After a won game the player reads each story and answers a few questions (exercises.js: true/false, fill the gap, multiple choice in
  // a random order). A story is conquered (markSolved) only when enough answers are right. Stories wait here until then.
  // unlocked (table cleared) but not conquered yet: they wait for their exercises
  const readPending = () => { const c = readConquered(); return readSolved().filter(id => STORIES.some(s => s.id === id) && !c.includes(id)); };

  // Rule: ALL the answers must be right. If some are wrong, the player may try those exercises once more; if one is still wrong,
  // the story is not conquered (it stays in the pending list and a later try gets new exercises).
  let pr = null;      // { ids, i, ex, todo: [indexes asked now], k, marks: [true|false|undefined per exercise], round: 1|2, conquered: [ids] }
  const prStory = () => STORIES.find(s => s.id === pr.ids[pr.i]);
  const prColor = () => ' c' + (pr.i % 4);
  const prCur = () => pr.todo[pr.k];
  function startPractice(ids) {
    ids = ids.filter(id => STORIES.some(s => s.id === id));
    if (!ids.length) return;
    $('drawer').classList.remove('open');
    pr = { ids, i: 0, ex: [], todo: [], k: 0, marks: [], round: 1, conquered: [], failed: [] };
    practiceRead();
  }
  function practiceRead() {
    const g = prStory();
    pr.ex = Exercises.make(g); pr.todo = pr.ex.map((_, i) => i); pr.k = 0; pr.marks = []; pr.round = 1;
    lock(`<div class="pr-top"><span>📖 Story ${pr.i + 1} of ${pr.ids.length}</span></div>
      <h2>Read the story</h2>
      <div class="story${prColor()}"><h3>${g.emoji} ${esc(g.title)}</h3><p class="told big">${esc(Exercises.textOf(g))}</p>${srcLine(g)}</div>
      <p class="none">Read it carefully. Then ${pr.ex.length} questions: to conquer the story every answer must be right. If you make a mistake, you can try the wrong ones once more.</p>
      <div class="row"><button class="btn btn-main" data-pr="start">✏️ Questions</button><button class="btn" data-action="close">Later</button></div>`);
  }
  const prDots = () => pr.ex.map((_, i) => (pr.marks[i] === undefined ? (i === prCur() ? '🟡' : '⚪') : pr.marks[i] ? '🟢' : '🔴')).join('');
  const optionsHtml = e => `<div class="pr-opts">${e.options.map((o, i) => `<button class="btn" data-pr="opt" data-v="${i}">${esc(o)}</button>`).join('')}</div>`;
  function practiceAsk() {
    const g = prStory(), e = pr.ex[prCur()];
    let body = '';
    if (e.type === 'tf') {
      body = `<p class="pr-label">True or false?</p><p class="pr-s">${esc(e.q)}</p>
        <div class="pr-opts two"><button class="btn" data-pr="tf" data-v="1">✅ True</button><button class="btn" data-pr="tf" data-v="0">❌ False</button></div>`;
    } else if (e.type === 'mc') {
      body = `<p class="pr-label">Choose the answer</p><p class="pr-s">${esc(e.q)}</p>${e.quote ? `<p class="pr-quote">“${esc(e.quote.replace(/^“|”$/g, ''))}”</p>` : ''}${optionsHtml(e)}`;
    } else {
      body = `<p class="pr-label">Fill the gap</p><p class="pr-s">${esc(e.q).replace('____', '<span class="pr-blank">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;</span>')}</p>${optionsHtml(e)}`;
    }
    const again = pr.round === 2 ? '<span class="pr-label">second try · </span>' : '';
    lock(`<div class="pr-top"><span>${g.emoji} ${esc(g.title)}</span><span class="pr-dots" aria-label="question ${pr.k + 1} of ${pr.todo.length}">${prDots()}</span></div>${again}${body}<div id="prFb"></div>`);
  }
  function practiceAnswer(ok) {
    const e = pr.ex[prCur()];
    pr.marks[prCur()] = ok;
    document.querySelectorAll('#modalBox [data-pr="tf"],#modalBox [data-pr="opt"]').forEach(b => { b.disabled = true; });
    const last = pr.k === pr.todo.length - 1;
    const why = e.type === 'cloze' ? '“' + esc(e.full) + '”' : esc(e.why || '');
    $('prFb').innerHTML = `<div class="pr-fb ${ok ? 'ok' : 'no'}"><b>${ok ? '✅ Right!' : '❌ Not quite.'}</b> ${why}</div>
      <div class="row"><button class="btn btn-main" data-pr="next" id="prNext">${last ? 'See my result' : 'Next →'}</button></div>`;
    const n = $('prNext'); if (n) n.focus();
  }
  function practiceNext() {
    if (pr.k < pr.todo.length - 1) { pr.k++; practiceAsk(); return; }
    practiceResult();
  }
  function practiceResult() {
    const g = prStory(), total = pr.ex.length, wrong = pr.ex.map((_, i) => i).filter(i => !pr.marks[i]), right = total - wrong.length;
    const more = pr.i < pr.ids.length - 1;
    const head = `<div class="pr-top"><span>${g.emoji} ${esc(g.title)}</span><span class="pr-dots">${prDots()}</span></div>`;
    if (!wrong.length) {
      markSolved(g.id); markConquered(g.id); pr.conquered.push(g.id);
      if (S) renderDrawer();
      lock(`${head}<h2>🏆 Story conquered!</h2><p class="pr-score">${right}/${total}</p>
        <p>“${esc(g.title)}” is now part of your collection.</p>
        <div class="row">${more ? '<button class="btn btn-main" data-pr="nextstory">Next story →</button>' : '<button class="btn btn-main" data-pr="finish">Finish</button>'}</div>`);
    } else if (pr.round === 1) {
      lock(`${head}<h2>Almost!</h2><p class="pr-score">${right}/${total}</p>
        <p>${wrong.length === 1 ? 'One answer was' : wrong.length + ' answers were'} wrong. You can try ${wrong.length === 1 ? 'it' : 'them'} again <b>once</b>: with all the answers right, the story is conquered.</p>
        <div class="row"><button class="btn btn-main" data-pr="retry">🔁 Try ${wrong.length === 1 ? 'it' : 'them'} again</button></div>`);
    } else {
      pr.failed.push(g.id);
      lock(`${head}<h2>Not conquered yet</h2><p class="pr-score">${right}/${total}</p>
        <p>Some answers are still wrong, so this story is not conquered. It is waiting in “My stories”: try again later, with new questions.</p>
        <div class="row">${more ? '<button class="btn btn-main" data-pr="nextstory">Next story →</button>' : '<button class="btn btn-main" data-pr="finish">Finish</button>'}<button class="btn" data-action="close">Later</button></div>`);
    }
  }
  function practiceFinish() {
    const got = pr.conquered.map(id => STORIES.find(s => s.id === id)), left = readPending().length;
    lock(`<h2>${got.length ? '🎉 Well done!' : 'Keep practicing!'}</h2>
      ${got.length ? `<p>You conquered ${got.length === 1 ? 'a story' : got.length + ' stories'}:</p><ul class="pr-conq">${got.map(s => `<li>${s.emoji} ${esc(s.title)}</li>`).join('')}</ul>` : '<p>No story conquered this time.</p>'}
      ${left ? `<p class="none">${left} won ${left === 1 ? 'story is' : 'stories are'} still waiting in “My stories”.</p>` : ''}
      <div class="row"><button class="btn btn-main" data-action="new">Play with new stories</button><a class="btn" href="index.html">🏠 Home</a><button class="btn" data-action="close">Close</button></div>`);
    pr = null;
  }
  function practiceClick(b) {
    if (!pr) return;
    const a = b.dataset.pr, e = pr.ex[prCur()];
    if (a === 'start') { practiceAsk(); return; }
    if (a === 'next') { practiceNext(); return; }
    if (a === 'retry') {                       // the second (and last) try: only the wrong exercises
      pr.round = 2; pr.todo = pr.ex.map((_, i) => i).filter(i => !pr.marks[i]); pr.k = 0;
      pr.todo.forEach(i => { pr.marks[i] = undefined; });
      practiceAsk(); return;
    }
    if (a === 'nextstory') { pr.i++; practiceRead(); return; }
    if (a === 'finish') { practiceFinish(); return; }
    if (b.disabled) return;
    if (a === 'tf') {
      const ok = (b.dataset.v === '1') === e.answer;
      b.classList.add(ok ? 'right' : 'wrong');
      if (!ok) document.querySelectorAll('#modalBox [data-pr="tf"]').forEach(x => { if ((x.dataset.v === '1') === e.answer) x.classList.add('right'); });
      practiceAnswer(ok);
    } else if (a === 'opt') {
      const ok = +b.dataset.v === e.answer;
      b.classList.add(ok ? 'right' : 'wrong');
      document.querySelectorAll('#modalBox [data-pr="opt"]')[e.answer].classList.add('right');
      if (e.type === 'cloze') { const bl = document.querySelector('#modalBox .pr-blank'); if (bl) { bl.textContent = e.options[e.answer]; bl.classList.add('filled'); } }
      practiceAnswer(ok);
    }
  }

  function action(a) {
    if (a === 'go') { $('modal').hidden = true; $('modal').classList.remove('lock'); startClock(); render(); return; }
    if (classMode && ['hint', 'again', 'new'].includes(a)) return;      // not in a class game: everybody plays the same deal, without help
    if (a === 'undo') undo();
    else if (a === 'hint') hint();
    else if (a === 'stories') $('drawer').classList.toggle('open');
    else if (a === 'again') dealAgain();
    else if (a === 'new') newStories();
    else if (a === 'rules') showRules();
    else if (a === 'close') { $('modal').hidden = true; $('modal').classList.remove('lock'); }
  }

  // ------------------------------------------------------------ challenges: weekly (?week=2026-W46) and duel (?duel=ID)
  // the same deal for everybody, no help, and the result goes to the cloud (net.js)
  const lock = html => { $('modalBox').innerHTML = html; $('modal').classList.add('lock'); $('modal').hidden = false; };
  const homeBtn = (label) => `<button class="btn" data-bk="close">${label || '🏠 Close'}</button>`;
  const retryBtn = '<button class="btn btn-main" onclick="location.reload()">Try again</button>';
  const fmtT = Progress.fmtT;
  function whenNet() {            // cloud.js and net.js are modules: they arrive a moment after this script
    return new Promise(res => {
      const t = Date.now();
      (function look() {
        if (window.SoliteraryNet && window.SoliteraryCloud) res(window.SoliteraryNet);
        else if (Date.now() - t > 9000) res(null);
        else setTimeout(look, 100);
      })();
    });
  }
  async function startChallenge() {
    lock('<h2>Loading…</h2><p>Getting the challenge ready.</p>');
    const net = await whenNet();
    if (!net) { lock(`<h2>No connection</h2><p>The challenges need the internet. Try again in a moment.</p><div class="row">${retryBtn}${homeBtn()}</div>`); return; }
    await window.SoliteraryCloud.ready;
    if (!window.SoliteraryCloud.user()) {
      lock(`<h2>Sign in to play</h2><p>Challenges and duels count for the leaderboard and your friends, so you need an account. It takes ten seconds!</p><div class="row"><button class="btn btn-main" data-cloud="in">Sign in</button>${homeBtn()}</div>`);
      window.addEventListener('soliterary:synced', () => { if (window.SoliteraryCloud.user()) startChallenge(); }, { once: true });
      return;
    }
    try {
      if (mode === 'weekly') await weekly(net); else if (mode === 'room') await room(net); else await duel(net);
    } catch (e) {
      console.warn('Soliterary: challenge', e);
      lock(`<h2>Hmm…</h2><p>${esc(e.message === 'signin' ? 'Please sign in again.' : e.message || 'Something went wrong.')}</p><div class="row">${retryBtn}${homeBtn()}</div>`);
    }
  }
  // the board waits behind a dark window: the clock starts only when the player presses Go
  function intro(title, lines, ev, hooks) {
    window.SSGame.startClass(ev.ids, ev.seed, hooks);
    lock(`<h2>${title}</h2>${lines}
      <ul><li>The same 4 stories and the same deal for everybody.</li><li>No hint, no new deal. Undo counts as a move.</li><li>The clock starts when you press <b>Go!</b></li></ul>
      <div class="row"><button class="btn btn-main" data-action="go">Go!</button>${homeBtn()}</div>`);
  }
  async function weekly(net) {
    const week = params.get('week') || Progress.weekId();
    if (week !== Progress.weekId()) { lock(`<h2>This challenge is over</h2><p>A new one is waiting for you!</p><div class="row">${homeBtn('🏠 Home', '#events')}</div>`); return; }
    const ev = await net.getEvent(week), mine = await net.myEntry(week);
    intro('🏆 Weekly challenge', `<p><b>${ev.emoji} ${esc(ev.theme)} week</b>${mine ? ` · your best so far: ⚡ ${fmtT(mine.bestTime)} · 🎯 ${mine.bestMoves} moves` : ''}</p>`, ev, {
      async win(r) {
        lock('<h2>🎉 Table cleared!</h2><p>Saving your result…</p>');
        try {
          const sub = await net.submitWeekly(week, r.time, r.moves), board = await net.weeklyBoard(week), uid = window.SoliteraryCloud.user().uid;
          const rank = list => { const i = list.findIndex(x => x.id === uid); return i < 0 ? '' : ' · #' + (i + 1); };
          lock(`<h2>🎉 Table cleared!</h2>
            <div class="res"><div><b>⚡ Time</b><span>${fmtT(r.time)}</span><small>${sub.newTime ? 'new best!' : 'best: ' + fmtT(sub.entry.bestTime)}${rank(board.byTime)}</small></div>
            <div><b>🎯 Moves</b><span>${r.moves}</span><small>${sub.newMoves ? 'new best!' : 'best: ' + sub.entry.bestMoves}${rank(board.byMoves)}</small></div></div>
            <p>Champions so far: ⚡ <b>${esc(board.byTime[0].nick)}</b> ${fmtT(board.byTime[0].bestTime)} · 🎯 <b>${esc(board.byMoves[0].nick)}</b> ${board.byMoves[0].bestMoves} moves</p>
            <p class="none">You can play again: only your best time and your fewest moves count.</p>
            <div class="row">${retryBtn}${homeBtn('🏆 Leaderboard', '#events')}</div>`);
        } catch (e) {
          console.warn('Soliterary: result not saved', e);
          lock(`<h2>🎉 Table cleared!</h2><p>${Progress.fmt(r.time)}, ${r.moves} moves. But the result could not be saved (${esc(e.message || '')}).</p><div class="row">${homeBtn()}</div>`);
        }
      },
    });
  }

  // a room (Pro creates it on the home page): the same 4 stories and the same deal for everybody who has the code
  async function room(net) {
    const r = await net.getRoom(params.get('room')), uid = window.SoliteraryCloud.user().uid, conq = Progress.conquered();
    try { const k = 'soliterary-rooms', a = (JSON.parse(localStorage.getItem(k)) || []).filter(x => x.code !== r.code); a.unshift({ code: r.code, ts: Date.now() }); localStorage.setItem(k, JSON.stringify(a.slice(0, 6))); } catch (e) { /* fine */ }
    const list = r.ids.map(id => { const s = STORIES.find(x => x.id === id); return `<span>${s.emoji} ${esc(s.title)}${conq.includes(id) ? ' 🏵️' : ''}</span>`; }).join('');
    const table = rows => `<table class="res-board"><tr><th>#</th><th>Player</th><th>⚡ Time</th><th>🎯 Moves</th></tr>${rows.slice(0, 10).map((x, i) => `<tr class="${x.id === uid ? 'me' : ''}"><td>${i + 1}</td><td>${esc(x.nick)}</td><td>${fmtT(x.bestTime)}</td><td>${x.bestMoves}</td></tr>`).join('')}</table>`;
    intro('🚪 Room ' + r.code, `<p>Hosted by <b>${esc(r.hostNick)}</b>. Give the code <b>${r.code}</b> to your friends: they all play the same deal.</p><div class="ev-stories">${list}</div>`, r, {
      async win(res) {
        lock('<h2>🎉 Table cleared!</h2><p>Saving your result…</p>');
        try {
          const sub = await net.submitRoom(r.code, res.time, res.moves), board = await net.roomBoard(r.code);
          lock(`<h2>🎉 Table cleared!</h2>
            <div class="res"><div><b>⚡ Time</b><span>${fmtT(res.time)}</span><small>${sub.newTime ? 'your best!' : 'best: ' + fmtT(sub.entry.bestTime)}</small></div>
            <div><b>🎯 Moves</b><span>${res.moves}</span><small>${sub.newMoves ? 'your best!' : 'best: ' + sub.entry.bestMoves}</small></div></div>
            <p><b>Room ${r.code}</b> · ${board.length} ${board.length === 1 ? 'player' : 'players'} so far (by time)</p>${table(board)}
            <p class="none">You can play again: only your best counts.</p>
            <div class="row">${retryBtn}${homeBtn('🏠 Home', '#rooms')}</div>`);
        } catch (e) {
          console.warn('Soliterary: room result not saved', e);
          lock(`<h2>🎉 Table cleared!</h2><p>${Progress.fmt(res.time)}, ${res.moves} moves. But the result could not be saved (${esc(e.message || '')}).</p><div class="row">${homeBtn()}</div>`);
        }
      },
    });
  }
  async function duel(net) {
    const d = await net.getDuel(params.get('duel')), uid = window.SoliteraryCloud.user().uid;
    if (!d.players.includes(uid)) throw new Error('This duel is for two other players.');
    const other = d.from === uid ? d.toNick : d.fromNick;
    const show = dd => {
      const my = dd.results[uid], th = dd.results[dd.players.find(p => p !== uid)], w = net.duelWinner(dd);
      lock(`<h2>⚔️ Duel with ${esc(other)}</h2>
        <div class="res"><div class="${w === uid ? 'win' : ''}"><b>You</b><span>${fmtT(my.time)}</span><small>${my.moves} moves</small></div>
        <div class="${w && w !== uid && w !== 'draw' ? 'win' : ''}"><b>${esc(other)}</b><span>${th ? fmtT(th.time) : '…'}</span><small>${th ? th.moves + ' moves' : 'has not played yet'}</small></div></div>
        <p><b>${!w ? 'Waiting for ' + esc(other) + '. Look at your duels on the home page later!' : w === 'draw' ? 'A draw!' : w === uid ? '🏅 You win!' : esc(other) + ' wins this time.'}</b> The faster time wins; with the same time, the fewer moves.</p>
        <div class="row">${homeBtn('🏠 Home', '#duels')}</div>`);
    };
    if (d.results && d.results[uid]) { window.SSGame.startClass(d.ids, d.seed, {}); show(d); return; }
    intro('⚔️ Duel with ' + esc(other), '<p>Beat them with the faster time!</p>', d, {
      async win(r) {
        lock('<h2>🎉 Table cleared!</h2><p>Saving your result…</p>');
        try { show(await net.submitDuel(d.id, r.time, r.moves)); }
        catch (e) { lock(`<h2>🎉 Table cleared!</h2><p>${Progress.fmt(r.time)}, ${r.moves} moves. The result could not be saved (${esc(e.message || '')}).</p><div class="row">${homeBtn()}</div>`); }
      },
    });
  }

  // a story already completed (from "My stories"): the whole text, to read again
  function readStory(id) {
    const g = STORIES.find(s => s.id === id); if (!g || !Progress.isPro()) return;
    $('modalBox').innerHTML = `<h2>${g.emoji} ${esc(g.title)}</h2><div class="story c0"><p class="told big">${esc(g.lines.join(' '))}</p>${srcLine(g)}</div><div class="row"><button class="btn btn-main" data-action="close">Close</button></div>`;
    $('modal').hidden = false;
  }

  // ------------------------------------------------------------ start
  document.addEventListener('click', e => {
    const pb = e.target.closest('[data-pr]');
    if (pb) { practiceClick(pb); return; }
    const pa = e.target.closest('[data-practice]');
    if (pa) { startPractice(pa.dataset.practice === 'win' ? games.map(g => g.id).filter(id => !readConquered().includes(id)) : pa.dataset.practice === 'all' ? readPending() : [pa.dataset.practice]); return; }
    const rd = e.target.closest('[data-read]');
    if (rd) { readStory(rd.dataset.read); return; }
    const b = e.target.closest('[data-action]');
    if (b) { action(b.dataset.action); return; }
    if (e.target === $('modal') && !$('modal').classList.contains('lock')) $('modal').hidden = true;
  });
  const table = $('table');
  table.addEventListener('click', e => { if (e.target.closest('#board')) onClick(e); else { sel = null; render(); } });
  table.addEventListener('dblclick', onDouble);
  table.addEventListener('dragstart', onDragStart);
  table.addEventListener('dragover', e => { if (drag && destOf(e.target)) e.preventDefault(); });
  table.addEventListener('drop', onDrop);
  table.addEventListener('dragend', () => { drag = null; });
  table.addEventListener('mouseover', e => {
    const c = e.target.closest('.card:not(.back)');
    if (c && !sel) read(+c.dataset.c);
  });
  table.addEventListener('mouseleave', () => { if (!sel) read(null); });
  window.addEventListener('resize', () => { if (S) render(); });

  const practiceId = params.get('practice');          // game.html?practice=ID (from the home Library): straight to the exercises of that story
  if (mode) startChallenge(); else newStories(true);
  if (practiceId && !mode && STORIES.some(s => s.id === practiceId)) startPractice([practiceId]);
  if (location.hash === '#rules' && !mode) showRules();       // the 'How to play' link of the home page
  // the rules open by themselves only once: on a device (and account) that has never seen them.
  // cloud.js tells us when the sign-in is known, because the account may remember that it has already seen them.
  const RULES_KEY = 'soliterary-rules-seen';
  const rulesSeen = () => { try { return !!localStorage.getItem(RULES_KEY); } catch (e) { return false; } };
  function firstRules() {
    if (rulesSeen()) return;
    try { localStorage.setItem(RULES_KEY, '1'); } catch (e) { /* no storage: fine */ }
    window.dispatchEvent(new CustomEvent('soliterary:rules-seen'));
    showRules();
  }
  if (!mode && location.hash !== '#tutorial' && !/norules|teacher|fake|practice=/.test(location.search) && !rulesSeen()) {
    let done = false;
    const go = () => { if (done) return; done = true; firstRules(); };
    window.addEventListener('soliterary:synced', () => setTimeout(go, 0), { once: true });   // sign-in checked (the account may set the flag first)
    setTimeout(go, 3500);                                                                       // no connection: show them anyway
  }
})();
