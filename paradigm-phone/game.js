/**
 * VERB TELEPHONE - a class game, like the telephone game, with the paradigms.
 * Every team starts from the SAME sentences (one for each pupil), gets the SAME modifier cards, but in a DIFFERENT order.
 * In every round all the pupils write at the same time, against the clock: they change the sentence they got from their teammate with the card of
 * the round and pass it on. At the end the game knows the right sentence of every team (engine.js) and shows which team got there, and where each chain broke.
 *
 * Teacher:  paradigm-phone/index.html?teacher  (a tile in "Games for the teacher"): choose the cards → room with a 4-letter code → make teams → Start.
 * Pupils:   paradigm-phone/index.html  (a pill in the Games list): code + name.
 * The room is on Firebase (online.js, the same rules as Story Solitaire). The teacher's device is the clock: it ends every round when everybody has sent
 * (or when the time is over) and starts the next one. ?fake uses an in-memory room (window.__phoneFake) so the screens can be tested without the internet.
 */
(() => {
  'use strict';
  const E = window.PhoneEngine;
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const params = new URLSearchParams(location.search);
  const FAKE = params.has('fake'), TEACHER = params.has('teacher');
  const stage = $('stage');
  const draw = (html, cls = '') => { stage.className = cls; stage.innerHTML = html; };

  /* ---------- the room: Firebase (online.js) or a room in memory (tests) ---------- */
  const store = window.__phoneFake = { rooms: {}, players: {}, subs: [] };
  const clone = o => JSON.parse(JSON.stringify(o));
  const notify = (kind, code) => store.subs.filter(s => s.kind === kind && s.code === code).forEach(s =>
    s.cb(kind === 'room' ? clone(store.rooms[code] || null) : Object.values(store.players[code] || {}).map(clone)));
  const fake = {
    clientId: 'fake', ttl: 1e12,
    ready: async () => {},
    createRoom: async rc => { store.rooms.TEST = { code: 'TEST', host: 'fake', updated: Date.now(), rc, phase: 'wait', teams: [], rd: 0 }; store.players.TEST = {}; return 'TEST'; },
    getRoom: async code => (store.rooms[code] ? clone(store.rooms[code]) : null),
    watchRoom: (code, cb) => { const s = { kind: 'room', code, cb }; store.subs.push(s); setTimeout(() => cb(clone(store.rooms[code] || null)), 0); return () => { store.subs = store.subs.filter(x => x !== s); }; },
    updateRoom: async (code, patch) => { Object.assign(store.rooms[code], clone(patch), { updated: Date.now() }); notify('room', code); },
    setPlayer: async (code, id, data) => {
      store.players[code] = store.players[code] || {};
      const cur = store.players[code][id] || { id };
      const d = clone(data);
      if (d.w) { d.w = Object.assign({}, cur.w || {}, d.w); }
      store.players[code][id] = Object.assign(cur, d, { id });
      notify('players', code);
    },
    watchPlayers: (code, cb) => { const s = { kind: 'players', code, cb }; store.subs.push(s); setTimeout(() => cb(Object.values(store.players[code] || {}).map(clone)), 0); return () => { store.subs = store.subs.filter(x => x !== s); }; },
    serverTime: () => Date.now(),
  };
  store.api = fake;
  const B = () => (FAKE ? fake : window.PhoneOnline);
  const offline = () => {
    draw('<div class="card"><h2>🚫 No connection</h2><p>The online part could not load. Open the game with the internet and try again.</p></div>');
  };

  const byId = list => Object.fromEntries(list.map(p => [p.id, p]));
  const modCard = (id, big) => {
    const m = E.MODS[id];
    return `<div class="mcard${big ? ' lg' : ''}" style="--c:${m.color}"><i>${m.icon}</i><b>${esc(m.name)}</b><span>${esc(m.text)}</span><small>${esc(m.ex)}</small></div>`;
  };
  const ordinal = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  const pct = (a, b) => (b ? Math.round(100 * a / b) : 0);
  const clock = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;

  // the debrief of a team: every chain, step by step (names only on the teacher's screen)
  function chainsHtml(r, names) {
    return r.chains.map(ch => `<div class="chain ${ch.ok ? 'good' : 'bad'}">
      <h5>Chain ${ch.c + 1} <small>${ch.ok ? '✔ right at the end' : ch.firstBad >= 0 ? '✘ it broke at step ' + (ch.firstBad + 1) : ''}</small></h5>
      <p class="st start"><span class="tag">start</span> ${esc(ch.start)}</p>
      ${ch.steps.map((s, k) => `<p class="st ${s.ok ? 'ok' : 'no'}"><span class="tag">${E.MODS[s.mod].icon} ${esc(E.MODS[s.mod].name)}</span>
        ${s.ok ? esc(s.expected) : `<s>${esc(s.written || '(nothing)')}</s> → <b>${esc(s.expected)}</b>`}
        ${names && names[s.by] ? `<em>${esc(names[s.by])}</em>` : ''}
        ${!s.ok && k > ch.firstBad && ch.firstBad >= 0 ? '<em class="inh">from the mistake before?</em>' : ''}</p>`).join('')}
    </div>`).join('');
  }
  const rankingHtml = (ranked, myName) => `<table class="rank"><thead><tr><th>#</th><th>Team</th><th>Right sentences</th><th>Right steps</th></tr></thead><tbody>${ranked.map((t, k) =>
    `<tr class="${k === 0 ? 'first' : ''}${t.n === myName ? ' me' : ''}"><td>${k + 1}</td><td>${esc(t.n)}</td><td><div class="bar"><i style="width:${pct(t.finals, t.size)}%"></i><span>${t.finals}/${t.size}</span></div></td><td>${t.stepsOk}/${t.stepsAll}</td></tr>`).join('')}</tbody></table>`;

  /* =============================================================== the pupil */
  const P = { me: null, room: null, players: [], unsubR: null, unsubP: null, key: '', timer: 0, left: 0, rdSeen: -1, sentLocal: {} };
  const session = {
    get() { try { return JSON.parse(sessionStorage.getItem('verb-phone-session')); } catch { return null; } },
    set(v) { try { sessionStorage.setItem('verb-phone-session', JSON.stringify(v)); } catch { /* fine */ } },
    clear() { try { sessionStorage.removeItem('verb-phone-session'); } catch { /* fine */ } },
  };

  function joinView(msg) {
    let name = ''; try { name = localStorage.getItem('verb-phone-name') || ''; } catch { /* fine */ }
    draw(`<div class="card">
      <p class="kicker">A class game · past simple &amp; participles</p>
      <h1>Verb <em>Telephone</em></h1>
      <p>Your teacher shows you a code with 4 letters.</p>
      <label>Code <input id="code" maxlength="4" autocomplete="off" autocapitalize="characters" placeholder="ABCD"></label>
      <label>Your name <input id="name" maxlength="14" autocomplete="off" placeholder="Anna" value="${esc(name)}"></label>
      <p class="err" id="err">${esc(msg || '')}</p>
      <button class="big" id="join">Join</button>
      <hr>
      <h3>On your own at home?</h3>
      <p>Practise the same game without a teacher: change the sentence with the cards, one step at a time.</p>
      <button class="big practise" id="practise">Practise alone</button>
    </div>`);
    $('practise').addEventListener('click', () => practiceMenu());
    $('join').addEventListener('click', join);
    $('code').addEventListener('keydown', e => { if (e.key === 'Enter') $('name').focus(); });
    $('name').addEventListener('keydown', e => { if (e.key === 'Enter') join(); });
    $('code').focus();
  }
  const setErr = t => { const e = $('err'); if (e) e.textContent = t || ''; };

  async function join() {
    if (!B()) return offline();
    const code = $('code').value.trim().toUpperCase(), name = $('name').value.trim();
    if (!/^[A-Z]{4}$/.test(code)) return setErr('Write the 4 letters of the code.');
    if (!name) return setErr('Write your name.');
    setErr('Connecting…');
    try {
      await B().ready();
      const r = await B().getRoom(code);
      if (!r || !r.rc || r.rc.kind !== 'phone') return setErr('There is no Verb Telephone game with this code.');
      if (Date.now() - (r.updated || 0) > B().ttl) return setErr('This game is over.');
      if (r.phase === 'play' || r.phase === 'end') return setErr('This game has already started.');
      const id = Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 12);
      try { localStorage.setItem('verb-phone-name', name); } catch { /* fine */ }
      await B().setPlayer(code, id, { n: name, joined: Date.now(), w: {} });
      startPupil({ code, id, name });
    } catch { setErr('Could not connect. Check the internet and try again.'); }
  }

  function startPupil(me) {
    P.me = me; P.room = null; P.players = []; P.key = ''; P.rdSeen = -1; P.sentLocal = {};
    session.set(me);
    P.unsubR = B().watchRoom(me.code, r => { P.room = r; pupilView(); }, () => {});
    P.unsubP = B().watchPlayers(me.code, list => { P.players = list; pupilView(true); }, () => {});
    draw('<div class="card"><h2>Connecting…</h2></div>');
  }

  const myTeam = () => {
    const r = P.room;
    if (!r || !r.teams) return null;
    for (const t of r.teams) { const slot = t.m.indexOf(P.me.id); if (slot >= 0) return { team: t, slot }; }
    return null;
  };
  const mePlayer = () => P.players.find(p => p.id === P.me.id) || {};

  function pupilView(fromPlayers) {
    const r = P.room;
    if (!P.me) return;
    if (!r) { draw('<div class="card"><h2>The game is closed</h2><button class="big" id="back">Back</button></div>'); $('back').addEventListener('click', leave); stopTimer(); return; }
    const mt = myTeam();
    if (r.phase === 'wait') {
      const n = P.players.length;
      return setView('wait' + n, `<div class="card"><h2>You are in, ${esc(P.me.name)}! 🎉</h2><p>Code <b>${P.me.code}</b>. Wait for your teacher to make the teams.</p><p class="count">${n} ${n === 1 ? 'player' : 'players'} so far</p></div>`);
    }
    if (r.phase === 'teams') {
      if (!mt) return setView('noteam', '<div class="card"><h2>⏳ Wait a moment</h2><p>Your teacher is making the teams.</p></div>');
      return setView('team' + mt.team.n + mt.slot, `<div class="card"><p class="kicker">Your team</p><h1>${esc(mt.team.n)}</h1>
        <p>You are player <b>${mt.slot + 1}</b> of ${mt.team.m.length}. You start from your own sentence: you will write it again with the card of every round, then pass it on to the player after you.</p>
        <p class="count">Wait for the start…</p></div>`);
    }
    if (r.phase === 'play') {
      if (!mt) return setView('late', '<div class="card"><h2>The game has started</h2><p>You were not in a team. Wait for the next game.</p></div>');
      return roundView(mt, fromPlayers);
    }
    if (r.phase === 'end') { stopTimer(); return endView(mt); }
  }
  function setView(key, html) { stopTimer(); if (P.key !== key) { P.key = key; draw(html); } }

  /* ---- a round: the card, the sentence from the teammate, the clock ---- */
  function roundView(mt, fromPlayers) {
    const r = P.room, rc = r.rc, rd = r.rd, K = mt.team.o.length;
    const players = byId(P.players), inp = E.inputFor(rc, mt.team, players, mt.slot, rd);
    const sent = (mePlayer().w && mePlayer().w[rd] != null) || P.sentLocal[rd];
    const key = 'round' + rd + (sent ? 's' : '');
    const modId = mt.team.o[rd];
    if (P.rdSeen !== rd) { P.rdSeen = rd; P.left = rc.secs; P.key = ''; }
    if (P.key !== key) {
      P.key = key;
      draw(`<div class="card play">
        <div class="head"><span class="rd">Round <b>${rd + 1}</b> / ${K}</span><span class="who">${esc(mt.team.n)}</span><span class="clock" id="clock"></span></div>
        <div class="timebar"><i id="tbar"></i></div>
        ${modCard(modId, true)}
        <p class="lab">Sentence you got</p>
        <p class="got" id="got">${inp.ready ? esc(inp.text) : '…'}</p>
        ${sent ? `<p class="sent">✅ Sent! Wait for the others…</p>` : `
        <p class="lab">Write it again with the card</p>
        <textarea id="ans" rows="2" autocomplete="off" autocapitalize="sentences" spellcheck="false" placeholder="Write the whole sentence"></textarea>
        <button class="big" id="send">Send</button>`}
      </div>`, 'wide');
      if (!sent) {
        $('send').addEventListener('click', () => sendAnswer(rd));
        $('ans').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); sendAnswer(rd); } });
        if (inp.ready) $('ans').focus();
      }
      if (sent) stopTimer(); else startTimer(rd, rc.secs);
    } else if (fromPlayers && $('got') && !sent) {
      const got = $('got');
      const t = inp.ready ? inp.text : '…';
      if (got.textContent !== t) { got.textContent = t; got.classList.add('flash'); setTimeout(() => got.classList.remove('flash'), 600); }
      const a = $('ans'); if (inp.ready && a && !a.value && document.activeElement !== a) a.focus();
    }
  }
  function startTimer(rd, secs) {
    stopTimer();
    const t0 = Date.now();
    const tick = () => {
      const left = secs - (Date.now() - t0) / 1000;
      const c = $('clock'), b = $('tbar');
      if (c) c.textContent = clock(left);
      if (b) { b.style.width = Math.max(0, 100 * left / secs) + '%'; b.classList.toggle('low', left < 8); }
      if (left <= 0) { stopTimer(); if (P.room && P.room.rd === rd && !P.sentLocal[rd]) sendAnswer(rd); }
    };
    tick(); P.timer = setInterval(tick, 250);
  }
  function stopTimer() { clearInterval(P.timer); P.timer = 0; }
  function sendAnswer(rd) {
    if (P.sentLocal[rd]) return;
    P.sentLocal[rd] = true;
    const a = $('ans');
    const text = a ? a.value.trim() : '';
    B().setPlayer(P.me.code, P.me.id, { w: { [rd]: text } }).catch(() => { P.sentLocal[rd] = false; });
    stopTimer();
    P.key = '';                                   // draw the "sent" view
    const mt = myTeam(); if (mt) roundView(mt, false);
  }

  /* ---- the end ---- */
  function endView(mt) {
    const r = P.room, res = E.evaluate(r.rc, r.teams, byId(P.players)), ranked = E.rank(res);
    const mine = mt ? res.find(x => x.n === mt.team.n) : null;
    const place = mine ? ranked.findIndex(x => x.n === mine.n) + 1 : 0;
    setView('end' + JSON.stringify(ranked.map(x => [x.n, x.finals, x.stepsOk])), `<div class="card wide">
      <p class="kicker">The game is over</p>
      <h1>${place === 1 ? '🏆 Your team won!' : mine ? 'Your team: <em>' + ordinal(place) + ' place</em>' : 'Result'}</h1>
      ${rankingHtml(ranked, mt ? mt.team.n : '')}
      ${mine ? `<h3>Your chains</h3><p class="count">Green = right. Red = what was written, then the right sentence. Find where the chain broke!</p>${chainsHtml(mine, null)}` : ''}
      <button class="ghost" id="leave">Leave</button></div>`);
    const l = $('leave'); if (l) l.addEventListener('click', leave);
  }
  function leave() {
    if (P.unsubR) P.unsubR(); if (P.unsubP) P.unsubP();
    stopTimer(); session.clear(); P.me = null; P.room = null; P.players = []; P.key = '';
    joinView();
  }

  /* =============================================================== the teacher */
  const T = { mods: E.PRESETS.normal.mods.slice(), teams: 3, secs: 60, code: null, rc: null, room: null, players: [], unsubR: null, unsubP: null, timer: 0, rdEnd: 0, rd: 0, open: {} };

  function setupView(msg) {
    draw(`<div class="card wide">
      <p class="kicker">Teacher</p><h1>Verb <em>Telephone</em></h1>
      <p>Every team starts from the same sentences and gets the same cards, <b>in a different order</b>. In every round all the pupils write at the same time and pass the sentence to a teammate. Wins the team that gets to the right sentences at the end.</p>
      <h3>Modifier cards <small>(one card for every round: choose 3 to 6)</small></h3>
      <div class="row">${Object.entries(E.PRESETS).map(([k, p]) => `<button class="chip" data-preset="${k}">${esc(p.label)}</button>`).join('')}</div>
      <div class="cards">${E.MOD_IDS.map(id => `<button class="pickcard${T.mods.includes(id) ? ' on' : ''}" data-mod="${id}">${modCard(id)}</button>`).join('')}</div>
      <div class="row opts">
        <label>Teams <select id="teams">${[2, 3, 4, 5, 6].map(n => `<option${n === T.teams ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
        <label>Seconds per round <select id="secs">${[30, 45, 60, 90, 120].map(n => `<option${n === T.secs ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      </div>
      <p class="err" id="err">${esc(msg || '')}</p>
      <p class="count"><b>${T.mods.length}</b> cards · ${T.mods.length} rounds</p>
      <button class="big" id="create"${T.mods.length >= 3 && T.mods.length <= 6 ? '' : ' disabled'}>Create the room</button>
    </div>`, 'wide');
    stage.querySelectorAll('[data-preset]').forEach(b => b.addEventListener('click', () => { T.mods = E.PRESETS[b.dataset.preset].mods.slice(); setupView(); }));
    stage.querySelectorAll('[data-mod]').forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.mod, k = T.mods.indexOf(id);
      if (k >= 0) T.mods.splice(k, 1); else if (T.mods.length < 6) T.mods.push(id);
      setupView();
    }));
    $('teams').addEventListener('change', e => { T.teams = +e.target.value; });
    $('secs').addEventListener('change', e => { T.secs = +e.target.value; });
    $('create').addEventListener('click', createRoom);
  }

  async function createRoom() {
    if (!B()) return offline();
    setErr('Making the room…');
    const seed = Math.floor(Math.random() * 2147483647);
    // the cards in the fixed order of the book (the order of every team is made when the teams are made)
    const rc = { kind: 'phone', seed, mods: E.MOD_IDS.filter(id => T.mods.includes(id)), starts: E.pickStarts(seed, 20), secs: T.secs, teams: T.teams };
    try {
      await B().ready();
      T.code = await B().createRoom(rc); T.rc = rc; T.players = []; T.room = null; T.open = {};
      T.unsubP = B().watchPlayers(T.code, list => { T.players = list; teacherView(); }, () => {});
      T.unsubR = B().watchRoom(T.code, r => { T.room = r; teacherView(); }, () => {});
      session.set({ teacher: true, code: T.code });
      teacherView();
    } catch { setErr('Could not make the room. Check the internet and try again.'); }
  }

  const teamsHtml = (teams, names, withRoute) => teams.map(t => `<div class="team"><h4>${esc(t.n)} <small>${t.m.length} players</small></h4>
    <p>${t.m.map(id => `<span class="pname">${esc(names[id] || '?')}</span>`).join('')}</p>
    ${withRoute ? `<p class="route">${t.o.map(m => `<span title="${esc(E.MODS[m].name)}">${E.MODS[m].icon}</span>`).join(' → ')}</p>` : ''}</div>`).join('');

  function teacherView() {
    if (!T.code || !T.room) return;
    const r = T.room, names = Object.fromEntries(T.players.map(p => [p.id, p.n || '?']));
    if (r.phase === 'wait' || r.phase === 'teams') {
      const n = T.players.length, made = r.phase === 'teams' && r.teams && r.teams.length;
      const key = 'lobby' + n + (made ? JSON.stringify(r.teams.map(t => t.m)) : '');
      if (T.viewKey === key) return;
      T.viewKey = key;
      const unplaced = made ? T.players.filter(p => !r.teams.some(t => t.m.includes(p.id))) : [];
      draw(`<div class="card wide">
        <p class="kicker">Teacher · room</p>
        <div class="code">${T.code}</div>
        <p>Pupils: open <b>Verb Telephone</b> in the Games list, write this code and their name.</p>
        <p class="count"><b>${n}</b> ${n === 1 ? 'player' : 'players'} in the room</p>
        <div class="names">${T.players.map(p => `<span class="pname">${esc(p.n)}</span>`).join('')}</div>
        <div class="row opts">
          <label>Teams <select id="teams">${[2, 3, 4, 5, 6].map(k => `<option${k === (r.rc.teams || T.teams) ? ' selected' : ''}>${k}</option>`).join('')}</select></label>
          <button class="big" id="make"${n >= 4 ? '' : ' disabled'}>${made ? '🔀 Shuffle the teams again' : '👥 Make the teams'}</button>
        </div>
        ${n < 4 ? '<p class="count">At least 4 pupils (2 teams of 2).</p>' : ''}
        ${made ? `<h3>Teams</h3>${teamsHtml(r.teams, names, true)}
          ${unplaced.length ? `<p class="err">${unplaced.map(p => esc(p.n)).join(', ')} joined after the teams were made: shuffle again.</p>` : ''}
          <p class="count">The icons show the order of the cards of every team: same cards, different order.</p>
          <button class="big go" id="start"${unplaced.length ? ' disabled' : ''}>▶ Start round 1</button>` : ''}
        <button class="ghost" id="cancel">Cancel the room</button></div>`, 'wide');
      const mk = $('make');
      if (mk) mk.addEventListener('click', makeTeams);
      const st = $('start'); if (st) st.addEventListener('click', startGame);
      $('cancel').addEventListener('click', teacherReset);
      return;
    }
    if (r.phase === 'play') return liveView(names);
    if (r.phase === 'end') return teacherEnd(names);
  }
  function makeTeams() {
    const k = +$('teams').value;
    const rc = T.room.rc;
    const teams = E.makeTeams(T.players.map(p => p.id), k, rc);
    T.viewKey = '';
    B().updateRoom(T.code, { phase: 'teams', teams }).catch(() => {});
  }
  function startGame() {
    T.viewKey = ''; T.rd = 0; T.rdEnd = Date.now() + T.room.rc.secs * 1000 + 1200;
    B().updateRoom(T.code, { phase: 'play', rd: 0 }).catch(() => {});
    clearInterval(T.timer); T.timer = setInterval(tick, 500);
  }
  const submitted = () => {
    const rd = T.rd, ids = new Set(T.room.teams.flatMap(t => t.m));
    return T.players.filter(p => ids.has(p.id) && p.w && p.w[rd] != null).length;
  };
  function tick() {
    if (!T.room || T.room.phase !== 'play') return;
    const total = T.room.teams.reduce((a, t) => a + t.m.length, 0);
    if (submitted() >= total || Date.now() >= T.rdEnd + 1500) advance(); else liveUpdate();
  }
  function advance() {
    const K = T.room.rc.mods.length;
    if (T.rd + 1 < K) {
      T.rd++; T.rdEnd = Date.now() + T.room.rc.secs * 1000 + 1200;
      B().updateRoom(T.code, { rd: T.rd }).catch(() => {});
      T.viewKey = '';
    } else {
      clearInterval(T.timer); T.timer = 0;
      T.viewKey = '';
      B().updateRoom(T.code, { phase: 'end' }).catch(() => {});
    }
  }
  function liveView() {
    const r = T.room, K = r.rc.mods.length, names = Object.fromEntries(T.players.map(p => [p.id, p.n]));
    if (T.viewKey !== 'live' + T.rd) {
      T.viewKey = 'live' + T.rd;
      draw(`<div class="card wide"><p class="kicker">Teacher · live</p>
        <h1>Round <em>${T.rd + 1}</em> / ${K} <small id="tclock"></small></h1>
        <div class="timebar"><i id="tbar"></i></div>
        <div id="prog"></div>
        <div class="row"><button class="big" id="skip">⏭ Next round now</button><button class="ghost" id="stop">🏁 End the game</button></div></div>`, 'wide');
      $('skip').addEventListener('click', advance);
      $('stop').addEventListener('click', () => { clearInterval(T.timer); T.viewKey = ''; B().updateRoom(T.code, { phase: 'end' }).catch(() => {}); });
    }
    liveUpdate(names);
  }
  function liveUpdate() {
    const r = T.room; if (!r || r.phase !== 'play' || !$('prog')) return;
    const rd = T.rd, secs = r.rc.secs;
    const left = (T.rdEnd - Date.now()) / 1000 - 1.2;
    $('tclock').textContent = clock(left);
    const b = $('tbar'); b.style.width = Math.max(0, Math.min(100, 100 * left / secs)) + '%'; b.classList.toggle('low', left < 8);
    $('prog').innerHTML = r.teams.map(t => {
      const done = t.m.filter(id => { const p = T.players.find(x => x.id === id); return p && p.w && p.w[rd] != null; }).length;
      return `<div class="prog"><b>${esc(t.n)}</b> <span class="route">${E.MODS[t.o[rd]].icon} ${esc(E.MODS[t.o[rd]].name)}</span><div class="bar"><i style="width:${pct(done, t.m.length)}%"></i><span>${done}/${t.m.length}</span></div></div>`;
    }).join('');
  }
  function teacherEnd(names) {
    const r = T.room, res = E.evaluate(r.rc, r.teams, byId(T.players)), ranked = E.rank(res);
    const key = 'end' + JSON.stringify(ranked.map(x => [x.n, x.finals, x.stepsOk]));
    if (T.viewKey === key) return;
    T.viewKey = key;
    const best = ranked[0];
    const tied = ranked.filter(x => x.finals / x.size === best.finals / best.size && x.stepsOk / x.stepsAll === best.stepsOk / best.stepsAll);
    draw(`<div class="card wide"><p class="kicker">Teacher · result</p>
      <h1>${tied.length > 1 ? '🤝 A tie: ' + tied.map(x => esc(x.n)).join(' and ') : '🏆 ' + esc(best.n) + ' wins!'}</h1>
      ${rankingHtml(ranked, '')}
      <h3>Where did the chains break? <small>(click a team)</small></h3>
      ${ranked.map(t => {
        const team = r.teams.find(x => x.n === t.n);
        return `<details class="dbg" data-team="${esc(t.n)}"${T.open[t.n] ? ' open' : ''}><summary>${esc(t.n)} · ${t.finals}/${t.size} right · <span class="route">${team.o.map(m => E.MODS[m].icon).join(' → ')}</span></summary>${chainsHtml(t, names)}</details>`;
      }).join('')}
      <div class="row"><button class="big" id="again">New game</button></div></div>`, 'wide');
    stage.querySelectorAll('.dbg').forEach(d => d.addEventListener('toggle', () => { T.open[d.dataset.team] = d.open; }));
    $('again').addEventListener('click', teacherReset);
  }
  function teacherReset() {
    clearInterval(T.timer); if (T.unsubP) T.unsubP(); if (T.unsubR) T.unsubR();
    Object.assign(T, { code: null, rc: null, room: null, players: [], unsubR: null, unsubP: null, timer: 0, viewKey: '', open: {} });
    session.clear(); setupView();
  }


  /* =============================================================== practice (alone, at home) */
  // Practice rounds: no room and no teacher. A round = one sentence and a chain of cards in a random order; after every step the game checks the answer
  // (two tries, a hint with the paradigm), and the next step goes on from the RIGHT sentence, so a mistake does not spoil the rest of the chain.
  const LEVELS = { easy: ['Easy', E.PRESETS.easy.mods], normal: ['Normal', E.PRESETS.normal.mods], hard: ['Hard', E.PRESETS.hard.mods] };
  const ROUNDS = 5;
  const PR = { level: 'easy', i: 0, order: [], score: 0, perfect: 0, right: 0, steps: 0, chain: null };
  const bestKey = 'verb-phone-best-';
  const best = lv => { try { return +localStorage.getItem(bestKey + lv) || 0; } catch { return 0; } };
  const saveBest = (lv, v) => { try { localStorage.setItem(bestKey + lv, v); } catch { /* fine */ } };
  const paradigmOf = v => [...new Set([v.base, v.past, v.pp])].join(' – ');

  function practiceMenu() {
    try { PR.level = localStorage.getItem('verb-phone-level') || PR.level; } catch { /* fine */ }
    draw(`<div class="card">
      <p class="kicker">Practice · on your own</p><h1>Verb <em>Telephone</em></h1>
      <p>You get a sentence and a card. Change the sentence with the card, check it, and go on with the next card. ${ROUNDS} sentences in a round.</p>
      <h3>Level</h3>
      <div class="row">${Object.entries(LEVELS).map(([k, [n, mods]]) => `<button class="chip${PR.level === k ? ' on' : ''}" data-level="${k}">${n} · ${mods.length} cards</button>`).join('')}</div>
      <div class="row small">${LEVELS[PR.level][1].map(m => E.MODS[m].icon + ' ' + E.MODS[m].name).join(' · ')}</div>
      <p class="count">${best(PR.level) ? 'Your best score here: <b>' + best(PR.level) + '</b>' : ''}</p>
      <button class="big go" id="pstart">Start</button><button class="ghost" id="pback">Back</button>
    </div>`);
    stage.querySelectorAll('[data-level]').forEach(b => b.addEventListener('click', () => { PR.level = b.dataset.level; try { localStorage.setItem('verb-phone-level', PR.level); } catch { /* fine */ } practiceMenu(); }));
    $('pstart').addEventListener('click', practiceStart);
    $('pback').addEventListener('click', () => joinView());
  }
  function practiceStart() {
    Object.assign(PR, { i: 0, score: 0, perfect: 0, right: 0, steps: 0, order: E.shuffle(E.STARTS.map((_, k) => k), Math.random).slice(0, ROUNDS) });
    chainStart();
  }
  function chainStart() {
    const route = E.shuffle(LEVELS[PR.level][1], Math.random);
    const st = E.makeState(PR.order[PR.i]);
    PR.chain = { route, r: 0, st, cur: E.render(st), tries: 0, hint: false, results: [], done: false };
    stepView();
  }
  const pHead = () => `<div class="head"><span class="rd">Sentence <b>${PR.i + 1}</b> / ${ROUNDS}</span><span class="who">${LEVELS[PR.level][0]}</span><span class="clock">${PR.score} pts</span></div>
    <div class="timebar"><i style="width:${100 * (PR.i * LEVELS[PR.level][1].length + PR.chain.r) / (ROUNDS * LEVELS[PR.level][1].length)}%"></i></div>`;
  function stepView(msg, kind) {
    const c = PR.chain, mod = c.route[c.r];
    draw(`<div class="card play">${pHead()}
      <p class="lab">Step ${c.r + 1} of ${c.route.length}</p>
      ${modCard(mod, true)}
      <p class="lab">Your sentence</p>
      <p class="got">${esc(c.cur)}</p>
      <p class="lab">Write it again with the card</p>
      <textarea id="ans" rows="2" autocomplete="off" autocapitalize="sentences" spellcheck="false" placeholder="Write the whole sentence"></textarea>
      <p class="fb ${kind || ''}" id="fb">${msg || ''}</p>
      <div class="row"><button class="big" id="check">Check</button><button class="ghost" id="hintBtn">💡 Hint</button></div>
      ${c.hint ? `<p class="hint">The verb: <b>${esc(paradigmOf(c.st.v))}</b></p>` : ''}
    </div>`, 'wide');
    const a = $('ans'); a.focus();
    $('check').addEventListener('click', checkStep);
    a.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); checkStep(); } });
    $('hintBtn').addEventListener('click', () => { c.hint = true; const t = a.value; stepView(); $('ans').value = t; });
  }
  function checkStep() {
    const c = PR.chain, mod = c.route[c.r], next = E.apply(mod, c.st), right = E.render(next);
    const text = $('ans').value.trim();
    if (!text) return;
    c.tries++;
    if (E.same(text, right)) return stepDone(true, text, next, right);
    if (c.tries < 2) return stepView('Not quite. Look at the card and try once more! (💡 shows the verb)', 'no');
    stepDone(false, text, next, right);
  }
  function stepDone(ok, text, next, right) {
    const c = PR.chain, mod = c.route[c.r];
    const pts = ok ? (c.tries === 1 && !c.hint ? 10 : 5) : 0;
    PR.score += pts; PR.steps++; if (ok) PR.right++;
    c.results.push({ mod, ok, text, right, pts });
    const last = c.r + 1 >= c.route.length;
    draw(`<div class="card play">${pHead()}
      ${modCard(mod, true)}
      <p class="fb ${ok ? 'ok' : 'no'} big2">${ok ? (pts === 10 ? '✔ Great! +10' : '✔ Right! +5') : '✘ The right sentence is:'}</p>
      <p class="got ${ok ? 'right' : 'wrong'}">${esc(right)}</p>
      ${ok ? '' : `<p class="lab">You wrote</p><p class="mine">${esc(text)}</p>`}
      <button class="big" id="next">${last ? 'See the chain' : 'Next card'}</button>
    </div>`, 'wide');
    $('next').focus();
    $('next').addEventListener('click', () => {
      c.st = next; c.cur = right; c.r++; c.tries = 0; c.hint = false;
      if (last) chainEnd(); else stepView();
    });
  }
  function chainEnd() {
    const c = PR.chain, perfect = c.results.every(x => x.ok);
    if (perfect) { PR.perfect++; PR.score += 20; }
    const lastRound = PR.i + 1 >= ROUNDS;
    draw(`<div class="card wide play">${pHead()}
      <h2>${perfect ? '⭐ Perfect chain! +20' : 'The chain'}</h2>
      <div class="chain ${perfect ? 'good' : 'bad'}">
        <p class="st start"><span class="tag">start</span> ${esc(E.startSentence(PR.order[PR.i]))}</p>
        ${c.results.map(s => `<p class="st ${s.ok ? 'ok' : 'no'}"><span class="tag">${E.MODS[s.mod].icon} ${esc(E.MODS[s.mod].name)}</span> ${s.ok ? esc(s.right) : '<s>' + esc(s.text) + '</s> → <b>' + esc(s.right) + '</b>'}</p>`).join('')}
      </div>
      <button class="big" id="go">${lastRound ? 'Finish' : 'Next sentence'}</button></div>`, 'wide');
    $('go').focus();
    $('go').addEventListener('click', () => { PR.i++; if (lastRound) practiceEnd(); else chainStart(); });
  }
  function practiceEnd() {
    const old = best(PR.level), isBest = PR.score > old;
    if (isBest) saveBest(PR.level, PR.score);
    const max = ROUNDS * (LEVELS[PR.level][1].length * 10 + 20);
    const stars = PR.score >= max * .85 ? '⭐⭐⭐' : PR.score >= max * .6 ? '⭐⭐' : PR.score >= max * .3 ? '⭐' : '';
    draw(`<div class="card">
      <p class="kicker">Round over</p><h1>${stars || 'Well done'}</h1>
      <p class="final"><b>${PR.score}</b> points · <b>${PR.right}/${PR.steps}</b> right steps · <b>${PR.perfect}</b> perfect chains</p>
      ${isBest ? '<p class="count">🎉 A new best for this level!</p>' : old ? '<p class="count">Your best here: <b>' + old + '</b></p>' : ''}
      <button class="big go" id="again">Play again</button><button class="ghost" id="lvl">Change level</button><button class="ghost" id="home">Back</button></div>`);
    $('again').addEventListener('click', practiceStart);
    $('lvl').addEventListener('click', practiceMenu);
    $('home').addEventListener('click', () => joinView());
  }

  /* =============================================================== start */
  const saved = session.get();
  const whenOnline = cb => { if (FAKE || window.PhoneOnline) cb(); else window.addEventListener('phone-online-ready', cb, { once: true }); };
  if (TEACHER) {
    if (saved && saved.teacher && saved.code) {
      setupView();
      whenOnline(() => B().ready().then(() => B().getRoom(saved.code)).then(r => {
        if (!r || !r.rc || r.rc.kind !== 'phone') return;
        // the teacher reloaded the page: take the room back
        T.code = saved.code; T.rc = r.rc; T.room = r; T.mods = r.rc.mods.slice(); T.teams = r.rc.teams; T.secs = r.rc.secs;
        T.rd = r.rd || 0; T.rdEnd = Date.now() + r.rc.secs * 1000 + 1200; T.viewKey = '';
        T.unsubP = B().watchPlayers(T.code, list => { T.players = list; teacherView(); }, () => {});
        T.unsubR = B().watchRoom(T.code, x => { T.room = x; teacherView(); }, () => {});
        if (r.phase === 'play') T.timer = setInterval(tick, 500);
      }).catch(() => {}));
    } else setupView();
  } else if (saved && saved.id) {
    joinView();
    whenOnline(() => B().ready().then(() => B().getRoom(saved.code)).then(r => { if (r && r.rc && r.rc.kind === 'phone') startPupil(saved); }).catch(() => {}));
  } else if (params.has('practice')) practiceMenu();
  else joinView();
})();
