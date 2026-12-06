// Relative clauses ([rcl-intro … rcl-riddles]): the small tools of the chapter.
// 1. "Pick the hook" (.rcl-join): tap the right pronoun and the two sentences join (the answer is checked on the spot; the choice is saved by script.js).
// 2. Word tiles (.rcl-tiles): tap the words in the right order to build one sentence.
// 3. "Your rule" (.rcl-rule): the pupil writes first, then taps "Compare with the book".
// 4. The Alphabet Wheel (#rcl-wheel, [rcl-wheel]): the book's version of the wheel game. Tap a letter, read the clue, guess the word (22 seconds).
// Nothing here is sent anywhere: only what script.js saves (the inputs and the choices).

(() => {
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ================= 1 · pick the hook ================= */
  $$('.rcl-join').forEach(box => {
    const opt = box.querySelector('.opt');
    if (!opt) return;
    const answer = opt.dataset.answer;
    const paint = () => {
      const on = opt.querySelector('button.on');
      box.classList.remove('bad');
      const right = !!on && on.textContent.trim() === answer;
      box.classList.toggle('joined', right);
      opt.querySelectorAll('button').forEach(b => b.classList.toggle('right', right && b === on));
      if (on && !right) { void box.offsetWidth; box.classList.add('bad'); }
    };
    paint(); // a choice saved earlier
    opt.addEventListener('click', e => { if (e.target.closest('button')) setTimeout(paint); }); // after script.js has saved the choice
  });

  /* ================= 2 · word tiles ================= */
  const norm = s => s.toLowerCase().replace(/[’']/g, '’').replace(/[.,!?]/g, '').replace(/\s+/g, ' ').trim();
  $$('.rcl-tiles').forEach(box => {
    const line = box.querySelector('.line');
    const bank = box.querySelector('.bank');
    const total = $$('button', bank).length;
    const answers = box.dataset.answer.split('|').map(norm);
    const check = () => {
      box.classList.remove('ok', 'no');
      const words = $$('button', line).map(b => b.textContent);
      if (words.length < total) return;
      box.classList.add(answers.includes(norm(words.join(' '))) ? 'ok' : 'no');
    };
    bank.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b || b.disabled) return;
      const t = document.createElement('button');
      t.type = 'button'; t.textContent = b.textContent; t._src = b;
      if (b.dataset.c) t.style.setProperty('--c', b.dataset.c);
      line.append(t);
      b.disabled = true;
      check();
    });
    line.addEventListener('click', e => {
      const t = e.target.closest('button');
      if (!t) return;
      t._src.disabled = false; t.remove(); check();
    });
    box.querySelector('.undo')?.addEventListener('click', () => {
      $$('button', line).forEach(t => { t._src.disabled = false; t.remove(); });
      check();
    });
  });

  /* ================= 3 · your rule ================= */
  $$('.rcl-rule').forEach(box => {
    const go = box.querySelector('.go');
    go?.addEventListener('click', () => {
      box.classList.toggle('open');
      go.textContent = box.classList.contains('open') ? 'Hide the book’s rule' : 'Compare with the book';
    });
  });

  /* ================= 3b · recap: tap a word of the table, read an example ================= */
  const egbar = document.getElementById('rcl-egbar');
  $$('.rcl-cell').forEach(c => c.addEventListener('click', () => {
    $$('.rcl-cell.on').forEach(x => x.classList.remove('on')); c.classList.add('on');
    egbar.innerHTML = '<span class="k">' + c.dataset.k + '</span><span>' + c.dataset.eg.replace(/\*([^*]+)\*/, '<b>$1</b>') + '</span>';
  }));

  /* ================= 3c · recap: underline subjects and objects in two colors ================= */
  const uw = document.getElementById('rcl-uw');
  if (uw) {
    const store = document.getElementById('rcl-uw-state'), res = document.getElementById('rcl-uw-res');
    const words = $$('.pw', uw), tools = $$('.rcl-tool');
    let tool = 's', marks = {};
    try { marks = JSON.parse(store.value || '{}') || {}; } catch { marks = {}; }
    const paint = () => words.forEach((w, i) => { w.classList.remove('s', 'o', 'ok', 'no', 'miss'); if (marks[i]) w.classList.add(marks[i]); });
    const keep = () => { store.value = JSON.stringify(marks); store.dispatchEvent(new Event('input', { bubbles: true })); };
    tools.forEach(t => t.addEventListener('click', () => { tool = t.dataset.t; tools.forEach(x => x.classList.toggle('on', x === t)); }));
    words.forEach((w, i) => w.addEventListener('click', () => { if (marks[i] === tool) delete marks[i]; else marks[i] = tool; res.textContent = ''; keep(); paint(); }));
    document.getElementById('rcl-uw-reset').addEventListener('click', () => { marks = {}; res.textContent = ''; keep(); paint(); });
    document.getElementById('rcl-uw-check').addEventListener('click', () => {
      let ok = 0, total = 0, extra = 0;
      words.forEach((w, i) => {
        const a = w.dataset.a, m = marks[i];
        if (a === 'n') return;
        if (a === 'x') { if (m) { extra++; w.classList.add('no'); } return; }
        total++;
        if (m === a) { ok++; w.classList.add('ok'); } else w.classList.add(m ? 'no' : 'miss');
      });
      res.textContent = ok + ' / ' + total + (extra ? ' · ' + extra + ' word' + (extra > 1 ? 's' : '') + ' that ' + (extra > 1 ? 'are' : 'is') + ' not a subject or an object' : '');
    });
    paint();
  }

  /* ================= 4 · the Alphabet Wheel ================= */
  const wheel = document.getElementById('rcl-wheel');
  if (!wheel) return;
  // The clues come from the "Alphabet Wheel" game; the relative pronouns are always highlighted.
  const BOOK = [
    ['A', 'Ambitious', 'Somebody who always aims at the best and wants to succeed'],
    ['B', 'Bottle', 'An object that contains liquids and has a narrow neck'],
    ['C', 'Cathedral', 'A place where religious people pray and artistic people admire the architecture'],
    ['D', 'Doctor', 'A person who helps sick people get better and works in a hospital'],
    ['E', 'Elephant', 'An animal that has a long trunk, big ears and never forgets'],
    ['F', 'Fountain', 'A structure that sends water upward, often found in public squares'],
    ['G', 'Guitar', 'An instrument that musicians play with their fingers or a pick, using strings'],
    ['H', 'Hospital', 'A place where doctors and nurses work and sick people are treated'],
    ['I', 'Island', 'A place that is completely surrounded by water on all sides'],
    ['J', 'Judge', 'A person who sits in a court and decides if someone is guilty or innocent'],
    ['K', 'Kitchen', 'A room where people cook and prepare food, usually with an oven'],
    ['L', 'Library', 'A place where you can borrow books and study in silence'],
    ['M', 'Mountain', 'A natural structure that rises very high above the surrounding land'],
    ['N', 'Newspaper', 'An object that contains daily news and articles, printed on paper'],
    ['O', 'Ocean', 'A very large body of water that covers most of the Earth’s surface'],
    ['P', 'Passport', 'A document that allows you to travel to other countries legally'],
    ['Q', 'Queen', 'A woman who rules a kingdom, often wearing a crown'],
    ['R', 'Rainbow', 'A colorful arc that appears in the sky after rain and sunlight combine'],
    ['S', 'Submarine', 'A vehicle that travels completely underwater, used by the navy'],
    ['T', 'Telescope', 'An instrument that scientists use to observe distant stars and planets'],
    ['U', 'Umbrella', 'An object that protects you from rain when you open it above your head'],
    ['V', 'Volcano', 'A mountain that can erupt and release hot lava and ash'],
    ['W', 'Wallet', 'An object where you keep your money, cards and ID documents'],
    ['X', 'Xylophone', 'An instrument that you play by hitting colored wooden bars with small mallets'],
    ['Y', 'Yacht', 'A vehicle that sails on the sea, often owned by wealthy people'],
    ['Z', 'Zoo', 'A place where you can see animals from all over the world in enclosures'],
  ];
  const PR = { who: 'who', which: 'which', that: 'that', where: 'where', whose: 'whose' };
  const hl = t => t.replace(/\b(who|which|that|where|whose)\b/gi, (m) => `<b class="rcl-pr ${PR[m.toLowerCase()]}">${m}</b>`);
  const SECS = 22;
  const R = 38, C = 43; // radius of the ring and center, in cqw
  const core = wheel.querySelector('.core');
  const big = core.querySelector('.big'), clue = core.querySelector('.clue'), word = core.querySelector('.word');
  const bShow = core.querySelector('[data-w="show"]'), bYes = core.querySelector('[data-w="yes"]'), bSkip = core.querySelector('[data-w="skip"]');
  const tmArc = wheel.querySelector('.tm .ar'), tmNum = wheel.querySelector('.tm b');
  const scY = wheel.querySelector('[data-sc="yes"]'), scS = wheel.querySelector('[data-sc="skip"]');
  const CIRC = 2 * Math.PI * 40;
  tmArc.style.strokeDasharray = CIRC;
  let cur = -1, left = SECS, timer = 0, tries = 0;
  let CLUES = BOOK, state = [], lts = [];
  const build = list => {
    stop(); cur = -1; CLUES = list; state = CLUES.map(() => '');
    lts.forEach(b => b.remove());
    lts = CLUES.map(([l], i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'lt'; b.textContent = l;
    const a = (i / CLUES.length) * 2 * Math.PI - Math.PI / 2;
    b.style.left = (C + R * Math.cos(a)) + 'cqw'; b.style.top = (C + R * Math.sin(a)) + 'cqw';
    b.setAttribute('aria-label', 'Letter ' + l);
    b.addEventListener('click', () => open(i));
    wheel.append(b);
    return b;
    });
    score();
  };
  const stop = () => { clearInterval(timer); timer = 0; };
  const paintTimer = () => { tmNum.textContent = left; tmArc.style.strokeDashoffset = CIRC * (1 - left / SECS); };
  const score = () => { scY.textContent = state.filter(s => s === 'done').length; scS.textContent = state.filter(s => s === 'skip').length; };
  function open(i) {
    stop(); cur = i; left = SECS; tries++;
    lts.forEach((b, k) => b.classList.toggle('on', k === i));
    big.textContent = CLUES[i][0]; clue.innerHTML = hl(CLUES[i][2]) + '.';
    word.textContent = ''; word.classList.remove('show');
    bShow.disabled = bYes.disabled = bSkip.disabled = false;
    paintTimer();
    timer = setInterval(() => {
      left--; paintTimer();
      if (left <= 0) { stop(); reveal(); clue.insertAdjacentHTML('beforeend', ' <b>⏱ Time’s up!</b>'); }
    }, 1000);
  }
  function reveal() { word.textContent = CLUES[cur][1]; word.classList.add('show'); }
  function mark(s) {
    if (cur < 0) return;
    stop(); state[cur] = s; lts[cur].classList.remove('done', 'skip'); lts[cur].classList.add(s); score();
    // the next letter that has no mark yet
    for (let k = 1; k <= CLUES.length; k++) { const n = (cur + k) % CLUES.length; if (!state[n]) { open(n); return; } }
    lts[cur].classList.remove('on'); clue.textContent = 'All ' + CLUES.length + ' letters done! Count your points.'; big.textContent = '★'; word.textContent = ''; word.classList.remove('show');
    bShow.disabled = bYes.disabled = bSkip.disabled = true; cur = -1;
  }
  bShow.addEventListener('click', () => { stop(); reveal(); });
  bYes.addEventListener('click', () => mark('done'));
  bSkip.addEventListener('click', () => mark('skip'));
  const IDLE = 'Tap a letter. Read the clue and guess the word: <b class="rcl-pr who">who</b> <b class="rcl-pr which">which</b> <b class="rcl-pr that">that</b> <b class="rcl-pr where">where</b>.';
  const bBook = wheel.querySelector('[data-w="book"]');
  const idle = () => {
    big.textContent = CLUES === BOOK ? 'A–Z' : '★'; clue.innerHTML = IDLE;
    word.textContent = ''; word.classList.remove('show'); bShow.disabled = bYes.disabled = bSkip.disabled = true; left = SECS; paintTimer();
  };
  wheel.querySelector('[data-w="reset"]')?.addEventListener('click', () => { build(CLUES); idle(); });
  bBook?.addEventListener('click', () => { build(BOOK); idle(); bBook.hidden = true; });
  build(BOOK); paintTimer();

  /* ================= 5 · our wheel: paste a list, play it ================= */
  const val = id => (document.getElementById(id)?.value || '').trim();
  const setVal = (id, v) => { const e = document.getElementById(id); if (e) { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); } };
  const ours = document.querySelector('.rcl-ours'), msg = document.getElementById('rcl-ours-msg');
  const say = (t, bad) => { if (msg) msg.textContent = t; ours?.classList.toggle('bad', !!bad); };
  document.getElementById('rcl-imp-go')?.addEventListener('click', () => {
    const items = val('rcl-imp-t').split(/[\n;]+/).map(t => t.trim()).filter(Boolean).map(t => {
      const k = t.search(/[:=]/);
      return k > 0 ? [t.slice(0, k).trim(), t.slice(k + 1).trim()] : [t, ''];
    }).slice(0, 6);
    if (!items.length) { say('Paste at least one entry first.', true); return; }
    items.forEach(([w, d], i) => { setVal('rcl-wheel-l' + (i + 1), w[0].toUpperCase()); setVal('rcl-wheel-w' + (i + 1), w); setVal('rcl-wheel-d' + (i + 1), d); });
    say(items.length + ' entries are in the table.');
  });
  document.getElementById('rcl-ours')?.addEventListener('click', () => {
    const list = [];
    for (let k = 1; k <= 6; k++) {
      const w = val('rcl-wheel-w' + k), d = val('rcl-wheel-d' + k), l = (val('rcl-wheel-l' + k) || w).charAt(0).toUpperCase();
      if (w && d && l) list.push([l, w, d.replace(/\.$/, '')]);
    }
    if (list.length < 2) { say('Write at least two lines (letter, word and definition).', true); return; }
    list.sort((a, b) => a[0].localeCompare(b[0]));
    build(list); idle(); if (bBook) bBook.hidden = false;
    say('Our wheel is on the left page (' + list.length + ' letters).');
    wheel.scrollIntoView?.({ block: 'nearest' });
  });
})();
