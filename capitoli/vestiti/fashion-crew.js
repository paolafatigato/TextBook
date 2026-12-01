// Fashion Crew (Games for the teacher; the pupils join from [clothes-pc-story:R] or the Games list): groups against groups.
// In every turn one pupil of the group is the Reporter (the only one who sees the model); the others are Stylists: they see
// 3 words for each part of the outfit and must ASK the Reporter. The roles turn. Models and questions: outfit-duel.js.
//
// Online like the Grammar Race (book.rooms + book.race of cloud.js): the teacher's device makes the room duels/<CODE> and is the
// only one that writes it, in the field `rc`: { kind: 'crew', rid, seed, groups, turns, status: lobby|run|runway|over,
// teams: { g<n>: [ids] }, skip: { g<n>_<turn> }, bonus: { g<n> }, rw: { i, img } }. Every pupil writes only their own document
// players/<id>: { id, rid, n, g, a: { t<turn>: { q: { <part>: word }, d: ms } } }. Turns and points are worked out from these
// documents (teamState), the same way on every device.
//
// Second way, `rc.mode: 'pc'` = ONE PC PER GROUP: no Reporter. The model, the question and the 3 words are all on the group's PC,
// each group at its own speed. So that listening to the neighbours does not help, every group starts from a different model
// (and gets its own sentences and word order), and the PC says only right / wrong: the right words come out when the game
// is over. The board shows the ranking. The PC writes players/<id>.a.q<i> = { w, d } (i = model × parts + part).

(() => {
  'use strict';
  const { MODELS, PARTS, hash, mulberry, shuffled } = window.OUTFIT;

  const GROUPS = [['Pink', '#dc3394'], ['Purple', '#8e3db5'], ['Blue', '#2b7fc0'], ['Green', '#2e8b3d'], ['Orange', '#e8711a'], ['Red', '#d32f2f'], ['Teal', '#0f8f8a'], ['Gold', '#b8860b']];
  const TURNS = [[5, '5 turns', 'about 8 minutes'], [8, '8 turns', 'about 12 minutes'], [10, '10 turns', 'about 15 minutes']];
  const BONUS = 2;       // complete outfit: all the answers of the turn are right
  const MAX_TEAM = 5;

  /* ---------- the same for everybody ---------- */
  // every group gets the same models, in its own order
  const modelsFor = (rc, g) => {
    if (rc.mode === 'pc') { // one wheel of all the models: the groups start far from each other
      const wheel = shuffled(MODELS, mulberry(hash(rc.seed))), step = Math.max(1, Math.floor(wheel.length / rc.groups));
      return Array.from({ length: rc.turns }, (_, t) => wheel[(g * step + t) % wheel.length]);
    }
    const chosen = shuffled(MODELS, mulberry(hash(rc.seed))).slice(0, rc.turns);
    return shuffled(chosen, mulberry(hash(`${rc.seed}:g${g}`)));
  };
  // one question for each part of the outfit: the same sentences for every group, the words in the group's order
  function questionsFor(rc, g, turn) {
    const m = modelsFor(rc, g)[turn];
    const pick = mulberry(hash(rc.mode === 'pc' ? `${rc.seed}:${m.img}:${g}` : `${rc.seed}:${m.img}`)), mix = mulberry(hash(`${rc.seed}:g${g}:${turn}`));
    return {
      img: m.img,
      list: PARTS.map(([key, label]) => {
        const [text, ...words] = m[key][Math.floor(pick() * m[key].length)];
        return { label, text, right: words[0], words: shuffled(words, mix) };
      }),
    };
  }
  // who does what in a turn: the Reporter turns, and the questions are dealt to the others
  function roles(members, turn) {
    const reporter = members[turn % members.length];
    const stylists = members.filter(id => id !== reporter);
    return { reporter, stylists, owner: PARTS.map((p, k) => stylists[(k + turn) % stylists.length]) };
  }
  // → { turn: the one being played (= rc.turns when finished), pts, ms, last: [the results of the turns played] }
  function teamState(rc, g, docs) {
    const members = rc.teams?.[`g${g}`] || [];
    const res = { turn: 0, pts: 0, ms: 0, last: [], members };
    if (members.length < 2) return res;
    for (let t = 0; t < rc.turns; t++) {
      const { owner } = roles(members, t), q = questionsFor(rc, g, t);
      const given = owner.map((id, k) => docs[id]?.a?.[`t${t}`]?.q?.[k]);
      if (!rc.skip?.[`g${g}_${t}`] && given.some(w => w === undefined)) break;
      const ok = given.map((w, k) => w === q.list[k].right);
      const complete = ok.every(Boolean);
      res.pts += ok.filter(Boolean).length + (complete ? BONUS : 0);
      res.ms += Math.max(0, ...owner.map(id => docs[id]?.a?.[`t${t}`]?.d || 0));
      res.last.push({ q, given, ok, complete });
      res.turn = t + 1;
    }
    return res;
  }
  // one PC per group: the question i is the part i % 4 of the model i / 4
  const howMany = rc => rc.turns * PARTS.length;
  function questionAt(rc, g, i) {
    const q = questionsFor(rc, g, Math.floor(i / PARTS.length));
    return { img: q.img, ...q.list[i % PARTS.length] };
  }
  // 1 point for a right answer, plus the bonus for a complete outfit. → also next: the question to answer now
  function pcState(rc, g, docs) {
    const members = rc.teams?.[`g${g}`] || [], a = docs[members[0]]?.a || {};
    const res = { turn: 0, pts: 0, ms: 0, next: 0, last: [], members };
    let right = 0;
    for (let i = 0; i < howMany(rc) && a[`q${i}`]; i++) {
      if (a[`q${i}`].w === questionAt(rc, g, i).right) { res.pts++; right++; }
      res.ms += a[`q${i}`].d || 0;
      res.next = i + 1;
      if (i % PARTS.length === PARTS.length - 1) {
        if (right === PARTS.length) res.pts += BONUS;
        right = 0;
        res.turn++;
      }
    }
    return res;
  }
  const stateOf = (rc, g, docs) => (rc.mode === 'pc' ? pcState : teamState)(rc, g, docs);

  // the ranking: points (with the ones of the Runway), then finished turns, then time
  const ranking = (rc, docs) => Object.keys(rc.teams || {}).map(key => {
    const g = +key.slice(1), s = stateOf(rc, g, docs);
    return { g, turn: s.turn, ms: s.ms, pts: s.pts + (rc.bonus?.[key] || 0), members: s.members };
  }).sort((a, b) => b.pts - a.pts || b.turn - a.turn || a.ms - b.ms);

  /* ---------- the pop-up ---------- */
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const secs = ms => `${Math.round(ms / 1000)} s`;
  const rand = () => Math.random().toString(36).slice(2, 8);
  const rooms = () => window.book?.rooms, race = () => window.book?.race;
  const pic = img => `img/clothes/model-${img}.jpg`;
  const chip = g => `<span class="fc-chip" style="--g:${GROUPS[g][1]}">${GROUPS[g][0]}</span>`;
  const store = {
    get: k => { try { return JSON.parse(localStorage.getItem('fc-' + k)); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem('fc-' + k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
  };
  function errorText(e) {
    const c = (e && (e.code || e.message)) || '';
    if (/operation-not-allowed|admin-restricted/.test(c)) return 'Online play is not switched on yet. Ask your teacher!';
    if (/permission-denied/.test(c)) return 'Online play is not set up yet. Ask your teacher!';
    if (c === 'notfound') return 'There is no Fashion Crew with this code. Check the letters!';
    if (c === 'expired') return 'This code is too old. Ask your teacher for a new one.';
    if (c === 'busy') return 'Could not make a room. Try again.';
    if (c === 'offline') return 'Online play needs the internet. Try again in a moment.';
    return 'Could not connect. Check the internet and try again.';
  }

  let overlay = null, area = null;
  let net = null;     // { code, rc, list: the player documents, stop: [], paint, and for a pupil: me, view, shown, pick, from }

  function build() {
    overlay = document.createElement('div');
    overlay.className = 'od fc';
    overlay.hidden = true;
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-label', 'Fashion Crew');
    overlay.innerHTML = `<div class="od-box"><header><strong>👗 Fashion Crew</strong><span class="od-code"></span><button type="button" data-fc="close" aria-label="Close">✕</button></header><div class="od-area"></div></div>`;
    document.body.append(overlay);
    area = overlay.querySelector('.od-area');
    overlay.addEventListener('click', e => {
      const b = e.target.closest('[data-fc]');
      if (b) ACT[b.dataset.fc]?.(b);
    });
    overlay.addEventListener('submit', e => { e.preventDefault(); ACT.find(); });
    window.addEventListener('keydown', e => {
      if (overlay.hidden) return;
      e.stopPropagation(); // the arrows must not turn the pages behind
      if (e.key === 'Escape') close();
    }, true);
  }
  function show(host) {
    if (!overlay) build();
    teardown();
    overlay.classList.toggle('host', host);
    overlay.querySelector('.od-code').textContent = '';
    overlay.hidden = false;
  }
  function teardown() {
    net?.stop.forEach(f => f?.());
    net = null;
  }
  function close() { teardown(); overlay.hidden = true; }
  const say = t => { const m = area.querySelector('.od-msg'); if (m) m.textContent = t; };
  // only rewrites the screen when something on it has changed (a click must not be lost)
  let drawn = '';
  function draw(html) { if (html !== drawn || !area.firstChild) { drawn = html; area.innerHTML = html; } }

  // follows the room and the players
  function connect(code, extra) {
    const mine = net = { code, rc: null, list: [], heard: false, stop: [], ...extra };
    overlay.querySelector('.od-code').textContent = `Code ${code}`;
    drawn = '';
    mine.paint ||= paintHost;
    const paint = () => { if (net === mine && mine.rc) mine.paint(); };
    mine.stop.push(rooms().watch(code, d => { if (net === mine && d?.rc?.kind === 'crew') { mine.rc = d.rc; paint(); } }, e => say(errorText(e))));
    mine.stop.push(race().watchPlayers(code, list => {
      if (net !== mine) return;
      mine.list = list;
      mine.heard = true;
      paint();
    }, e => say(errorText(e))));
  }
  const docsNow = () => Object.fromEntries(net.list.filter(p => p.rid === net.rc.rid).map(p => [p.id, p.id === net.me?.id ? net.me : p]));
  const players = () => Object.values(docsNow()).sort((a, b) => a.n.localeCompare(b.n));
  const nameOf = (docs, id) => esc(docs[id]?.n || '…');

  /* ================= the teacher ================= */
  let setup = { mode: 'each', groups: 4, turns: 10 };
  const MODES = [['each', '📱 One device each', 'a Reporter and the Stylists'], ['pc', '💻 One PC per group', 'everything on the group’s PC']];

  function host() {
    show(true);
    const old = store.get('host');
    area.innerHTML = `<div class="od-card">
      <h2>Groups against groups</h2>
      <p class="fc-label">How do you play?</p>
      <div class="fc-opts">${MODES.map(([k, name, how]) => `<button type="button" data-fc="mode" data-v="${k}" class="${k === setup.mode ? 'on' : ''}">${name}<small>${how}</small></button>`).join('')}</div>
      <p>${setup.mode === 'pc' ? 'Every group sits at <b>one PC</b>: model, question and answers are there. Each group gets <b>different models at a different time</b>, so listening to the others does not help. Project this screen: it shows the ranking.' : 'One device for each pupil, 3 or 4 pupils in a group. The <b>Reporter</b> sees the model, the <b>Stylists</b> ask questions and click the words. Project this screen.'}</p>
      <p class="fc-label">How many groups?</p>
      <div class="fc-opts">${[2, 3, 4, 5, 6, 7, 8].map(n => `<button type="button" data-fc="groups" data-v="${n}" class="${n === setup.groups ? 'on' : ''}">${n}</button>`).join('')}</div>
      <p class="fc-label">How long?</p>
      <div class="fc-opts">${TURNS.map(([n, name, time]) => `<button type="button" data-fc="turns" data-v="${n}" class="${n === setup.turns ? 'on' : ''}">${setup.mode === 'pc' ? `${n} models` : name}<small>${setup.mode === 'pc' ? `${n * PARTS.length} questions` : time}</small></button>`).join('')}</div>
      <button type="button" class="od-main" data-fc="make">Make the room ▶</button>
      ${old ? `<button type="button" class="fc-link" data-fc="resume">Go back to the game ${esc(old.code)}</button>` : ''}
      <p class="od-msg" role="status"></p></div>`;
  }

  // the teacher changes the room: at once here, then online
  function change(patch) {
    for (const k in patch) {
      const path = k.split('.').slice(1);
      let o = net.rc;
      while (path.length > 1) o = o[path.shift()] ||= {};
      o[path[0]] = patch[k];
    }
    net.paint();
    rooms().update(net.code, patch).catch(e => say(errorText(e)));
  }

  function paintHost() {
    const rc = net.rc, docs = docsNow();
    if (rc.status === 'lobby') {
      const all = players();
      const byG = GROUPS.slice(0, rc.groups).map((x, g) => all.filter(p => p.g === g));
      const pc = rc.mode === 'pc';
      const wrong = byG.some(l => (pc ? l.length > 1 : l.length === 1)), ready = byG.some(l => l.length > (pc ? 0 : 1)) && !wrong;
      const link = location.href.split('#')[0] + '#play=clothes-pc-story:R/fashion-crew';
      draw(`<div class="fc-host">
        <p class="fc-big">Code <b>${esc(net.code)}</b></p>
        <p class="fc-sub">${pc ? 'On every group’s PC' : 'Pupils'}: open the textbook → <b>Games</b> → <b>Fashion Crew</b>, or go to<br><span class="fc-url">${esc(link)}</span></p>
        <div class="fc-grid">${byG.map((l, g) => `<div class="fc-team" style="--g:${GROUPS[g][1]}"><h3>${GROUPS[g][0]} <small>${l.length}</small></h3><p>${l.map(p => esc(p.n)).join(' · ') || '—'}</p></div>`).join('')}</div>
        <p class="od-msg" role="status">${wrong ? (pc ? 'Two PCs chose the same group: one of them must change.' : 'A group needs at least 2 players.') : ''}</p>
        <div class="od-btns"><button type="button" class="od-main" data-fc="start"${ready ? '' : ' disabled'}>▶ Start</button><button type="button" data-fc="setup">Close this room</button></div></div>`);
      return;
    }
    const rows = ranking(rc, docs);
    const table = final => `<table class="fc-rank">${rows.map((r, i) => `<tr style="--g:${GROUPS[r.g][1]}">
      <th>${final ? ['🥇', '🥈', '🥉'][i] || i + 1 : i + 1}</th><td>${chip(r.g)}<small>${r.members.map(id => nameOf(docs, id)).join(' · ')}</small></td>
      <td class="fc-bar"><progress max="${rc.turns}" value="${r.turn}"></progress><small>${r.turn} / ${rc.turns} · ${secs(r.ms)}</small></td><td class="fc-pts">${r.pts}</td>
      ${final ? '' : `<td>${r.turn < rc.turns && rc.mode !== 'pc' ? `<button type="button" class="fc-link" data-fc="skip" data-g="${r.g}" data-t="${r.turn}" title="A player is missing: go to the next turn">⏭ skip turn</button>` : r.turn < rc.turns ? '' : '✅'}</td>`}</tr>`).join('')}</table>`;
    if (rc.status === 'run') {
      const done = rows.every(r => r.turn >= rc.turns);
      draw(`<div class="fc-host"><h2>${done ? 'Every group has finished!' : 'Who is the best crew?'}</h2>${table(false)}<p class="od-msg" role="status"></p>
        <div class="od-btns"><button type="button" class="${done ? 'od-main' : ''}" data-fc="runway">💃 Runway round</button><button type="button" data-fc="over">🏆 Podium</button></div></div>`);
    } else if (rc.status === 'runway') {
      const order = Object.keys(rc.teams).map(k => +k.slice(1)), g = order[rc.rw.i];
      draw(`<div class="fc-host"><h2>Runway: ${chip(g)} describes</h2>
        <p class="fc-sub">The ${GROUPS[g][0]} crew sees a model on their devices and describes it <b>without saying the animal</b>. The first crew to say the right number: <b>1 point each</b>.</p>
        <div class="fc-line">${MODELS.map((m, i) => `<figure><img src="${pic(m.img)}" alt="Model ${i + 1}"><b>${i + 1}</b></figure>`).join('')}</div>
        <div class="od-btns">${order.filter(o => o !== g).map(o => `<button type="button" class="fc-guess" style="--g:${GROUPS[o][1]}" data-fc="guessed" data-g="${o}">${GROUPS[o][0]} guessed!</button>`).join('')}<button type="button" data-fc="guessed" data-g="-1">Nobody</button></div>
        <p class="od-msg" role="status"></p></div>`);
    } else {
      draw(`<div class="fc-host"><h2>🏆 ${chip(rows[0].g)} wins!</h2>${table(true)}<p class="od-msg" role="status"></p>
        <div class="od-btns"><button type="button" class="od-main" data-fc="again">Play again</button><button type="button" data-fc="setup">New room</button></div></div>`);
    }
  }
  const runwayModel = () => MODELS[Math.floor(Math.random() * MODELS.length)].img;

  /* ================= the pupils ================= */
  function join(message = '') {
    show(false);
    const old = store.get('me');
    area.innerHTML = `<div class="od-card">
      <h2>Join your crew</h2>
      <p>Your teacher shows the code on the board.</p>
      <label>Your name (or your group’s names)<input id="fcName" maxlength="40" autocomplete="off" value="${esc(old?.n || '')}"></label>
      <form><input id="fcCode" maxlength="4" autocomplete="off" placeholder="CODE" aria-label="Room code" value="${esc(old?.code || '')}"><button type="submit" class="od-main">Join</button></form>
      <p class="od-msg" role="status">${esc(message)}</p></div>`;
  }

  function sendMe() {
    store.set('me', { code: net.code, id: net.me.id, rid: net.me.rid, n: net.me.n });
    race().setPlayer(net.code, net.me.id, net.me).catch(e => say(errorText(e)));
  }

  function paintPupil() {
    const rc = net.rc, me = net.me, docs = docsNow();
    if (me.rid !== rc.rid) return;
    const g = me.g;
    if (rc.status === 'lobby') {
      const all = players();
      const pc = rc.mode === 'pc', most = pc ? 1 : MAX_TEAM;
      draw(`<div class="od-card"><h2>Hi ${esc(me.n)}! Choose your group</h2>
        <div class="fc-opts">${GROUPS.slice(0, rc.groups).map(([name, color], i) => {
          const n = all.filter(p => p.g === i && p.id !== me.id).length;
          return `<button type="button" data-fc="group" data-v="${i}" class="fc-g${g === i ? ' on' : ''}" style="--g:${color}"${n >= most && g !== i ? ' disabled' : ''}>${name}<small>${pc ? (n ? 'taken' : g === i ? 'this PC' : 'free') : n + (g === i ? 1 : 0)}</small></button>`;
        }).join('')}</div>
        <p class="od-msg" role="status">${g === null ? '' : 'Ready! Wait for your teacher to start.'}</p></div>`);
      return;
    }
    const members = rc.teams?.[`g${g}`];
    if (!members?.includes(me.id)) { draw(`<div class="od-card"><h2>The game has started</h2><p>You are not in a group this time: sit with a crew and help them, or wait for the next game.</p></div>`); return; }
    const s = stateOf(rc, g, docs);
    if (rc.status === 'over') {
      const rows = ranking(rc, docs), at = rows.findIndex(r => r.g === g);
      draw(`<div class="od-card"><h2>${at === 0 ? 'Your crew wins! 🎉' : `Your crew is n. ${at + 1}`}</h2>
        <table class="fc-rank">${rows.map((r, i) => `<tr style="--g:${GROUPS[r.g][1]}"><th>${['🥇', '🥈', '🥉'][i] || i + 1}</th><td>${chip(r.g)}</td><td class="fc-pts">${r.pts}</td></tr>`).join('')}</table>${rc.mode === 'pc' ? review(rc, g, me) : ''}</div>`);
      return;
    }
    if (rc.status === 'runway') {
      const describer = +Object.keys(rc.teams)[rc.rw.i].slice(1);
      draw(describer === g
        ? `<div class="od-play"><figure><img src="${pic(rc.rw.img)}" alt="Your model"></figure><div class="od-side"><p class="od-part">Runway · your crew describes</p><h2>Describe this model aloud!</h2><p>Don’t say the animal and don’t show your screen. Talk one at a time: the style, the top, the bottom, the shoes, the accessories.</p><p class="fc-frame">The style is… · It is wearing… · It is also carrying…</p></div></div>`
        : `<div class="od-card"><h2>Listen! 👂</h2><p>The ${chip(describer)} crew is describing a model. Look at the board and say its <b>number</b> first!</p></div>`);
      return;
    }
    if (rc.mode === 'pc') { paintOnePc(rc, me, g, s); return; }
    // net.view: the turn on my screen; when my group goes on, I see its result before the next turn
    if (net.view === null) net.view = s.turn;
    if (net.view < s.turn) { reveal(s, g); return; }
    if (s.turn >= rc.turns) { draw(`<div class="od-card"><h2>Finished! 🎉</h2><p>Your crew has <b>${s.pts}</b> points. Look at the board!</p></div>`); return; }
    const t = s.turn, r = roles(members, t), q = questionsFor(rc, g, t);
    const head = `<p class="od-top"><span>${chip(g)}</span><span>Turn ${t + 1} / ${rc.turns}</span><span>★ ${s.pts}</span></p>`;
    const answered = id => r.owner.every((o, k) => o !== id || docs[id]?.a?.[`t${t}`]?.q?.[k] !== undefined);
    if (r.reporter === me.id) {
      draw(`<div class="od-play"><figure><img src="${pic(q.img)}" alt="The model: only you can see it"></figure><div class="od-side">${head}
        <p class="od-part">You are the Reporter 🎤</p><h2>Only you can see the model!</h2>
        <p>Don’t show your screen. Answer your crew’s questions <b>in English</b>.</p>
        <p class="fc-frame">Yes, it is. / No, it isn’t. · It’s blue. · It’s wearing a…</p>
        <ul class="fc-who">${r.stylists.filter(id => r.owner.includes(id)).map(id => `<li>${answered(id) ? '✅' : '⏳'} ${nameOf(docs, id)}</li>`).join('')}</ul></div></div>`);
      return;
    }
    if (net.shown !== t) { net.shown = t; net.from = performance.now(); net.pick = {}; }
    const mine = r.owner.map((o, k) => (o === me.id ? k : -1)).filter(k => k >= 0);
    const sent = me.a[`t${t}`];
    const waiting = r.stylists.filter(id => id !== me.id && !answered(id)).map(id => nameOf(docs, id));
    draw(`<div class="od-card fc-stylist">${head}
      <p class="od-part">You are a Stylist ✂️</p>
      <h2>Ask ${nameOf(docs, r.reporter)}!</h2>
      <p class="fc-frame">What color is…? · Is it wearing a… or a…? · Is the… long or short?</p>
      ${!mine.length ? '<p>This turn has no question for you: help your crew to ask!</p>' : mine.map(k => `<fieldset${sent ? ' disabled' : ''}><legend>${q.list[k].label}</legend><p>${esc(q.list[k].text)}</p>
        <div>${q.list[k].words.map(w => `<button type="button" class="fc-word${(sent ? sent.q[k] : net.pick[k]) === w ? ' on' : ''}" data-fc="word" data-k="${k}" data-w="${esc(w)}">${esc(w)}</button>`).join('')}</div></fieldset>`).join('')}
      ${mine.length && !sent ? `<button type="button" class="od-main" data-fc="send" data-t="${t}"${mine.every(k => net.pick[k]) ? '' : ' disabled'}>Send ✓</button>` : ''}
      <p class="od-msg" role="status">${sent || !mine.length ? (waiting.length ? `Waiting for ${waiting.join(', ')}…` : 'Waiting…') : ''}</p></div>`);
  }

  // one PC per group: the model, the question and the 3 words; net.done = the question just answered (its right / wrong)
  function paintOnePc(rc, me, g, s) {
    const total = howMany(rc), i = net.done ?? s.next;
    if (i >= total) { draw(`<div class="od-card"><h2>Finished! 🎉</h2><p>Your crew has <b>${s.pts}</b> points. Look at the board!</p></div>`); return; }
    if (net.shown !== i) { net.shown = i; net.from = performance.now(); }
    const q = questionAt(rc, g, i), sent = me.a[`q${i}`]?.w, ok = sent === q.right;
    const first = i - (i % PARTS.length);
    const complete = i === first + PARTS.length - 1 && PARTS.every((p, k) => me.a[`q${first + k}`]?.w === questionAt(rc, g, first + k).right);
    draw(`<div class="od-play"><figure><img src="${pic(q.img)}" alt="The model"></figure><div class="od-side fc-answers">
      <p class="od-top"><span>${chip(g)}</span><span>Question ${i + 1} / ${total}</span><span>★ ${s.pts}</span></p>
      <p class="od-part">${q.label}</p><h2>${esc(q.text)}</h2>
      <div class="fc-three">${q.words.map(w => `<button type="button" class="fc-word${sent === w ? (ok ? ' on right' : ' on wrong') : ''}" data-fc="answer" data-i="${i}" data-w="${esc(w)}"${sent !== undefined ? ' disabled' : ''}>${esc(w)}</button>`).join('')}</div>
      <p class="od-msg" role="status">${sent === undefined ? 'Talk quietly, then one click. You cannot change it.' : complete ? `Complete outfit! +${BONUS} bonus 🌟` : ok ? 'Right! ✅' : 'Not this time ❌'}</p>
      ${sent === undefined ? '' : `<button type="button" class="od-main" data-fc="onward">${i + 1 < total ? 'Next ▶' : 'Finish ▶'}</button>`}</div></div>`);
  }
  // when the game is over: the mistakes of the group, with the right words
  function review(rc, g, me) {
    const bad = Array.from({ length: howMany(rc) }, (_, i) => ({ q: questionAt(rc, g, i), w: me.a[`q${i}`]?.w })).filter(x => x.w && x.w !== x.q.right);
    return bad.length ? `<ul class="fc-res">${bad.map(x => `<li class="no"><small>${esc(x.q.text)}</small><b>✓ ${esc(x.q.right)}</b><s>${esc(x.w)}</s></li>`).join('')}</ul>` : '';
  }

  // the result of a turn: now the whole group sees the model
  function reveal(s, g) {
    const t = net.view, x = s.last[t];
    draw(`<div class="od-play"><figure><img src="${pic(x.q.img)}" alt="The model"></figure><div class="od-side">
      <p class="od-top"><span>${chip(g)}</span><span>Turn ${t + 1} / ${net.rc.turns}</span><span>★ ${s.pts}</span></p>
      <h2>${x.complete ? `Complete outfit! +${BONUS} bonus 🌟` : 'Look at the model!'}</h2>
      <ul class="fc-res">${x.q.list.map((q, k) => `<li class="${x.ok[k] ? 'ok' : 'no'}"><small>${esc(q.text)}</small><b>${x.ok[k] ? '✓' : '✗'} ${esc(q.right)}</b>${x.ok[k] || !x.given[k] ? '' : `<s>${esc(x.given[k])}</s>`}</li>`).join('')}</ul>
      <button type="button" class="od-main" data-fc="next">${t + 1 < net.rc.turns ? 'Next turn ▶' : 'Finish ▶'}</button></div></div>`);
  }

  /* ================= the buttons ================= */
  let busy = false;
  const ACT = {
    close,
    /* teacher */
    groups: b => { setup.groups = +b.dataset.v; host(); },
    turns: b => { setup.turns = +b.dataset.v; host(); },
    mode: b => { setup.mode = b.dataset.v; host(); },
    async make() {
      if (busy) return;
      busy = true;
      say('Connecting…');
      try {
        if (!rooms() || !race()) throw Object.assign(new Error('offline'), { code: 'offline' });
        await rooms().ready();
        const rid = rand(), code = await rooms().create(rid);
        await rooms().update(code, { rc: { kind: 'crew', mode: setup.mode, rid, seed: rand(), groups: setup.groups, turns: setup.turns, status: 'lobby', teams: {}, skip: {}, bonus: {}, rw: null } });
        store.set('host', { code, rid });
        if (!overlay.hidden) connect(code);
      } catch (e) { say(errorText(e)); } finally { busy = false; }
    },
    async resume() {
      const old = store.get('host');
      try {
        const d = await race().open(old.code);
        if (d.rc.rid !== old.rid) throw Object.assign(new Error('expired'), { code: 'expired' });
        connect(old.code);
      } catch (e) { say(errorText(e)); }
    },
    setup: () => { try { localStorage.removeItem('fc-host'); } catch { /* storage unavailable */ } host(); },
    start() {
      const all = players(), teams = {};
      for (let g = 0; g < net.rc.groups; g++) {
        const ids = shuffled(all.filter(p => p.g === g).map(p => p.id), Math.random);
        if (ids.length > (net.rc.mode === 'pc' ? 0 : 1)) teams[`g${g}`] = ids;
      }
      change({ 'rc.teams': teams, 'rc.status': 'run' });
    },
    skip: b => change({ [`rc.skip.g${b.dataset.g}_${b.dataset.t}`]: true }),
    runway: () => change({ 'rc.rw': { i: 0, img: runwayModel() }, 'rc.status': 'runway' }),
    guessed(b) {
      const order = Object.keys(net.rc.teams), i = net.rc.rw.i, patch = {};
      if (+b.dataset.g >= 0) for (const key of [order[i], `g${b.dataset.g}`]) patch[`rc.bonus.${key}`] = (net.rc.bonus?.[key] || 0) + 1;
      if (i + 1 < order.length) patch['rc.rw'] = { i: i + 1, img: runwayModel() };
      else patch['rc.status'] = 'over';
      change(patch);
    },
    over: () => change({ 'rc.status': 'over' }),
    // same room and code: a new game id, so the old answers do not count; the pupils join the new game by themselves
    again: () => change({ 'rc.rid': rand(), 'rc.seed': rand(), 'rc.status': 'lobby', 'rc.teams': {}, 'rc.skip': {}, 'rc.bonus': {}, 'rc.rw': null }),
    /* pupils */
    async find() {
      if (busy) return;
      const name = area.querySelector('#fcName').value.trim(), code = area.querySelector('#fcCode').value.trim().toUpperCase();
      if (!name) { say('Write your name.'); return; }
      if (!/^[A-Z]{4}$/.test(code)) { say('Write the 4 letters of the code.'); return; }
      busy = true;
      say('Connecting…');
      try {
        if (!rooms() || !race()) throw Object.assign(new Error('offline'), { code: 'offline' });
        const d = await race().open(code);
        if (d.rc.kind !== 'crew') throw Object.assign(new Error('notfound'), { code: 'notfound' });
        if (overlay.hidden) return;
        // after a reload the same player goes on (same id, the answers are in the room)
        const old = store.get('me'), same = old && old.code === code && old.rid === d.rc.rid && old.n === name;
        const me = { id: same ? old.id : rand() + rand(), rid: d.rc.rid, n: name, g: null, a: {} };
        let loaded = !same;
        connect(code, {
          me, view: null, shown: null, done: null, pick: {},
          paint() {
            if (!loaded) {
              if (!net.heard) return;
              const saved = net.list.find(p => p.id === net.me.id);
              net.me = { ...net.me, ...saved, a: saved?.a || {} };
              loaded = true;
              if (!saved) sendMe();
            }
            if (net.me.rid !== net.rc.rid) { // a new game in the same room
              Object.assign(net, { view: null, shown: null, done: null, pick: {} });
              net.me = { ...net.me, rid: net.rc.rid, g: null, a: {} };
              sendMe();
            }
            paintPupil();
          },
        });
        if (!same) sendMe();
      } catch (e) { say(errorText(e)); } finally { busy = false; }
    },
    group: b => { net.me = { ...net.me, g: +b.dataset.v }; sendMe(); paintPupil(); },
    word: b => { net.pick[b.dataset.k] = b.dataset.w; paintPupil(); },
    send: b => {
      net.me = { ...net.me, a: { ...net.me.a, [`t${b.dataset.t}`]: { q: { ...net.pick }, d: Math.round(performance.now() - net.from) } } };
      sendMe();
      paintPupil();
    },
    next: () => { net.view++; paintPupil(); },
    answer: b => {
      const i = +b.dataset.i;
      if (net.me.a[`q${i}`]) return;
      net.done = i;
      net.me = { ...net.me, a: { ...net.me.a, [`q${i}`]: { w: b.dataset.w, d: Math.round(performance.now() - net.from) } } };
      sendMe();
      paintPupil();
    },
    onward: () => { net.done = null; paintPupil(); },
  };

  window.FASHION_CREW = { host, join };

  document.addEventListener('click', e => {
    if (!e.target.closest('[data-fc-open]')) return;
    e.preventDefault();
    join();
  });

  /* ---------- the Games list on the home page ---------- */
  window.addEventListener('load', () => {
    const list = document.getElementById('gameList');
    if (!list) return;
    const sign = typeof VS_SIGN === 'string' ? VS_SIGN : '';
    const pill = document.createElement('details');
    pill.className = 'game-topic';
    pill.style.setProperty('--c', '#8e3db5');
    pill.innerHTML = `<summary>${sign} Fashion Crew <small>1</small></summary><div class="topic-pages"><a href="#p${PAGES.of('clothes-pc-story:R')}" data-fc-open>${sign} 👥 Fashion Crew</a></div>`;
    list.append(pill);
    document.addEventListener('click', e => { if (!e.target.closest('#gameList')) pill.open = false; });
    list.addEventListener('toggle', e => {
      if (e.target.open) list.querySelectorAll('.game-topic').forEach(o => { if (o !== e.target) o.open = false; });
    }, true);
    window.hideClosedGames?.();
  });
})();
