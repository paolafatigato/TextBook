// Music ([mus-guess]): the pop-up "Name that tune", screen only. It has no page of its own (a printed book could not use it):
// it opens from the button on [mus-guess:L] and from the pill "Music" of the Games list on the home page (window.MUS_GAME.open()).
// Adapted from the "sarabanda" site: guess the song, a timer, 3 options when time is up, points for a quick answer, but with NO lyrics:
// the clues are written in music-songs.js (MUSIC_SONGS). Nothing is loaded from outside and nothing is sent anywhere.
//
// Two ways to play
//   Solo (type it): clue 1 appears, clue 2 after 10 s, clue 3 after 20 s. Type the title: 3 / 2 / 1 points by the clue you had.
//                   After 30 s three options appear for 12 s (1 point). A wrong guess costs nothing: try again.
//   Teams (whiteboard): 2–4 teams. The host (the teacher or a pupil) shows the clues one by one; a team presses its button (or its number key)
//                   to answer aloud; the host presses ✓ (3 / 2 / 1 points by the clue) or ✗ (that team is out of this song).
//                   The host can hold "Peek at the answer" to read it without showing the class.
// Rounds: "Clues" (3 clues each), "Translate the title" (the title in Italian: say it in English), or a mix.

(() => {
  const SONGS = window.MUSIC_SONGS || [];
  if (!SONGS.length) return;
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const shuffle = a => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };

  /* ================= the answer: a forgiving match ================= */
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’`]/g, "'").replace(/[^a-z0-9' ]/g, ' ').replace(/'/g, '').replace(/\s+/g, ' ').trim();
  // "Volare (Nel blu dipinto di blu)" is also "Volare" and "Nel blu dipinto di blu"
  const variants = t => {
    const out = [t], m = t.match(/^(.*?)\s*\((.*)\)\s*$/);
    if (m) out.push(m[1], m[2]);
    return out.map(norm).filter(Boolean);
  };
  const matches = (guess, title) => {
    const g = norm(guess);
    if (!g) return false;
    return variants(title).some(t => {
      if (t === g) return true;
      if (g.length >= 4 && t.includes(g) && g.split(' ').length >= Math.min(2, t.split(' ').length)) return true;
      const gw = g.split(' ').filter(w => w.length > 2), tw = t.split(' ');
      const hit = gw.filter(w => tw.some(x => x === w || (w.length > 4 && (x.includes(w) || w.includes(x)))));
      return hit.length > 0 && hit.length >= Math.max(1, Math.min(gw.length, tw.length) * .75);
    });
  };
  const listenUrl = s => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(`${s.title.replace(/\s*\(.*\)/, '')} ${s.artist} official`);

  /* ================= the pop-up ================= */
  document.body.insertAdjacentHTML('beforeend', `
    <div class="mu-modal" id="muModal" role="dialog" aria-modal="true" aria-labelledby="muTitle" hidden>
      <div class="mu-box">
        <div class="mu-top">
          <button type="button" id="muBack" hidden>← Menu</button>
          <span class="ttl" id="muTitle">Name that tune</span>
          <span class="sc" id="muScore"></span>
          <button type="button" id="muClose" aria-label="Close">✕</button>
        </div>
        <div class="mu-area" id="muArea"></div>
      </div>
    </div>`);
  const modal = $('muModal'), area = $('muArea');
  const setScore = s => { $('muScore').textContent = s ?? ''; };

  let timers = [];
  const later = (f, ms) => timers.push(setTimeout(f, ms));
  const every = (f, ms) => timers.push(setInterval(f, ms));
  const stop = () => { timers.forEach(t => { clearTimeout(t); clearInterval(t); }); timers = []; };

  // the settings of the next round of play
  const cfg = { mode: 'solo', round: 'clues', n: 8, teams: 3 };
  let game = null;

  function menu() {
    stop(); game = null;
    $('muBack').hidden = true;
    setScore('');
    area.innerHTML = `
      <h3>Name that <em>tune</em></h3>
      <p>Clues, a timer and points. Which song is it? <b>No lyrics</b>: only clues in English.</p>
      <div class="mu-modes">
        <button type="button" class="mu-mode${cfg.mode === 'solo' ? ' on' : ''}" data-mode="solo"><b>Solo · type it</b>Read the clues, type the title. 3, 2 or 1 points. 3 options when time is up.</button>
        <button type="button" class="mu-mode${cfg.mode === 'teams' ? ' on' : ''}" data-mode="teams"><b>Teams · whiteboard</b>2–4 teams, a host, buzz and answer aloud. Good for the whole class.</button>
      </div>
      <div class="mu-opts">
        <label>Round <select id="muRound"><option value="clues">Clues</option><option value="translate">Translate the title</option><option value="mix">Mix</option></select></label>
        <label>Songs <select id="muN"><option>5</option><option>8</option><option>10</option><option>12</option></select></label>
        <label id="muTeamsLab"${cfg.mode === 'teams' ? '' : ' hidden'}>Teams <select id="muTeams"><option>2</option><option>3</option><option>4</option></select></label>
      </div>
      <button type="button" class="mu-go" id="muStart">Play ▶</button>`;
    $('muRound').value = cfg.round; $('muN').value = String(cfg.n); $('muTeams').value = String(cfg.teams);
  }

  function open() {
    modal.hidden = false;
    document.documentElement.classList.add('gq-open');
    menu();
    $('muClose').focus();
  }
  function close() {
    stop();
    modal.hidden = true;
    document.documentElement.classList.remove('gq-open');
  }

  area.addEventListener('click', e => {
    const mode = e.target.closest('[data-mode]');
    if (mode) { cfg.mode = mode.dataset.mode; menu(); return; }
    if (e.target.closest('#muStart')) {
      cfg.round = $('muRound').value; cfg.n = +$('muN').value; cfg.teams = +$('muTeams').value;
      start();
    }
  });
  $('muBack').addEventListener('click', menu);
  $('muClose').addEventListener('click', close);
  modal.addEventListener('click', e => { if (e.target === modal) close(); });
  // while the pop-up is open the arrow keys must not turn the book's pages; Enter sends the typed title, 1–4 are the team buttons
  document.addEventListener('keydown', e => {
    if (modal.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'Enter' && e.target.id === 'muGuess') { e.preventDefault(); guess(); }
    else if (game && game.mode === 'teams' && /^[1-4]$/.test(e.key) && e.target.tagName !== 'INPUT') buzz(+e.key - 1);
    e.stopPropagation();
  }, true);
  document.querySelectorAll('[data-mus-game]').forEach(b => b.addEventListener('click', open));

  /* ================= a game ================= */
  function start() {
    const pool = shuffle(SONGS);
    const rounds = [];
    for (const s of pool) {
      if (rounds.length >= cfg.n) break;
      let kind = cfg.round;
      if (kind === 'mix') kind = s.it && Math.random() < .4 ? 'translate' : 'clues';
      if (kind === 'translate' && !s.it) continue;   // no translation for this one
      rounds.push({ song: s, kind });
    }
    game = { mode: cfg.mode, rounds, i: 0, score: 0, ok: 0, first: 0, teams: Array.from({ length: cfg.teams }, (_, k) => ({ name: 'Team ' + (k + 1), pts: 0 })) };
    $('muBack').hidden = false;
    next();
  }

  const cur = () => game.rounds[game.i];
  const header = () => `<div class="mu-card"><div class="lab">Song ${game.i + 1} / ${game.rounds.length} · ${cur().kind === 'translate' ? 'Translate the title' : 'Clues'}</div>`;

  function next() {
    stop();
    if (game.i >= game.rounds.length) return end();
    game.mode === 'solo' ? soloQuestion() : teamQuestion();
  }

  /* ---------- solo ---------- */
  let q = null;   // { clue, phase, left, locked }
  function soloQuestion() {
    const r = cur();
    q = { clue: 1, phase: 'type', left: 30, locked: false };
    setScore(`🏆 ${game.score}`);
    const clues = r.kind === 'translate'
      ? `<div class="mu-clue"><small>Italian</small>${esc(r.song.it)}</div><div class="mu-clue hid">Say the title of the song in English.</div>`
      : [0, 1, 2].map(k => `<div class="mu-clue hid" id="muClue${k}"><small>Clue ${k + 1}</small><span>${k === 0 ? esc(r.song.clues[0]) : '…'}</span></div>`).join('');
    area.innerHTML = `${header()}${clues}</div>
      <div class="mu-timer"><div class="mu-ring"><svg viewBox="0 0 56 56"><circle class="tr" cx="28" cy="28" r="24"/><circle class="pg" id="muPg" cx="28" cy="28" r="24"/></svg><b id="muNum">30</b></div><div class="msg" id="muMsg"></div></div>
      <div id="muPhase"></div>`;
    $('muClue0')?.classList.remove('hid');
    typePhase();
    every(tick, 1000);
  }
  function typePhase() {
    $('muMsg').innerHTML = `<b>Type the title.</b> The sooner you answer, the more points: ${cur().kind === 'translate' ? '3' : '3, 2 or 1'}.`;
    $('muPhase').innerHTML = `<div class="mu-guess"><input id="muGuess" type="text" placeholder="Title of the song…" autocomplete="off" autocorrect="off" spellcheck="false"><button type="button" id="muOk">OK ✓</button></div><p id="muHint" style="margin-top:10px;font:600 13px var(--mu-mono);opacity:.8"></p>`;
    $('muOk').addEventListener('click', guess);
    $('muGuess').focus();
  }
  function ring(left, total) {
    const pg = $('muPg'); if (!pg) return;
    pg.style.strokeDashoffset = String(150.8 * (1 - left / total));
    pg.classList.toggle('hot', left <= 5);
    $('muNum').textContent = left;
  }
  function tick() {
    if (!q || q.locked) return;
    q.left--;
    const r = cur();
    if (q.phase === 'type') {
      ring(q.left, 30);
      const elapsed = 30 - q.left;
      if (r.kind === 'clues') {
        if (elapsed === 10) revealClue(1);
        if (elapsed === 20) revealClue(2);
      }
      if (q.left <= 0) choices();
    } else {
      ring(q.left, 12);
      if (q.left <= 0) pick(-1);
    }
  }
  function revealClue(k) {
    q.clue = k + 1;
    const el = $('muClue' + k);
    if (!el) return;
    el.querySelector('span').textContent = cur().song.clues[k];
    el.classList.remove('hid');
  }
  function guess() {
    if (!game || game.mode !== 'solo' || !q || q.locked || q.phase !== 'type') return;
    const v = $('muGuess').value;
    if (!v.trim()) return;
    if (matches(v, cur().song.title)) {
      const pts = cur().kind === 'translate' ? 3 : 4 - q.clue;
      result(true, pts, true);
    } else {
      const inp = $('muGuess');
      inp.style.borderColor = 'var(--pal-coral)';
      later(() => { inp.style.borderColor = ''; }, 700);
      $('muHint').textContent = '✗ Not this one. Try again, or wait for the options.';
      inp.select();
    }
  }
  function choices() {
    q.phase = 'choice'; q.left = 12;
    ring(12, 12);
    const r = cur();
    const wrong = shuffle(SONGS.filter(s => s.id !== r.song.id)).slice(0, 3);
    const opts = shuffle([r.song, ...wrong]);
    if (r.kind === 'clues') { revealClue(1); revealClue(2); }
    $('muMsg').innerHTML = '<b>Time is up!</b> Choose the right title: 1 point.';
    $('muPhase').innerHTML = `<div class="mu-choices">${opts.map((s, i) => `<button type="button" class="mu-choice" data-i="${i}"><i>${'ABCD'[i]}</i>${esc(s.title)}</button>`).join('')}</div>`;
    q.opts = opts;
    $('muPhase').querySelectorAll('.mu-choice').forEach(b => b.addEventListener('click', () => pick(+b.dataset.i)));
  }
  function pick(i) {
    if (!q || q.locked) return;
    const r = cur();
    const btns = [...$('muPhase').querySelectorAll('.mu-choice')];
    const right = q.opts[i] && q.opts[i].id === r.song.id;
    btns.forEach((b, k) => { b.disabled = true; if (q.opts[k].id === r.song.id) b.classList.add('ok'); else if (k === i) b.classList.add('no'); });
    q.locked = true;
    stop();
    later(() => result(right, right ? 1 : 0, false), 900);
  }
  function result(ok, pts, typed) {
    stop();
    if (q) q.locked = true;
    const r = cur();
    game.score += pts;
    if (ok) { game.ok++; if (typed && (r.kind === 'translate' || q.clue === 1)) game.first++; }
    setScore(`🏆 ${game.score}`);
    area.innerHTML = `
      <div class="mu-verdict ${ok ? 'ok' : 'no'}">${ok ? '🎉 Yes!' : '😅 Not this time'}<span style="margin-left:auto;font:700 18px var(--mu-mono)">${pts ? '+' + pts : '0'} pt</span></div>
      ${revealCard(r.song)}
      <button type="button" class="mu-go" id="muNext" style="margin-top:14px">${game.i + 1 >= game.rounds.length ? 'See the score' : 'Next song'} ▶</button>`;
    $('muNext').addEventListener('click', () => { game.i++; next(); });
    $('muNext').focus();
  }
  const revealCard = s => `
    <div class="mu-card"><div class="mu-reveal"><div class="disc"></div><div><b>${esc(s.title)}</b><span>${esc(s.artist)} · ${s.year}</span></div></div>
      <p style="margin:10px 0 0;font:400 14px/1.45 'Nunito',sans-serif;opacity:.9">${s.clues.map(esc).join(' ')}</p>
      <a class="mu-listen" href="${listenUrl(s)}" target="_blank" rel="noopener">▶ Listen to it (new tab)</a></div>`;

  /* ---------- teams ---------- */
  let t = null;   // { clue, turn: team index or -1, out: Set }
  function teamQuestion() {
    const r = cur();
    t = { clue: 1, turn: -1, out: new Set() };
    setScore('');
    const clues = r.kind === 'translate'
      ? `<div class="mu-clue"><small>Italian</small>${esc(r.song.it)}</div><div class="mu-clue hid">Say the title of the song in English.</div>`
      : [0, 1, 2].map(k => `<div class="mu-clue hid" id="muClue${k}"><small>Clue ${k + 1}</small><span>${k === 0 ? esc(r.song.clues[0]) : '…'}</span></div>`).join('');
    area.innerHTML = `${header()}${clues}</div>
      <div class="mu-buzz" id="muBuzz">${game.teams.map((tm, k) => `<button type="button" class="mu-team" data-t="${k}">${esc(tm.name)}<b>${tm.pts}</b><small style="font:700 11px var(--mu-mono);opacity:.7">key ${k + 1}</small></button>`).join('')}</div>
      <div class="mu-host" id="muHost"></div>
      <p id="muHostMsg" style="font:600 13px var(--mu-mono);opacity:.85;margin:8px 0 0"></p>`;
    $('muClue0')?.classList.remove('hid');
    $('muBuzz').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) buzz(+b.dataset.t); });
    hostButtons();
  }
  function hostButtons() {
    const r = cur();
    const maxClue = r.kind === 'translate' ? 1 : 3;
    const pts = r.kind === 'translate' ? 3 : 4 - t.clue;
    const buzzed = t.turn >= 0;
    $('muHost').innerHTML = buzzed
      ? `<button type="button" class="mu-go" id="muYes">✓ Correct · +${pts}</button><button type="button" class="mu-go alt" id="muNo">✗ Wrong</button>`
      : `${t.clue < maxClue ? '<button type="button" class="mu-go alt" id="muMore">Next clue</button>' : ''}<button type="button" class="mu-go alt" id="muPeek">Hold to peek (host)</button><button type="button" class="mu-go alt" id="muGive">Show the answer</button>`;
    $('muHostMsg').textContent = buzzed ? `${game.teams[t.turn].name} answers aloud. Is it right?` : (t.clue === maxClue ? 'Last clue: 1 point. The teams can buzz.' : `Teams: press your button to answer. Now ${pts} point${pts > 1 ? 's' : ''}.`);
    $('muYes')?.addEventListener('click', () => teamResult(true));
    $('muNo')?.addEventListener('click', () => teamResult(false));
    $('muMore')?.addEventListener('click', () => { revealClue2(); });
    $('muGive')?.addEventListener('click', () => reveal(-1));
    const peek = $('muPeek');
    if (peek) {
      const show = () => { peek.textContent = cur().song.title; };
      const hide = () => { peek.textContent = 'Hold to peek (host)'; };
      peek.addEventListener('pointerdown', show);
      ['pointerup', 'pointerleave', 'blur'].forEach(ev => peek.addEventListener(ev, hide));
    }
  }
  function revealClue2() {
    const el = $('muClue' + t.clue);
    t.clue++;
    if (el) { el.querySelector('span').textContent = cur().song.clues[t.clue - 1]; el.classList.remove('hid'); }
    hostButtons();
  }
  function buzz(k) {
    if (!game || game.mode !== 'teams' || !t || t.turn >= 0 || t.out.has(k) || !game.teams[k]) return;
    t.turn = k;
    document.querySelectorAll('.mu-team').forEach((b, i) => { b.classList.toggle('in', i === k); b.classList.toggle('out', i !== k && t.out.has(i)); });
    hostButtons();
  }
  function teamResult(ok) {
    const r = cur(), k = t.turn;
    const pts = r.kind === 'translate' ? 3 : 4 - t.clue;
    if (ok) { game.teams[k].pts += pts; reveal(k, pts); return; }
    t.out.add(k); t.turn = -1;
    document.querySelectorAll('.mu-team').forEach((b, i) => { b.classList.remove('in'); b.classList.toggle('out', t.out.has(i)); });
    if (t.out.size >= game.teams.length) { reveal(-1); return; }
    hostButtons();
  }
  function reveal(winner, pts) {
    stop();
    const r = cur();
    area.innerHTML = `
      <div class="mu-verdict ${winner >= 0 ? 'ok' : 'no'}">${winner >= 0 ? `🎉 ${esc(game.teams[winner].name)}` : '🎵 The answer'}<span style="margin-left:auto;font:700 18px var(--mu-mono)">${winner >= 0 ? '+' + pts + ' pt' : ''}</span></div>
      ${revealCard(r.song)}
      <div class="mu-buzz" style="margin-top:12px">${game.teams.map(tm => `<div class="mu-team" style="cursor:default">${esc(tm.name)}<b>${tm.pts}</b></div>`).join('')}</div>
      <button type="button" class="mu-go" id="muNext" style="margin-top:6px">${game.i + 1 >= game.rounds.length ? 'See the score' : 'Next song'} ▶</button>`;
    $('muNext').addEventListener('click', () => { game.i++; next(); });
    $('muNext').focus();
  }

  /* ---------- the end ---------- */
  function end() {
    stop();
    setScore('');
    if (game.mode === 'solo') {
      const max = game.rounds.reduce((s, r) => s + 3, 0);
      const stars = game.score >= max * .75 ? '⭐⭐⭐' : game.score >= max * .45 ? '⭐⭐' : '⭐';
      area.innerHTML = `<div class="mu-end"><h3>Show <em>over</em></h3><div class="big">${game.score}</div><p>out of ${max} points · ${stars}</p>
        <div class="mu-rank"><div><span>Songs guessed</span><span>${game.ok} / ${game.rounds.length}</span></div><div style="background:rgba(255,255,255,.1);color:#fff"><span>With the first clue</span><span>${game.first}</span></div></div>
        <button type="button" class="mu-go" id="muAgain">Play again ▶</button> <button type="button" class="mu-go alt" id="muMenu">Menu</button></div>`;
    } else {
      const order = game.teams.slice().sort((a, b) => b.pts - a.pts);
      area.innerHTML = `<div class="mu-end"><h3>And the <em>winner</em> is…</h3><div class="mu-rank">${order.map(tm => `<div><span>${esc(tm.name)}</span><span>${tm.pts} pt</span></div>`).join('')}</div>
        <button type="button" class="mu-go" id="muAgain">Play again ▶</button> <button type="button" class="mu-go alt" id="muMenu">Menu</button></div>`;
    }
    $('muAgain').addEventListener('click', start);
    $('muMenu').addEventListener('click', menu);
  }

  window.MUS_GAME = { open };
})();
