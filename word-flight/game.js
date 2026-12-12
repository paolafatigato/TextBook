// Word Flight: flap through columns that are words. Touch the words of the level's category (points), fly past the others.
(() => {
  const LEVELS = window.WF_LEVELS;
  const H = 600, CELL = 46, STEP = 49, GOAL = 10;
  const R = 15, GRAVITY = 1200, FLAP = -380, MAX_FALL = 620;
  const SPEEDS = { slow: 100, normal: 135, fast: 175 };
  const SPACING = 290, PAIR = 58, SHIFT = 24;
  const STREAK = 3, MISSES = 2, SPIKE = 16; // the triangles: after STREAK words; MISSES lost words stop them
  // columns: colors of the book, all with white letters
  const COLORS = ['#f06054', '#0b4e87', '#de3796', '#3e7d3c', '#8e3db5', '#7a5244'];
  const $ = id => document.getElementById(id);
  const canvas = $('sky'), ctx = canvas.getContext('2d');
  const store = {
    get(k) { try { return localStorage.getItem('word-flight-' + k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem('word-flight-' + k, v); } catch { /* fine */ } },
  };

  let level = 0, speed = SPEEDS[store.get('speed')] ? store.get('speed') : 'normal';
  let state = 'menu'; // menu | ready | playing | paused | dead
  let spikes, streak, missed, bird, columns, particles, score, found, scroll, sinceRight, decks, conquered, colorAt = 0, scale = 1, W = 800;

  // ---- Sound: three small synth effects ----
  let audio = null, muted = store.get('muted') === '1';
  function tone(freq, to, length, type = 'triangle', delay = 0, vol = 0.18) {
    if (muted || !audio) return;
    const t = audio.currentTime + delay, o = audio.createOscillator(), g = audio.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(to, t + length);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, t + length);
    o.connect(g).connect(audio.destination);
    o.start(t);
    o.stop(t + length);
  }
  function wakeAudio() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!audio && Ctx) audio = new Ctx();
    if (audio?.state === 'suspended') audio.resume().catch(() => {});
  }

  // ---- Words ----
  function shuffled(text) {
    const a = text.split(' ');
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  // Every word of a list comes out once, then once again, never more (the second round is under the first one).
  function newDecks() {
    const two = key => shuffled(LEVELS[level][key]).concat(shuffled(LEVELS[level][key]));
    return { yes: two('yes'), no: two('no') };
  }
  // `fits` asks for a word of a certain kind; a word that is on the screen does not come out.
  function draw_word(key, fits = () => true) {
    const i = decks[key].findLastIndex(w => fits(w) && !columns.some(c => c.word === w));
    return i < 0 ? null : decks[key].splice(i, 1)[0];
  }
  // a color different from the column before, so two neighbours never look like one block
  function nextColor() { colorAt = (colorAt + 1 + Math.floor(Math.random() * 2)) % COLORS.length; return COLORS[colorAt]; }
  const isHard = () => found >= GOAL;
  function spawn() {
    // about half of the groups start with a right word, and never more than two wrong ones in a row
    let right = sinceRight >= 2 || Math.random() < 0.45;
    let text = draw_word(right ? 'yes' : 'no');
    if (!text) { right = !right; text = draw_word(right ? 'yes' : 'no'); }
    if (!text) { decks = newDecks(); text = draw_word(right ? 'yes' : 'no'); } // a very, very long game
    sinceRight = right ? 0 : sinceRight + 1;
    const last = columns[columns.length - 1];
    const gap = isHard() ? Math.max(215, 250 - (found - GOAL) * 2) : SPACING;
    const first = {
      x: last ? last.x + gap : Math.max(W + CELL, bird.x + 320),
      word: text, right, taken: false,
      top: Math.random() < 0.5, off: 0, color: nextColor(),
    };
    columns.push(first);
    if (streak >= STREAK && last && Math.random() < 0.8) addSpike(first, gap);
    if (!isHard() || Math.random() > 0.6) return;
    // Hard game: a second column next to the first, another color, a bit lower (or higher): read each one on its own.
    // With one right and one wrong word, the right one is 2 letters longer at least, so it can be touched alone.
    const right2 = Math.random() < 0.5;
    const word = draw_word(right2 ? 'yes' : 'no', w => w !== first.word &&
      (right === right2 || (right ? first.word.length - w.length : w.length - first.word.length) >= 2));
    if (!word) return;
    const second = { x: first.x + PAIR, word, right: right2, taken: false, top: first.top, off: 0, color: nextColor() };
    const lower = right === right2 ? (Math.random() < 0.5 ? first : second) : (right ? first : second);
    lower.off = SHIFT;
    columns.push(second);
  }
  // a dangerous triangle in the space before a column, often at the height of the word, to make it harder to reach
  function addSpike(col, gap) {
    const long = col.word.length * STEP;
    const inWord = col.top ? 40 + Math.random() * (long - 40) : H - 40 - Math.random() * (long - 40);
    const y = Math.random() < 0.6 ? inWord : 70 + Math.random() * (H - 140);
    spikes.push({ x: col.x - gap * 0.45, y: Math.max(60, Math.min(H - 60, y)) });
  }
  function say(text, seconds = 2.5) { $('tip').textContent = text; tipTime = seconds; }
  const cellY = (col, i) => col.top ? col.off + CELL / 2 + i * STEP : H - col.off - CELL / 2 - (col.word.length - 1 - i) * STEP;

  // ---- Screens ----
  function showMenu() {
    state = 'menu';
    $('game').hidden = true;
    $('menu').hidden = false;
    $('levels').innerHTML = LEVELS.map((l, i) => {
      const best = +store.get('best-' + l.id) || 0;
      return `<button type="button" class="level" data-level="${i}"><i aria-hidden="true">${l.icon}</i>${l.name}<small>${best >= GOAL ? '⭐ ' : ''}${best ? 'best ' + best : ''}</small></button>`;
    }).join('');
    document.querySelectorAll('[data-speed]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.speed === speed)));
  }
  function start(i) {
    level = i;
    $('menu').hidden = true;
    $('game').hidden = false;
    $('panel').hidden = true;
    resize();
    bird = { x: Math.min(W * 0.25, 220), y: H / 2, vy: 0 };
    columns = []; particles = []; score = 0; found = 0; scroll = 0; sinceRight = 0;
    decks = newDecks();
    conquered = [];
    spikes = []; streak = 0; missed = 0;
    state = 'ready';
    $('ask').textContent = `${LEVELS[i].icon} ${LEVELS[i].ask}`;
    $('tip').textContent = 'Tap or press space to fly';
    tipTime = 0;
    hud();
  }
  function hud() {
    $('score').textContent = score;
    $('progress').textContent = isHard() ? `⭐ ${found} words` : `${found}/${GOAL}`;
    $('mute').textContent = muted ? '🔇' : '🔊';
  }
  function panel(title, text, button, words = []) {
    $('words').innerHTML = words.map(w => `<li>${w}</li>`).join('');
    $('panelTitle').textContent = title;
    $('panelText').textContent = text;
    $('main').textContent = button;
    $('tip').textContent = '';
    $('panel').hidden = false;
  }
  let endedAt = 0, tipTime = 0;
  function end(text) {
    state = 'dead';
    endedAt = performance.now();
    const id = LEVELS[level].id;
    if (found > (+store.get('best-' + id) || 0)) store.set('best-' + id, found);
    tone(180, 50, 0.45, 'square', 0, 0.14);
    burst(bird.x, bird.y, '#1f2a6b', 40);
    const list = found ? `You conquered ${found} ${found === 1 ? 'word' : 'words'} (${score} points):` : 'You did not conquer any words.';
    panel('Game over', `${text} ${list}`, 'Play again', conquered);
  }
  // ten right words: the game goes on, with more columns, until the ball falls
  function hardMode() {
    [0, 4, 7, 12].forEach((n, k) => tone(440 * 2 ** (n / 12), 440 * 2 ** (n / 12), 0.3, 'triangle', k * 0.11));
    say('Level complete! ⭐ Now it gets harder');
  }
  function pause() {
    if (state !== 'playing') return;
    state = 'paused';
    panel('Pause', LEVELS[level].ask + '.', 'Go on');
  }
  function flap() {
    wakeAudio();
    if (state === 'ready') { state = 'playing'; $('tip').textContent = ''; }
    if (state !== 'playing') return;
    bird.vy = FLAP;
    tone(900, 300, 0.07, 'triangle', 0, 0.08);
  }
  function mainButton() {
    if (state === 'paused') { state = 'playing'; $('panel').hidden = true; }
    else if (state === 'dead') start(level);
  }

  // ---- Update ----
  function burst(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, v = 50 + Math.random() * 220, life = 0.4 + Math.random() * 0.4;
      particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life, max: life, color, size: 3 + Math.random() * 5 });
    }
  }
  function touches(col) {
    for (let i = 0; i < col.word.length; i++) {
      const dx = Math.max(Math.abs(bird.x - col.x) - CELL / 2 + 3, 0);
      const dy = Math.max(Math.abs(bird.y - cellY(col, i)) - CELL / 2 + 3, 0);
      if (dx * dx + dy * dy < R * R) return true;
    }
    return false;
  }
  function collect(col) {
    col.taken = true;
    found++;
    conquered.push(col.word);
    if (++streak === STREAK) say('⚠️ Watch out for the triangles!');
    score += col.word.length; // longer words are worth more
    hud();
    for (let i = 0; i < col.word.length; i++) burst(col.x, cellY(col, i), col.color, 5);
    const f = 440 * 2 ** (Math.min(found, 14) / 12);
    tone(f, f, 0.12, 'sine', 0, 0.25);
    tone(f * 1.5, f * 1.5, 0.2, 'sine', 0.08, 0.2);
    if (found === GOAL) hardMode();
  }
  function update(dt) {
    for (const p of particles) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 400 * dt; }
    particles = particles.filter(p => p.life > 0);
    if (state === 'ready') { bird.y = H / 2 + Math.sin(performance.now() / 320) * 10; return; }
    if (state !== 'playing') return;
    if (tipTime > 0 && (tipTime -= dt) <= 0) $('tip').textContent = '';
    const v = SPEEDS[speed] * (1 + Math.min(0.25, Math.max(0, found - GOAL) * 0.01));
    bird.vy = Math.min(MAX_FALL, bird.vy + GRAVITY * dt);
    bird.y += bird.vy * dt;
    if (bird.y < R) { bird.y = R; bird.vy = 0; }
    scroll += v * dt;
    columns.forEach(c => { c.x -= v * dt; });
    columns = columns.filter(c => c.x > -CELL);
    spikes.forEach(p => { p.x -= v * dt; });
    spikes = spikes.filter(p => p.x > -CELL);
    while (!columns.length || columns[columns.length - 1].x < W + CELL) spawn();
    for (const col of columns) {
      if (col.taken || !touches(col)) continue;
      if (!col.right) return end(`“${col.word}” is not ${LEVELS[level].one}.`);
      collect(col);
    }
    if (spikes.some(p => Math.hypot(p.x - bird.x, p.y + 3 - bird.y) < R + SPIKE - 6)) return end('You hit a triangle.');
    // a right word that goes away untouched: after MISSES of them, no more triangles until a new streak
    for (const col of columns) {
      if (!col.right || col.taken || col.gone || col.x + CELL / 2 >= bird.x - R) continue;
      col.gone = true;
      if (++missed < MISSES) continue;
      if (streak >= STREAK) say('Take a breath: no triangles for a while');
      streak = 0;
      missed = 0;
      spikes = spikes.filter(p => p.x < W); // the ones not on the screen yet do not come
    }
    if (bird.y > H - R) end('You hit the ground.');
  }

  // ---- Draw ----
  function resize() {
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    scale = height / H;
    W = width / scale;
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    if (bird) bird.x = Math.min(W * 0.25, 220);
  }
  function box(x, y, size, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x - size / 2, y - size / 2, size, size, size * 0.3);
    else ctx.rect(x - size / 2, y - size / 2, size, size);
    ctx.fill();
  }
  function draw() {
    if (!bird) return;
    ctx.fillStyle = '#f8eddc';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(31, 42, 107, .14)';
    for (let x = -(scroll * 0.3 % 40); x < W; x += 40) for (let y = 20; y < H; y += 40) ctx.fillRect(x, y, 2, 2);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 29px "Fredoka", system-ui, sans-serif';
    for (const col of columns) {
      if (col.x > W + CELL) continue;
      for (let i = 0; i < col.word.length; i++) {
        const y = cellY(col, i);
        box(col.x, y, CELL, col.taken ? '#fffa80' : col.color);
        ctx.fillStyle = col.taken ? '#1f2a6b' : '#fff';
        ctx.fillText(col.word[i], col.x, y + 2);
      }
    }
    ctx.fillStyle = '#232323';
    for (const p of spikes) {
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - SPIKE);
      ctx.lineTo(p.x + SPIKE, p.y + SPIKE * 0.8);
      ctx.lineTo(p.x - SPIKE, p.y + SPIKE * 0.8);
      ctx.closePath();
      ctx.fill();
    }
    for (const p of particles) { ctx.globalAlpha = p.life / p.max; ctx.fillStyle = p.color; ctx.fillRect(p.x, p.y, p.size, p.size); }
    ctx.globalAlpha = 1;

    const y = Math.min(bird.y, H - R);
    ctx.save();
    ctx.translate(bird.x, y);
    ctx.rotate(state === 'ready' ? 0 : Math.max(-0.45, Math.min(1.1, bird.vy / 700)));
    box(0, 0, 34, '#1f2a6b');
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(7, -5, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  let before = performance.now();
  function frame(now) {
    const dt = Math.min(0.033, Math.max(0, (now - before) / 1000));
    before = now;
    if (state !== 'menu') { update(dt); draw(); }
    requestAnimationFrame(frame);
  }

  // ---- Input ----
  $('levels').addEventListener('click', e => { const b = e.target.closest('[data-level]'); if (b) { wakeAudio(); start(+b.dataset.level); } });
  document.querySelectorAll('[data-speed]').forEach(b => b.addEventListener('click', () => { speed = b.dataset.speed; store.set('speed', speed); showMenu(); }));
  canvas.addEventListener('pointerdown', e => { e.preventDefault(); flap(); });
  $('back').addEventListener('click', showMenu);
  $('other').addEventListener('click', showMenu);
  $('main').addEventListener('click', mainButton);
  $('pause').addEventListener('click', e => { e.currentTarget.blur(); if (state === 'paused') mainButton(); else pause(); });
  $('mute').addEventListener('click', e => { e.currentTarget.blur(); muted = !muted; store.set('muted', muted ? '1' : '0'); hud(); });
  window.addEventListener('keydown', e => {
    if (state === 'menu' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'KeyP' || e.code === 'Escape') { e.preventDefault(); if (state === 'paused') mainButton(); else pause(); return; }
    if (e.code !== 'Space' && e.code !== 'ArrowUp' && e.code !== 'KeyW') return;
    if (e.target.closest?.('button')) return; // the button does its own job
    e.preventDefault();
    if (e.repeat) return;
    // a short wait, so that the flap that lost the game does not restart it at once
    if (state === 'dead') { if (performance.now() - endedAt > 700) mainButton(); }
    else flap();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  new ResizeObserver(resize).observe(canvas);
  showMenu();
  requestAnimationFrame(frame);
})();
