// Writing challenges: the word counter under each writing box, and the movable stickers (small emoji the pupils can drag).
// The text itself is saved by script.js like every other answer (textarea.fill with an id).
(() => {
  const count = ta => {
    const out = ta.closest('.wc-write')?.querySelector('.wc-count');
    if (!out) return;
    const n = (ta.value.match(/[\p{L}\p{N}’'-]+/gu) || []).length;
    out.querySelector('b').textContent = n;
    out.classList.toggle('done', n >= Number(out.dataset.goal));
  };
  const all = () => [...document.querySelectorAll('textarea.wc-ta')];
  document.addEventListener('input', e => { if (e.target.matches?.('textarea.wc-ta')) count(e.target); });
  // the saved answers are put in the boxes after the page loads (and again when a spread opens)
  const refresh = () => all().forEach(count);
  document.addEventListener('spreadchange', refresh);
  window.addEventListener('load', () => { refresh(); setTimeout(refresh, 1500); });

  // ---- typewriter (wc-ch9): the typing line stays at the bottom, the text scrolls up, a lamp follows the typing point ----
  const typers = () => [...document.querySelectorAll('.wc-type')];
  const mirrors = new WeakMap();
  const typeFit = box => {
    const ta = box.querySelector('textarea'), lamp = box.querySelector('.wc-lamp');
    if (!ta || !box.clientHeight) return;
    const u = box.closest('.page').getBoundingClientRect().width / 100;
    const cs = getComputedStyle(ta), line = parseFloat(cs.lineHeight);
    ta.style.paddingTop = Math.max(0, box.clientHeight - line - 7 * u) + 'px';
    let mir = mirrors.get(box);
    if (!mir) { mir = document.createElement('div'); mir.setAttribute('aria-hidden', 'true'); box.appendChild(mir); mirrors.set(box, mir); }
    Object.assign(mir.style, { position: 'absolute', visibility: 'hidden', left: '0', top: '0', width: ta.clientWidth + 'px', boxSizing: 'border-box', whiteSpace: 'pre-wrap', overflowWrap: 'break-word',
      font: cs.font, letterSpacing: cs.letterSpacing, padding: cs.padding });
    mir.textContent = ta.value.slice(0, ta.selectionStart);
    const mark = document.createElement('span'); mark.textContent = '​'; mir.appendChild(mark);
    const x = Math.min(box.clientWidth - 4 * u, Math.max(4 * u, mark.offsetLeft));
    const y = Math.min(box.clientHeight - 2 * u, Math.max(0, mark.offsetTop - ta.scrollTop));
    box.style.setProperty('--lx', x + 'px');
    box.style.setProperty('--ly', y + line * 1.05 + 'px');
    lamp.style.setProperty('--lb', y + line + 'px');
    lamp.style.setProperty('--lx', x + 'px');
  };
  const typeAll = () => typers().forEach(typeFit);
  document.addEventListener('input', e => {
    const box = e.target.closest?.('.wc-type');
    if (!box) return;
    if (e.target.selectionStart === e.target.value.length) e.target.scrollTop = e.target.scrollHeight;
    typeFit(box);
  });
  ['keyup', 'click', 'focusin', 'scroll'].forEach(ev => document.addEventListener(ev, e => { const b = e.target.closest?.('.wc-type'); if (b) typeFit(b); }, true));
  document.addEventListener('spreadchange', () => setTimeout(typeAll, 50));
  window.addEventListener('resize', typeAll);
  window.addEventListener('load', () => { typeAll(); setTimeout(() => { typeAll(); typers().forEach(b => { const ta = b.querySelector('textarea'); ta.scrollTop = ta.scrollHeight; typeFit(b); }); }, 1500); });

  // ---- Roses are red: tiny hearts in the background. Under the mouse a heart beats 3 times; typing an L makes some hearts beat and go dark ----
  const heartLayers = () => [...document.querySelectorAll('.wcr-hearts')];
  const makeHearts = layer => {
    if (layer.childElementCount) return;
    const cols = 15, rows = 21, frag = document.createDocumentFragment();
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = document.createElement('i');
      i.textContent = '\u2665';
      const x = (c + (r % 2 ? .5 : 0) + (Math.random() - .5) * .5) / cols * 100, y = (r + (Math.random() - .5) * .5) / rows * 100;
      i.style.cssText = '--hx:' + x.toFixed(1) + '%;--hy:' + y.toFixed(1) + '%;--hs:' + (1.3 + Math.random() * 1.1).toFixed(2) + ';--hr:' + Math.round(Math.random() * 50 - 25) + 'deg';
      frag.appendChild(i);
    }
    layer.appendChild(frag);
  };
  heartLayers().forEach(makeHearts);
  document.addEventListener('animationend', e => { if (e.target.matches?.('.wcr-hearts i')) e.target.classList.remove('beat', 'lub'); });
  document.addEventListener('mouseover', e => {
    const h = e.target.closest?.('.wcr-hearts i');
    if (!h || h.classList.contains('beat') || h.classList.contains('lub')) return;
    h.classList.add('beat');
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'l' && e.key !== 'L') return;
    const sp = e.target.closest?.('.wcr') && e.target.closest('.spread');
    if (!sp || e.ctrlKey || e.metaKey || e.altKey) return;
    const free = [...sp.querySelectorAll('.wcr-hearts i:not(.lub)')];
    for (let n = 0; n < 16 && free.length; n++) {
      const h = free.splice(Math.floor(Math.random() * free.length), 1)[0];
      h.classList.remove('beat');
      h.style.setProperty('--hd', (Math.random() * .35).toFixed(2) + 's');
      void h.offsetWidth;
      h.classList.add('lub');
    }
  });

  // the hearts behind a block of text are paler, so the text reads well; touched or typed on, they behave like the others
  const palePass = () => document.querySelectorAll('.wcr').forEach(page => {
    const hearts = [...page.querySelectorAll('.wcr-hearts i')];
    if (!hearts.length || !page.clientWidth) return;
    const pad = page.getBoundingClientRect().width * .012;
    const boxes = [...page.querySelectorAll('.wcr-poem, .wcr-note, .wcr-three p, .wcr-cmd')].map(b => b.getBoundingClientRect());
    hearts.forEach(h => {
      const r = h.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      h.classList.toggle('pale', boxes.some(b => x > b.left - pad && x < b.right + pad && y > b.top - pad && y < b.bottom + pad));
    });
  });
  document.addEventListener('spreadchange', () => setTimeout(palePass, 60));
  window.addEventListener('resize', palePass);
  window.addEventListener('load', () => { palePass(); setTimeout(palePass, 1500); });

  // ---- Seven deadly sins (wc-3): touch a card, it opens; the right page shows the chosen sin. The choice is kept on this device ----
  const sinPick = (sp, sin, anim) => {
    const faces = [...sp.querySelectorAll('.sn-face')];
    sp.querySelectorAll('.sn-thumb').forEach(b => b.classList.toggle('on', b.dataset.sin === sin));
    faces.forEach(f => { f.hidden = f.dataset.for !== sin; if (!f.hidden && anim) { f.style.animation = 'none'; void f.offsetWidth; f.style.animation = ''; } });
    const back = sp.querySelector('.sn-back'); if (back) back.hidden = !!sin;
    sp.querySelectorAll('.sn-which > span, .sn-mini > span').forEach(s => { s.hidden = s.dataset.none !== undefined ? !!sin : s.dataset.for !== sin; });
    const c = sin && sp.querySelector('.sn-thumb[data-sin="' + sin + '"]')?.style.getPropertyValue('--sc');
    sp.querySelectorAll('.sn').forEach(p => (c ? p.style.setProperty('--sc', c) : p.style.removeProperty('--sc')));
  };
  document.addEventListener('click', e => {
    const b = e.target.closest?.('.sn-thumb');
    if (!b) return;
    const sp = b.closest('.spread');
    sinPick(sp, b.dataset.sin, true);
    try { localStorage.setItem('wc-sin', b.dataset.sin); } catch { /* private mode */ }
  });
  document.querySelectorAll('.spread').forEach(sp => {
    if (!sp.querySelector('.sn-thumb')) return;
    let saved = null; try { saved = localStorage.getItem('wc-sin'); } catch { /* ignore */ }
    sinPick(sp, saved, false);
  });

  // ---- Two ghosts (wc-8): on this spread the mouse is a little ghost; a slower ghost follows the path it has walked, until it catches up ----
  (() => {
    const ID = 'wc-8', SVG = '<svg viewBox="0 0 40 48" aria-hidden="true"><path d="M20 2C9 2 4 11 4 22V44L10 39L15 45L20 39L25 45L30 39L36 44V22C36 11 31 2 20 2Z" fill="currentColor" stroke="#0b0b0d" stroke-width="2.2" stroke-linejoin="round"/><circle cx="14" cy="21" r="3" fill="#0b0b0d"/><circle cx="26" cy="21" r="3" fill="#0b0b0d"/><ellipse cx="20" cy="30.5" rx="3" ry="4" fill="#0b0b0d"/></svg>';
    // every time the page is loaded the ghost's room is a different one (img/ghosts/room1..5.jpg)
    const room = document.getElementById('gh-room');
    if (room) room.setAttribute('href', 'img/ghosts/room' + (1 + Math.floor(Math.random() * 5)) + '.jpg');
    let on = false, mx = 0, my = 0, raf = 0, a, b, hist = [], dir = 1, px = 0;
    const DELAY = 480, AMP = .22, SPAN = 900;   // the follower repeats the mouse's movements 0.48 s later, slightly exaggerated
    const mk = cls => { const d = document.createElement('div'); d.className = 'gh-cur ' + cls; d.innerHTML = SVG; document.body.appendChild(d); return d; };
    const inside = e => { const sp = e.target.closest?.('.spread'); return !!sp && sp.dataset.id === ID && sp.classList.contains('current'); };
    const stop = () => { on = false; if (typeof light === 'function') light(null); cancelAnimationFrame(raf); document.body.classList.remove('gh-on'); a?.classList.remove('on'); b?.classList.remove('on'); };
    // where the mouse was at time t (smooth: the history is sampled every frame and interpolated)
    const at = t => {
      if (hist[0][0] >= t) return hist[0];
      for (let i = hist.length - 1; i > 0; i--) if (hist[i - 1][0] <= t) {
        const p = hist[i - 1], q = hist[i], k = q[0] === p[0] ? 1 : (t - p[0]) / (q[0] - p[0]);
        return [t, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k];
      }
      return hist[hist.length - 1];
    };
    // the faint light of the ghost: the dark top of the left page (p. 414) lets the foggy photo show through around the mouse
    const light = (x, y) => {
      const g = document.getElementById('ghl'), pg = document.querySelector('.spread[data-id="wc-8"] .page-left');
      if (!g || !pg) return;
      const r = pg.getBoundingClientRect();
      g.setAttribute('cx', x == null ? -100 : (x - r.left) / r.width * 100);
      g.setAttribute('cy', y == null ? -100 : (y - r.top) / r.width * 100);
    };
    const loop = t => {
      hist.push([t, mx, my]);
      while (hist.length > 2 && hist[1][0] < t - SPAN - DELAY) hist.shift();
      const d = at(t - DELAY), m = at(t - DELAY - SPAN / 2);
      const fx = d[1] + (d[1] - m[1]) * AMP, fy = d[2] + (d[2] - m[2]) * AMP;   // the same path, a little wider
      if (Math.abs(fx - px) > .4) dir = fx > px ? 1 : -1;
      px = fx;
      const gap = Math.hypot(mx - fx, my - fy), bob = Math.sin(t / 260) * 3;
      light(mx, my);
      a.style.transform = 'translate(' + mx + 'px,' + (my + bob) + 'px)';
      b.style.transform = 'translate(' + fx + 'px,' + (fy - bob) + 'px) scaleX(' + dir + ')';
      b.style.opacity = Math.max(0, Math.min(.85, (gap - 6) / 40));   // it melts into the mouse ghost when it catches up
      raf = requestAnimationFrame(loop);
    };
    document.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      if (!inside(e)) { if (on) stop(); return; }
      mx = e.clientX; my = e.clientY;
      if (!on) {
        a = a || mk('one'); b = b || mk('two');
        const w = e.target.closest('.page').getBoundingClientRect().width, s = Math.max(26, w * .05) + 'px';
        a.style.setProperty('--gs', s); b.style.setProperty('--gs', s);
        hist = [[performance.now(), mx, my]]; px = mx; on = true;
        a.classList.add('on'); b.classList.add('on'); document.body.classList.add('gh-on');
        raf = requestAnimationFrame(loop);
      }
    });
    document.documentElement.addEventListener('mouseleave', stop);
    document.addEventListener('spreadchange', stop);
  })();

  // ---- stickers: drag them anywhere on their page; where they were left is kept on this device ----
  const KEY = 'wc-stickers-v1';
  let store = {};
  try { store = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { store = {}; }
  const keyOf = el => { const sp = el.closest('.spread'); return sp.dataset.id + ':' + [...sp.querySelectorAll('.wc-stk')].indexOf(el); };
  const put = (el, dx, dy) => { el.style.setProperty('--dx', dx.toFixed(2)); el.style.setProperty('--dy', dy.toFixed(2)); };
  const restore = () => document.querySelectorAll('.wc-stk').forEach(el => { const p = store[keyOf(el)]; if (p) put(el, p[0], p[1]); });
  restore();
  let g = null;
  document.addEventListener('pointerdown', e => {
    const el = e.target.closest?.('.wc-stk');
    if (!el || e.button > 0) return;
    const page = el.closest('.page'), pr = page.getBoundingClientRect(), r = el.getBoundingClientRect();
    g = { el, id: e.pointerId, sx: e.clientX, sy: e.clientY, dx0: parseFloat(el.style.getPropertyValue('--dx')) || 0, dy0: parseFloat(el.style.getPropertyValue('--dy')) || 0,
      u: pr.width / 100, pr, cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
    el.setPointerCapture(e.pointerId);
    el.classList.add('drag');
    e.preventDefault();
  });
  document.addEventListener('pointermove', e => {
    if (!g || e.pointerId !== g.id) return;
    // the middle of the sticker stays inside its page
    const x = Math.min(g.pr.right - 8, Math.max(g.pr.left + 8, g.cx + e.clientX - g.sx));
    const y = Math.min(g.pr.bottom - 8, Math.max(g.pr.top + 8, g.cy + e.clientY - g.sy));
    put(g.el, g.dx0 + (x - g.cx) / g.u, g.dy0 + (y - g.cy) / g.u);
  });
  const drop = e => {
    if (!g || e.pointerId !== g.id) return;
    g.el.classList.remove('drag');
    store[keyOf(g.el)] = [parseFloat(g.el.style.getPropertyValue('--dx')) || 0, parseFloat(g.el.style.getPropertyValue('--dy')) || 0];
    try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* full or private mode: the stickers just go back next time */ }
    g = null;
  };
  document.addEventListener('pointerup', drop);
  document.addEventListener('pointercancel', drop);
})();

// ---- 74 by Khusrow (wc-4): the card turns to reveal the answer; the curtain over the last line opens at 25 words ----
(() => {
  const card = document.querySelector('.kh-card'), box = document.getElementById('kh-last'), ta = document.getElementById('wc-ch4');
  if (card) card.addEventListener('click', () => card.classList.toggle('turned'));
  if (!box || !ta) return;
  const check = () => box.classList.toggle('open', (ta.value.trim().match(/\S+/g) || []).length >= 25);
  ta.addEventListener('input', check);
  document.addEventListener('spreadchange', check);
  setTimeout(check, 800);
})();

// ---- The nicest person (wc-6): every "he" / "she" you write makes the narrator angrier: the page cracks a little more ----
(() => {
  const ta = document.getElementById('wc-ch6'), sec = ta && ta.closest('.page'), svg = document.getElementById('ni-cracks'), meter = document.getElementById('ni-meter');
  if (!ta || !svg) return;
  const gs = [...svg.querySelectorAll('g')], segs = meter ? [...meter.querySelectorAll('i')] : [];
  let prev = 0, t = 0;
  const show = n => {
    gs.forEach((g, i) => g.classList.toggle('on', i < n));
    segs.forEach((s, i) => s.classList.toggle('off', i < Math.ceil(n / 2)));
  };
  const check = hit => {
    // the first pronoun written is the hero: only that one cracks the page (start with "he" → only "he" counts)
    const all = ta.value.match(/\b(he|she)\b/gi) || [], first = all.length ? all[0].toLowerCase() : '';
    const n = all.filter(w => w.toLowerCase() === first).length;
    show(Math.min(n, gs.length));
    if (hit && n > prev && n <= gs.length + 2) { sec.classList.remove('shake'); void sec.offsetWidth; sec.classList.add('shake'); clearTimeout(t); t = setTimeout(() => sec.classList.remove('shake'), 320); }
    prev = n;
  };
  ta.addEventListener('input', () => check(true));
  document.addEventListener('spreadchange', () => check(false));
  setTimeout(() => check(false), 800);
})();

// ---- The nicest person (wc-6): the angel's halo leaves its head and chases the mouse, then flies back home when the mouse leaves ----
(() => {
  const ID = 'wc-6';
  let el, on = false, raf = 0, x = 0, y = 0, tx = 0, ty = 0, over = false, w = 0, h = 0;
  const hero = () => document.querySelector('.spread[data-id="' + ID + '"] .ni-hero');
  const home = () => { const r = hero().getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 5.8 / 48]; };
  const inside = e => { const sp = e.target.closest?.('.spread'); return !!sp && sp.dataset.id === ID && sp.classList.contains('current'); };
  const loop = () => {
    const hm = home();
    if (!over) { tx = hm[0]; ty = hm[1]; } else { tx = mx; ty = my - h * 3.2; }
    x += (tx - x) * .13; y += (ty - y) * .13;
    el.style.transform = 'translate(' + (x - w / 2) + 'px,' + (y - h / 2) + 'px)';
    if (!over && Math.hypot(tx - x, ty - y) < 1.5) { stop(); return; }
    raf = requestAnimationFrame(loop);
  };
  let mx = 0, my = 0;
  const stop = () => { on = false; cancelAnimationFrame(raf); el && el.classList.remove('on'); document.body.classList.remove('ni-on'); };
  document.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    if (!inside(e)) { if (on && over) over = false; return; }
    mx = e.clientX; my = e.clientY; over = true;
    if (!on) {
      el = el || Object.assign(document.createElement('div'), { className: 'ni-fly' });
      if (!el.parentNode) document.body.appendChild(el);
      const r = hero().getBoundingClientRect(); w = r.width * .39; h = w * .26;
      el.style.width = w + 'px'; el.style.height = h + 'px'; el.style.setProperty('--hb', Math.max(2, w * .085) + 'px');
      [x, y] = home(); on = true; el.classList.add('on'); document.body.classList.add('ni-on');
      raf = requestAnimationFrame(loop);
    }
  });
  document.documentElement.addEventListener('mouseleave', () => { over = false; });
  document.addEventListener('spreadchange', () => { over = false; if (on) stop(); });
})();

// ---- 74 by Khusrow (wc-4): peel the mango with the mouse (the edge follows the pointer), tap / Enter to keep it peeled ----
(() => {
  const el = document.getElementById('kp');
  if (!el) return;
  let c = -12, target = -12, locked = false, raf = 0;
  const OPEN = 112, SHUT = -12;
  const loop = () => {
    c += (target - c) * .16;
    el.style.setProperty('--c', c.toFixed(2));
    el.style.setProperty('--fo', (c > -6 && c < 106) ? 1 : 0);
    if (Math.abs(target - c) < .15) { c = target; el.style.setProperty('--c', c); raf = 0; return; }
    raf = requestAnimationFrame(loop);
  };
  const go = t => { target = t; if (!raf) raf = requestAnimationFrame(loop); };
  const S = Math.sin(115 * Math.PI / 180), K = -Math.cos(115 * Math.PI / 180);   // gradient direction (css 115deg)
  el.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch' || locked) return;
    const r = el.getBoundingClientRect(), L = Math.abs(r.width * S) + Math.abs(r.height * K);
    const t = (((e.clientX - r.left - r.width / 2) * S + (e.clientY - r.top - r.height / 2) * K) / L + .5) * 100;
    go(Math.max(SHUT, Math.min(OPEN, t + 6)));
  });
  el.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch' && !locked) go(SHUT); });
  const toggle = () => { locked = !locked; go(locked ? OPEN : SHUT); };
  el.addEventListener('click', toggle);
  el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
})();
