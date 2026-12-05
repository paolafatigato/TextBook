// Experiences: the pop-up game NEVER HAVE I EVER (button [data-xp-game] on [xp-never], also on the home page of the book).
// A class game for 2–30 players on one screen (the projector or one computer). It improves the first sketch of the game:
//   - the cards are chosen by topic and by level (regular / irregular participles), no card comes twice, the players take turns in order;
//   - the card shows the infinitive in brackets, "hard mode" hides it;
//   - optional timer, the answer is read aloud, the group says ✅ or ❌ (a wrong participle costs a life);
//   - "Who has done it?" → a storyteller is picked among the raised hands and must tell it with the 2 tenses (present perfect + 2 past simple details),
//     the group asks questions (When? Where? Who with?…);
//   - the class can write cards of its own;  the first player with 5 lives wins (or the last one left).
// Nothing is sent anywhere or saved: names exist only until the pop-up is reloaded.

(() => {
  const CARDS = window.XP_CARDS || [];
  const TOPICS = window.XP_CARD_TOPICS || [];
  if (!CARDS.length) return;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const shuffle = a => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
  const speak = text => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US'; u.rate = .9;
    synth.speak(u);
  };
  const START_LIVES = 2, MAX_LIVES = 5, SECONDS = 10;
  const QUESTIONS = ['When did it happen?', 'Where were you?', 'Who were you with?', 'What did you do?', 'How did you feel?', 'What happened next?'];

  let players = [];          // {id, name, lives}
  let seq = 1;
  let topics = new Set(TOPICS.map(t => t[0]));
  let level = 'both';        // both | regular | irregular
  let timerOn = false, hard = false;
  let mine = [];             // the class's own cards (full sentences)
  let deck = [];
  let phase = 'setup';       // setup | card | answer | hands | story | after | over
  let card = null, turn = -1, active = null, hands = new Set(), teller = null, showVerb = true, left = SECONDS, timer = 0, last = '';

  document.body.insertAdjacentHTML('beforeend', `
    <div class="xp-modal" id="xpModal" role="dialog" aria-modal="true" aria-labelledby="xpTitle" hidden>
      <div class="xm-box">
        <div class="xm-top"><h2 id="xpTitle">Never have I ever… <em>present perfect</em></h2>
          <button type="button" id="xpHow">How to play</button><button type="button" id="xpNew">New game</button><button type="button" id="xpClose" aria-label="Close">✕</button></div>
        <div class="xm-main"><div class="xm-stage" id="xpStage"></div><aside class="xm-side" id="xpSide"></aside></div>
      </div>
    </div>`);
  const modal = document.getElementById('xpModal');
  const stage = document.getElementById('xpStage');
  const side = document.getElementById('xpSide');
  const alive = () => players.filter(p => p.lives > 0);
  const byId = id => players.find(p => p.id === id);

  /* ---------- the deck ---------- */
  function pool() {
    const list = CARDS.filter(c => topics.has(c.topic) && (level === 'both' || (level === 'irregular') === c.irregular));
    const own = mine.map(t => ({ topic: 'own', own: t }));
    return list.concat(topics.has('own') ? own : []);
  }
  function draw() {
    if (!deck.length) deck = shuffle(pool());
    if (!deck.length) deck = shuffle(CARDS);
    return deck.pop();
  }

  /* ---------- lives ---------- */
  function change(id, n) {
    const p = byId(id);
    if (!p) return;
    p.lives = Math.max(0, Math.min(MAX_LIVES, p.lives + n));
  }
  const winner = () => players.find(p => p.lives >= MAX_LIVES) || (players.length > 1 && alive().length === 1 ? alive()[0] : null);

  /* ---------- the side list ---------- */
  function drawSide() {
    side.innerHTML = `<h3>Players</h3>
      <div class="xm-add"><input id="xpName" placeholder="Name" maxlength="20" aria-label="Player name"><button type="button" class="xm-btn xm-sm" id="xpAdd">Add</button></div>
      <div class="xm-add"><input id="xpNum" type="number" min="1" max="30" value="12" aria-label="Number of players"><button type="button" class="xm-btn xm-sm xm-ghost" id="xpAddN">Add numbers</button></div>
      ${players.map(p => `<div class="xm-pl ${p.lives <= 0 ? 'xm-out' : ''} ${active && active.id === p.id && phase !== 'setup' ? 'xm-act' : ''}" data-id="${p.id}">
        <input value="${esc(p.name)}" aria-label="Name" maxlength="20"><button type="button" class="xm-x" aria-label="Remove">✕</button>
        <div class="xm-lives">${[0, 1, 2, 3, 4].map(i => `<i class="${i >= p.lives ? 'xm-lost' : ''}" data-l="${i}" title="Life ${i + 1}"></i>`).join('')}</div></div>`).join('')}
      ${players.length ? '' : '<p class="xm-tip">Add at least two players.</p>'}`;
  }

  /* ---------- the stage ---------- */
  const q = html => { stage.innerHTML = html; };
  function sentence(c, filled) {
    if (c.own) return `Never have I ever <u class="show">${esc(c.own)}</u>.`;
    const gap = filled ? `<u class="show">${esc(c.pp)}</u>` : '<u>&nbsp;&nbsp;&nbsp;&nbsp;</u>';
    return `Never have I ever ${gap} ${esc(c.rest)}.`;
  }

  function drawStage() {
    const w = winner();
    if (phase === 'setup') {
      const nOwn = mine.length;
      q(`<p class="xm-big">Never have I <em style="font-style:normal;color:var(--pal-coral)">ever</em>…</p>
        <p class="xm-tip">A card says what <b>nobody</b> has done… until someone has! Add the players on the right, choose the cards, and start.</p>
        <div class="xm-chips" id="xpTopics">${TOPICS.map(t => `<button type="button" class="xm-chip ${topics.has(t[0]) ? 'on' : ''}" data-t="${t[0]}">${t[1]} ${t[2]}</button>`).join('')}
          ${nOwn ? `<button type="button" class="xm-chip ${topics.has('own') ? 'on' : ''}" data-t="own">✍️ Our cards (${nOwn})</button>` : ''}</div>
        <div class="xm-chips" id="xpLevel">${[['both', 'All verbs'], ['regular', 'Regular verbs'], ['irregular', 'Irregular verbs']].map(l => `<button type="button" class="xm-chip ${level === l[0] ? 'on' : ''}" data-v="${l[0]}">${l[1]}</button>`).join('')}</div>
        <div class="xm-opts"><label><input type="checkbox" id="xpTimer" ${timerOn ? 'checked' : ''}> 10-second timer</label>
          <label><input type="checkbox" id="xpHard" ${hard ? 'checked' : ''}> Hard mode: hide the verb (you find it too!)</label></div>
        <div class="xm-own"><input id="xpOwn" maxlength="70" placeholder="Our own card: Never have I ever… (e.g. eaten a snail)" aria-label="Our own card"><button type="button" class="xm-btn xm-sm xm-ghost" id="xpOwnAdd">Add card</button></div>
        <button type="button" class="xm-btn" id="xpStart" ${players.length < 2 ? 'disabled' : ''}>▶ Start the game</button>`);
    } else if (phase === 'card') {
      q(`<span class="xm-who">🎯 ${esc(active.name)}</span>
        <p class="xm-big">${sentence(card, false)}${!card.own && showVerb ? `<small>verb: <b>${esc(card.inf)}</b></small>` : ''}</p>
        <p class="xm-tip">Say the whole sentence with the <b>past participle</b>.</p>
        ${timerOn ? `<div class="xm-timer ${left <= 3 ? 'xm-low' : ''}" id="xpTimerBox">${left}</div>` : ''}
        <div class="xm-row">${!card.own && hard && !showVerb ? '<button type="button" class="xm-btn xm-sm xm-ghost" id="xpVerb">Show the verb</button>' : ''}
          ${timerOn && !timer ? '<button type="button" class="xm-btn xm-sm xm-ghost" id="xpGo">⏱ Start timer</button>' : ''}
          <button type="button" class="xm-btn xm-sm" id="xpShow">Show the answer</button></div>`);
    } else if (phase === 'answer') {
      q(`<span class="xm-who">${esc(active.name)}’s answer</span>
        <p class="xm-big">${sentence(card, true)}${card.own ? '' : `<small>${esc(card.inf)} → ${esc(card.pp)}</small>`}</p>
        <div class="xm-row"><button type="button" class="xm-btn xm-sm xm-ghost" id="xpSpeak">🔊 Listen</button></div>
        <p class="xm-tip">Did ${esc(active.name)} say it right?</p>
        <div class="xm-row"><button type="button" class="xm-btn" id="xpOk">✅ Yes</button><button type="button" class="xm-btn xm-bad" id="xpNo">❌ No (−1 life)</button></div>`);
    } else if (phase === 'hands') {
      q(`<p class="xm-big">${sentence(card, true)}</p>
        <p class="xm-tip"><b>Who HAS done it?</b> Raise your hand: the teacher taps the players.</p>
        <div class="xm-hands">${alive().map(p => `<button type="button" class="${hands.has(p.id) ? 'on' : ''}" data-id="${p.id}">${hands.has(p.id) ? '✋ ' : ''}${esc(p.name)}</button>`).join('')}</div>
        <div class="xm-row"><button type="button" class="xm-btn" id="xpPick" ${hands.size ? '' : 'disabled'}>🎤 Pick the storyteller</button><button type="button" class="xm-btn xm-sm xm-ghost" id="xpNobody">Nobody! Next card ⏭</button></div>`);
    } else if (phase === 'story') {
      q(`<span class="xm-who">🎤 ${esc(teller.name)}</span>
        <p class="xm-big">${sentence(card, true)}</p>
        <p class="xm-tip"><b>Tell it!</b> First: <b>“I have ${esc(card.own ? '…' : card.pp)}…”</b> Then give <b>two details in the past simple</b>: <i>I went… It was…</i><br>The class can ask:</p>
        <div class="xm-qs">${QUESTIONS.map(x => `<span>${x}</span>`).join('')}</div>
        <div class="xm-row"><button type="button" class="xm-btn" id="xpGood">👍 Good story (+1)</button><button type="button" class="xm-btn xm-bad" id="xpBad">👎 Not convincing (−2)</button><button type="button" class="xm-btn xm-sm xm-ghost" id="xpSkip">Skip ⏭</button></div>`);
    } else if (phase === 'after') {
      q(`<p class="xm-big">${esc(last)}</p>
        <p class="xm-tip">Everyone who raised a hand honestly gets +1 life.</p>
        <button type="button" class="xm-btn" id="xpNext">Next card ▶</button>`);
    } else if (phase === 'over') {
      q(`<p class="xm-win">🏆</p><p class="xm-big">${esc(w ? w.name : 'Everybody')} wins!</p>
        <p class="xm-tip">Now, write three sentences about a classmate: <i>Luca has… He … last summer.</i></p>
        <button type="button" class="xm-btn" id="xpAgain">Play again</button>`);
    }
  }
  const render = () => { drawSide(); drawStage(); };

  /* ---------- the flow ---------- */
  function nextCard() {
    clearInterval(timer); timer = 0;
    if (winner()) { phase = 'over'; active = null; render(); return; }
    const a = alive();
    if (!a.length) { phase = 'over'; render(); return; }
    // players take turns in order (skipping the eliminated ones)
    do { turn = (turn + 1) % players.length; } while (players[turn].lives <= 0);
    active = players[turn];
    card = draw();
    showVerb = !hard;
    left = SECONDS;
    hands = new Set(); teller = null;
    phase = 'card';
    render();
  }
  function startTimer() {
    clearInterval(timer);
    timer = setInterval(() => {
      left--;
      const box = document.getElementById('xpTimerBox');
      if (box) { box.textContent = left; box.classList.toggle('xm-low', left <= 3); }
      if (left <= 0) { clearInterval(timer); timer = 0; phase = 'answer'; render(); }
    }, 1000);
    drawStage();
  }

  function newGame() {
    clearInterval(timer); timer = 0;
    players.forEach(p => { p.lives = START_LIVES; });
    deck = []; turn = -1; active = null; card = null; phase = 'setup';
    render();
  }

  /* ---------- events ---------- */
  side.addEventListener('click', e => {
    const row = e.target.closest('.xm-pl');
    if (e.target.id === 'xpAdd') {
      const inp = document.getElementById('xpName');
      const name = inp.value.trim();
      if (name) { players.push({ id: seq++, name, lives: START_LIVES }); render(); document.getElementById('xpName').focus(); }
    } else if (e.target.id === 'xpAddN') {
      const n = Math.max(1, Math.min(30, +document.getElementById('xpNum').value || 0));
      for (let i = 1; i <= n; i++) players.push({ id: seq++, name: 'Player ' + (players.length + 1), lives: START_LIVES });
      render();
    } else if (row && e.target.classList.contains('xm-x')) {
      players = players.filter(p => p.id !== +row.dataset.id);
      if (active && active.id === +row.dataset.id) { active = null; if (phase !== 'setup') phase = 'setup'; }
      render();
    } else if (row && e.target.matches('.xm-lives i')) {
      const p = byId(+row.dataset.id), i = +e.target.dataset.l;
      p.lives = i < p.lives ? i : i + 1;
      p.lives = Math.max(0, Math.min(MAX_LIVES, p.lives));
      render();
    }
  });
  side.addEventListener('change', e => {
    const row = e.target.closest('.xm-pl');
    if (row && e.target.tagName === 'INPUT') { const p = byId(+row.dataset.id); p.name = e.target.value.trim() || p.name; }
  });

  stage.addEventListener('click', e => {
    const t = e.target.closest('button, input');
    if (!t) return;
    const id = t.id;
    if (t.classList.contains('xm-chip') && t.dataset.t) {
      const k = t.dataset.t;
      if (topics.has(k)) { if (topics.size > 1) topics.delete(k); } else topics.add(k);
      deck = []; drawStage();
    } else if (t.classList.contains('chip') && t.dataset.v) { level = t.dataset.v; deck = []; drawStage(); }
    else if (id === 'xpTimer') timerOn = t.checked;
    else if (id === 'xpHard') hard = t.checked;
    else if (id === 'xpOwnAdd') {
      const inp = document.getElementById('xpOwn');
      const text = inp.value.trim().replace(/^never have i ever\s*/i, '').replace(/[.!]+$/, '');
      if (text) { mine.push(text); topics.add('own'); deck = []; drawStage(); }
    }
    else if (id === 'xpStart') { turn = -1; nextCard(); }
    else if (id === 'xpVerb') { showVerb = true; drawStage(); }
    else if (id === 'xpGo') startTimer();
    else if (id === 'xpShow') { clearInterval(timer); timer = 0; phase = 'answer'; render(); }
    else if (id === 'xpSpeak') speak('Never have I ever ' + (card.own || card.pp + ' ' + card.rest));
    else if (id === 'xpOk') { phase = 'hands'; render(); }
    else if (id === 'xpNo') { change(active.id, -1); if (winner()) { phase = 'over'; } else phase = 'hands'; render(); }
    else if (t.closest('.xm-hands') && t.dataset.id) { const n = +t.dataset.id; hands.has(n) ? hands.delete(n) : hands.add(n); drawStage(); }
    else if (id === 'xpPick') { const ids = [...hands]; teller = byId(ids[Math.floor(Math.random() * ids.length)]); phase = 'story'; render(); }
    else if (id === 'xpNobody') nextCard();
    else if (id === 'xpGood' || id === 'xpBad') {
      const good = id === 'xpGood';
      change(teller.id, good ? 1 : -2);
      hands.forEach(n => { if (n !== teller.id) change(n, 1); });
      last = good ? `${teller.name} told a good story! +1 life` : `${teller.name} was not convincing… −2 lives`;
      phase = 'after'; render();
    }
    else if (id === 'xpSkip') nextCard();
    else if (id === 'xpNext') nextCard();
    else if (id === 'xpAgain') newGame();
  });

  document.getElementById('xpNew').addEventListener('click', newGame);
  document.getElementById('xpHow').addEventListener('click', () => {
    alert(['How to play',
      '1. A card appears: Never have I ever ___ (verb). The player in the blue label says the sentence with the PAST PARTICIPLE.',
      '2. The class says ✅ or ❌. A wrong participle costs 1 life.',
      '3. Who HAS done it? Those players raise a hand (the teacher taps their names).',
      '4. One of them is the storyteller: “I have … ” + 2 details in the past simple. The class can ask questions.',
      '5. Good story: +1 life. Not convincing: −2 lives. Honest hands: +1 life each.',
      '6. The first player with 5 lives wins!'].join('\n\n'));
  });

  /* ---------- open / close ---------- */
  function open() {
    // the cards the pupils wrote in the book (the "own cards" exercise on the Never have I ever page) join the class's own cards
    document.querySelectorAll('input[data-xp-card]').forEach(i => {
      const t = i.value.trim().replace(/^never have i ever\s*/i, '').replace(/[.!]+$/, '');
      if (t && !mine.includes(t)) mine.push(t);
    });
    modal.hidden = false;
    document.documentElement.classList.add('xp-open');
    if (phase === 'over') newGame(); else render();
    document.getElementById('xpClose').focus();
  }
  function close() {
    clearInterval(timer); timer = 0;
    modal.hidden = true;
    document.documentElement.classList.remove('xp-open');
  }
  document.getElementById('xpClose').addEventListener('click', close);
  modal.addEventListener('click', e => { if (e.target === modal) close(); });
  // while the pop-up is open the arrow keys must not turn the book's pages
  document.addEventListener('keydown', e => {
    if (modal.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'Enter' && e.target.id === 'xpName') document.getElementById('xpAdd').click();
    else if (e.key === 'Enter' && e.target.id === 'xpOwn') document.getElementById('xpOwnAdd').click();
    e.stopPropagation();
  }, true);
  document.querySelectorAll('[data-xp-game]').forEach(b => b.addEventListener('click', open));
  window.XP_NEVER = { open, close };
})();
