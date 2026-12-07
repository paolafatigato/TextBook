// CLIL Food, p. 203 ([fd-shoptalk], left page): "Cart rush". Move the cart with the mouse (or a finger, or the arrow keys),
// catch the foods that are on the receipt, dodge the others, grab the coupons. When a round ends, "Play again" opens a NEW shopping
// list on paper and the pupils play again with it. Round 1 uses the receipt printed on the page (Green Market).
// Pictures: img/food/game/<id>.png (square, white background: the game puts each one on a white tile). A missing picture is
// replaced by an emoji. Nothing is saved except the best score of this browser (localStorage). Screen only: hidden on paper.
(() => {
  const root = document.querySelector('.fd-cart');
  if (!root) return;
  const $ = s => root.querySelector(s);
  const spread = root.closest('.spread');

  /* ---------- the foods (id: emoji, name) and the lists ---------- */
  const FOOD = {
    spaghetti: ['🍝', 'spaghetti'], 'tomato-sauce': ['🥫', 'tomato sauce'], eggs: ['🥚', 'eggs'], milk: ['🥛', 'milk'], bananas: ['🍌', 'bananas'], 'olive-oil': ['🫒', 'olive oil'],
    bread: ['🍞', 'bread'], butter: ['🧈', 'butter'], jam: ['🫙', 'jam'], 'orange-juice': ['🧃', 'orange juice'], cereal: ['🥣', 'cereal'], yogurt: ['🍨', 'yogurt'],
    lettuce: ['🥬', 'lettuce'], tomatoes: ['🍅', 'tomatoes'], cucumber: ['🥒', 'cucumber'], cheese: ['🧀', 'cheese'], tuna: ['🐟', 'tuna'], lemon: ['🍋', 'lemon'],
    flour: ['🌾', 'flour'], mozzarella: ['⚪', 'mozzarella'], mushrooms: ['🍄', 'mushrooms'], olives: ['🫒', 'olives'], basil: ['🌿', 'basil'],
    apples: ['🍎', 'apples'], carrots: ['🥕', 'carrots'], nuts: ['🥜', 'nuts'], hummus: ['🧆', 'hummus'], water: ['💧', 'water'], strawberries: ['🍓', 'strawberries'],
    lentils: ['🫘', 'lentils'], onions: ['🧅', 'onions'], potatoes: ['🥔', 'potatoes'], celery: ['🥦', 'celery'], rice: ['🍚', 'rice'],
    chips: ['🍟', 'chips'], candy: ['🍬', 'candy'], soda: ['🥤', 'soda'], cookies: ['🍪', 'cookies'], 'ice-cream': ['🍦', 'ice cream'], donut: ['🍩', 'donuts']
  };
  const IDS = Object.keys(FOOD);
  const LISTS = [
    { name: 'Green Market receipt', foods: ['spaghetti', 'tomato-sauce', 'eggs', 'milk', 'bananas', 'olive-oil'] },
    { name: 'Breakfast for the family', foods: ['bread', 'butter', 'jam', 'orange-juice', 'cereal', 'yogurt'] },
    { name: 'A big green salad', foods: ['lettuce', 'tomatoes', 'cucumber', 'cheese', 'tuna', 'lemon'] },
    { name: 'Pizza night', foods: ['flour', 'mozzarella', 'tomato-sauce', 'mushrooms', 'olives', 'basil'] },
    { name: 'Healthy snacks', foods: ['apples', 'carrots', 'nuts', 'hummus', 'water', 'strawberries'] },
    { name: 'Winter soup', foods: ['lentils', 'carrots', 'onions', 'potatoes', 'celery', 'olive-oil'] },
    { name: 'Rice and eggs dinner', foods: ['rice', 'eggs', 'carrots', 'onions', 'cheese', 'olive-oil'] },
    { name: 'Birthday morning', foods: ['flour', 'eggs', 'butter', 'milk', 'strawberries', 'jam'] }
  ];
  const COUPONS = [
    { id: 'x2', label: '2×', text: 'Double points for 8 seconds!', fill: '#e8c547', ink: '#073226' },
    { id: 'time', label: '+8s', text: '8 more seconds!', fill: '#92e5ee', ink: '#073226' },
    { id: 'big', label: 'XL', text: 'Big cart for 8 seconds!', fill: '#4e964c', ink: '#ffffff' },
    { id: 'safe', label: 'SAFE', text: 'The next wrong food is free!', fill: '#ffa59d', ink: '#073226' }
  ];

  /* ---------- pictures (a missing file is not an error: the emoji is used) ---------- */
  const pics = {};
  const picOf = id => {
    if (pics[id]) return pics[id];
    const p = pics[id] = { img: new Image(), ok: false, subs: [] };
    p.img.onload = () => { p.ok = true; p.subs.forEach(f => f()); };
    p.img.src = `img/food/game/${id}.png`;
    return p;
  };

  /* ---------- sound ---------- */
  let muted = false, ac = null;
  const beep = (f, d = .12, type = 'sine', v = .08) => {
    if (muted) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.value = f; g.gain.value = v;
      o.connect(g); g.connect(ac.destination);
      o.start(); g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + d); o.stop(ac.currentTime + d);
    } catch { /* no sound: fine */ }
  };
  const sfx = {
    ok: () => { beep(660, .1); setTimeout(() => beep(880, .12), 70); },
    dup: () => beep(440, .08, 'triangle'),
    bad: () => { beep(160, .28, 'sawtooth', .07); },
    coupon: () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, .12, 'triangle'), i * 60)); },
    done: () => { [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => beep(f, .18, 'triangle'), i * 90)); },
    end: () => { [392, 330, 262].forEach((f, i) => setTimeout(() => beep(f, .2, 'triangle'), i * 140)); },
    tick: () => beep(740, .08, 'square', .04)
  };

  /* ---------- screen ---------- */
  const cv = $('canvas'); let ctx = cv.getContext('2d');
  const W = 860, H = 500;
  const ov = $('.fd-cart-ov');
  const elTime = $('.ct-time b'), elBar = $('.ct-bar i'), elLives = $('.ct-lives'), elScore = $('.ct-score b'), elRound = $('.ct-round');
  const listBox = $('.fd-cart-list');
  const soundBtn = $('.ct-sound');
  let scale = 1;
  const fit = () => {
    const r = cv.getBoundingClientRect();
    if (!r.width) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    scale = cv.width / W;
    if (st) draw();
  };
  let st = null;
  new ResizeObserver(fit).observe(cv);
  fit();

  /* ---------- the state ---------- */
  const ROUND_TIME = 50, LIVES = 3;
  let round = 0, order = [], best = +localStorage.getItem('fd-cart-best') || 0;
  let raf = 0, last = 0, mode = 'start'; // start | newlist | count | play | end
  let targetX = W / 2;

  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const listFor = n => {
    if (n === 0) return LISTS[0];
    if (!order.length) order = shuffle(LISTS.slice(1).map((_, i) => i + 1));
    return LISTS[order.shift()];
  };

  const newGame = list => {
    st = {
      list, need: list.foods.slice(), got: new Set(), time: ROUND_TIME, lives: LIVES, score: 0, combo: 0,
      cart: { x: W / 2, vx: 0, w: 124, tilt: 0, flash: 0 }, items: [], fx: [], spawn: .6, couponIn: 7 + Math.random() * 3,
      x2: 0, big: 0, safe: false, msg: '', msgT: 0, shake: 0, elapsed: 0, count: 3, bonus: 0
    };
    buildList();
    hud();
  };

  const buildList = () => {
    listBox.innerHTML = '';
    st.list.foods.forEach(id => {
      const li = document.createElement('li');
      li.dataset.id = id;
      li.textContent = FOOD[id][1];
      listBox.append(li);
    });
  };

  const hud = () => {
    elTime.textContent = Math.max(0, Math.ceil(st.time));
    elBar.style.width = Math.max(0, st.time / ROUND_TIME * 100) + '%';
    elLives.textContent = '❤️'.repeat(Math.max(0, st.lives)) + '🤍'.repeat(Math.max(0, LIVES - st.lives));
    elScore.textContent = st.score;
    elRound.textContent = round === 0 ? 'Receipt' : `List ${round + 1}`;
    [...listBox.children].forEach(li => li.classList.toggle('got', st.got.has(li.dataset.id)));
    root.classList.toggle('ct-x2', st.x2 > 0);
    root.classList.toggle('ct-big', st.big > 0);
    root.classList.toggle('ct-safe', st.safe);
  };

  /* ---------- overlays ---------- */
  const couponLegend = COUPONS.map(c => `<span class="cp" style="--f:${c.fill};--i:${c.ink}"><b>${c.label}</b>${c.text}</span>`).join('');
  const receiptHTML = list => `<div class="rc"><h4>${list.name}</h4>${list.foods.map(id => `<p><span>${FOOD[id][1]}</span></p>`).join('')}</div>`;
  const show = (html, cls) => { ov.className = 'fd-cart-ov on ' + (cls || ''); ov.innerHTML = html; };
  const hide = () => { ov.className = 'fd-cart-ov'; ov.innerHTML = ''; };

  function screenStart() {
    mode = 'start'; round = 0; newGame(listFor(0));
    show(`<div class="box start">
      <div class="l">${receiptHTML(st.list)}</div>
      <div class="r"><h3>Cart rush</h3>
        <p>Move the <b>mouse</b> to move the cart. Catch the foods <b>on the receipt</b>. The list stays in the corner: read the words! Dodge all the others!</p>
        <p class="cps">${couponLegend}</p>
        <button type="button" class="go">Start</button>
        ${best ? `<small>Best score: ${best}</small>` : '<small>3 lives · 50 seconds</small>'}</div></div>`);
    ov.querySelector('.go').addEventListener('click', screenCount);
  }

  function screenNewList() {
    mode = 'newlist'; round++; newGame(listFor(round));
    show(`<div class="box note">
      <div class="paper"><span class="pin"></span><h4>Shopping list #${round + 1}</h4><p class="who">${st.list.name}</p>
        <ul>${st.list.foods.map(id => `<li>${FOOD[id][1]}</li>`).join('')}</ul></div>
      <div class="r"><h3>A new list!</h3><p>Read it. Remember it. The foods fall a bit faster now.</p>
        <button type="button" class="go">Let’s go!</button></div></div>`, 'newlist');
    ov.querySelector('.go').addEventListener('click', screenCount);
  }

  function screenCount() {
    mode = 'count'; st.count = 3; hide(); beepCount = 4; cv.focus({ preventScroll: true });
    run();
  }
  let beepCount = 4;

  function screenEnd(why) {
    mode = 'end';
    const done = st.got.size === st.list.foods.length;
    if (done) { st.bonus = Math.round(st.time) * 2 + st.lives * 10; st.score += st.bonus; }
    if (st.score > best) { best = st.score; try { localStorage.setItem('fd-cart-best', best); } catch { /* private mode */ } }
    (done ? sfx.done : sfx.end)();
    hud();
    const title = done ? 'Receipt complete! 🎉' : why === 'lives' ? 'Your cart is empty!' : 'Time’s up!';
    show(`<div class="box end"><div class="l">
        <div class="rc"><h4>${st.list.name}</h4>${st.list.foods.map(id => `<p class="${st.got.has(id) ? 'y' : 'n'}"><span class="e">${FOOD[id][0]}</span><span>${FOOD[id][1]}</span><span>${st.got.has(id) ? '✓' : '✗'}</span></p>`).join('')}
        <p class="tot"><span>${st.got.size} of ${st.list.foods.length}</span><span>${st.score}</span></p></div></div>
      <div class="r"><h3>${title}</h3>
        ${done ? `<p>Bonus: ${st.bonus} points for the time and the lives you kept.</p>` : '<p>Some foods are still missing from the cart.</p>'}
        <p class="big">${st.score} points${st.score >= best && st.score > 0 ? ' · <em>best!</em>' : best ? ` · best ${best}` : ''}</p>
        <button type="button" class="go">Play again</button></div></div>`);
    ov.querySelector('.go').addEventListener('click', screenNewList);
  }

  /* ---------- the loop ---------- */
  const active = () => spread.classList.contains('current') && !document.hidden;
  function run() {
    if (raf) return;
    last = performance.now();
    const frame = now => {
      raf = 0;
      if (!active()) return;               // paused: the observer below starts it again
      const dt = Math.min(.05, (now - last) / 1000); last = now;
      update(dt); draw();
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
  }
  const wake = () => { if (active()) { run(); } };
  new MutationObserver(wake).observe(spread, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', wake);

  const speedK = () => 1 + .12 * round;
  function spawn() {
    const remain = st.need.filter(id => !st.got.has(id));
    const r = Math.random();
    let id, kind = 'food';
    if (st.couponIn <= 0) { kind = 'coupon'; st.couponIn = 8 + Math.random() * 5; id = COUPONS[Math.random() * COUPONS.length | 0].id; }
    else if (r < .5 && remain.length) id = remain[Math.random() * remain.length | 0];
    else if (r < .58) id = st.need[Math.random() * st.need.length | 0];           // a food we already have: harmless
    else { const others = IDS.filter(x => !st.need.includes(x)); id = others[Math.random() * others.length | 0]; }
    const s = kind === 'coupon' ? 62 : 58 + Math.random() * 6;
    st.items.push({ kind, id, x: 40 + Math.random() * (W - 80), y: -s, s, vy: (58 + Math.random() * 28) * speedK(), sway: Math.random() * 6.28, amp: kind === 'coupon' ? 26 : 8 + Math.random() * 10, rot: (Math.random() - .5) * .4, vr: (Math.random() - .5) * .8 });
  }

  const pop = (x, y, text, color) => st.fx.push({ t: 0, x, y, text, color });
  const bits = (x, y, colors) => { for (let i = 0; i < 9; i++) st.fx.push({ t: 0, x, y, vx: (Math.random() - .5) * 260, vy: -80 - Math.random() * 180, c: colors[i % colors.length], bit: true }); };

  function update(dt) {
    if (mode === 'count') {
      st.count -= dt;
      const n = Math.ceil(st.count);
      if (n !== beepCount && n >= 1) { beepCount = n; sfx.tick(); }
      moveCart(dt);
      if (st.count <= 0) { mode = 'play'; beepCount = 0; }
      return;
    }
    if (mode !== 'play') { moveCart(dt); return; }
    st.elapsed += dt; st.time -= dt; st.couponIn -= dt; st.spawn -= dt;
    if (st.x2 > 0) st.x2 -= dt; if (st.big > 0) st.big -= dt; if (st.msgT > 0) st.msgT -= dt; if (st.shake > 0) st.shake -= dt;
    st.cart.w = st.big > 0 ? 196 : 124;
    if (st.spawn <= 0) { spawn(); st.spawn = (.85 + Math.random() * .35) / Math.sqrt(speedK()); }
    moveCart(dt);
    const c = st.cart, cy = H - 40;
    for (const it of st.items) {
      it.y += it.vy * dt; it.sway += dt * 2.2; it.rot += it.vr * dt;
      it.dx = Math.sin(it.sway) * it.amp;
      const ix = it.x + it.dx;
      if (!it.caught && it.y + it.s * .35 >= cy - 26 && it.y <= cy + 10 && Math.abs(ix - c.x) <= c.w / 2 + it.s * .25) { it.caught = true; hit(it, ix); }
    }
    st.items = st.items.filter(it => !it.caught && it.y < H + 60);
    st.fx.forEach(f => { f.t += dt; if (f.bit) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 520 * dt; } });
    st.fx = st.fx.filter(f => f.t < (f.bit ? .7 : 1));
    hud();
    if (st.got.size === st.need.length) screenEnd('done');
    else if (st.lives <= 0) screenEnd('lives');
    else if (st.time <= 0) { st.time = 0; screenEnd('time'); }
  }

  function moveCart(dt) {
    const c = st.cart, nx = Math.max(c.w / 2, Math.min(W - c.w / 2, targetX));
    const px = c.x; c.x += (nx - c.x) * Math.min(1, dt * 16);
    c.vx = (c.x - px) / Math.max(dt, .001);
    c.tilt += (Math.max(-.22, Math.min(.22, c.vx / 2600)) - c.tilt) * Math.min(1, dt * 12);
    if (c.flash > 0) c.flash -= dt;
  }

  function hit(it, ix) {
    const y = H - 70;
    if (it.kind === 'coupon') {
      const cp = COUPONS.find(c => c.id === it.id);
      if (cp.id === 'x2') st.x2 = 8; else if (cp.id === 'time') st.time = Math.min(ROUND_TIME + 15, st.time + 8); else if (cp.id === 'big') st.big = 8; else st.safe = true;
      st.msg = cp.text; st.msgT = 1.6; sfx.coupon(); bits(ix, y, [cp.fill, '#ffffff', '#e8c547']); pop(ix, y - 10, cp.label, '#073226');
      return;
    }
    if (st.need.includes(it.id)) {
      if (st.got.has(it.id)) { pop(ix, y, 'got it', '#5b4a42'); sfx.dup(); return; }
      st.got.add(it.id); st.combo = Math.min(5, st.combo + 1);
      const pts = (10 + 2 * st.combo) * (st.x2 > 0 ? 2 : 1);
      st.score += pts; pop(ix, y, `+${pts}`, '#4e964c'); bits(ix, y, ['#4e964c', '#e8c547', '#92e5ee']); sfx.ok();
      st.cart.flash = .15;
    } else {
      if (st.safe) { st.safe = false; pop(ix, y, 'safe!', '#073226'); sfx.coupon(); return; }
      st.lives--; st.combo = 0; st.score = Math.max(0, st.score - 5); st.shake = .35; st.cart.flash = -.35;
      st.msg = `Not on the list: ${FOOD[it.id][1]}`; st.msgT = 1.4;
      pop(ix, y, '−5', '#a9584a'); bits(ix, y, ['#a9584a', '#f06054', '#ffa59d']); sfx.bad();
    }
  }

  /* ---------- drawing ---------- */
  const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };

  function drawBg() {
    ctx.fillStyle = '#fbf3e6'; ctx.fillRect(0, 0, W, H);
    // shelves with colored boxes (the store behind)
    const cols = ['#ffd7d3', '#f3dfad', '#e2ebb2', '#92e5ee', '#ffa59d', '#f8eddc'];
    for (let row = 0; row < 3; row++) {
      const y = 34 + row * 62;
      for (let i = 0; i < 26; i++) { ctx.fillStyle = cols[(i * 3 + row * 2) % cols.length]; const h = 22 + ((i * 7 + row * 5) % 4) * 6; ctx.fillRect(8 + i * 33, y - h, 26, h); }
      ctx.fillStyle = '#e8c547'; ctx.fillRect(0, y, W, 6); ctx.fillStyle = 'rgba(122,82,68,.35)'; ctx.fillRect(0, y + 6, W, 3);
    }
    // the floor
    ctx.fillStyle = '#f3dfad'; ctx.fillRect(0, H - 62, W, 62);
    ctx.strokeStyle = 'rgba(122,82,68,.18)'; ctx.lineWidth = 2;
    for (let i = -10; i < 30; i++) { ctx.beginPath(); ctx.moveTo(W / 2 + (i - 10) * 30, H - 62); ctx.lineTo(W / 2 + (i - 10) * 90, H); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(0, H - 62); ctx.lineTo(W, H - 62); ctx.stroke();
  }

  function drawItem(it) {
    const x = it.x + (it.dx || 0), y = it.y, s = it.s;
    ctx.save(); ctx.translate(x, y); ctx.rotate(it.rot);
    ctx.shadowColor = 'rgba(60,30,20,.25)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3;
    if (it.kind === 'coupon') {
      const cp = COUPONS.find(c => c.id === it.id), w = s * 1.5, h = s * .95;
      ctx.fillStyle = cp.fill; ctx.beginPath();
      ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(w / 2, -h / 2); ctx.lineTo(w / 2, -h * .12); ctx.arc(w / 2, 0, h * .12, -Math.PI / 2, Math.PI / 2, true);
      ctx.lineTo(w / 2, h / 2); ctx.lineTo(-w / 2, h / 2); ctx.lineTo(-w / 2, h * .12); ctx.arc(-w / 2, 0, h * .12, Math.PI / 2, -Math.PI / 2, true); ctx.closePath(); ctx.fill();
      ctx.shadowColor = 'transparent'; ctx.strokeStyle = cp.ink; ctx.lineWidth = 2.5; ctx.setLineDash([5, 4]); ctx.strokeRect(-w / 2 + 6, -h / 2 + 6, w - 12, h - 12); ctx.setLineDash([]);
      ctx.fillStyle = cp.ink; ctx.font = `700 ${s * .42}px Fredoka, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(cp.label, 0, 2);
      ctx.font = `800 ${s * .17}px Nunito, sans-serif`; ctx.fillText('COUPON', 0, -h / 2 + 15);
    } else {
      const p = picOf(it.id), h = s / 2;
      ctx.fillStyle = '#ffffff'; rr(-h, -h, s, s, 9); ctx.fill();
      ctx.shadowColor = 'transparent';
      if (p.ok) { ctx.save(); rr(-h, -h, s, s, 9); ctx.clip(); ctx.drawImage(p.img, -h, -h, s, s); ctx.restore(); }
      else { ctx.font = `${s * .66}px 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(FOOD[it.id][0], 0, 3); }
      ctx.strokeStyle = 'rgba(7,50,38,.55)'; ctx.lineWidth = 2; rr(-h, -h, s, s, 9); ctx.stroke();
    }
    ctx.restore();
  }

  function drawCart(cart) {
    const c = cart || st.cart, y = H - 40, w = c.w, k = w / 112;
    ctx.save(); ctx.translate(c.x, y); ctx.rotate(c.tilt);
    ctx.shadowColor = 'rgba(60,30,20,.25)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3;
    // handle
    ctx.strokeStyle = '#073226'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(-w / 2 - 18 * k, -46); ctx.lineTo(-w / 2 + 2, -42); ctx.stroke();
    // basket
    const body = c.flash > 0 ? '#e2ebb2' : c.flash < 0 ? '#ffa59d' : '#ffffff';
    ctx.fillStyle = body; ctx.beginPath();
    ctx.moveTo(-w / 2, -42); ctx.lineTo(w / 2, -42); ctx.lineTo(w / 2 - 12 * k, 4); ctx.lineTo(-w / 2 + 12 * k, 4); ctx.closePath(); ctx.fill();
    ctx.shadowColor = 'transparent'; ctx.lineWidth = 4; ctx.stroke();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(7,50,38,.55)';
    for (let i = 1; i < 4; i++) { const x = -w / 2 + w * i / 4; ctx.beginPath(); ctx.moveTo(x, -40); ctx.lineTo(x * .85, 2); ctx.stroke(); }
    for (let i = 1; i < 3; i++) { const yy = -42 + 46 * i / 3; ctx.beginPath(); ctx.moveTo(-w / 2 + 12 * k * i / 3, yy); ctx.lineTo(w / 2 - 12 * k * i / 3, yy); ctx.stroke(); }
    // rim in mustard
    ctx.fillStyle = '#e8c547'; ctx.fillRect(-w / 2 - 2, -46, w + 4, 6);
    // wheels
    ctx.fillStyle = '#073226';
    ctx.beginPath(); ctx.arc(-w / 2 + 22 * k, 16, 8, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(w / 2 - 22 * k, 16, 8, 0, 7); ctx.fill();
    ctx.restore();
  }

  function drawFx() {
    st.fx.forEach(f => {
      if (f.bit) { ctx.globalAlpha = 1 - f.t / .7; ctx.fillStyle = f.c; ctx.fillRect(f.x, f.y, 7, 7); ctx.globalAlpha = 1; return; }
      ctx.globalAlpha = 1 - f.t; ctx.fillStyle = f.color; ctx.font = '700 28px Fredoka, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 5; ctx.strokeStyle = '#ffffff'; ctx.strokeText(f.text, f.x, f.y - f.t * 60); ctx.fillText(f.text, f.x, f.y - f.t * 60); ctx.globalAlpha = 1;
    });
  }

  function draw() {
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.save();
    if (st.shake > 0) ctx.translate((Math.random() - .5) * 8, (Math.random() - .5) * 4);
    drawBg();
    st.items.forEach(drawItem);
    drawCart();
    drawFx();
    if (st.msgT > 0 && mode === 'play') {
      ctx.globalAlpha = Math.min(1, st.msgT * 2); ctx.fillStyle = '#073226'; rr(W / 2 - 190, 10, 380, 34, 17); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.font = '700 17px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(st.msg, W / 2, 28); ctx.globalAlpha = 1;
    }
    if (mode === 'count') {
      ctx.fillStyle = 'rgba(251,243,230,.55)'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#073226'; ctx.font = '400 120px Gloock, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(Math.max(1, Math.ceil(st.count))), W / 2, H / 2 - 4);
      ctx.font = '700 20px Nunito, sans-serif'; ctx.fillText('Move the cart with the mouse', W / 2, H / 2 + 62);
    }
    ctx.restore();
  }

  /* ---------- the controls ---------- */
  const px = e => { const r = cv.getBoundingClientRect(); return (e.clientX - r.left) / r.width * W; };
  cv.addEventListener('pointermove', e => { targetX = px(e); });
  cv.addEventListener('pointerdown', e => { targetX = px(e); try { cv.setPointerCapture(e.pointerId); } catch { /* old browser */ } });
  cv.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { targetX = Math.max(0, targetX - 70); e.stopPropagation(); e.preventDefault(); }
    if (e.key === 'ArrowRight') { targetX = Math.min(W, targetX + 70); e.stopPropagation(); e.preventDefault(); }
  });
  soundBtn.addEventListener('click', () => { muted = !muted; soundBtn.textContent = muted ? '🔇' : '🔊'; soundBtn.setAttribute('aria-pressed', String(muted)); });


  /* ---------- the paper version: the same scene, painted once (a fixed picture with many foods, a cart at the bottom) ---------- */
  const pcv = document.querySelector('.fd-cart-print canvas');
  if (pcv) {
    const PRINT_LIST = ['bread', 'butter', 'jam', 'orange-juice', 'cereal', 'yogurt'];
    let seed = 20261207;
    const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    const rest = IDS.filter(x => !PRINT_LIST.includes(x));
    for (let i = rest.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [rest[i], rest[j]] = [rest[j], rest[i]]; }
    // every food of the list twice, plus 20 others, then shuffled
    const ids = PRINT_LIST.concat(PRINT_LIST, rest.slice(0, 20));
    for (let i = ids.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [ids[i], ids[j]] = [ids[j], ids[i]]; }
    const pts = [];
    ids.forEach(id => {
      for (let tries = 0; tries < 400; tries++) {
        const x = 50 + rnd() * (W - 100), y = 40 + rnd() * 340;
        if (x < 235 && y < 250) continue;                       // the list sits in this corner
        if (pts.every(p => Math.hypot(p.x - x, p.y - y) > 84)) { pts.push({ id, x, y, r: (rnd() - .5) * .7 }); return; }
      }
    });
    const paintPrint = () => {
      const keep = { ctx, st };
      try {
        ctx = pcv.getContext('2d'); ctx.setTransform(pcv.width / W, 0, 0, pcv.height / H, 0, 0);
        st = { cart: { x: W * .5, w: 124, tilt: 0, flash: 0 } };
        drawBg();
        pts.forEach(p => drawItem({ kind: 'food', id: p.id, x: p.x, y: p.y, s: 64, rot: p.r, dx: 0 }));
        drawCart(st.cart);
      } finally { ctx = keep.ctx; st = keep.st; }
    };
    PRINT_LIST.concat(rest.slice(0, 20)).forEach(id => picOf(id).subs.push(paintPrint)); // paint again when a picture arrives
    paintPrint();
  }

  /* ---------- first screen: the receipt of the page, a picture of the empty store behind it ---------- */
  screenStart();
  draw();
  if (active()) run();
})();
