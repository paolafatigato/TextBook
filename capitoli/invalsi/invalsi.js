// INVALSI practice tasks, inside the chapters of the three years ([inv-…] spreads).
// 1. "Validate my answers" (.inv-check): marks the task, punches the numbers, 🔎 shows the sentence of the text.
//    Short answers (.inv-in-a, data-ok="a|b|c") accept small spelling mistakes, like the real test.
// 2. The listening player (.inv-player): the real sequence (20″ look · listen · 5″ · listen · 20″) with the browser voices.
// 3. The train of each spread moves while you answer.
// 4. Easter eggs: departure board, ghost station, train toot, one golden ticket on each double page.
// The answers are saved by script.js, the golden tickets too (saved['inv-gold']).
(() => {
  const spreads = [...document.querySelectorAll('.spread.inv-ch')];
  if (!spreads.length) return;
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const store = (k, v) => {
    try {
      if (v === undefined) return JSON.parse(localStorage.getItem(k)) || [];
      localStorage.setItem(k, JSON.stringify(v));
    } catch { /* no storage: the eggs start again next time */ }
    return v || [];
  };

  /* ================= 1 · validate ================= */
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[’'`]/g, '').replace(/p\.\s?m\.?/g, 'pm').replace(/a\.\s?m\.?/g, 'am').replace(/[^a-z0-9$: ]+/g, ' ').replace(/\s+/g, ' ').trim();
  const bare = s => norm(s).replace(/^(a|an|the) /, '');
  // letters to change to turn one word into the other (a swap counts as one)
  const distance = (a, b) => {
    const d = [...Array(a.length + 1)].map((_, i) => [i, ...Array(b.length).fill(0)]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[a.length][b.length];
  };
  const matches = (typed, accepted) => {
    const t = bare(typed);
    return accepted.split('|').some(x => {
      const a = bare(x);
      if (t === a) return true;
      if (/\d/.test(a) || a.length < 5) return false; // numbers and short words must be right
      return distance(t, a) <= (a.length >= 10 ? 2 : 1);
    });
  };

  const rowOf = el => el.closest('li, .inv-q');
  // → true / false / null (no answer) for every row of a task
  function marks(card) {
    const out = [];
    $$('.opt[data-answer]', card).forEach(opt => {
      const on = opt.querySelector('button.on');
      out.push([rowOf(opt), on ? on.textContent === opt.dataset.answer : null]);
    });
    const used = {}; // "Give two answers": the same answer does not count twice
    const rows = new Map();
    $$('input.inv-in-a', card).forEach(inp => {
      let good = null;
      if (inp.value.trim()) {
        if (inp.dataset.group) {
          // the groups of accepted answers are separate lists in data-ok, joined: find which idea was written
          const ideas = ideasOf(inp);
          const hit = ideas.findIndex((g, i) => !(used[inp.dataset.group] || []).includes(i) && matches(inp.value, g));
          good = hit >= 0;
          if (good) (used[inp.dataset.group] ||= []).push(hit);
        } else good = matches(inp.value, inp.dataset.ok);
      }
      const row = rowOf(inp);
      const old = rows.get(row);
      rows.set(row, old === undefined ? good : (old === false || good === false ? false : old === null || good === null ? null : true));
    });
    rows.forEach((v, row) => out.push([row, v]));
    return out;
  }
  // two-answer questions: which accepted spellings mean the same thing
  const IDEAS = {
    'inv-maze-a-5': ['statue|bull’s head|bull head|statue of a bull|statue of a bull’s head', 'café|cafe|small café|small cafe|coffee shop'],
    'inv-maze-b-4': ['lunch|packed lunch|food', 'water|bottle of water|water bottle', 'pencil'],
  };
  const ideasOf = inp => IDEAS[inp.dataset.group] || inp.dataset.ok.split('|');

  $$('.inv-check').forEach(btn => btn.addEventListener('click', () => {
    const card = document.getElementById(btn.dataset.task);
    const res = marks(card);
    card.querySelector('.inv-stamp')?.remove();
    res.forEach(([row, v]) => {
      row.classList.remove('ok-row', 'no-row'); void row.offsetWidth;
      if (v !== null) row.classList.add(v ? 'ok-row' : 'no-row');
    });
    const good = res.filter(r => r[1] === true).length;
    btn.nextElementSibling.textContent = res.every(r => r[1] === null) ? 'Answer first!' : `${good} / ${res.length}${good === res.length ? ' 🎉' : ''}`;
    if (good !== res.length) return;
    const stamp = document.createElement('span');
    stamp.className = 'inv-stamp'; stamp.textContent = 'VALIDATED';
    card.style.position = 'relative';
    card.append(stamp);
    punches(card, btn);
  }));
  $$('.inv .opt button, .inv input.inv-in-a').forEach(el => el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'click', () => {
    const row = rowOf(el);
    row?.classList.remove('ok-row', 'no-row');
    const card = el.closest('.inv-card');
    if (card) { card.querySelector('.inv-stamp')?.remove(); const s = card.querySelector('.inv-score'); if (s) s.textContent = ''; }
  }));

  // the little paper circles of a ticket punch
  function punches(card, btn) {
    if (calm.matches) return;
    const page = card.closest('.page');
    const p = page.getBoundingClientRect(), b = btn.getBoundingClientRect();
    const x = b.left - p.left + b.width / 2, y = b.top - p.top;
    const colors = ['var(--pal-coral)', 'var(--pal-sky)', 'var(--pal-mustard)', 'var(--pal-charcoal)', 'var(--pal-green)'];
    for (let i = 0; i < 28; i++) {
      const c = document.createElement('i');
      c.className = 'inv-chad';
      c.style.cssText = `left:${x}px;top:${y}px;background:${colors[i % colors.length]}`;
      page.append(c);
      const dx = (Math.random() - .5) * p.width * .5, up = -p.width * (.08 + Math.random() * .16);
      c.animate([
        { transform: 'translate(0,0)' },
        { transform: `translate(${dx * .6}px, ${up}px)`, offset: .4 },
        { transform: `translate(${dx}px, ${up + p.width * .3}px)`, opacity: 0 },
      ], { duration: 900 + Math.random() * 500, easing: 'cubic-bezier(.3,.6,.5,1)' }).onfinish = () => c.remove();
    }
  }

  $$('.inv-where').forEach(btn => btn.addEventListener('click', () => {
    const spread = btn.closest('.spread');
    const hit = $$(`[data-e="${btn.dataset.ev}"]`, spread);
    hit.forEach(h => { h.classList.add('inv-flash'); setTimeout(() => h.classList.remove('inv-flash'), 3200); });
    if (hit[0] && matchMedia('(max-width: 760px)').matches) hit[0].scrollIntoView({ block: 'center', behavior: calm.matches ? 'auto' : 'smooth' });
  }));

  /* ================= 2 · listening ================= */
  const synth = window.speechSynthesis;
  const AUDIO = window.INV_AUDIO || {};
  const voices = () => (synth ? synth.getVoices().filter(v => v.lang.replace('_', '-').startsWith('en')) : []);
  synth?.getVoices(); // some browsers load the list only after the first request
  const MALE = /(?<!fe)male|david|mark|guy|james|george|daniel|alex|fred|ryan|christopher|eric|davis|tony|brian|andrew|roger|steffan/i;
  const WHO = { n: { pitch: 1 }, f: { pitch: 1.12 }, f2: { pitch: .96 }, m: { male: true, pitch: .95 }, m2: { male: true, pitch: .8 } };
  const voiceFor = who => {
    const all = voices();
    const us = all.filter(v => v.lang.replace('_', '-') === 'en-US');
    const pool = [...us, ...all.filter(v => !us.includes(v))];
    if (WHO[who].male) return pool.find(v => MALE.test(v.name)) || pool[0];
    return pool.find(v => !MALE.test(v.name)) || pool[0];
  };

  let run = 0;          // a new number cancels the sequence before
  let busy = null;      // the player at work
  let keep = null;      // (Chrome forgets utterances that nothing holds)
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const say = (text, who, id) => new Promise(resolve => {
    if (id !== run) return resolve();
    const u = keep = new SpeechSynthesisUtterance(text);
    const v = voiceFor(who);
    if (v) u.voice = v;
    u.lang = v?.lang || 'en-US';
    u.pitch = WHO[who].male && !MALE.test(v?.name || '') ? WHO[who].pitch * .7 : WHO[who].pitch;
    u.rate = .9;
    u.onend = u.onerror = () => resolve();
    synth.speak(u);
  });
  async function talk(player, id) {
    const clip = await window.VoiceClip?.find('inv-' + player.dataset.audio); // recorded voices, if there are
    if (id !== run) return;
    player.classList.add('talking');
    if (clip) { await window.VoiceClip.play(clip); if (id === run) player.classList.remove('talking'); return; }
    for (const [who, text] of AUDIO[player.dataset.audio]) {
      // one sentence at a time: long utterances stop halfway in some browsers
      for (const part of text.match(/[^.!?]+[.!?]*/g)) { await say(part.trim(), who, id); if (id !== run) return; }
      await wait(350);
    }
    player.classList.remove('talking');
  }
  const stop = () => {
    run++;
    synth?.cancel();
    window.VoiceClip?.stop();
    if (!busy) return;
    busy.classList.remove('talking');
    $$('.inv-steps li', busy).forEach(li => li.classList.remove('on'));
    busy.querySelector('.inv-stop').hidden = true;
    const msg = busy.querySelector('.inv-pl-msg');
    msg.textContent = msg.dataset.text;
    busy = null;
  };
  async function sequence(player, full) {
    stop();
    const msg = player.querySelector('.inv-pl-msg');
    msg.dataset.text ||= msg.textContent;
    if (!synth || !AUDIO[player.dataset.audio]) { msg.textContent = 'This browser cannot speak. Your teacher can read the text.'; return; }
    busy = player;
    const id = run;
    player.querySelector('.inv-stop').hidden = false;
    const step = s => $$('.inv-steps li', player).forEach(li => li.classList.toggle('on', li.dataset.s === s));
    const count = async (s, seconds, text) => {
      step(s);
      for (let n = seconds; n > 0 && id === run; n--) { msg.textContent = `${text} ${n}″`; await wait(1000); }
    };
    const listen = async (s, text) => { if (id !== run) return; step(s); msg.textContent = text; await talk(player, id); };
    if (full) {
      step('look'); msg.textContent = msg.dataset.text;
      await say(`${msg.dataset.text} You will hear the recording twice. You now have 20 seconds to look at the task.`, 'n', id);
      await count('look', 20, 'Look at the questions.');
      await listen('one', 'First listening…');
      await count('gap', 5, '');
      await listen('two', 'Second listening…');
      await count('end', 20, 'Complete your answers.');
      if (id === run) await say('This is the end of the task.', 'n', id);
    } else await listen('one', 'Listening…');
    if (id === run) stop();
  }
  $$('.inv-player').forEach(p => {
    p.querySelector('.inv-play').addEventListener('click', () => sequence(p, true));
    p.querySelector('.inv-once').addEventListener('click', () => sequence(p, false));
    p.querySelector('.inv-stop').addEventListener('click', stop);
  });
  // turning the page or leaving stops the voice
  addEventListener('hashchange', () => { if (busy) stop(); });
  addEventListener('pagehide', stop);
  new MutationObserver(() => { if (busy && !busy.closest('.spread').classList.contains('current')) stop(); })
    .observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });

  /* ================= 3 · the train ================= */
  const moveTrain = sp => {
    const rows = [...$$('.opt[data-answer]', sp), ...$$('input.inv-in-a', sp)];
    const filled = rows.filter(el => (el.tagName === 'INPUT' ? el.value.trim() : el.querySelector('button.on'))).length;
    sp.querySelector('.inv-train')?.style.setProperty('--p', rows.length ? (filled / rows.length).toFixed(3) : 0);
  };
  spreads.forEach(sp => {
    moveTrain(sp);
    sp.addEventListener('click', () => setTimeout(() => moveTrain(sp)));
    sp.addEventListener('input', () => moveTrain(sp));
  });
  document.getElementById('clearBtn')?.addEventListener('click', () => setTimeout(() => {
    spreads.forEach(moveTrain);
    $$('.inv .ok-row, .inv .no-row').forEach(r => r.classList.remove('ok-row', 'no-row'));
    $$('.inv-stamp').forEach(s => s.remove());
    $$('.inv-score').forEach(s => { s.textContent = ''; });
    got.clear(); window.book.setKey('inv-gold', []); paintGold();
  }));

  const toast = text => {
    document.querySelector('.inv-toast')?.remove();
    const t = document.createElement('div');
    t.className = 'inv-toast'; t.setAttribute('role', 'status'); t.textContent = text;
    document.body.append(t);
    setTimeout(() => t.remove(), 3500);
  };
  const toot = () => {
    try {
      const ac = new (window.AudioContext || window.webkitAudioContext)();
      [330, 415].forEach(f => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = 'square'; o.frequency.value = f;
        g.gain.setValueAtTime(.05, ac.currentTime);
        g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + .5);
        o.connect(g).connect(ac.destination);
        o.start(); o.stop(ac.currentTime + .5);
      });
      setTimeout(() => ac.close(), 800);
    } catch { /* silent train */ }
  };
  const LINES = ['Mind the gap!', 'Toot toot!', 'Next stop: a good mark.', 'Tickets, please!', 'Read question 0 first!', 'This train does not stop at “I give up”.', '🐭 A mouse is driving today.'];
  let line = 0;
  $$('.inv-train').forEach(tr => tr.addEventListener('click', () => {
    toot();
    tr.classList.remove('toot'); void tr.offsetWidth; tr.classList.add('toot');
    tr.parentNode.querySelector('.inv-bubble')?.remove();
    const b = document.createElement('span');
    b.className = 'inv-bubble'; b.textContent = LINES[line++ % LINES.length];
    b.style.left = tr.style.getPropertyValue('--p') * 80 + '%';
    tr.parentNode.append(b);
    setTimeout(() => b.remove(), 2200);
  }));

  /* ================= 4 · easter eggs ================= */
  // the departure board
  const BOARD = ['NEXT STOP: A2', 'READ EXAMPLE 0', 'MIND THE GAP', 'LISTEN TWICE', 'MAX 4 WORDS', 'NO PANIC TODAY'];
  const SECRET = 'ITHACA: 10 YEARS LATE';
  const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  $$('.inv-board').forEach(board => {
    const out = board.querySelector('.inv-flap');
    let i = 0, taps = 0, frame = 0;
    const flip = text => {
      clearInterval(frame);
      if (calm.matches) { out.textContent = text; return; }
      let n = 0;
      frame = setInterval(() => {
        n++;
        out.textContent = [...text].map((ch, k) => (k < n / 2 || ch === ' ' ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)])).join('');
        if (n >= text.length * 2) clearInterval(frame);
      }, 35);
    };
    setInterval(() => { if (board.closest('.spread').classList.contains('current') && !taps) flip(BOARD[++i % BOARD.length]); }, 4500);
    board.addEventListener('click', () => {
      taps++;
      if (taps === 5) { flip(SECRET); setTimeout(() => { taps = 0; }, 6000); }
      else if (taps < 5) flip(BOARD[++i % BOARD.length]);
    });
  });
  // the ghost station
  $$('.inv-ghost').forEach(g => {
    let n = 0;
    g.addEventListener('click', () => {
      if (++n < 3) return;
      g.classList.add('found');
      g.textContent = '👻 Ghost station “Not Given”: it is not on any map.';
    });
  });
  // the golden tickets: one per double page. Every time the book is opened each one goes to another kind of
  // hiding place, and two double pages never use the same kind. (.inv-nook has no size: the page does not move)
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const shuffled = list => list.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const TEXTS = '.inv-phone p:last-child, .inv-leaflet p:last-child, .inv-news p:last-child, .inv-mail p:last-child, .inv-legend li:last-child, .inv-bank';
  const HIDES = { // kind → the elements of a double page it can hide in
    rules: sp => $$('.inv-rules li:last-child', sp),
    title: sp => $$('.inv-ex b', sp),
    corner: sp => $$('.inv-card', sp),
    under: sp => $$('.inv-card', sp),
    sign: sp => $$('.inv-sign', sp),
    button: sp => $$('.inv-actions', sp),
    rail: sp => $$('.inv-track', sp),
    number: sp => $$('.pageno', sp),
    edge: sp => $$(':scope > .page', sp),
    text: sp => $$(TEXTS, sp),
  };
  const used = new Set();
  shuffled(spreads).forEach(sp => {
    const btn = sp.querySelector('.inv-gold');
    if (!btn) return;
    const kind = shuffled(Object.keys(HIDES)).find(k => !used.has(k) && HIDES[k](sp).length);
    if (!kind) return;
    used.add(kind);
    const target = pick(HIDES[kind](sp));
    const nook = document.createElement('span');
    nook.className = `inv-nook ${kind}`;
    if (kind === 'edge') {
      nook.classList.add(target.classList.contains('page-left') ? 'at-left' : 'at-right');
      nook.style.top = `${25 + Math.random() * 55}%`;
    }
    btn.classList.remove('abs');
    btn.removeAttribute('style');
    btn.style.setProperty('--r', `${Math.round(Math.random() * 60 - 30)}deg`);
    nook.append(btn);
    if (kind === 'number') target.after(nook); // the number itself is rewritten by pages.js
    else if (kind === 'button') target.prepend(nook); // the score stays right after "Validate"
    else target.append(nook);
    if (kind === 'number') {
      nook.style.left = `calc(${target.style.getPropertyValue('--x')} * 1cqw ${target.closest('.page-left') ? '+ 6.5cqw' : '- 3.5cqw'})`;
      nook.style.top = `calc(${target.style.getPropertyValue('--y')} * 1cqw - .4cqw)`;
    }
  });

  // the tickets found are kept with the answers, so they follow the pupil's account (core/rewards.js gives the prizes)
  const keepGold = list => { window.book.setKey('inv-gold', list); document.dispatchEvent(new Event('goldticket')); };
  const old = store('inv-gold'); // found before, when they were kept only in this browser
  if (old.length) { if (!window.book.getSaved()['inv-gold']) window.book.setKey('inv-gold', old); localStorage.removeItem('inv-gold'); }
  const got = new Set(window.book.getSaved()['inv-gold'] || []);
  const paintGold = () => {
    $$('.inv-gold').forEach(b => b.classList.toggle('got', got.has(b.dataset.gold)));
  };
  paintGold();
  const parade = () => {
    const t = document.createElement('div');
    t.className = 'inv-parade'; t.textContent = '🚇🚃🚃🎫🚃🐭🚃🎉';
    t.style.top = '55%';
    document.body.append(t);
    setTimeout(() => t.remove(), 4200);
    toot();
  };
  $$('.inv-gold').forEach(b => b.addEventListener('click', () => {
    got.add(b.dataset.gold); keepGold([...got]); paintGold();
    const all = got.size === $$('.inv-gold').length;
    if (all) parade();
    toast(all ? `🏆 You found all ${got.size} golden tickets! Tell your teacher.` : `🎫 Golden ticket! You have ${got.size}.`);
  }));
})();
