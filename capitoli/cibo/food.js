// CLIL Food ([fd-intro … fd-debate]): the small tools of the chapter. Nothing here is a game against the computer and nothing is sent anywhere:
// only what script.js saves (the inputs, the toggles, the choices).
// 1. The carousel of plates ([fd-plates]): arrows, dots, a click on the side plates, a swipe, the arrow keys. Each dish changes the color of both pages.
// 2. The speed-dating timer ([fd-dating]).
// 3. The plate that fills while you tick the nutrients of your meal ([fd-dating:R]).
// 4. The budget that goes down while you write the prices ([fd-shop]).
// 5. Flip cards (the seven nutrients, [fd-groups]) and the 🔊 buttons.
// Motion is for the screen only: it stops when the person asked for less motion (CSS) and on paper.

(() => {
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const speak = text => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US'; u.rate = .9;
    synth.speak(u);
  };

  /* ================= 1 · the carousel of plates ================= */
  // The spread (.spread.fd-car) holds data-dishes (JSON): name, sub, emoji, stage color, text color, say.
  // Left page: .plate buttons, .arrow, .dots, .name. Right page: one .fd-car-dish (and one .fd-car-set of toggles) per dish.
  $$('.spread.fd-car').forEach(spread => {
    const dishes = JSON.parse(spread.dataset.dishes);
    const n = dishes.length;
    const plates = $$('.plate', spread);
    const dots = $$('.dots button', spread);
    const names = spread.querySelector('.name');
    const cards = $$('.fd-car-dish', spread);
    const sets = $$('.fd-car-set', spread);
    const live = spread.querySelector('.fd-car-live');
    let cur = 0;

    // the plate on the right edge goes on under the boxes of the right page: a mirror copy of every plate, shifted one page to the left
    const rightPage = spread.querySelector('.page-right');
    const ghostBox = document.createElement('div');
    ghostBox.className = 'fd-ghosts';
    ghostBox.setAttribute('aria-hidden', 'true');
    const ghosts = plates.map(p => { const g = p.cloneNode(true); g.removeAttribute('aria-label'); g.tabIndex = -1; g.disabled = true; ghostBox.append(g); return g; });
    if (rightPage) rightPage.insertBefore(ghostBox, rightPage.querySelector('.fd-flow') || null);

    plates.forEach((p, k) => {
      const img = p.querySelector('img');
      if (!img) return;
      const ok = () => { p.classList.add('has'); ghosts[k].classList.add('has'); };
      if (img.complete && img.naturalWidth) ok(); else img.addEventListener('load', ok);
    });

    function show(i, announce = true) {
      cur = (i + n) % n;
      const d = dishes[cur];
      spread.style.setProperty('--fd-stage', d.stage);
      spread.style.setProperty('--fd-on', d.on);
      // the ribbons of the cover change color with the plate (default: translucent white)
      spread.style.setProperty('--fd-line', d.line || 'rgba(255,255,255,.7)');
      spread.style.setProperty('--fd-line2', d.line2 || 'rgba(255,255,255,.4)');
      plates.forEach((p, k) => {
        const dist = (k - cur + n) % n;
        p.dataset.pos = dist === 0 ? '0' : dist === 1 ? '1' : dist === n - 1 ? '-1' : dist <= (n - 1) / 2 ? 'outr' : 'outl'; // outr waits on the right, outl has left to the left
        ghosts[k].dataset.pos = p.dataset.pos;
        p.tabIndex = dist === 0 ? 0 : -1;
        p.setAttribute('aria-hidden', dist === 0 ? 'false' : 'true');
      });
      // the ingredients of this plate arrive again (turn the set off, let the browser see it, turn it on)
      $$('.fd-dfx', spread).forEach(set => { const on = +set.dataset.dish === cur; if (!on) set.classList.remove('on'); else if (!set.classList.contains('on')) { void set.offsetWidth; set.classList.add('on'); } else { set.classList.remove('on'); void set.offsetWidth; set.classList.add('on'); } });
      dots.forEach((b, k) => b.setAttribute('aria-current', k === cur ? 'true' : 'false'));
      names.innerHTML = `${d.name}<em>${d.sub}</em>`;
      cards.forEach((c, k) => { c.hidden = k !== cur; });
      sets.forEach((s, k) => { s.hidden = k !== cur; });
      if (live && announce) live.textContent = `${d.name}, ${cur + 1} of ${n}`;
    }
    show(0, false);

    spread.querySelector('.arrow.prev')?.addEventListener('click', () => show(cur - 1));
    spread.querySelector('.arrow.next')?.addEventListener('click', () => show(cur + 1));
    dots.forEach((b, k) => b.addEventListener('click', () => show(k)));
    plates.forEach((p, k) => p.addEventListener('click', () => { if (+p.dataset.pos === 1) show(cur + 1); else if (+p.dataset.pos === -1) show(cur - 1); }));

    // arrow keys: only while the focus is on the carousel (script.js turns the pages with the same keys)
    spread.querySelectorAll('.stage button').forEach(b => b.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') { e.stopPropagation(); show(cur - 1); }
      if (e.key === 'ArrowRight') { e.stopPropagation(); show(cur + 1); }
    }));

    // swipe on the stage
    const stage = spread.querySelector('.stage');
    let x0 = null;
    stage.addEventListener('pointerdown', e => { x0 = e.clientX; });
    stage.addEventListener('pointerup', e => {
      if (x0 === null) return;
      const dx = e.clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) { show(dx < 0 ? cur + 1 : cur - 1); e.preventDefault(); }
    });
    stage.addEventListener('pointercancel', () => { x0 = null; });

    // read the dish aloud
    spread.querySelectorAll('.fd-car-card .say').forEach(b => b.addEventListener('click', () => speak(dishes[cur].say)));

    $$('.fd-car-set .toggle', spread).forEach(t => t.addEventListener('click', () => t.classList.remove('ok', 'no', 'miss')));
  });

  /* ================= arrivals: pictures that fly in when a spread opens ================= */
  // food.js puts .fd-fx-go on a spread while it is the open one (the book marks it .current); the loops play only then.
  $$('.spread').filter(sp => sp.querySelector('.fd-fx, .fd-bigword')).forEach(sp => {
    const sync = () => {
      const open = sp.classList.contains('current');
      if (sp.classList.contains('fd-fx-go') !== open) sp.classList.toggle('fd-fx-go', open);
      $$('video', sp).forEach(v => { if (open) { const p = v.play(); if (p && p.catch) p.catch(() => {}); } else v.pause(); });
    };
    new MutationObserver(sync).observe(sp, { attributes: true, attributeFilter: ['class'] });
    sync();
  });

  /* ================= 2 · the speed-dating timer ================= */
  $$('.fd-timer').forEach(box => {
    const total = +box.dataset.sec || 120;
    const out = box.querySelector('.t');
    const go = box.querySelector('[data-go]');
    const rs = box.querySelector('[data-reset]');
    let left = total, id = 0;
    const paint = () => { out.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; };
    const beep = () => {
      try {
        const ac = new (window.AudioContext || window.webkitAudioContext)();
        const o = ac.createOscillator(), g = ac.createGain();
        o.frequency.value = 660; g.gain.value = .12; o.connect(g); g.connect(ac.destination);
        o.start(); o.stop(ac.currentTime + .35);
      } catch { /* no sound: fine */ }
    };
    const stop = () => { clearInterval(id); id = 0; go.textContent = 'Start'; };
    go.addEventListener('click', () => {
      if (id) { stop(); return; }
      if (left <= 0) left = total;
      out.classList.remove('end');
      go.textContent = 'Pause';
      id = setInterval(() => {
        left--; paint();
        if (left <= 0) { stop(); out.classList.add('end'); out.textContent = 'Switch!'; beep(); }
      }, 1000);
    });
    rs.addEventListener('click', () => { stop(); left = total; out.classList.remove('end'); paint(); });
    paint();
  });

  /* ================= 3 · the plate that fills ================= */
  $$('.fd-pb').forEach(box => {
    const toggles = $$('.toggle', box);
    const wedges = $$('.wedge', box);
    const count = box.querySelector('.count b');
    const sync = () => {
      let k = 0;
      toggles.forEach((t, i) => {
        const on = t.classList.contains('on');
        wedges[i]?.classList.toggle('on', on);
        if (on) k++;
      });
      if (count) count.textContent = k;
      box.classList.toggle('full', k === toggles.length);
    };
    // script.js flips the class on click and saves it: look after it
    box.addEventListener('click', () => setTimeout(sync));
    setTimeout(sync, 300);
  });

  /* ================= 4 · the budget ================= */
  $$('.fd-budget').forEach(box => {
    const budget = +box.dataset.budget || 50;
    const table = document.getElementById(box.dataset.list);
    const spentEl = box.querySelector('.spent');
    const leftEl = box.querySelector('.left');
    const msg = box.querySelector('.msg');
    const num = v => { const x = parseFloat(String(v).replace(',', '.').replace(/[^0-9.]/g, '')); return Number.isFinite(x) ? x : 0; };
    const update = () => {
      const spent = $$('input.price', table).reduce((s, i) => s + num(i.value), 0);
      const left = budget - spent;
      spentEl.textContent = spent.toFixed(2);
      leftEl.textContent = left.toFixed(2);
      box.style.setProperty('--left', Math.max(0, Math.min(100, left / budget * 100)) + '%');
      box.classList.toggle('over', left < 0);
      msg.textContent = left < 0 ? 'Over budget! Put something back on the shelf.' : spent === 0 ? 'Write the price of each item. The bar goes down.' : left < budget * .1 ? 'Almost nothing left. Is the list balanced?' : 'You still have money to spend.';
    };
    table.addEventListener('input', update);
    setTimeout(update, 300);
  });

  /* ================= 5 · flip cards and 🔊 ================= */
  $$('.fd-flip').forEach(c => c.addEventListener('click', () => c.classList.toggle('on')));
  $$('[data-say-text]').forEach(b => b.addEventListener('click', () => speak(b.dataset.sayText)));
})();
