/* Animals chapter: digital-only effects (the CSS hides them in print). Nothing here is needed to do the exercises.
   - the cursor is a tiny mouse sticker (CSS)
   - the sticker tiles can be dragged anywhere on their spread, also from one page to the other;
     where they were left is kept on this device (they go back to the original place when printing)
   - click an emoji sticker: a little gag and a speech bubble (the three ’s sticker lights up the three cards in turn)
   - the photos of the body parts pop when tapped
   - the picture pairs of the animal verbs act them out when tapped
   - eyes follow the mouse over the teacher's Animal roulette
   - Animal roulette (teacher): a burst of the new animal
   Reduced motion: no glow, no moving eyes, no bursts, no gags (the bubbles still show). */
(() => {
  const SP = '.spread.an-ch';
  const spreads = [...document.querySelectorAll(SP)];
  if (!spreads.length) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const pagesOf = sp => [...sp.querySelectorAll(':scope > .page')];
  const play = (el, cls) => {
    if (reduce.matches) return;
    el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
    el.addEventListener('animationend', () => el.classList.remove(cls), { once: true });
  };

  /* ---------- stickers: drag, keep place ---------- */
  const KEY = 'an-stickers-v2';   // v2: new stickers on p. 46, old places forgotten
  let store = {};
  try { store = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { store = {}; }
  const stickers = [];
  spreads.forEach(sp => sp.querySelectorAll('.an-sticker').forEach((el, i) => {
    const face = document.createElement('span'); face.className = 'an-face';
    face.append(...el.childNodes); el.append(face);   // the face is the paper that peels (CSS)
    const main = face.querySelector('img');
    if (main && el.dataset.alt) { main.classList.add('an-main'); const alt = main.cloneNode(); alt.src = el.dataset.alt; alt.className = 'an-alt'; face.append(alt); }
    el.dataset.anId = `${sp.dataset.id}:${i}`;
    el.dataset.ox = el.style.getPropertyValue('--x'); el.dataset.oy = el.style.getPropertyValue('--y');
    el.dataset.op = pagesOf(sp).indexOf(el.closest('.page'));
    stickers.push(el);
  }));
  const place = (el, pageIdx, x, y) => {
    const page = pagesOf(el.closest('.spread'))[pageIdx];
    if (page && el.parentNode !== page) page.appendChild(el);
    el.style.setProperty('--x', (+x).toFixed(2)); el.style.setProperty('--y', (+y).toFixed(2));
  };
  const restore = () => stickers.forEach(el => { const p = store[el.dataset.anId]; if (p) place(el, p[0], p[1], p[2]); });
  const original = () => stickers.forEach(el => place(el, +el.dataset.op, el.dataset.ox, el.dataset.oy));
  restore();
  addEventListener('beforeprint', original);
  addEventListener('afterprint', restore);

  let g = null;
  /* the turtle is shy: when the mouse comes close she pulls into her shell (on a phone a tap does it);
     if you press before she has time to hide, you catch her like any sticker */
  const shy = [...document.querySelectorAll(SP + ' .an-sticker[data-alt]')];
  shy.forEach(el => {
    let t1 = 0, t2 = 0;
    const hide = () => { if (!el.classList.contains('drag')) { el.classList.add('hid'); play(el.firstChild, 'an-a-shrink'); } };
    const out = () => { clearTimeout(t1); clearTimeout(t2); t2 = setTimeout(() => { if (el.classList.contains('hid')) { el.classList.remove('hid'); play(el.firstChild, 'an-a-shrink'); } }, 450); };
    el.addEventListener('pointerenter', e => { if (e.pointerType === 'touch') return; clearTimeout(t2); t1 = setTimeout(hide, 380); });
    el.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') out(); });
    el.addEventListener('an-tap', () => { hide(); clearTimeout(t2); t2 = setTimeout(out, 1500); });
    el._shyOut = out; el._shyHide = () => { clearTimeout(t2); t1 = setTimeout(hide, 380); };
  });
  document.addEventListener('pointerdown', e => {
    const el = e.target.closest?.('.an-sticker');
    if (!el || e.button > 0 || !el.closest(SP)) return;
    if (el.classList.contains('hid')) {   // already in the shell: she does not let you take her
      e.preventDefault();
      bubble(el, 'Too slow! I’m in my shell.');
      return;
    }
    const r = el.getBoundingClientRect();
    g = { el, id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: e.clientX - r.left, oy: e.clientY - r.top, w: r.width, moved: false, lx: e.clientX };
    el.classList.add('peel');   // the corner lifts as soon as you touch it
    e.preventDefault();
  });
  document.addEventListener('pointermove', e => {
    if (!g || e.pointerId !== g.id) return;
    if (!g.moved) { if (Math.hypot(e.clientX - g.sx, e.clientY - g.sy) < 6) return; g.moved = true; g.el.classList.add('drag'); clearBubbles(); }
    const pages = pagesOf(g.el.closest('.spread'));
    const page = pages.find(p => e.clientX < p.getBoundingClientRect().right) || pages[pages.length - 1];
    const pr = page.getBoundingClientRect(), u = pr.width / 100, half = g.w / u / 2;
    const x = Math.min(100 - half - 1, Math.max(-half + 1, (e.clientX - g.ox - pr.left) / u));
    const y = Math.min(140 - half - 1, Math.max(-half + 1, (e.clientY - g.oy - pr.top) / u));
    place(g.el, pages.indexOf(page), x, y);
    g.el.style.rotate = Math.max(-14, Math.min(14, (e.clientX - g.lx) * 1.4)) + 'deg';   // it sways like a peeled sticker
    g.lx = e.clientX;
  });
  const drop = e => {
    if (!g || e.pointerId !== g.id) return;
    const { el, moved } = g; g = null;
    el.classList.remove('drag', 'peel'); el.style.rotate = '';
    if (el.dataset.alt && el.matches(':hover') && el._shyHide) el._shyHide();   // still under the mouse: she hides again
    if (!moved) { if (el.dataset.alt && e.pointerType === 'touch') el.dispatchEvent(new Event('an-tap')); else gag(el); return; }
    store[el.dataset.anId] = [pagesOf(el.closest('.spread')).indexOf(el.closest('.page')), parseFloat(el.style.getPropertyValue('--x')), parseFloat(el.style.getPropertyValue('--y'))];
    try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* private mode: they just go back next time */ }
    window.stickerPeel?.(el.querySelector('[data-peel]'), false);   // the lifted corner goes back down
    play(el, 'an-a-stick');   // pressed back down: squash, shadow shrinks, corner sticks
  };
  document.addEventListener('pointerup', drop);
  document.addEventListener('pointercancel', drop);

  /* ---------- gags and bubbles ---------- */
  const GAGS = {
    '🦒': ['stretch', 'Giraffes have a very long neck!'],
    '🐢': ['squish', 'A turtle has a hard shell. Slow and steady!'],
    '🦜': ['hop', 'Polly has got colorful feathers!'],
    '🐘': ['wiggle', 'An elephant has a trunk and big ears.'],
    '🐑': ['hop', 'Baa! Sheep have thick wool.'],
    '🐐': ['wiggle', 'The goat has got horns. The sheep has got curly wool.'],
    '?': ['spin', 'No peeking at the answers!'],
    '🔎': ['wiggle', 'Detectives ask: Does it have…? Can it…?'],
    '🐿️': ['run', 'I squirrel away nuts for later!'],
    '🤔': ['wiggle', 'Hmm… what can it mean?'],
  };
  const ROLES = [
    ['is', 'Tom’s very tall. ’s = is'],
    ['has', 'Tom’s got a snake. ’s = has'],
    ['gen', 'Tom’s snake is green. ’s = belongs to Tom'],
  ];
  let roleN = 0;
  const clearBubbles = () => document.querySelectorAll('.an-bubble').forEach(b => b.remove());
  let bubbleTimer = 0;
  const bubble = (el, text) => {
    clearBubbles(); clearTimeout(bubbleTimer);
    const page = el.closest('.page'), s = +el.style.getPropertyValue('--s') || 10;
    const x = parseFloat(el.style.getPropertyValue('--x')) || 0, y = parseFloat(el.style.getPropertyValue('--y')) || 0;
    const w = 34, bx = Math.min(100 - w - 3, Math.max(3, x + s / 2 - w / 2));
    // the bubble goes under the whole group of stickers of this page, so it never hides a neighbour
    const low = Math.max(y + s, ...[...page.querySelectorAll('.an-sticker')].filter(o => o !== el && Math.abs((parseFloat(o.style.getPropertyValue('--y')) || 0) - y) < 25 && Math.abs((parseFloat(o.style.getPropertyValue('--x')) || 0) - x) < 30)
      .map(o => (parseFloat(o.style.getPropertyValue('--y')) || 0) + (+o.style.getPropertyValue('--s') || 10)));
    const b = document.createElement('p');
    b.className = 'an-bubble abs'; b.setAttribute('role', 'status');
    b.style.cssText = `--x:${bx.toFixed(1)};--y:${(low + 2).toFixed(1)};--w:${w};--tail:${Math.min(w - 4, Math.max(2, x + s / 2 - bx - 1)).toFixed(1)}cqw`;
    b.textContent = text;
    page.appendChild(b);
    bubbleTimer = setTimeout(() => b.remove(), 3400);
  };
  function gag(el) {
    const sp = el.closest('.spread'), key = el.dataset.gag || el.textContent.trim();
    if (sp.dataset.id === 'own-three-s' && key === '’s') {
      const [k, text] = ROLES[roleN++ % ROLES.length];
      sp.querySelectorAll('.an-three > div').forEach(d => d.classList.toggle('an-lit', d.classList.contains(k)));
      play(el, 'an-a-spin'); bubble(el, text);
      return;
    }
    const [anim, text] = GAGS[key] || ['wiggle', ''];
    play(el, 'an-a-' + anim);
    if (text) bubble(el, text);
  }
  document.addEventListener('pointerdown', e => { if (!e.target.closest?.('.an-sticker, .an-bubble')) clearBubbles(); });

  /* ---------- tap a photo: it pops ---------- */
  document.addEventListener('click', e => {
    const fig = e.target.closest?.('.an-scatter figure');
    if (fig) play(fig, 'an-pop');
    // the picture pair of an animal verb acts it out
    const em = e.target.closest?.('.an-idiom .match-words em, .an-idiom .match-words button');
    if (em) {
      const btn = em.closest('button'), pic = btn.querySelector('em');
      const KINDS = { clam: 'squish', horse: 'hop', rat: 'run', ferret: 'wiggle', chicken: 'shake', squirrel: 'run' };
      if (pic) play(pic, 'an-a-' + (KINDS[btn.dataset.key] || 'wiggle'));
    }
  });

  /* ---------- lit-up background and eyes (computer only, no reduced motion) ---------- */
  const eyesOf = [];
  const addEyes = el => {
    el.className = (el.className + ' an-eyes').trim();
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<i><b></b></i><i><b></b></i>';
    eyesOf.push(el);
  };
  // eyes peeking over the roulette card (teacher spread)
  const wheel = document.querySelector('[data-id="scaf-animals-hotseat"] .hs-wheel');
  if (wheel) {
    const peek = document.createElement('div');
    peek.className = 'hs-peek';
    const e = document.createElement('span'); addEyes(e); peek.appendChild(e);
    wheel.parentNode.insertBefore(peek, wheel);
  }

  let px = 0, py = 0, queued = false, lastPage = null;
  const frame = () => {
    queued = false;
    eyesOf.forEach(ey => {
      if (!ey.offsetParent) return;
      ey.querySelectorAll('i').forEach(i => {
        const r = i.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const dx = px - cx, dy = py - cy, d = Math.hypot(dx, dy) || 1, k = Math.min(r.width * .22, d / 12);
        i.firstChild.style.setProperty('--ex', (dx / d * k).toFixed(1) + 'px');
        i.firstChild.style.setProperty('--ey', (dy / d * k).toFixed(1) + 'px');
      });
    });
  };
  document.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch' || reduce.matches || !fine.matches) return;
    px = e.clientX; py = e.clientY;
    if (!queued) { queued = true; requestAnimationFrame(frame); }
  });

  /* ---------- Animal roulette (teacher): a burst of the new animal ---------- */
  const next = document.querySelector('[data-id="scaf-animals-hotseat"] .hs-next');
  if (next) next.addEventListener('click', () => {
    const emoji = document.querySelector('[data-id="scaf-animals-hotseat"] .hs-emoji');
    play(emoji, 'an-pop');
    if (reduce.matches) return;
    const wheelBox = emoji.closest('.hs-wheel'), wr = wheelBox.getBoundingClientRect(), er = emoji.getBoundingClientRect();
    const u = emoji.closest(".page").getBoundingClientRect().width / 100; // cqw is relative to the page
    for (let i = 0; i < 9; i++) {
      const b = document.createElement('span');
      b.className = 'an-burst'; b.setAttribute('aria-hidden', 'true');
      b.textContent = emoji.textContent;
      const ang = (-90 + (i - 4) * 28) * Math.PI / 180, dist = 20 + Math.random() * 18;
      b.style.left = ((er.left + er.width / 2 - wr.left) / u - 1.5).toFixed(1) + 'cqw';
      b.style.top = ((er.top + er.height / 2 - wr.top) / u - 1.5).toFixed(1) + 'cqw';
      b.style.setProperty('--dx', (Math.cos(ang) * dist).toFixed(1) + 'cqw');
      b.style.setProperty('--dy', (Math.sin(ang) * dist).toFixed(1) + 'cqw');
      b.style.setProperty('--rot', ((Math.random() - .5) * 120).toFixed(0) + 'deg');
      wheelBox.appendChild(b);
      setTimeout(() => b.remove(), 1000);
    }
  });
})();
