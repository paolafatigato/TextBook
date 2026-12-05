// Experiences ([xp-intro … xp-project]): the small tools of the chapter.
// 1. 🔊 the travelers at the gate read aloud ([xp-gate]); "Show the script" turns the text on and off.
// 2. "Your rule": the pupil writes first, then taps "Compare with the book".
// 3. Word tiles: tap the words in the right order to build a sentence ([xp-build], [xp-never]).
// 4. Flip cards (verb ⇄ past participle).
// 5. The "for / since" slider ([xp-time:R]).
// 6. The passport strip: a stamp lights up for each "Yes, I have" ([xp-intro:R]).
// Nothing here is a game against the computer and nothing is sent anywhere: only what script.js saves (the inputs, the choices, the drawings).

(() => {
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const speak = text => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US'; u.rate = .9;
    synth.speak(u);
  };

  /* ================= 1 · read aloud ================= */
  $$('.xp-ppl .play[data-say]').forEach(b => b.addEventListener('click', () => speak(b.dataset.say)));
  $$('[data-xp-script]').forEach(b => b.addEventListener('click', () => {
    const box = document.getElementById(b.dataset.xpScript);
    if (!box) return;
    box.classList.toggle('hide');
    b.textContent = box.classList.contains('hide') ? '👁 Show the script' : '🙈 Hide the script';
  }));
  $$('[data-xp-say]').forEach(b => b.addEventListener('click', () => speak(b.dataset.xpSay)));

  /* ================= 2 · your rule ================= */
  $$('.xp-rule').forEach(box => {
    const go = box.querySelector('.go');
    go?.addEventListener('click', () => {
      box.classList.toggle('open');
      go.textContent = box.classList.contains('open') ? 'Hide the book’s rule' : 'Compare with the book';
    });
  });

  /* ================= 3 · word tiles ================= */
  const norm = s => s.toLowerCase().replace(/[’']/g, '’').replace(/\s+/g, ' ').trim();
  $$('.xp-tiles').forEach(box => {
    const line = box.querySelector('.line');
    const bank = box.querySelector('.bank');
    const res = box.querySelector('.res');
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
      line.append(t);
      b.disabled = true;
      check();
    });
    line.addEventListener('click', e => {
      const t = e.target.closest('button');
      if (!t) return;
      t._src.disabled = false;
      t.remove();
      check();
    });
    box.querySelector('.undo')?.addEventListener('click', () => {
      $$('button', line).forEach(t => { t._src.disabled = false; t.remove(); });
      check();
    });
    if (!res) box.insertAdjacentHTML('beforeend', '<p class="res"></p>');
  });

  /* ================= 4 · flip cards ================= */
  $$('.xp-flip').forEach(c => c.addEventListener('click', () => c.classList.toggle('on')));

  /* ================= 5 · for / since ================= */
  $$('.xp-since').forEach(box => {
    const slider = box.querySelector('input[type=range]');
    const now = new Date().getFullYear();
    slider.max = now;
    if (+slider.value > now) slider.value = now - 8;
    const sentence = box.dataset.s || 'I have lived here';
    const svg = box.querySelector('svg');
    const out = {
      y: box.querySelector('.y'),
      since: box.querySelector('.o-since'),
      forr: box.querySelector('.o-for'),
    };
    const draw = () => {
      const y = +slider.value, n = now - y;
      const min = +slider.min, max = now;
      const x = 14 + (y - min) / (max - min) * 150;
      out.y.textContent = y;
      out.since.innerHTML = `${sentence} <em>since ${y}</em>.`;
      out.forr.innerHTML = `${sentence} <em>for ${n} year${n === 1 ? '' : 's'}</em>.`;
      svg.innerHTML = `
        <line x1="8" y1="26" x2="192" y2="26" stroke="var(--pal-blue)" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M192 26 l-5 -3 v6z" fill="var(--pal-blue)"/>
        <circle cx="${x}" cy="26" r="3.4" fill="var(--pal-blue)"/>
        <text x="${x}" y="38" text-anchor="middle" font-size="7.5" font-weight="800" font-family="Nunito,sans-serif" fill="var(--pal-blue)">${y}</text>
        <circle cx="170" cy="26" r="4.4" fill="var(--pal-lemon)" stroke="var(--pal-blue)" stroke-width="1.4"/>
        <text x="170" y="38" text-anchor="middle" font-size="7.5" font-weight="800" font-family="Nunito,sans-serif" fill="var(--pal-blue)">NOW</text>
        <path d="M${x} 21 Q ${(x + 170) / 2} 2 170 21" fill="none" stroke="var(--pal-salmon)" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="1 4"/>
        <text x="${(x + 170) / 2}" y="8" text-anchor="middle" font-size="8" font-weight="800" font-family="Nunito,sans-serif" fill="var(--pal-blue)">${n} year${n === 1 ? '' : 's'}</text>`;
    };
    slider.addEventListener('input', draw);
    draw();
  });

  /* ================= 7 · Bet on it! (3 cards, new cards, score up to 10, 2 skips) ================= */
  $$('.xp-bet').forEach(box => {
    const cards = box.querySelector('.cards');
    const pool = (window.XP_CARDS || []);
    const emoji = Object.fromEntries((window.XP_CARD_TOPICS || []).map(t => [t[0], t[1]]));
    let seen = new Set();
    const draw = () => {
      if (!pool.length) return;
      let left = pool.filter(c => !seen.has(c));
      if (left.length < (+box.dataset.n || 3)) { seen = new Set(); left = pool.slice(); }
      const N = +box.dataset.n || 3, pick = [], topics = new Set();
      while (pick.length < N && left.length) {
        let i = Math.floor(Math.random() * left.length);
        const c = left[i];
        if (N <= 9 && topics.has(c.topic) && left.some(x => !topics.has(x.topic))) continue; // different topics when possible
        topics.add(c.topic); pick.push(c); seen.add(c); left.splice(i, 1);
      }
      cards.innerHTML = pick.map(c => `<div><span class="em" aria-hidden="true">${emoji[c.topic] || '⭐'}</span><b>…${c.pp} ${c.rest}</b></div>`).join('');
    };
    cards.addEventListener('click', e => { const c = e.target.closest('.cards > div'); if (c) c.classList.toggle('used'); }); // tap a card to cross it out
    box.querySelector('.new').addEventListener('click', draw);
    draw();
    const players = $$('.pl', box), win = box.querySelector('p.win');
    const refresh = () => {
      const top = players.filter(p => +p.querySelector('.sc b').textContent >= 10);
      players.forEach(p => p.classList.toggle('win', top.includes(p)));
      win.hidden = !top.length;
    };
    players.forEach(p => {
      const num = p.querySelector('.sc b');
      p.querySelector('.p').addEventListener('click', () => { num.textContent = Math.min(10, +num.textContent + 1); refresh(); });
      p.querySelector('.m').addEventListener('click', () => { num.textContent = Math.max(0, +num.textContent - 1); refresh(); });
      $$('.sk i', p).forEach(i => i.addEventListener('click', () => i.classList.toggle('on')));
    });
  });

  /* ================= 8 · the plane on its route ([xp-gate]) =================
     When the spread opens, the plane flies along the route and the dashed line appears behind it (a mask drawn by the plane). */
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  $$('.spread').filter(sp => sp.querySelector('.xp-rt-mask')).forEach(sp => {
    const masks = $$('.xp-rt-mask', sp), planes = $$('.xp-rt-plane', sp);
    const fly = () => {
      cancelAnimationFrame(sp._xpRaf);
      const path = masks[0], len = path.getTotalLength();
      if (!len || still) { masks.forEach(m => m.setAttribute('stroke-dashoffset', 0)); return; }
      const t0 = performance.now(), dur = 16000;
      let ang = 0;
      masks.forEach(m => m.setAttribute('stroke-dashoffset', 1));
      const step = now => {
        const k = Math.min(1, (now - t0) / dur), e = .5 - Math.cos(Math.PI * k) / 2;
        const p = path.getPointAtLength(e * len), q = path.getPointAtLength(Math.min(len, e * len + 1));
        if (q.x !== p.x || q.y !== p.y) ang = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI;
        planes.forEach(g => { g.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${ang})`); g.setAttribute('opacity', k < 1 ? 1 : 0); });
        masks.forEach(m => m.setAttribute('stroke-dashoffset', Math.max(0, 1 - e + .015)));
        if (k < 1) sp._xpRaf = requestAnimationFrame(step); else masks.forEach(m => m.setAttribute('stroke-dashoffset', 0));
      };
      sp._xpRaf = requestAnimationFrame(step);
    };
    let was = false;
    new MutationObserver(() => {
      const now = sp.classList.contains('current');
      if (now && !was) fly();
      was = now;
    }).observe(sp, { attributes: true, attributeFilter: ['class'] });
    if (sp.classList.contains('current')) { was = true; fly(); }
  });

  /* ================= 6 · the passport strip ================= */
  $$('.xp-poll').forEach(poll => {
    const strip = document.getElementById(poll.dataset.strip);
    const count = document.getElementById(poll.dataset.count);
    if (!strip) return;
    const stamps = $$('span', strip);
    const paint = () => {
      let n = 0;
      $$('.opt', poll).forEach((o, i) => {
        const yes = !!o.querySelector('button.on[data-y]');
        if (yes) n++;
        stamps[i]?.classList.toggle('on', yes);
      });
      if (count) count.textContent = n;
    };
    // script.js flips the class on click and saves: count after it
    poll.addEventListener('click', () => setTimeout(paint));
    setTimeout(paint, 400);
  });
})();
