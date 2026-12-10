/* Present Simple chapter: small digital effects (screen only, prefix psfx-).
   - ps-affirmative: a clock with hands (device time, drag it), a frequency knob on the arrow (always … never)
   - ps-negative: Do not / Don't switch on the table, a click on does / doesn't shows where the -s lives
   - ps-extra-spelling: tap a rule line and the verb types itself, an "s" counter that grows with every right exercise
   - ps-extra-reading: planner that fills (hour pills + a meter + a stamp), the sky of the title band follows the hour you point at
   - ps-conversation-game: the board lights up square by square, click the drawings for a question
   - ps-practice: "I can!" stamps and a readiness bar on the self-assessment grid
   Nothing is saved. Everything is hidden in print (CSS) and calm with "reduce motion". */
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const sp = id => document.querySelector(`.spread[data-id="${id}"]`);
  const current = el => el && el.classList.contains('current');
  const el = (tag, cls, html, style) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    if (style) e.style.cssText = style;
    return e;
  };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  /* a client rectangle → cqw numbers inside a page */
  const inPage = (page, r) => {
    const p = page.getBoundingClientRect(), k = 100 / p.width;
    return { x: (r.left - p.left) * k, y: (r.top - p.top) * k, w: r.width * k, h: r.height * k };
  };
  const pageY = (page, clientY) => { const p = page.getBoundingClientRect(); return (clientY - p.top) / p.width * 100; };
  const timers = new WeakMap();
  const bubble = (page, text, x, y, w, cls, ms = 2600) => {
    $$('.psfx-bubble', page).forEach(b => b.remove());
    const b = el('p', 'psfx-bubble' + (cls ? ' ' + cls : ''), null, `left:${x}cqw;top:${y}cqw;width:${w}cqw;margin:0`);
    b.textContent = text;
    b.setAttribute('role', 'status');
    page.appendChild(b);
    clearTimeout(timers.get(page));
    timers.set(page, setTimeout(() => b.remove(), ms));
    return b;
  };
  const floatUp = (page, text, x, y, color) => {
    const f = el('span', 'psfx-float', text, `left:${x}cqw;top:${y}cqw;color:${color || 'var(--psx-coral)'}`);
    page.appendChild(f);
    setTimeout(() => f.remove(), 1200);
  };
  const play = (node, cls) => { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); };
  /* run fn each time the spread becomes the visible one */
  const onShow = (spread, fn) => {
    let was = current(spread);
    if (was) fn();
    new MutationObserver(() => { const now = current(spread); if (now && !was) fn(); was = now; })
      .observe(spread, { attributes: true, attributeFilter: ['class'] });
  };

  /* ---------------- ps-affirmative ---------------- */
  function affirmative() {
    const s = sp('ps-affirmative'); if (!s) return;
    const [L, R] = $$('.page', s);

    /* clock */
    const NS = 'http://www.w3.org/2000/svg';
    const clock = el('div', 'psfx psfx-clock', null, 'left:59cqw;top:78.6cqw');
    clock.tabIndex = 0; clock.setAttribute('role', 'button');
    clock.setAttribute('aria-label', 'Clock showing your time. Drag the hands to change it, press Enter for a sentence.');
    let ticks = '';
    for (let i = 0; i < 12; i++) {
      const a = i * 30 * Math.PI / 180, r1 = i % 3 ? 39 : 35, r2 = 43;
      ticks += `<line x1="${50 + r1 * Math.sin(a)}" y1="${50 - r1 * Math.cos(a)}" x2="${50 + r2 * Math.sin(a)}" y2="${50 - r2 * Math.cos(a)}" stroke="#c97df6" stroke-width="${i % 3 ? 2 : 3.4}" stroke-linecap="round"/>`;
    }
    clock.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true">${ticks}
      <line class="hh" x1="50" y1="50" x2="50" y2="29" stroke="#8e2de2" stroke-width="5.2" stroke-linecap="round"/>
      <line class="mh" x1="50" y1="50" x2="50" y2="16" stroke="#fa6e5f" stroke-width="3.4" stroke-linecap="round"/>
      <circle cx="50" cy="50" r="3.6" fill="#3a2a4d"/></svg>`;
    L.appendChild(clock);
    const hh = $('.hh', clock), mh = $('.mh', clock);
    let H, M, touched = false;
    const draw = () => {
      hh.setAttribute('transform', `rotate(${(H % 12) * 30 + M * .5} 50 50)`);
      mh.setAttribute('transform', `rotate(${M * 6} 50 50)`);
    };
    const now = () => { const d = new Date(); H = d.getHours(); M = d.getMinutes(); draw(); };
    now();
    setInterval(() => { if (!touched && current(s) && !document.hidden) now(); }, 20000);
    const say = () => {
      const h12 = (H % 12) || 12, t = `${h12}:${String(M).padStart(2, '0')}`;
      const verb = H >= 5 && H < 10 ? 'wakes up' : H < 15 && H >= 11 ? 'has lunch' : H >= 15 && H < 19 ? 'does homework' : H >= 19 && H < 22 ? 'has dinner' : H >= 10 && H < 11 ? 'goes to school' : 'sleeps';
      bubble(L, `Leo ${verb} at ${t}.`, 70, 80.6, 24, 'lime');
    };
    let moved = false, lastM;
    const angleM = e => {
      const r = clock.getBoundingClientRect();
      const a = Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2)));
      return (Math.round(((a * 180 / Math.PI + 360) % 360) / 6)) % 60;
    };
    clock.addEventListener('pointerdown', e => {
      clock.setPointerCapture(e.pointerId); moved = false; lastM = angleM(e);
    });
    clock.addEventListener('pointermove', e => {
      if (!clock.hasPointerCapture(e.pointerId)) return;
      const m = angleM(e); if (m === lastM) return;
      if (lastM > 45 && m < 15) H = (H + 1) % 24; else if (lastM < 15 && m > 45) H = (H + 23) % 24;
      M = m; lastM = m; moved = true; touched = true; draw();
    });
    clock.addEventListener("pointerup", say);
    clock.addEventListener('keydown', e => {
      if (e.key === 'Enter') say();
      else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const d = e.key === 'ArrowRight' ? 5 : -5; M += d; touched = true;
        if (M >= 60) { M -= 60; H = (H + 1) % 24; } else if (M < 0) { M += 60; H = (H + 23) % 24; }
        draw(); e.preventDefault();
      }
    });

    /* frequency knob on the arrow */
    const TOP = 69, BOT = 94.5, X = 42.9;
    const knob = el('div', 'psfx psfx-knob', '', `left:${X}cqw;top:${(TOP + BOT) / 2}cqw`);
    knob.tabIndex = 0; knob.setAttribute('role', 'slider');
    knob.setAttribute('aria-label', 'How often: from always to never');
    knob.setAttribute('aria-valuemin', 0); knob.setAttribute('aria-valuemax', 100);
    R.appendChild(knob);
    const word = p => p >= 95 ? 'always' : p >= 75 ? 'usually' : p >= 55 ? 'often' : p >= 35 ? 'sometimes' : p >= 15 ? 'rarely' : p > 2 ? 'hardly ever' : 'never';
    let y = (TOP + BOT) / 2;
    const setY = (ny, show = true) => {
      y = clamp(ny, TOP, BOT); knob.style.top = y + 'cqw';
      const pct = Math.round((1 - (y - TOP) / (BOT - TOP)) * 100);
      knob.textContent = pct + '%'; knob.setAttribute('aria-valuenow', pct);
      knob.setAttribute('aria-valuetext', word(pct));
      if (show) bubble(R, `I ${word(pct)} eat breakfast.`, 52.4, clamp(y - 3, 62, 92), 30, 'lilac', 2400);
    };
    setY(y, false);
    knob.addEventListener('pointerdown', e => knob.setPointerCapture(e.pointerId));
    knob.addEventListener('pointermove', e => { if (knob.hasPointerCapture(e.pointerId)) setY(pageY(R, e.clientY)); });
    knob.addEventListener('keydown', e => {
      const d = { ArrowUp: -2.5, ArrowDown: 2.5, Home: -99, End: 99 }[e.key];
      if (d) { setY(y + d); e.preventDefault(); }
    });
  }

  /* ---------------- ps-negative ---------------- */
  function negative() {
    const s = sp('ps-negative'); if (!s) return;
    const [L, R] = $$('.page', s);
    const card = $('.ps-card', L);
    const sw = el('div', 'psfx psfx-switch', '<button type="button" aria-pressed="false">Do not</button><button type="button" aria-pressed="false">Don’t</button>', 'left:39.6cqw;top:13.4cqw');
    L.appendChild(sw);
    const [bFull, bShort] = $$('button', sw);
    const set = (btn, cls) => {
      const on = btn.getAttribute('aria-pressed') !== 'true';
      bFull.setAttribute('aria-pressed', 'false'); bShort.setAttribute('aria-pressed', 'false');
      card.classList.remove('psfx-full', 'psfx-short');
      if (on) { btn.setAttribute('aria-pressed', 'true'); card.classList.add(cls); }
    };
    bFull.addEventListener('click', () => set(bFull, 'psfx-full'));
    bShort.addEventListener('click', () => set(bShort, 'psfx-short'));

    s.addEventListener('click', e => {
      const b = e.target.closest('.ps-card td b'); if (!b || !/^does/i.test(b.textContent)) return;
      const page = b.closest('.page'), r = inPage(page, b.getBoundingClientRect());
      play(b, 'psfx-hop');
      floatUp(page, '✗ +s', r.x + r.w + 1, r.y - 1);
      bubble(page, page === L ? 'The -s lives in doesn’t: the verb has none.' : 'The -s lives in does: the verb has none.',
        page === L ? 11.9 : 15.3, 8.4, 40, 'coral');
    });
  }

  /* ---------------- ps-extra-spelling ---------------- */
  function spelling() {
    const s = sp('ps-extra-spelling'); if (!s) return;
    const [L] = $$('.page', s);
    s.addEventListener('click', e => {
      const li = e.target.closest('.psx-rule li'); if (!li || reduce.matches) return;
      const b = $('b', li); if (!b || b.dataset.busy) return;
      const full = b.textContent; b.dataset.busy = '1'; b.textContent = '';
      let i = 0;
      const t = setInterval(() => {
        b.textContent = full.slice(0, ++i);
        if (i >= full.length) { clearInterval(t); delete b.dataset.busy; }
      }, 85);
    });
    const count = el('div', 'psfx psfx-count', 's × <b>0</b>', 'left:76.5cqw;top:9.2cqw');
    count.setAttribute('aria-label', 'Right answers so far');
    L.appendChild(count);
    const num = $('b', count);
    let n = 0;
    const recount = () => {
      const k = $$('li.ok', s).length;
      if (k > n) { floatUp(L, 's', 80, 5.4, 'var(--psx-purple)'); play(count, 'psfx-hop'); }
      n = k; num.textContent = k;
    };
    new MutationObserver(recount).observe(s, { subtree: true, attributes: true, attributeFilter: ['class'] });
  }

  /* ---------------- ps-extra-reading ---------------- */
  function reading() {
    const s = sp('ps-extra-reading'); if (!s) return;
    const [, R] = $$('.page', s);
    const lis = $$('.psx-time li', R);
    if (!lis.length) return;
    R.classList.add('psfx-planner');
    const meter = el('div', 'psfx psfx-bar lime', `<b>0/${lis.length}</b><span><i></i></span>`, 'left:62cqw;top:35.2cqw;width:30cqw');
    meter.setAttribute('aria-label', 'Planner progress');
    R.appendChild(meter);
    const label = $('b', meter), fill = $('i', meter);
    let stamped = false;
    const refresh = () => {
      let n = 0;
      lis.forEach(li => { const d = ($('input', li)?.value || '').trim().length >= 2; li.classList.toggle('psfx-done', d); if (d) n++; });
      label.textContent = `${n}/${lis.length}`; fill.style.width = (n / lis.length * 100) + '%';
      if (n === lis.length && !stamped) { stamped = true; bubble(R, 'Perfect day!', 62, 38, 20, 'lime', 3200); }
      if (n < lis.length) stamped = false;
    };
    s.addEventListener('input', refresh); s.addEventListener('change', refresh);
    onShow(s, () => setTimeout(refresh, 900));
    setInterval(() => { if (current(s) && !document.hidden) refresh(); }, 2000);
    /* the sky of the band follows the hour you point at */
    const phases = ['dawn', 'morning', 'midday', 'afternoon', 'golden', 'sunset', 'evening', 'night'];
    const list = $('.psx-time', R);
    const sky = i => { if (i < 0) delete R.dataset.phase; else R.dataset.phase = phases[Math.min(i, phases.length - 1)]; };
    lis.forEach((li, i) => {
      li.addEventListener('pointerenter', () => sky(i));
      li.addEventListener('focusin', () => sky(i));
    });
    list.addEventListener('pointerleave', () => sky(-1));
    list.addEventListener('focusout', () => sky(-1));
  }

  /* ---------------- ps-conversation-game ---------------- */
  function game() {
    const s = sp('ps-conversation-game'); if (!s) return;
    const [L, R] = $$('.page', s);
    onShow(s, () => {
      $$('svg', s).forEach(svg => {
        $$(':scope > rect, :scope > path', svg).forEach((n, i) => n.style.setProperty('--i', i));
        svg.classList.remove('psfx-walk'); void svg.getBoundingClientRect(); svg.classList.add('psfx-walk');
      });
    });
    const spots = [
      { page: L, x: 81.5, y: 94, w: 18, h: 40, label: 'the goat' },
      { page: R, x: 1.4, y: 86, w: 17, h: 46, label: 'the mouse' },
    ];
    const ask = () => {
      const pool = (typeof GAME_QUESTIONS !== 'undefined' ? GAME_QUESTIONS : [])
        .filter(q => typeof q === 'string' && /\?$/.test(q) && q.length < 62 && !/^(JOIN|VERB|SAY)/.test(q));
      const q = pool.length ? pool[Math.floor(Math.random() * pool.length)] : 'DO YOU LIKE BOARD GAMES?';
      return q.charAt(0) + q.slice(1).toLowerCase().replace(/\bi\b/g, 'I');
    };
    spots.forEach(p => {
      const b = el('button', 'psfx-hot', '', `left:${p.x}cqw;top:${p.y}cqw;width:${p.w}cqw;height:${p.h}cqw`);
      b.type = 'button'; b.setAttribute('aria-label', `Click ${p.label} for a question`);
      b.addEventListener('click', () => bubble(p.page, ask(), clamp(p.x - 8, 4, 100 - 28), p.y - 14, 26, p.page === L ? 'lilac' : 'coral', 4200));
      p.page.appendChild(b);
    });
  }

  /* ---------------- ps-practice ---------------- */
  function practice() {
    const s = sp('ps-practice'); if (!s) return;
    const page = $('.ot-page', s); if (!page) return;
    const dots = $$('.ot-dot', page);
    const bar = el('div', 'psfx psfx-ready', `<div class="psfx-bar"><b>I can: 0/${dots.length}</b><span><i></i></span></div>`, 'top:6.4cqw');
    page.appendChild(bar);
    const label = $('b', bar), fill = $('i', bar);
    let n = 0, said = false;
    const refresh = (stampDot) => {
      const k = dots.filter(d => d.classList.contains('on')).length;
      label.textContent = `I can: ${k}/${dots.length}`; fill.style.width = (k / dots.length * 100) + '%';
      if (stampDot && k > n && k < dots.length) {
        const r = inPage(page, stampDot.getBoundingClientRect());
        bubble(page, 'I can!', clamp(r.x - 17, 12, 70), r.y - .6, 13, 'lime', 1300).classList.add('psfx-drop');
      }
      if (k === dots.length && !said) { said = true; bubble(page, 'Ready for the oral test!', 40, 3.4, 30, 'lime', 3600); }
      if (k < dots.length) said = false;
      n = k;
    };
    page.addEventListener('click', e => {
      const d = e.target.closest('.ot-dot'); if (!d) return;
      setTimeout(() => refresh(d.classList.contains('on') ? d : null), 0);
    });
    onShow(s, () => setTimeout(() => refresh(null), 900));
  }

  const start = () => { [affirmative, negative, spelling, reading, game, practice].forEach(f => { try { f(); } catch (e) { console.warn('psfx', f.name, e); } }); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
