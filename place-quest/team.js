// Place Quest: TEAM RACE, escape-room style, on Firebase (online.js).
// The teacher makes a room (a 4-letter code) and chooses how many teams, how many PCs per team and how many challenges win.
// Every pupil joins with the code, picks a team and a PC number, and first plays the levels ALONE: at the end of a level
// (2-9) the PC gets its share of the clues for that challenge (sentences with prepositions). Then the team puts the clues together
// (talking!) and taps the place where the hidden letter is. The first team that solves the chosen number of challenges wins.
// The clues are made from room code + team + level, so every team has a different puzzle and cannot copy.
const Team = (() => {
  const KEY = 'place-quest-team-v2';
  const WORD = 'HOMEWORK';                     // one letter for each level 2..9
  const IMGDIR = '../img/place-quest/';
  const LOCK = 15000;                          // a wrong answer closes the puzzle for the team for 15 seconds
  const THEME = {                              // 5 things in a row for every level
    2: ['barrel', 'crate', 'fence', 'pine', 'stump'],
    3: ['hfridge', 'hcooker', 'hsink', 'hdesk', 'hstool'],
    4: ['hbed', 'hbedlamp', 'dresser', 'hwardrobe', 'hchair'],
    5: ['sofa', 'harmchair', 'hcoffee', 'hfloorlamp', 'hbookcase'],
    6: ['hbath', 'hmirror', 'hshower', 'hside', 'htoilet'],
    7: ['barrel', 'crate', 'hfloorlamp', 'table', 'bed'],
    8: ['hbookcase', 'hdesk', 'hoffice', 'harmchair', 'hplant'],
    9: ['bed2', 'nightstand', 'wardrobe', 'dresser', 'sofa'],
  };
  const TEAMS = [
    { id: 'red', name: 'Red', col: '#f06054' }, { id: 'blue', name: 'Blue', col: '#0b4e87' },
    { id: 'purple', name: 'Purple', col: '#8e3db5' }, { id: 'green', name: 'Green', col: '#3e7d3c' },
    { id: 'orange', name: 'Orange', col: '#d98200' }, { id: 'teal', name: 'Teal', col: '#1a9a8a' },
    { id: 'pink', name: 'Pink', col: '#d6458f' }, { id: 'brown', name: 'Brown', col: '#8a5a34' },
  ];
  const teamOf = id => TEAMS.find(t => t.id === id) || TEAMS[0];
  const $ = id => document.getElementById(id);

  // what this device remembers: the room, my team, my PC, and (per room) the levels I finished
  let st = { room: '', team: '', pc: 1, host: false, name: '', rooms: {} };
  try { Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* private mode */ }
  let sim = null;                                // the teacher's simulation (robots), see simulate()
  const persist = () => { if (sim) return; try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* ignore */ } };
  // the levels I finished are remembered per room AND per creation time: a code that is used again later starts from zero
  const roomKey = () => st.room + '@' + ((room && room.created) || 0);
  const mine = () => st.rooms[roomKey()] || (st.rooms[roomKey()] = { done: {} });

  let room = null, players = [], rawPlayers = [], unsubs = [];
  // old documents of an earlier room with the same code do not count: only pupils who joined after this room was made
  const SKEW = 3600000;                          // the pupils' clocks may differ from the teacher's by minutes; a leftover of an old room is at least 12 hours older
  const refilter = () => { players = rawPlayers.filter(p => !room || !room.created || (p.joined || 0) >= room.created - SKEW); };
  const active = () => !!st.room && !st.host;
  const hosting = () => !!st.room && st.host;
  const goal = () => (room && room.cfg && room.cfg.goal) || 3;
  const cid = () => sim ? sim.api.clientId : (window.QuestOnline && window.QuestOnline.clientId);
  const assign = () => (room && room.assign) || {};
  const sizeOf = team => Math.max(1, Object.values(assign()).filter(a => a.team === team).length);   // how many pupils are in a team
  const pcs = () => (room && room.cfg && room.cfg.pcs) || 2;

  /* ---------- the puzzle, made from room + team + level ---------- */
  const hash = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const shuffle = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const name = k => OBJ[k].name;

  // a little real-life problem whose answer is N (1-5), with its equation; harder with the level
  function equation(N, lvl, r) {
    const ri = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
    const pick = a => a[Math.floor(r() * a.length)];
    for (let t = 0; t < 300; t++) {
      if (lvl <= 3) {
        const c = ri(3, 9);
        const story = lvl === 2
          ? pick([`A crate usually breaks after ${N + c} jumps. Frank's little brother already jumped on it ${c} times. How many jumps can it still take?`,
                  `A barrel lid holds ${N + c} jumps. Frank's little brother jumped on it ${c} times yesterday. How many jumps are left?`])
          : pick([`A tray holds ${N + c} cookies. There are already ${c} on it. How many more cookies fit?`,
                  `Mum buys ${N + c} eggs. Frank uses ${c} for a cake. How many eggs are left?`]);
        return { story, expr: `${N + c} − ${c}` };
      }
      if (lvl <= 5) {
        const x = ri(2, 5), y = ri(2, 5), c = x * y - N; if (c < 1) continue;
        const story = lvl === 4
          ? `Frank must read ${x} pages every night for ${y} nights. He has read ${c} pages so far. How many pages are left?`
          : `Frank buys ${x} bags with ${y} apples in each bag. ${c} apples are bad. How many good apples does he have?`;
        return { story, expr: `${x} × ${y} − ${c}` };
      }
      if (lvl <= 7) {
        const x = ri(2, 6), y = ri(2, 6), m = ri(2, 4), d = (x + y) * m - N; if (d < 1 || d > 15) continue;
        const story = lvl === 6
          ? `${x} kids and ${y} adults take a shower. Everybody needs ${m} towels. There are only ${d} towels. How many towels are missing?`
          : `Frank has ${x} old notes and ${y} new notes. He must copy each note ${m} times. ${d} copies are done. How many copies are left?`;
        return { story, expr: `(${x} + ${y}) × ${m} − ${d}` };
      }
      const x = ri(3, 7), w = ri(2, 4), d = x * x - N - w * w;
      if (d >= 1 && d <= 15) return { story: `The floor has ${x} × ${x} tiles. A rug covers ${w} × ${w} tiles and ${d} tiles are broken. How many good tiles are free?`, expr: `${x}² − ${w}² − ${d}` };
      const y = ri(2, 4), z = ri(2, 4), e = x * x - y * z;
      if (e === N) return { story: `The garden has ${x} × ${x} squares. ${y} rows of ${z} squares have flowers. How many squares are still free?`, expr: `${x}² − ${y} × ${z}` };
    }
    return { story: `Frank has ${N + 3} marbles and loses 3. How many are left?`, expr: `${N + 3} − 3` };
  }
  const eqText = q => `✱ is the answer to this problem: ${q.story} (maths: ✱ = ${q.expr}). Tell your teammate the number!`;
  function puzzle(seedText, lvl) {
    const r = rng(hash(seedText.toUpperCase() + '|' + lvl));
    const tix = Math.max(0, TEAMS.findIndex(t => t.id === seedText.split(':')[1]));   // every team gets a different place (up to 5 teams)
    const order = shuffle(THEME[lvl], r), a = (hash(seedText.split(':')[0].toUpperCase() + '|' + lvl) % 5 + tix) % 5;
    const idx = k => order.indexOf(k);
    const truth = (c, j) => {
      if (c.t === 'next') return Math.abs(idx(c.x) - j) === 1;
      if (c.t === 'notnext') return Math.abs(idx(c.x) - j) >= 2;
      if (c.t === 'between') return j > 0 && j < 4 && [order[j - 1], order[j + 1]].includes(c.x) && [order[j - 1], order[j + 1]].includes(c.y);
      if (c.t === 'pos') return Math.abs(c.n - j) === 1;
      if (c.t === 'end') return j === 0 || j === 4;
      return j > 0 && j < 4;                                   // notend
    };
    const cand = [];
    order.forEach((k, i) => { if (i === a) return; cand.push({ t: Math.abs(i - a) === 1 ? 'next' : 'notnext', x: k }); });
    if (a > 0 && a < 4) cand.push({ t: 'between', x: order[a - 1], y: order[a + 1] }, { t: 'notend' }); else cand.push({ t: 'end' });
    const alive = cs => [0, 1, 2, 3, 4].filter(j => cs.every(c => truth(c, j)));
    // a number clue: "next to the thing in place N", where N is the result of an equation that ANOTHER pupil holds
    const n = [a - 1, a + 1].filter(i => i >= 0 && i < 5)[Math.floor(r() * ([a - 1, a + 1].filter(i => i >= 0 && i < 5).length))];
    const posC = { t: "pos", n };
    let pick = null;
    for (let t = 0; t < 800 && !pick; t++) {
      const cs = shuffle(cand, r).slice(0, 3);
      if (cs.length < 3) continue;
      if (alive([...cs, posC]).length === 1 && cs.every(c => alive([c]).length >= 2)) pick = cs;   // together exactly one place, alone never
    }
    if (!pick) pick = shuffle(cand, r).slice(0, 3);             // (never happens in practice)
    const text = c => c.t === "next" ? `The letter is next to ${name(c.x)}.`
      : c.t === "notnext" ? `The letter is not next to ${name(c.x)}.`
      : c.t === "between" ? `The letter is between ${name(c.x)} and ${name(c.y)}.`
      : c.t === "end" ? "The letter is at the end of the row." : "The letter is not at the end of the row.";
    return { order, answer: a, clues: [...pick.map(text), `The letter is next to the thing in place ✱ (count the places from the left). Your teammate has the equation for ✱: ask them!`, eqText(equation(n + 1, lvl, r))], letter: WORD[lvl - 2] };
  }
  const seed = () => st.room + ':' + st.team;
  // clue i belongs to PC (i mod m) + 1: with 2 PCs two clues each, with 3 PCs 2 + 1 + 1
  const holder = i => (i % sizeOf(st.team)) + 1;

  /* ---------- what is happening in the room ---------- */
  function stats() {
    const used = new Set(Object.values(assign()).map(a => a.team));   // the teams the teacher made (before that: the maximum)
    const out = (used.size ? TEAMS.filter(t => used.has(t.id)) : TEAMS.slice(0, (room && room.cfg && room.cfg.teams) || 0)).map(t => {
      const mem = players.filter(p => p.team === t.id);
      const solved = {}, wrong = {};
      mem.forEach(p => {
        Object.entries(p.solved || {}).forEach(([l, ts]) => { if (ts < ((room && room.startedAt) || 0) - SKEW) return; if (!solved[l] || ts < solved[l]) solved[l] = ts; });
        Object.entries(p.wrong || {}).forEach(([l, ts]) => { if (ts < ((room && room.startedAt) || 0) - SKEW) return; if (!wrong[l] || ts > wrong[l]) wrong[l] = ts; });
      });
      const times = Object.values(solved).sort((x, y) => x - y);
      return { ...t, mem, solved, wrong, n: times.length, reach: times.length >= goal() ? times[goal() - 1] : null };
    });
    const win = out.filter(t => t.reach).sort((x, y) => x.reach - y.reach)[0] || null;
    return { teams: out, win };
  }

  /* ---------- talking to Firebase ---------- */
  const online = () => sim ? Promise.resolve(sim.api) : new Promise((res, rej) => {
    if (window.QuestOnline) return res(window.QuestOnline);
    const t = setTimeout(() => rej(new Error('offline')), 8000);
    window.addEventListener('quest-online-ready', () => { clearTimeout(t); res(window.QuestOnline); }, { once: true });
  });
  function watch() {
    unsubs.forEach(u => u()); unsubs = [];
    if (!st.room) return;
    online().then(o => {
      unsubs.push(o.watchRoom(st.room, r => { room = r; refilter(); sync(); render(); }));
      unsubs.push(o.watchPlayers(st.room, p => { rawPlayers = p; refilter(); sync(); render(); }));
    }).catch(() => { msg = 'No internet connection.'; render(); });
  }
  // the teacher's list says in which team I am: copy it and tell my own document (stats read team/pc from there)
  function sync() {
    const a = assign()[cid()];
    if (!a || st.host) return;
    if (st.team !== a.team || st.pc !== a.pc) { st.team = a.team; st.pc = a.pc; persist(); }
    const me = players.find(p => p.id === cid());
    if (!me || me.team !== a.team || me.pc !== a.pc) send({ team: a.team, pc: a.pc, name: st.name });
  }
  const send = async patch => { try { const o = await online(); await o.setPlayer(st.room, o.clientId, patch); } catch (e) { msg = 'No internet: your answer was not sent.'; render(); } };

  /* ---------- the game calls these ---------- */
  // the level I can play: 1 is a free practice; from 2 the levels come in order, and only when the teacher has started
  function levelOpen(id) {
    if (!active()) return null;
    if (id === 1) return true;
    if (!room || room.phase !== 'play' || !st.team) return false;
    return id === 2 || !!mine().done[id - 1];
  }
  // at the end of a level: my share of the clues for this challenge
  function clueFor(lvl) {
    if (!active() || lvl < 2 || lvl > 9) return null;
    mine().done[lvl] = Date.now(); persist();
    send({ team: st.team, pc: st.pc, name: st.name, done: { [lvl]: Date.now() } });
    const P = puzzle(seed(), lvl), texts = P.clues.filter((_, i) => holder(i) === st.pc);
    return { team: teamOf(st.team), pc: st.pc, texts };
  }
  function status() {
    if (!active()) return '';
    if (!room) return 'Connecting…';
    const w = stats().win;
    if (w) return `🏆 Team ${w.name} wins!`;
    if (!st.team) return 'Waiting for your team…';
    return room.phase === 'play' ? `Team ${teamOf(st.team).name} · PC ${st.pc}: race on!` : 'Waiting for the teacher to start…';
  }

  /* ---------- the screens ---------- */
  const root = document.createElement('div');
  root.id = 'team'; root.hidden = true;
  document.getElementById('stage').append(root);
  let view = 'setup', lvl = 2, msg = '', tick = 0;

  const close = () => { root.hidden = true; refreshMenu(); };
  function render() {
    refreshMenu();
    if (root.hidden) return;
    if (view === 'table' && active()) table(); else if (view === 'board' && (hosting() || sim)) board();
  }
  const simBar = () => !sim ? '' : `<div class="tm-sim">🎬 <b>SIMULATION</b> — the other pupils are robots. <button type="button" class="chip" data-sim="table">My table</button><button type="button" class="chip" data-sim="board">Teacher board</button><button type="button" class="chip" data-sim="clues">⏩ My next clues</button><button type="button" class="chip" data-sim="all">👁 All clues</button><button type="button" class="chip" data-sim="speed">Speed ×${sim.speed}</button><button type="button" class="chip" data-sim="exit">Exit</button></div>`;
  const bindSim = () => root.querySelectorAll('[data-sim]').forEach(b => b.onclick = () => simAct(b.dataset.sim));
  const head = (title) => `<header><b>${title}</b><button type="button" class="chip" id="tmX">✕</button></header>`;
  const bindX = () => { const x = $('tmX'); if (x) x.onclick = close; };

  function setup(m) {
    root.hidden = false; view = 'setup'; if (m !== undefined) msg = m;
    root.innerHTML = `<div class="scroll"><h2>👥 Team race</h2>
      <p class="tm-note">2–3 PCs for every team. First play <b>alone</b>: every level gives your PC some <b>clues</b>. Then put the clues together with your team, like in an escape room, and find the hidden letters. The first team to solve the challenges wins!</p>
      <label>Your name <input id="tmName" maxlength="14" autocomplete="off" placeholder="Anna" value="${(st.name || '').replace(/"/g, '')}"></label>
      <label>Room code <input id="tmCode" maxlength="4" autocomplete="off" placeholder="ABCD"></label>
      <p class="tm-msg" id="tmMsg">${msg}</p>
      <div class="row"><button type="button" class="big" id="tmJoin">Join</button><button type="button" class="chip" id="tmMake">I am the teacher: new room</button><button type="button" class="chip" id="tmSim">🎬 Simulation</button><button type="button" class="chip" id="tmX">Close</button></div></div>`;
    bindX();
    $('tmJoin').onclick = join;
    $('tmCode').onkeydown = e => { if (e.key === 'Enter') join(); };
    $('tmMake').onclick = create;
    $('tmSim').onclick = simulate;
    setTimeout(() => $('tmCode') && $('tmCode').focus(), 50);
  }

  async function join() {
    const code = $('tmCode').value.trim().toUpperCase();
    const nm = $('tmName').value.trim().slice(0, 14);
    if (!nm) return setup('Write your name.');
    if (code.length !== 4) return setup('The code has 4 letters.');
    st.name = nm;
    $('tmMsg').textContent = 'Looking for the room…';
    try {
      const o = await online(), r = await o.getRoom(code);
      if (!r || r.game !== 'pq') return setup('There is no team race with this code.');
      st = { ...st, room: code, team: '', pc: 1, host: false, name: nm }; persist(); room = r; players = []; rawPlayers = [];
      await send({ name: nm, joined: Date.now() });
      watch(); table();
    } catch (e) { setup('No internet connection.'); }
  }
  async function create() {
    root.innerHTML = `<div class="scroll"><h2>New team race</h2>
      <label>Max teams <input id="cfT" type="number" min="2" max="8" value="4"></label>
      <label>Pupils per team <input id="cfP" type="number" min="2" max="3" value="2"></label>
      <label>Challenges to win <input id="cfG" type="number" min="1" max="8" value="3"></label>
      <p class="tm-msg" id="tmMsg"></p>
      <div class="row"><button type="button" class="big" id="tmGo">Make the room</button><button type="button" class="chip" id="tmBack">Back</button></div></div>`;
    $('tmBack').onclick = () => setup('');
    $('tmGo').onclick = async () => {
      const cl = (v, a, b) => Math.max(a, Math.min(b, +v || a));
      const cfg = { teams: cl($('cfT').value, 2, 8), pcs: cl($('cfP').value, 2, 3), goal: cl($('cfG').value, 1, 8) };
      $('tmMsg').textContent = 'Making the room…';
      try {
        const o = await online(); const code = await o.createRoom(cfg);
        st = { ...st, room: code, host: true }; persist(); room = null; players = []; rawPlayers = [];
        watch(); view = 'board'; board();
      } catch (e) { $('tmMsg').textContent = 'Could not make the room. Is there internet?'; }
    };
  }

  // the teacher's board: the code, the start button and the race
  function board() {
    root.hidden = false; view = 'board';
    if (!room) { root.innerHTML = `<div class="scroll"><h2>Room ${st.room}</h2><p>Connecting…</p><div class="row"><button type="button" class="chip" id="tmEnd">Leave</button></div></div>`; $('tmEnd').onclick = leave; return; }
    const S = stats();
    root.innerHTML = `<div class="tm-board">
      ${head(`Team race · code <span class="tm-bigcode">${st.room}</span>`)}
      ${simBar()}
      <p class="tm-ask">${room.phase === 'wait' ? 'Tell the pupils the code and their names will appear below. Make the teams, then press Start.' : 'The race is on!'} First team to solve <b>${goal()}</b> challenge${goal() > 1 ? 's' : ''} wins.
        ${room.phase === 'wait' ? '<button type="button" class="big" id="tmStart">Start</button>' : ''}</p>
      <p class="tm-msg" id="tmMsg"></p>
      ${lobby()}
      ${S.win ? `<div class="tm-win" style="--c:${S.win.col}">🏆 Team ${S.win.name} wins!</div>` : ''}
      <div class="tm-score">${S.teams.map(t => `<div class="tm-trow" style="--c:${t.col}"><b>${t.name}</b>
        <span class="tm-pcs">${Array.from({ length: sizeOf(t.id) }, (_, i) => `<i class="${t.mem.some(p => p.pc === i + 1 && p.done) ? 'on' : ''}" title="${t.mem.filter(p => p.pc === i + 1).map(p => p.name || '').join('')}">${i + 1}</i>`).join('')}</span>
        <span class="tm-dots">${Array.from({ length: 8 }, (_, i) => `<i class="${t.solved[i + 2] ? 'on' : ''}"></i>`).join('')}</span>
        <em>${t.n}/${goal()}</em><small>${t.mem.map(p => p.name).filter(Boolean).join(', ')} ${t.mem.filter(p => p.done).length ? ' · ' : ''}${t.mem.filter(p => p.done).length ? 'levels played: ' + Math.max(...t.mem.map(p => Object.keys(p.done || {}).length)) : ''}</small></div>`).join('')}</div>
      <div class="row">${sim ? '' : '<button type="button" class="chip" id="tmEnd">Leave the room</button>'}</div></div>`;
    bindX(); bindSim();
    bindLobby();
    const s = $('tmStart'); if (s) s.onclick = async () => {
      const free = pupils().filter(p => !assign()[p.id]).length;
      if (!Object.keys(assign()).length) return ($('tmMsg').textContent = 'Make the teams first!');
      if (free) return ($('tmMsg').textContent = free + ' pupil' + (free > 1 ? 's are' : ' is') + ' not in a team yet.');
       try { (await online()).updateRoom(st.room, { phase: 'play', startedAt: Date.now() }); } catch (e) { /* offline */ } };
    if ($('tmEnd')) $('tmEnd').onclick = leave;
  }
  /* ---------- the lobby: names, random teams, or choose who is with whom ---------- */
  const pupils = () => players.filter(p => p.name).sort((a, b) => (a.joined || 0) - (b.joined || 0));
  const teamList = () => TEAMS.slice(0, (room && room.cfg && room.cfg.teams) || 2);
  function saveAssign(map) {                      // map: pupil id -> team id; the PC numbers are given in order inside each team
    const cnt = {}, out = {};
    pupils().forEach(p => { const t = map[p.id]; if (t) { cnt[t] = (cnt[t] || 0) + 1; out[p.id] = { team: t, pc: cnt[t] }; } });
    online().then(o => o.updateRoom(st.room, { assign: out })).catch(() => { msg = 'No internet.'; });
  }
  const curMap = () => Object.fromEntries(Object.entries(assign()).map(([id, a]) => [id, a.team]));
  function randomTeams() {
    const ids = shuffle(pupils().map(p => p.id), Math.random), map = {};
    if (ids.length < 2) return;
    const k = Math.min(teamList().length, Math.max(1, Math.ceil(ids.length / ((room.cfg && room.cfg.pcs) || 2))));
    ids.forEach((id, i) => { map[id] = TEAMS[i % k].id; });          // dealt like cards: the teams have the same size (+1 at most)
    saveAssign(map);
  }
  function lobby() {
    const ps = pupils(), wait = room.phase === 'wait';
    if (!ps.length) return '<div class="tm-lobby"><b>Pupils</b><p class="tm-note">Nobody has joined yet…</p></div>';
    return `<div class="tm-lobby"><div class="tm-lhead"><b>Pupils (${ps.length})</b>${wait ? '<button type="button" class="chip" id="lbRand">🎲 Random teams</button><button type="button" class="chip" id="lbClear">Clear</button>' : ''}</div>
      ${ps.map(p => { const a = assign()[p.id], lock = !wait && a; return `<div class="tm-lrow"><span class="tm-lname">${esc(p.name)}</span>${teamList().map(t => `<button type="button" class="tm-lt${a && a.team === t.id ? ' on' : ''}" data-p="${p.id}" data-t="${t.id}" style="--c:${t.col}" ${lock ? 'disabled' : ''}>${t.name}</button>`).join('')}${a ? `<small>PC ${a.pc}</small>` : ''}</div>`; }).join('')}</div>`;
  }
  const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function bindLobby() {
    const r = $('lbRand'); if (r) r.onclick = randomTeams;
    const c = $('lbClear'); if (c) c.onclick = () => saveAssign({});
    root.querySelectorAll('.tm-lt').forEach(b => b.onclick = () => { const m = curMap(); if (m[b.dataset.p] === b.dataset.t) delete m[b.dataset.p]; else m[b.dataset.p] = b.dataset.t; saveAssign(m); });
  }
  function leave() { unsubs.forEach(u => u()); unsubs = []; st.room = ''; st.host = false; st.team = ''; persist(); room = null; players = []; rawPlayers = []; close(); }

  // a pupil's table: my clues, the row of places, the answer
  function table() {
    root.hidden = false; view = 'table';
    if (!room) { root.innerHTML = `<div class="scroll"><h2>Connecting…</h2><div class="row"><button type="button" class="chip" id="tmEnd">Leave</button></div></div>`; $('tmEnd').onclick = leave; return; }
    if (!st.team) { root.innerHTML = `<div class="tm-board">${head('Team race · room ' + st.room)}${simBar()}<p class="tm-ask">Hi <b>${esc(st.name || '')}</b>! 👋 Wait for your teacher to make the teams. Your team and your clues will appear here.</p><p class="tm-note">While you wait you can practice level 1 (open the menu).</p><div class="row"><button type="button" class="chip" id="tmEnd">Leave the room</button></div></div>`; bindX(); $('tmEnd').onclick = leave; return; }
    const S = stats(), T = S.teams.find(t => t.id === st.team) || { solved: {}, wrong: {}, n: 0, col: '#999', name: '' };
    const P = puzzle(seed(), lvl), m = mine();
    const ok = !!T.solved[lvl], locked = !ok && T.wrong[lvl] && Date.now() - T.wrong[lvl] < LOCK;
    const myDone = l => !!m.done[l];
    const rowHTML = P.order.map((k, i) => {
      const d = OBJ[k], win = ok && i === P.answer;
      return `<button type="button" class="tm-spot${win ? ' win' : ''}" data-i="${i}" ${locked || ok ? 'disabled' : ''}><img alt="" src="${d.src || IMGDIR + d.img + '.png'}"><span>${d.name}</span>${win ? `<b class="tm-letter">${P.letter}</b>` : ''}<em class="tm-n">${i + 1}</em></button>`;
    }).join('');
    const nameOf = h => { const e = Object.entries(assign()).find(([, v]) => v.team === st.team && v.pc === h), p = e && players.find(q => q.id === e[0]); return (p && p.name) || 'Your teammate'; };
    const clues = P.clues.map((c, i) => {
      const h = holder(i), mineC = (h === st.pc && myDone(lvl)) || (sim && sim.showAll);
      return `<li style="--c:${teamOf(st.team).col}"><i>${h}</i>${mineC ? c : (h === st.pc ? 'Finish the level to get your clues!' : `${esc(nameOf(h))} (PC ${h}) has this clue. Ask them!`)}</li>`;
    }).join('');
    root.innerHTML = `<div class="tm-board">
      <header><b style="color:${T.col}">Team ${T.name}</b> · <span class="tm-pill" style="--c:${T.col}">${st.pc}</span> ${esc(st.name || '')} · room ${st.room}
        <span class="tm-status">${status()}</span><button type="button" class="chip" id="tmX">✕</button></header>
      ${simBar()}
      <div class="tm-levels">${Array.from({ length: 8 }, (_, i) => i + 2).map(l => `<button type="button" class="tm-lv${l === lvl ? ' on' : ''}${T.solved[l] ? ' ok' : ''}" data-l="${l}">${l}</button>`).join('')}<span>Challenge ${lvl}: ${LEVELS[lvl - 1].title} · solved <b>${T.n}/${goal()}</b></span></div>
      ${S.win ? `<div class="tm-win" style="--c:${S.win.col}">🏆 Team ${S.win.name} wins!</div>` : ''}
      <p class="tm-ask">${ok ? `Yes! The letter is <b>${P.letter}</b>. Go to the next challenge!` : myDone(lvl) ? 'Put <b>all</b> the clues together with your team. Where is the <b>letter</b>? Tap the place!' : `Play <b>level ${lvl}</b> alone to get your clues. (Open the menu and choose it.)`}</p>
      <div class="tm-row">${rowHTML}</div>
      <ul class="tm-clues">${clues}</ul>
      <p class="tm-msg" id="tmMsg">${locked ? '' : msg}</p>
    </div>`;
    bindX(); bindSim();
    root.querySelectorAll('.tm-lv').forEach(b => b.onclick = () => { lvl = +b.dataset.l; msg = ''; table(); });
    root.querySelectorAll('.tm-spot').forEach(b => b.onclick = () => guess(+b.dataset.i, P));
    clearTimeout(tick);
    if (locked) {
      const left = () => Math.ceil((LOCK - (Date.now() - T.wrong[lvl])) / 1000);
      const upd = () => { const e = $('tmMsg'); if (!e || root.hidden) return; if (left() <= 0) return table(); e.textContent = `Not there! Think and talk to your team. Try again in ${left()} s.`; tick = setTimeout(upd, 500); };
      upd();
    }
  }

  function guess(i, P) {
    if (i === P.answer) { msg = ''; send({ team: st.team, pc: st.pc, name: st.name, solved: { [lvl]: Date.now() } }); }
    else send({ team: st.team, pc: st.pc, name: st.name, wrong: { [lvl]: Date.now() } });
    // my own screen answers at once (the snapshot arrives a moment later)
    const me = players.find(p => p.id === cid());
    if (me) { if (i === P.answer) (me.solved = me.solved || {})[lvl] = Date.now(); else (me.wrong = me.wrong || {})[lvl] = Date.now(); }
    table();
  }

  function refreshMenu() {
    const b = $('teamBtn'); if (!b) return;
    b.textContent = hosting() ? `👥 Team race · room ${st.room}` : active() ? (st.team ? `👥 ${teamOf(st.team).name} · ${st.name || 'PC ' + st.pc}` : '👥 Team race · waiting') : '👥 Team race';
    const n = $('teamNote'); if (n) n.textContent = status();
    if (window.__pq && window.__pq.buildMenu && !$('menu').hidden) window.__pq.buildMenu();
  }

  /* ---------- the teacher's SIMULATION: the same screens, a fake room in memory and robots for the other pupils ---------- */
  const merge = (a, b) => { for (const k in b) { if (b[k] && typeof b[k] === 'object') a[k] = merge(a[k] || {}, b[k]); else a[k] = b[k]; } return a; };
  function fakeApi() {
    const R = { room: null }, P = {}, rl = new Set(), pl = new Set();
    const emitP = () => { const a = Object.keys(P).map(id => ({ id, ...JSON.parse(JSON.stringify(P[id])) })); pl.forEach(f => f(a)); };
    return {
      clientId: 'me',
      setRoom(r) { R.room = r; rl.forEach(f => f({ ...R.room })); },
      async getRoom() { return R.room; },
      watchRoom(c, cb) { rl.add(cb); cb(R.room && { ...R.room }); return () => rl.delete(cb); },
      watchPlayers(c, cb) { pl.add(cb); setTimeout(emitP, 0); return () => pl.delete(cb); },
      async updateRoom(c, p) { Object.assign(R.room, p); rl.forEach(f => f({ ...R.room })); },
      async setPlayer(c, id, d) { P[id] = merge(P[id] || {}, d); emitP(); },
    };
  }
  function simulate() {
    const saved = { st: JSON.parse(JSON.stringify(st)), view };
    unsubs.forEach(u => u()); unsubs = [];
    const api = fakeApi(), timers = [];
    sim = { api, speed: 1, saved, timers, dead: false };
    const cfg = { teams: 3, pcs: 2, goal: 2 };
    const names = { me: 'You', 'bot-red2': 'Giulia', 'bot-blue1': 'Marco', 'bot-blue2': 'Sara', 'bot-purple1': 'Luca', 'bot-purple2': 'Anna' };
    const asg = { me: { team: 'red', pc: 1 }, 'bot-red2': { team: 'red', pc: 2 }, 'bot-blue1': { team: 'blue', pc: 1 }, 'bot-blue2': { team: 'blue', pc: 2 }, 'bot-purple1': { team: 'purple', pc: 1 }, 'bot-purple2': { team: 'purple', pc: 2 } };
    api.setRoom({ code: 'DEMO', host: 'me', game: 'pq', cfg, phase: 'play', startedAt: Date.now(), assign: asg });
    st = { room: 'DEMO', team: 'red', pc: 1, host: false, name: 'You', rooms: {} };
    room = null; players = []; rawPlayers = []; lvl = 2; msg = '';
    watch();
    api.setPlayer('DEMO', 'me', { team: 'red', pc: 1, name: 'You', joined: Date.now() });
    // the robots: every one plays the levels at its own pace; when a whole team has its clues, it thinks and answers
    const bots = [];
    ['red', 'blue', 'purple'].forEach(tm => [1, 2].forEach(pc => { if (!(tm === 'red' && pc === 1)) bots.push({ id: 'bot-' + tm + pc, team: tm, pc, lvl: 2 }); }));
    const later = (fn, ms) => { const h = setTimeout(() => { if (!sim || sim.dead) return; fn(); }, ms / sim.speed); timers.push(h); };
    const play = b => later(() => {
      if (b.lvl > 9) return;
      api.setPlayer('DEMO', b.id, { team: b.team, pc: b.pc, done: { [b.lvl]: Date.now() } }); b.lvl++; play(b);
    }, 30000 + Math.random() * 20000);
    bots.forEach(b => { api.setPlayer('DEMO', b.id, { team: b.team, pc: b.pc, name: names[b.id], joined: Date.now() }); play(b); });
    const thinking = {};
    const loop = () => later(() => {
      ['blue', 'purple'].forEach(tm => { for (let l = 2; l <= 9; l++) {
        const key = tm + l, mem = players.filter(p => p.team === tm);
        const ready = mem.length >= 2 && mem.every(p => p.done && p.done[l]), solved = mem.some(p => p.solved && p.solved[l]);
        if (!ready || solved || thinking[key]) continue;
        thinking[key] = true;
        const bot = bots.find(b => b.team === tm), P = puzzle('DEMO:' + tm, l);
        const answer = () => api.setPlayer('DEMO', bot.id, { solved: { [l]: Date.now() } });
        if (Math.random() < .3) { later(() => api.setPlayer('DEMO', bot.id, { wrong: { [l]: Date.now() } }), 7000); later(answer, 24000); }
        else later(answer, 8000 + Math.random() * 8000);
        break;
      } });
      loop();
    }, 2000);
    loop();
    view = 'table'; table();
  }
  function simAct(a) {
    if (!sim) return;
    if (a === 'table') { view = 'table'; table(); }
    else if (a === 'board') { view = 'board'; board(); }
    else if (a === 'all') { sim.showAll = !sim.showAll; render(); }
    else if (a === 'speed') { sim.speed = sim.speed === 1 ? 4 : 1; render(); }
    else if (a === 'clues') {      // the teacher takes the clues of her next level without playing it
      let l = 2; while (l <= 9 && mine().done[l]) l++;
      if (l <= 9) { clueFor(l); lvl = l; }
      view = 'table'; table();
    } else if (a === 'exit') {
      sim.dead = true; sim.timers.forEach(clearTimeout); unsubs.forEach(u => u()); unsubs = [];
      st = sim.saved.st; sim = null; room = null; players = []; rawPlayers = []; view = 'setup';
      if (st.room) watch();
      close();
    }
  }

  const open = () => {
    if (hosting()) { view = 'board'; if (!unsubs.length) watch(); board(); }
    else if (active()) { view = 'table'; if (!unsubs.length) watch(); table(); }
    else setup('');
  };
  const bind = () => { const b = $('teamBtn'); if (b) b.onclick = open; refreshMenu(); if (st.room) watch(); };
  bind();
  return { active, clueFor, levelOpen, status, puzzle, setup, open, bind, _state: () => ({ st, room, players }), _set: (r, p) => { room = r; players = p; } };
})();

window.Team = Team;   // (a const at the top of a script is not on window)
