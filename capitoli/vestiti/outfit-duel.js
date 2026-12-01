// Outfit Duel (button on [clothes-pc-story:R] + the Games list): two devices, one 4-letter code (book.rooms of cloud.js,
// the document duels/<CODE>). Both get the same photos and the same questions with 3 words to click, in a different order, each at their own speed.
// At the end the winner is who made fewer mistakes; with the same mistakes, who answered faster.
// "Practice on your own" (under the 1 against 1 in the same pop-up): the same game with no room and no internet;
// the best result stays on the device (localStorage od-best).
// The room keeps, in the field `od`: n0, n1 (the names; 0 = who made the room), gid + seed (a new game), left,
// and r0, r1 = { gid, i: answered, err: mistakes, ms: time }: every device writes only its own.

(() => {
  'use strict';

  // for every model and every part of the outfit: [sentence, right word, wrong word, wrong word]
  const MODELS = [
    { img: 'duck', style: [['The style is…', 'casual', 'formal', 'dark']],
      top: [['The duck is wearing a … raincoat.', 'pale yellow', 'dark green', 'orange'], ['The scarf is …', 'striped', 'flowery', 'plain black'],
        ['The sweater is …', 'navy blue', 'pink', 'orange'], ['Over the sweater, the duck is wearing a …', 'raincoat', 'hoodie', 'suit jacket']],
      low: [['On the bottom: black …', 'leggings', 'shorts', 'suit pants'], ['On its feet: green …', 'rain boots', 'sandals', 'sneakers'], ['The boots are …', 'green', 'red', 'white']],
      acc: [['On its head: a yellow …', 'hat', 'headband', 'helmet'], ['The duck is holding a closed …', 'umbrella', 'suitcase', 'fan'],
        ['The bag is …', 'red', 'blue', 'black'], ['It is wearing a … earring.', 'pearl', 'wooden', 'square']] },
    { img: 'bear', style: [['The style is…', 'casual', 'elegant', 'hippie']],
      top: [['The bear is wearing a purple …', 'hoodie', 'raincoat', 'blouse'], ['The hoodie is …', 'purple', 'turquoise', 'beige'], ['The hoodie is …', 'oversize', 'tight', 'striped']],
      low: [['On the bottom: beige …', 'cargo pants', 'leggings', 'suit pants'], ['The pants are …', 'beige', 'black', 'orange'],
        ['On its feet: black …', 'combat boots', 'loafers', 'sandals'], ['The boots are …', 'black', 'green', 'white']],
      acc: [['On its head: a gray …', 'beanie', 'top hat', 'headband'], ['The necklace is …', 'silver', 'wooden', 'pink'],
        ['The bag is …', 'small and black', 'big and red', 'long and brown'], ['On its fingers: silver …', 'rings', 'gloves', 'watches']] },
    { img: 'rabbit', style: [['The style is…', 'sporty', 'formal', 'hippie']],
      top: [['The jacket is …', 'turquoise', 'purple', 'beige'], ['It is a … jacket.', 'zip-up', 'fringed', 'striped'], ['Under the jacket: a white …', 'T-shirt', 'blouse', 'vest']],
      low: [['On the bottom: black …', 'leggings', 'cargo pants', 'flared pants'], ['On its feet: white …', 'sneakers', 'loafers', 'rain boots'], ['The socks are …', 'long and white', 'short and black', 'red and striped']],
      acc: [['On its head: a pink …', 'cap', 'top hat', 'beanie'], ['The rabbit is holding a green …', 'water bottle', 'umbrella', 'handbag'],
        ['The watch is …', 'black', 'gold', 'pink'], ['It has a black … on its back.', 'backpack', 'suitcase', 'basket']] },
    { img: 'raccoon', style: [['The style is…', 'elegant', 'sporty', 'hippie']],
      top: [['The suit jacket is …', 'navy blue', 'beige', 'purple'], ['Under the jacket: a gray …', 'vest', 'hoodie', 'raincoat'],
        ['The tie is …', 'red and striped', 'green and plain', 'yellow and flowery'], ['The shirt is …', 'white', 'pink', 'black']],
      low: [['On the bottom: navy blue …', 'suit pants', 'leggings', 'cargo pants'], ['On its feet: black …', 'loafers', 'sneakers', 'sandals'], ['The shoes are …', 'black', 'white', 'green']],
      acc: [['On its head: a black …', 'top hat', 'beanie', 'cap'], ['The glasses are …', 'round', 'square', 'heart-shaped'],
        ['On its hands: black leather …', 'gloves', 'rings', 'bracelets'], ['The umbrella is …', 'black', 'transparent', 'red']] },
    { img: 'fox', style: [['The style is…', 'hippie', 'formal', 'sporty']],
      top: [['The shirt is …', 'flowery', 'striped', 'plain black'], ['The vest is …', 'fringed', 'zip-up', 'striped'], ['The vest is …', 'brown', 'gray', 'purple']],
      low: [['The pants are …', 'orange', 'navy blue', 'black'], ['The pants are …', 'flared', 'short', 'baggy'], ['On its feet: platform …', 'sandals', 'combat boots', 'sneakers']],
      acc: [['On its head: a …', 'headband', 'top hat', 'cap'], ['The necklace is …', 'colorful and beaded', 'silver and short', 'made of pearls'],
        ['The bracelets are …', 'wooden', 'silver', 'pink'], ['The sunglasses are …', 'orange', 'black', 'blue'], ['It has two long …', 'braids', 'scarves', 'ties']] },
    { img: 'owl', style: [['The style is…', 'classic', 'sporty', 'hippie']],
      top: [['The owl is wearing a mustard yellow …', 'cardigan', 'raincoat', 'hoodie'], ['The cardigan is …', 'mustard yellow', 'navy blue', 'pink'], ['Under the cardigan: a white …', 'polo shirt', 'raincoat', 'vest']],
      low: [['On the bottom: gray checked …', 'pants', 'shorts', 'leggings'], ['The pants are …', 'checked', 'flowery', 'ripped'], ['On its feet: brown …', 'loafers', 'sneakers', 'rain boots'], ['The socks are …', 'white', 'black', 'red']],
      acc: [['On its head: a …', 'beret', 'cap', 'helmet'], ['The bow tie is …', 'green', 'red', 'blue'], ['The suspenders are …', 'red', 'green', 'yellow'],
        ['The owl is holding a …', 'book', 'umbrella', 'water bottle'], ['The glasses are …', 'round', 'square', 'heart-shaped']] },
    { img: 'hippo', style: [['The style is…', 'summery', 'formal', 'elegant']],
      top: [['The shirt is covered in …', 'leaves', 'stripes', 'hearts'], ['Under the shirt: a white …', 'tank top', 'sweater', 'blouse'], ['The shirt has … sleeves.', 'short', 'long', 'fringed']],
      low: [['On the bottom: red …', 'shorts', 'suit pants', 'leggings'], ['The shorts are …', 'red', 'green', 'blue'], ['On its feet: blue …', 'flip-flops', 'loafers', 'rain boots'], ['The flip-flops are …', 'blue', 'red', 'black']],
      acc: [['On its head: a straw …', 'hat', 'beanie', 'headband'], ['The sunglasses are …', 'black', 'orange', 'pink'], ['It has an orange … on its back.', 'backpack', 'briefcase', 'umbrella'],
        ['The watch is …', 'yellow', 'black', 'silver'], ['On its shoulder: a colorful …', 'towel', 'tie', 'belt']] },
    { img: 'lioness', style: [['The style is…', 'elegant', 'sporty', 'casual']],
      top: [['The lioness is wearing a long silver …', 'dress', 'raincoat', 'hoodie'], ['The dress is …', 'long', 'short', 'ripped'], ['Over the dress: a lime green …', 'fur wrap', 'raincoat', 'vest']],
      low: [['On its feet: black …', 'high heels', 'sneakers', 'flip-flops'], ['The shoes are …', 'black', 'silver', 'red'], ['The dress is …', 'silver', 'black', 'pink']],
      acc: [['The necklace is made of …', 'pearls', 'wood', 'shells'], ['The gloves are …', 'long and black', 'short and white', 'purple and warm'], ['The lioness is holding a gold …', 'clutch bag', 'water bottle', 'briefcase'],
        ['The earrings are …', 'long and sparkly', 'small and wooden', 'big and green'], ['In its hair: a sparkly …', 'hair clip', 'cap', 'beanie']] },
    { img: 'goat', style: [['The style is…', 'country', 'formal', 'glamorous']],
      top: [['The shirt is …', 'checked', 'flowery', 'plain white'], ['The shirt is white and …', 'blue', 'green', 'pink'], ['The sleeves are …', 'rolled up', 'fringed', 'striped']],
      low: [['The goat is wearing blue denim …', 'overalls', 'shorts', 'leggings'], ['On its feet: brown …', 'cowboy boots', 'sneakers', 'sandals'], ['The belt is …', 'brown leather', 'red plastic', 'thin and black']],
      acc: [['On its head: a brown …', 'cowboy hat', 'beanie', 'beret'], ['Around its neck: a red …', 'bandana', 'bow tie', 'necklace'], ['The goat is carrying a brown …', 'backpack', 'umbrella', 'clutch bag'],
        ['On its wrist: a …', 'watch', 'ring', 'glove']] },
    { img: 'cat', style: [['The style is…', 'colorful', 'dark', 'formal']],
      top: [['The cat is wearing a light blue fur …', 'coat', 'hoodie', 'vest'], ['The coat is …', 'light blue', 'pink', 'beige'], ['Under the coat: a white …', 'turtleneck', 'tank top', 'suit jacket'], ['The scarf is …', 'rainbow striped', 'plain black', 'checked']],
      low: [['On the bottom: a short black …', 'skirt', 'tie', 'hoodie'], ['The tights are …', 'striped', 'flowery', 'checked'], ['On its feet: brown …', 'ankle boots', 'flip-flops', 'sneakers']],
      acc: [['On its head: a pink …', 'beanie', 'cap', 'top hat'], ['The gloves are …', 'purple', 'black', 'white'], ['The bag is …', 'small and green', 'big and red', 'long and brown'],
        ['The earrings are …', 'long and colorful', 'small and white', 'round and black']] },
  ];
  const PARTS = [['style', 'The style'], ['top', 'The top'], ['low', 'Bottom & shoes'], ['acc', 'Accessories']];
  const PHOTOS = 5; // in one match, out of all the models
  const TOTAL = PHOTOS * PARTS.length;

  /* ---------- the same questions on both devices (made with the seed of the room), each in its own order ---------- */
  const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
  const mulberry = a => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  function shuffled(arr, rng) {
    const r = arr.slice();
    for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
    return r;
  }
  // 5 of the models; for each: the style, a top, a bottom or shoes, an accessory. Then player `me` (0 or 1) mixes them
  function questions(seed, me) {
    const rng = mulberry(hash(seed));
    const list = shuffled(MODELS, rng).slice(0, PHOTOS).flatMap(m => PARTS.map(([key, label]) => {
      const [text, ...words] = m[key][Math.floor(rng() * m[key].length)];
      return { img: m.img, label, text, right: words[0], words };
    }));
    const mine = mulberry(hash(`${seed}:${me}`));
    return shuffled(list, mine).map(q => ({ ...q, words: shuffled(q.words, mine) }));
  }
  // → 0 or 1 = the winner, 'tie'
  const winner = (a, b) => (a.err !== b.err ? (a.err < b.err ? 0 : 1) : a.ms !== b.ms ? (a.ms < b.ms ? 0 : 1) : 'tie');

  window.OUTFIT = { MODELS, PARTS, hash, mulberry, shuffled }; // Fashion Crew (fashion-crew.js) plays with the same

  /* ---------- the pop-up ---------- */
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const secs = ms => `${(ms / 1000).toFixed(1)} s`;
  const clientId = Math.random().toString(36).slice(2) + Date.now().toString(36); // new on every page load: one account can play on two devices
  const newSeed = () => Math.random().toString(36).slice(2, 8);
  const rooms = () => window.book?.rooms || null;

  function errorText(e) {
    const c = (e && (e.code || e.message)) || '';
    if (/operation-not-allowed|admin-restricted/.test(c)) return 'Online play is not switched on yet. Ask your teacher!';
    if (/permission-denied/.test(c)) return 'Online play is not set up yet. Ask your teacher!';
    if (c === 'notfound') return 'There is no Outfit Duel with this code. Check the letters!';
    if (c === 'full') return 'This room already has two players.';
    if (c === 'expired') return 'This room is too old. Ask your friend to make a new one.';
    if (c === 'busy') return 'Could not make a room. Try again.';
    if (c === 'offline') return 'Online play needs the internet. Try again in a moment.';
    return 'Could not connect. Check the internet and try again.';
  }

  let overlay = null, area = null, net = null, game = null;

  function build() {
    overlay = document.createElement('div');
    overlay.className = 'od';
    overlay.hidden = true;
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-label', 'Outfit Duel');
    overlay.innerHTML = `<div class="od-box"><header><strong>👗 Outfit Duel</strong><span class="od-code"></span><button type="button" data-od="close" aria-label="Close">✕</button></header><div class="od-area"></div></div>`;
    document.body.append(overlay);
    area = overlay.querySelector('.od-area');
    overlay.addEventListener('click', e => {
      const b = e.target.closest('[data-od]');
      if (!b) return;
      const what = b.dataset.od;
      if (what === 'close') close();
      else if (what === 'make' || what === 'join') enter(what === 'make');
      else if (what === 'answer') answer(b);
      else if (what === 'again') again();
      else if (what === 'practice') practice();
      else if (what === 'menu') { leave(); stopGame(); menu(); }
    });
    overlay.addEventListener('submit', e => { e.preventDefault(); enter(false); });
    window.addEventListener('keydown', e => {
      if (overlay.hidden) return;
      e.stopPropagation(); // the arrows must not turn the pages behind
      if (e.key === 'Escape') close();
      else if (game && !e.target.closest('input')) area.querySelectorAll('[data-od="answer"]')[+e.key - 1]?.click();
    }, true);
  }

  function open() {
    if (!overlay) build();
    overlay.hidden = false;
    if (!net) menu();
  }
  function close() { leave(); stopGame(); overlay.hidden = true; }

  function menu(message = '') {
    let name = '';
    try { name = localStorage.getItem('od-name') || ''; } catch { /* storage unavailable */ }
    overlay.querySelector('.od-code').textContent = '';
    area.innerHTML = `<div class="od-card">
      <h2>1 against 1</h2>
      <p>Two computers, the same photos. Click the right word. <b>Fewer mistakes wins.</b> Same mistakes? <b>The faster player wins.</b></p>
      <label>Your name<input id="odName" maxlength="16" autocomplete="off" value="${esc(name)}"></label>
      <button type="button" class="od-main" data-od="make">Make a room</button>
      <p class="od-or">or join your friend</p>
      <form><input id="odCode" maxlength="4" autocomplete="off" placeholder="CODE" aria-label="Room code"><button type="submit" class="od-main">Join</button></form>
      <p class="od-msg" role="status">${esc(message)}</p>
      <div class="od-practice"><p class="od-or">only one computer?</p>
        <button type="button" data-od="practice">🎯 Practice on your own</button></div>
    </div>`;
  }

  // alone: the same questions, new every time; nothing goes online
  function practice() {
    if (busy) return;
    leave();
    overlay.querySelector('.od-code').textContent = 'Practice';
    countdown(0, newSeed(), true);
  }
  function practiceResults() {
    const mine = { err: game.err, ms: game.ms };
    let best = null;
    try { best = JSON.parse(localStorage.getItem('od-best')); } catch { /* none */ }
    const record = !best || winner(mine, best) === 0;
    if (record) try { localStorage.setItem('od-best', JSON.stringify(mine)); } catch { /* storage unavailable */ }
    const line = (name, x, win) => `<tr class="${win ? 'win' : ''}"><th>${name}</th><td>${x.err}</td><td>${secs(x.ms)}</td></tr>`;
    area.innerHTML = `<div class="od-card od-res"><h2>${record && best ? 'New record! 🎉' : mine.err ? 'Finished!' : 'No mistakes! 🌟'}</h2>
      <table><tr><th></th><td>mistakes</td><td>time</td></tr>${line('This time', mine, record)}${best && !record ? line('Your best', best, false) : ''}</table>
      <div class="od-btns"><button type="button" class="od-main" data-od="practice">Practice again</button><button type="button" data-od="menu">Back</button></div></div>`;
  }

  let busy = false;
  async function enter(make) {
    if (busy) return;
    const name = area.querySelector('#odName').value.trim();
    let code = area.querySelector('#odCode').value.trim().toUpperCase();
    const say = t => { const m = area.querySelector('.od-msg'); if (m) m.textContent = t; };
    if (!make && !/^[A-Z]{4}$/.test(code)) { say('Write the 4 letters of the code.'); return; }
    try { localStorage.setItem('od-name', name); } catch { /* storage unavailable */ }
    busy = true;
    say('Connecting…');
    try {
      const R = rooms();
      if (!R) throw Object.assign(new Error('offline'), { code: 'offline' });
      let me = 0;
      if (make) code = await R.create(clientId);
      else {
        await R.ready();
        if (!(await R.read(code))?.od) throw Object.assign(new Error('notfound'), { code: 'notfound' }); // no room, or another game
        me = await R.join(code, clientId);
      }
      const patch = { [`od.n${me}`]: name || `Player ${me + 1}` };
      if (make) Object.assign(patch, { 'od.gid': 1, 'od.seed': newSeed() });
      await R.update(code, patch);
      if (overlay.hidden) return;
      net = { code, me, od: {}, key: '' };
      overlay.querySelector('.od-code').textContent = `Code ${code}`;
      area.innerHTML = `<div class="od-card"><h2>Your code</h2><p class="od-big">${code}</p><p>Your friend opens Outfit Duel on the other computer, writes this code and clicks <b>Join</b>.</p><p class="od-msg" role="status">Waiting for your friend…</p></div>`;
      const mine = net;
      net.stop = R.watch(code, d => { if (net === mine) onRoom(d); }, e => say(errorText(e)));
      // asks again now and then, in case the live updates (or my last answer) did not arrive
      net.poll = setInterval(async () => {
        try { const d = await R.read(code); if (net === mine) { onRoom(d); resend(); } } catch { /* next time */ }
      }, 6000);
    } catch (e) {
      say(errorText(e));
    } finally {
      busy = false;
    }
  }

  function leave() {
    if (!net) return;
    const { code, me, stop, poll } = net;
    stop?.();
    clearInterval(poll);
    stopGame();
    net = null;
    rooms()?.update(code, { 'od.left': me }).catch(() => {});
  }

  function onRoom(d) {
    if (!d?.od) return;
    const od = net.od = d.od;
    if (od.n1 === undefined || !od.seed) return;
    const key = `${od.gid}:${od.seed}`;
    if (key !== net.key) { net.key = key; countdown(od.gid, od.seed); return; }
    if (game?.over) results();
    else paintRival();
  }

  const rival = () => {
    const r = net.od[`r${1 - net.me}`];
    return r && r.gid === game.gid ? r : null;
  };
  const rivalName = () => net.od[`n${1 - net.me}`] || 'Your friend';

  function stopGame() {
    if (!game) return;
    clearTimeout(game.timer);
    clearInterval(game.clock);
    game = null;
  }

  function countdown(gid, seed, solo = false) {
    stopGame();
    game = { gid, solo, list: questions(seed, solo ? 0 : net.me), i: 0, err: 0, ms: 0, from: 0, over: false };
    game.list.forEach(q => { new Image().src = `img/clothes/model-${q.img}.jpg`; });
    let n = 3;
    const tick = () => {
      if (!n) { ask(); return; }
      area.innerHTML = `<div class="od-card"><h2>${solo ? 'Practice' : `You vs ${esc(rivalName())}`}</h2><p class="od-big">${n--}</p><p>Get ready!</p></div>`;
      game.timer = setTimeout(tick, 900);
    };
    tick();
  }

  function ask() {
    const q = game.list[game.i];
    area.innerHTML = `<div class="od-play">
      <figure><img src="img/clothes/model-${q.img}.jpg" alt="The model"></figure>
      <div class="od-side">
        <p class="od-top"><span>${game.i + 1} / ${TOTAL}</span><span>✗ <b class="od-err">${game.err}</b></span><span>⏱ <b class="od-time">${secs(game.ms)}</b></span></p>
        <p class="od-rival"></p>
        <p class="od-part">${q.label}</p>
        <h2>${esc(q.text)}</h2>
        ${q.words.map((w, i) => `<button type="button" class="od-word" data-od="answer" data-word="${esc(w)}"><i>${i + 1}</i>${esc(w)}</button>`).join('')}
        <p class="od-msg" role="status"></p>
      </div></div>`;
    paintRival();
    // only the time with the question on the screen counts
    game.from = performance.now();
    const clock = area.querySelector('.od-time');
    game.clock = setInterval(() => { clock.textContent = secs(game.ms + performance.now() - game.from); }, 100);
  }

  function paintRival() {
    const p = area.querySelector('.od-rival');
    if (!p || !net || game.solo) return;
    const r = rival(), done = r ? r.i : 0;
    p.innerHTML = net.od.left === 1 - net.me && done < TOTAL ? `${esc(rivalName())} has left the room.`
      : `${esc(rivalName())}: <progress max="${TOTAL}" value="${done}"></progress> ${done} / ${TOTAL}`;
  }

  function answer(btn) {
    if (!game || !game.from) return;
    clearInterval(game.clock);
    game.ms += Math.round(performance.now() - game.from);
    game.from = 0;
    const q = game.list[game.i], good = btn.dataset.word === q.right;
    if (!good) game.err++;
    game.i++;
    area.querySelectorAll('.od-word').forEach(b => {
      b.disabled = true;
      if (b.dataset.word === q.right) b.classList.add('ok');
    });
    if (!good) btn.classList.add('no');
    area.querySelector('.od-err').textContent = game.err;
    area.querySelector('.od-msg').textContent = good ? 'Right!' : `Oh no! The right word is “${q.right}”.`;
    resend();
    game.timer = setTimeout(() => {
      if (game.i < TOTAL) ask();
      else { game.over = true; if (game.solo) practiceResults(); else results(); }
    }, good ? 600 : 1600);
  }

  // my result goes to the room, if the room does not have it yet
  function resend() {
    if (!net || !game || !game.i) return;
    const r = net.od[`r${net.me}`];
    if (r && r.gid === game.gid && r.i >= game.i) return;
    rooms().update(net.code, { [`od.r${net.me}`]: { gid: game.gid, i: game.i, err: game.err, ms: game.ms } }).catch(() => {});
  }

  function results() {
    const mine = { err: game.err, ms: game.ms }, r = rival();
    const done = r && r.i >= TOTAL, gone = !done && net.od.left === 1 - net.me;
    const state = done ? 'done' : gone ? 'gone' : `wait${r ? r.i : 0}`;
    if (area.querySelector('.od-res')?.dataset.state === state) return;
    const line = (name, x, win) => `<tr class="${win ? 'win' : ''}"><th>${win ? '🏆 ' : ''}${esc(name)}</th><td>${x.err}</td><td>${secs(x.ms)}</td></tr>`;
    const w = done ? winner(mine, r) : null;
    const title = !done ? 'Finished!' : w === 'tie' ? 'It’s a tie!' : w === 0 ? 'You win! 🎉' : `${rivalName()} wins!`;
    const why = !done || w === 'tie' ? '' : mine.err !== r.err ? 'Fewer mistakes.' : 'Same mistakes, but faster.';
    area.innerHTML = `<div class="od-card od-res" data-state="${state}"><h2>${esc(title)}</h2><p>${why}</p>
      <table><tr><th></th><td>mistakes</td><td>time</td></tr>${line('You', mine, w === 0)}${done ? line(rivalName(), r, w === 1) : ''}</table>
      <p class="od-msg" role="status">${done ? '' : gone ? `${esc(rivalName())} has left the room.` : `Waiting for ${esc(rivalName())}… ${r ? r.i : 0} / ${TOTAL}`}</p>
      <div class="od-btns">${done && net.od.left !== 1 - net.me ? '<button type="button" class="od-main" data-od="again">Play again</button>' : ''}<button type="button" data-od="menu">New room</button></div></div>`;
  }

  function again() {
    if (!net || !game) return;
    rooms().update(net.code, { 'od.gid': game.gid + 1, 'od.seed': newSeed(), 'od.r0': null, 'od.r1': null })
      .catch(e => { const m = area.querySelector('.od-msg'); if (m) m.textContent = errorText(e); });
  }

  document.addEventListener('click', e => {
    if (!e.target.closest('[data-od-open]')) return;
    e.preventDefault();
    open();
  });

  /* ---------- the Games list on the home page ---------- */
  window.addEventListener('load', () => {
    const list = document.getElementById('gameList');
    if (!list) return;
    const sign = typeof VS_SIGN === 'string' ? VS_SIGN : '';
    const pill = document.createElement('details');
    pill.className = 'game-topic';
    pill.style.setProperty('--c', '#dc3394');
    pill.innerHTML = `<summary>${sign} Outfit Duel <small>1</small></summary><div class="topic-pages"><a href="#p${PAGES.of('clothes-pc-story:R')}" data-od-open>${sign} 👗 Outfit Duel</a></div>`;
    list.append(pill);
    document.addEventListener('click', e => { if (!e.target.closest('#gameList')) pill.open = false; });
    list.addEventListener('toggle', e => {
      if (e.target.open) list.querySelectorAll('.game-topic').forEach(o => { if (o !== e.target) o.open = false; });
    }, true);
    window.hideClosedGames?.();
  });
})();
