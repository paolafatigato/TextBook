/**
 * SOLITERARY - guided tutorial. It runs on the real game page (game.html#tutorial, the "How to play" link of the home page):
 * the same table, the same cards and the same rules, but with a fixed deal and a script of moves.
 * The screen is dimmed: only the card to click (and then the place where it goes) is bright. A comment says what to do,
 * and after the move it says why it worked (or why it did not).
 * script.js gives us SSGame.startTutorial(ids, state) / endTutorial(); we only watch the table and draw the comment.
 */
(function () {
  'use strict';
  const IDS = ['dragon', 'student', 'cat', 'snow'];      // story 0..3 of the tutorial deal (levels: medium)
  const card = (s, b) => s * 10 + b - 1;                  // card number: story * 10 + beat - 1
  const D = b => card(0, b), K = b => card(1, b), C = b => card(2, b);     // D = dragon, K = student (Kenji), C = cat

  // the deal: 7 columns (1..7 cards, all face down but the last), 12 in the stock. Only the cards of the script are placed on purpose.
  function deal() {
    const script = [D(1), D(2), K(3), K(4), D(5), K(2), K(8), C(8)];
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const rest = [];
    for (let c = 0; c < 40; c++) if (!script.includes(c)) rest.push(c);
    for (let i = rest.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [rest[i], rest[j]] = [rest[j], rest[i]]; }
    const f = n => rest.splice(0, n);
    return {
      tab: [f(1), [D(2), D(1)], f(2).concat(K(3)), f(3).concat(D(5)), f(4).concat(K(2)), f(5).concat(K(8)), f(6).concat(C(8))],
      hid: [0, 1, 2, 3, 4, 5, 6], found: [0, 0, 0, 0], stock: f(11).concat(K(4)), waste: [],
    };
  }
  window.SoliteraryTutorial = { deal, IDS };
  if (!window.SSGame || !window.SSGame.startTutorial) return;

  const last = (a, n) => a.slice(-n);
  // from = what you click first ('stock' or a card number); to = where it goes ('found:0' = the pile of story 0, or the card it goes under)
  // done(S) = the table after the move; wrong = the move that must be refused
  const STEPS = [
    { info: true, title: 'How to play 👋',
      say: 'This is a real table, with real stories! <b>Four stories</b> got mixed up in the cards. Each has its own <b>color</b> and emoji. Put every sentence back in order to clear the table.<br>I will guide you through a few moves: just click what <b>shines</b>.' },
    { from: D(1), to: 'found:0', done: S => S.found[0] === 1,
      say: '👆 Click the shining card. <i>A little</i> is the <b>beginning</b> of the 🐉 dragon story.',
      say2: 'Now click the 🐉 <b>pile</b> at the top right: that is where each story is built, from the first sentence to the last.',
      why: 'A pile always starts with the <b>first card</b> of its story. And look: the face-down card under it <b>turned over</b>. Now you can use it!' },
    { from: D(2), to: 'found:0', done: S => S.found[0] === 2,
      say: 'The card that turned over goes on: <i>dragon lived alone in a cave.</i> Click it.',
      say2: 'Click the 🐉 pile again.',
      why: '“A little” + “dragon lived alone in a cave.” The pile grows one card at a time, <b>in order</b>. (You can read a card in big letters at the bottom if you point at it.)' },
    { from: 'stock', done: S => S.waste.length === 1,
      say: 'Nothing else to play here. Click the <b>stock</b> (top left) to draw a new card.',
      why: 'The stock gives you a new card, next to it. It says <i>“so nobody talked to him.”</i> and it is from the 🎒 student story. Where can it go?' },
    { from: K(4), to: K(3), done: S => last(S.tab[2], 2).join() === [K(3), K(4)].join(),
      say: 'Click the card you just drew.',
      say2: 'The <b>columns read from top to bottom, like a text</b>. Put the card <b>under</b> the one that comes right before it in the story: <i>He was very shy,</i>',
      why: '<i>He was very shy, so nobody talked to him.</i> The two cards are in the right order for their story, so they <b>glow ✨</b>. Glow = right order!' },
    { from: K(3), group: [K(4)], to: K(2), done: S => last(S.tab[4], 3).join() === [K(2), K(3), K(4)].join(),
      say: 'Two cards in the right order <b>move together</b>! Click the first card of the glowing pair: <i>He was very shy,</i>',
      say2: 'Both cards come with it. Put them under the sentence that comes right before: <i>arrived at school.</i>',
      why: 'The whole group moved at once, and now <b>three cards glow</b>: <i>arrived at school. He was very shy, so nobody talked to him.</i> You can move a group of cards that are in the right order, just like a single card. The card under the group turned over too.' },
    { from: C(8), to: D(5), done: S => last(S.tab[3], 1)[0] === C(8),
      say: 'A trick: cards of <b>different stories</b> can also go together if they make good English. Click <i>and ate the whole fish.</i> (🐱)',
      say2: 'Put it under <i>The people ran away,</i> (🐉)',
      why: '<i>The people ran away, and ate the whole fish.</i> It is silly, but it is good English: after a <b>comma</b> comes a small letter, and <i>and</i> can join the two parts. Only the grammar counts! There is no glow, because the cards are not in the order of their own story: it is only temporary.' },
    { from: K(8), to: K(4), wrong: true,
      say: 'Now a move that does <b>not</b> work. Click <i>and the others joined them.</i>',
      say2: 'Try to put it under <i>so nobody talked to him.</i>',
      why: '<b>It does not work.</b> <i>so nobody talked to him.</i> ends with a <b>full stop</b>, so the next card must start a <b>new sentence</b>, with a <b>capital letter</b>. But <i>and the others…</i> starts with a small letter. Check the end of the first card and the beginning of the second one!' },
    { end: true },
  ];
  const PLAY = STEPS.filter(s => s.from !== undefined).length;

  let on = false, si = 0, phase = 'info', dim, panel, board, table;
  const $ = id => document.getElementById(id);
  const state = () => window.SSGame.debugState();

  function elFrom(st) { return st.from === 'stock' ? document.querySelector('[data-pile="stock"]') : document.querySelector(`.card[data-c="${st.from}"]:not(.back)`); }
  function elTo(st) { return typeof st.to === 'string' ? document.querySelector(`.pile[data-pile="${st.to}"]`) : document.querySelector(`.card[data-c="${st.to}"]:not(.back)`); }

  function shake(el) { if (el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); } }

  /** look at the table and decide where we are in the step; draw the spotlight and the comment */
  function sync() {
    if (!on) return;
    const st = STEPS[si], S = state();
    if (st.from !== undefined && phase !== 'result') {
      if (st.done && st.done(S)) phase = 'result';
      else if (st.to !== undefined) phase = document.querySelector(`.card.sel[data-c="${st.from}"]`) ? 'to' : 'from';
      else phase = 'from';
    }
    document.querySelectorAll('.t-live').forEach(e => e.classList.remove('t-live'));
    let live = null;
    if (phase === 'from') live = elFrom(st); else if (phase === 'to') live = elTo(st);
    if (live) { live.classList.add('t-live'); if (phase === 'from' && st.group) st.group.forEach(c => { const g = document.querySelector(`.card[data-c="${c}"]`); if (g) g.classList.add('t-live'); }); live.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
    dim.classList.toggle('light', !live);
    draw(live);
  }

  function draw(live) {
    const st = STEPS[si], bad = phase === 'result' && st.wrong;
    let head, body, btns = '';
    if (st.end) {
      head = '🎉 Well done!';
      body = 'Now you know the moves:<br>① cards go to their <b>story pile</b>, in order, from the first one<br>② in the columns, a card goes <b>under</b> the card before it: same story in order, or good English together<br>③ the <b>stock</b> gives new cards, and an <b>empty column</b> takes any card.<br>Stuck? Use <b>Hint</b> or <b>Undo</b>. Every deal can be solved!';
      btns = '<button class="btn btn-main" data-t="play">▶ Play a real game</button><button class="btn" data-t="again">↺ Again</button><button class="btn" data-bk="close">🏠 Close</button>';
    } else if (st.info) {
      head = st.title; body = st.say; btns = '<button class="btn btn-main" data-t="next">Start ▶</button>';
    } else {
      head = `Step ${STEPS.slice(0, si + 1).filter(s => s.from !== undefined).length} of ${PLAY}`;
      if (phase === 'from') body = st.say;
      else if (phase === 'to') body = st.say2;
      else { body = (bad ? '❌ ' : '✅ ') + st.why; btns = '<button class="btn btn-main" data-t="next">Next ▶</button>'; }
    }
    panel.className = 'tut-say' + (phase === 'result' ? (bad ? ' bad' : ' ok') : '');
    panel.innerHTML = `<div class="tut-head"><b>${head}</b>${st.end ? '' : '<button class="skip" data-t="skip">Skip ✕</button>'}</div><p>${body}</p>${btns ? `<div class="tut-btns">${btns}</div>` : ''}`;
    // the comment goes where it does not cover what you must click
    const r = live && live.getBoundingClientRect();
    panel.classList.toggle('top', !!r && r.top + r.height / 2 > innerHeight * 0.5);
  }

  function go(i) {
    si = i;
    const st = STEPS[si];
    phase = st.from !== undefined ? 'from' : 'info';
    sync();
  }
  function start() {
    on = true;
    window.SSGame.startTutorial(IDS, deal());
    dim.hidden = false; panel.hidden = false;
    go(0);
  }
  function stop(toRealGame) {
    on = false; dim.hidden = true; panel.hidden = true;
    document.querySelectorAll('.t-live').forEach(e => e.classList.remove('t-live'));
    if (location.hash === '#tutorial') history.replaceState(null, '', location.pathname + location.search);
    window.SSGame.endTutorial();
  }

  function build() {
    dim = document.createElement('div'); dim.className = 'tut-dim'; dim.hidden = true;
    panel = document.createElement('div'); panel.className = 'tut-say'; panel.hidden = true;
    document.body.append(dim, panel);
    board = $('board'); table = $('table');
    new MutationObserver(sync).observe(board, { childList: true });
    addEventListener('resize', () => { if (on) setTimeout(sync, 0); });
    dim.addEventListener('click', () => { if (on) { const l = document.querySelector('.t-live'); if (l) shake(l); } });     // not there: the shining one shakes
    // the move that must be refused: we explain why, instead of letting the game just change the selection
    table.addEventListener('click', e => {
      const st = STEPS[si];
      if (!on || !st.wrong || phase !== 'to') return;
      const c = e.target.closest('.card');
      if (!c || +c.dataset.c !== st.to) return;
      e.stopPropagation();
      phase = 'result'; shake(c); shake(document.querySelector(`.card[data-c="${st.from}"]`));
      sync();
    }, true);
    table.addEventListener('dragstart', e => { if (on && STEPS[si].wrong) e.preventDefault(); }, true);
    panel.addEventListener('click', e => {
      const t = e.target.closest('[data-t]'); if (!t) return;
      const k = t.dataset.t;
      if (k === 'next') {
        if (STEPS[si].wrong) table.dispatchEvent(new MouseEvent('click', { bubbles: true }));       // let go of the selected card
        go(si + 1);
      } else if (k === 'again') start();
      else if (k === 'play' || k === 'skip') stop();
    });
    addEventListener('keydown', e => { if (e.key === 'Escape' && on) stop(); });
    document.addEventListener('click', e => { if (e.target.closest('[data-action="tutorial"]')) start(); });
  }

  build();
  if (location.hash === '#tutorial') start();
  addEventListener('hashchange', () => { if (location.hash === '#tutorial' && !on) start(); });
})();
