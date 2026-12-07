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

// ---- Short story, 1st person (wc-5): the "Contains NO" label fills with what you deny; after 30 s without typing the letters of the denials
//      fall like objects (they hit the other letters and the bottom of the box); click the sheet and they float slowly back ----
(() => {
  const ta = document.getElementById('wc-ch5'), list = document.getElementById('cb-list'), empty = document.getElementById('cb-empty');
  if (!ta || !list) return;
  const IDLE = () => (typeof window.__cbIdle === 'number' ? window.__cbIdle : 30000);
  const TRIG = /^(no|not|never|without|none|nothing|nobody|nor|neither|nowhere)$/i, NT = /n['’]t$/i;
  const STOP = new Set('a an the any my his her their our your its of in on at to it i he she they we you been be was were have had has do did does ever really even very that this those these one more single'.split(' '));
  const DET = new Set('a an the any my his her their your our'.split(' '));
  const isNeg = w => TRIG.test(w) || NT.test(w);
  // the denials in the text: [{ s, e, item }]  (the negation word + up to 3 following words, until punctuation; "with no" counts together)
  const negs = t => {
    const ws = [...t.matchAll(/[A-Za-z]+(?:['’][A-Za-z]+)?/g)].map(m => ({ w: m[0], s: m.index, e: m.index + m[0].length })), out = [];
    for (let i = 0; i < ws.length; i++) {
      if (!isNeg(ws[i].w)) continue;
      let s = ws[i].s, j = i, item = '';
      const soft = NT.test(ws[i].w) || /^not$/i.test(ws[i].w); let det = false;
      if (/^no$/i.test(ws[i].w) && i > 0 && /^with$/i.test(ws[i - 1].w) && /^[ \t]+$/.test(t.slice(ws[i - 1].e, ws[i].s))) s = ws[i - 1].s;
      while (j + 1 < ws.length && j - i < 3 && /^[ \t]+$/.test(t.slice(ws[j].e, ws[j + 1].s)) && !isNeg(ws[j + 1].w)) {
        j++; const lw = ws[j].w.toLowerCase();
        if (DET.has(lw)) det = true;
        else if (!item && !STOP.has(lw) && (det || !soft)) item = lw;   // "did not see anything": no item; "not a wolf": wolf
      }
      out.push({ s, e: ws[j].e, item }); i = j;
    }
    return out;
  };
  // ---- the label ----
  let shown = '';
  const paint = () => {
    const items = [...new Set(negs(ta.value).map(n => n.item).filter(Boolean))].slice(0, 12), key = items.join('|');
    if (key === shown) return; shown = key;
    list.innerHTML = items.map(i => '<li><b>' + i.replace(/[<>&]/g, '') + '</b><span>0%</span></li>').join('');
    if (empty) empty.style.display = items.length ? 'none' : '';
  };
  // ---- falling letters ----
  let mir = null, bodies = [], raf = 0, timer = 0, fallen = false, back = 0;
  const px = v => parseFloat(v) || 0;
  const restore = instant => {
    clearTimeout(back); cancelAnimationFrame(raf);
    const done = () => { if (mir) mir.remove(); mir = null; bodies = []; fallen = false; ta.classList.remove('cb5-fallen'); };
    if (!mir) { done(); return; }
    if (instant) { done(); return; }
    bodies.forEach(b => { b.el.style.transition = 'transform 1.7s cubic-bezier(.4,0,.2,1) ' + (Math.random() * .5).toFixed(2) + 's'; b.el.style.transform = 'translate(0px,0px) rotate(0deg)'; });
    back = setTimeout(done, 2500);
  };
  const fall = () => {
    if (fallen || !ta.value) return;
    const ranges = negs(ta.value); if (!ranges.length) return;
    const cs = getComputedStyle(ta), bw = px(cs.borderLeftWidth), bt = px(cs.borderTopWidth);
    mir = document.createElement('div'); mir.className = 'cb5-mir';
    const sb = ta.offsetWidth - ta.clientWidth - bw - px(cs.borderRightWidth);
    Object.assign(mir.style, { left: ta.offsetLeft + 'px', top: ta.offsetTop + 'px', width: ta.offsetWidth + 'px', height: ta.offsetHeight + 'px' });
    ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'lineHeight', 'letterSpacing', 'wordSpacing', 'paddingTop', 'paddingBottom', 'paddingLeft', 'borderTopWidth', 'borderBottomWidth', 'borderLeftWidth', 'borderRightWidth'].forEach(k => { mir.style[k] = cs[k]; });
    mir.style.paddingRight = (px(cs.paddingRight) + sb) + 'px'; mir.style.color = cs.color;
    const inn = document.createElement('div'); inn.className = 'in'; inn.style.transform = 'translateY(' + (-ta.scrollTop) + 'px)'; mir.appendChild(inn);
    const falls = new Set(); ranges.forEach(r => { for (let i = r.s; i < r.e; i++) falls.add(i); });
    const chars = [], t = ta.value;
    for (let i = 0; i < t.length; i++) {
      if (t[i] === '\n') { inn.appendChild(document.createTextNode('\n')); continue; }
      const sp = document.createElement('span'); sp.textContent = t[i]; inn.appendChild(sp); chars.push({ sp, i });
    }
    ta.parentNode.appendChild(mir);
    const m = mir.getBoundingClientRect(), ox = m.left + mir.clientLeft, oy = m.top + mir.clientTop;
    const statics = [], fs = [];
    chars.forEach(c => {
      const r = c.sp.getBoundingClientRect(); if (!r.width || !t[c.i].trim()) return;
      const box = { x: r.left - ox, y: r.top - oy, w: r.width, h: r.height };
      if (falls.has(c.i)) fs.push({ c, box }); else statics.push(box);
    });
    if (!fs.length) { mir.remove(); mir = null; return; }
    bodies = fs.map(({ c, box }) => {
      c.sp.style.visibility = 'hidden';
      const el = document.createElement('span'); el.className = 'f'; el.textContent = c.sp.textContent;
      Object.assign(el.style, { left: box.x + 'px', top: box.y + 'px', width: box.w + 'px', height: box.h + 'px', lineHeight: box.h + 'px' });
      inn.appendChild(el);
      return { el, x0: box.x + box.w / 2, y0: box.y + box.h / 2, x: box.x + box.w / 2, y: box.y + box.h / 2, vx: (Math.random() - .5) * 90, vy: Math.random() * 40, a: 0, va: (Math.random() - .5) * 5, r: Math.max(box.h * .3, 3), rest: 0 };
    });
    fallen = true; ta.classList.add('cb5-fallen');
    const W = mir.clientWidth, H = mir.clientHeight - 4, G = 2400, DT = 1 / 120;
    const cell = 40, grid = new Map(), key = (cx, cy) => cx * 4096 + cy;
    statics.forEach(s => { for (let cx = Math.floor(s.x / cell); cx <= Math.floor((s.x + s.w) / cell); cx++) for (let cy = Math.floor(s.y / cell); cy <= Math.floor((s.y + s.h) / cell); cy++) { const k = key(cx, cy); (grid.get(k) || grid.set(k, []).get(k)).push(s); } });
    const step = () => {
      for (const b of bodies) {
        if (b.rest > 40) continue;
        b.vy += G * DT; b.x += b.vx * DT; b.y += b.vy * DT; b.a += b.va * DT; b.va *= .995;
        let hit = false;
        if (b.y + b.r > H) { b.y = H - b.r; b.vy = Math.abs(b.vy) > 160 ? b.vy * -.25 : 0; b.vx *= .7; b.va *= .6; hit = true; }
        if (b.x - b.r < 0) { b.x = b.r; b.vx *= -.4; hit = true; } else if (b.x + b.r > W) { b.x = W - b.r; b.vx *= -.4; hit = true; }
        const cx0 = Math.floor((b.x - b.r) / cell), cx1 = Math.floor((b.x + b.r) / cell), cy0 = Math.floor((b.y - b.r) / cell), cy1 = Math.floor((b.y + b.r) / cell);
        for (let cx = cx0; cx <= cx1; cx++) for (let cy = cy0; cy <= cy1; cy++) {
          const g = grid.get(key(cx, cy)); if (!g) continue;
          for (const s of g) {
            const nx = Math.max(s.x, Math.min(b.x, s.x + s.w)), ny = Math.max(s.y, Math.min(b.y, s.y + s.h));
            let dx = b.x - nx, dy = b.y - ny, d = Math.hypot(dx, dy);
            if (d >= b.r) continue;
            if (d < .01) { dx = 0; dy = -1; d = 1; }
            const ux = dx / d, uy = dy / d, pen = b.r - d; b.x += ux * pen; b.y += uy * pen;
            const vn = b.vx * ux + b.vy * uy; if (vn < 0) { const e = Math.abs(vn) > 160 ? 1.25 : 1; b.vx -= e * vn * ux; b.vy -= e * vn * uy; b.vx *= .8; b.va *= .6; if (Math.abs(vn) > 160) b.va += (Math.random() - .5) * 3; hit = true; }
          }
        }
        if (hit && Math.hypot(b.vx, b.vy) < 70) { if (++b.rest > 40) { b.vx = b.vy = b.va = 0; } } else if (!hit) b.rest = 0;
      }
      for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) {
        const p = bodies[i], q = bodies[j], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy), mn = p.r + q.r;
        if (d >= mn || d < .01) continue;
        const ux = dx / d, uy = dy / d, pen = Math.max(0, mn - d - .4), ps = p.rest > 40, qs = q.rest > 40;
        if (ps && qs) continue;
        const wp = ps ? 0 : qs ? 1 : .5, wq = 1 - wp;
        p.x -= ux * pen * wp; p.y -= uy * pen * wp; q.x += ux * pen * wq; q.y += uy * pen * wq;
        const rv = (q.vx - p.vx) * ux + (q.vy - p.vy) * uy;
        if (rv < 0) { const j2 = Math.abs(rv) > 160 ? -rv * .65 : -rv; if (!ps) { p.vx -= j2 * ux * wp * 2; p.vy -= j2 * uy * wp * 2; } if (!qs) { q.vx += j2 * ux * wq * 2; q.vy += j2 * uy * wq * 2; } if (Math.abs(rv) > 160) { p.va += (Math.random() - .5) * 2; q.va += (Math.random() - .5) * 2; } }
      }
    };
    const t0 = performance.now(); let last = t0, acc = 0;
    const loop = () => {
      const now = performance.now();
      acc += Math.min(now - last, 50) / 1000; last = now;
      while (acc >= DT) { step(); acc -= DT; }
      bodies.forEach(b => { b.el.style.transform = 'translate(' + (b.x - b.x0).toFixed(1) + 'px,' + (b.y - b.y0).toFixed(1) + 'px) rotate(' + (b.a * 57.3).toFixed(0) + 'deg)'; });
      if (bodies.some(b => b.rest <= 40) && now - t0 < 9000) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  };
  const arm = () => { clearTimeout(timer); timer = setTimeout(fall, IDLE()); };
  ta.addEventListener('input', () => { paint(); if (fallen) restore(true); arm(); });
  ta.addEventListener('keydown', () => { if (fallen) restore(true); });
  ta.addEventListener('pointerdown', () => { if (fallen) restore(false); arm(); });
  document.addEventListener('spreadchange', () => { restore(true); clearTimeout(timer); paint(); });
  setTimeout(paint, 800);
})();

// ---- p. 408 (wc-5): a tiny cockroach peeks out from behind the boxes / corners / sides of the page, and scurries away when the mouse gets close ----
(() => {
  const sp = document.querySelector('.spread[data-id="wc-5"]'), page = sp && sp.querySelector('.page-left');
  if (!page || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const SVG = '<svg viewBox="0 0 24 44" aria-hidden="true"><g class="legs" stroke="#2a160a" stroke-width="1.5" stroke-linecap="round" fill="none"><path d="M6,20L0,15M6,27L-1,28M7,34L1,42M18,20L24,15M18,27L25,28M17,34L23,42"/></g><path class="ant" d="M10.5,8Q6,2 1,3" stroke="#2a160a" stroke-width="1" fill="none"/><path class="ant b" d="M13.5,8Q18,2 23,3" stroke="#2a160a" stroke-width="1" fill="none"/><ellipse cx="12" cy="27" rx="7.6" ry="14" fill="#5b3515" stroke="#2a160a" stroke-width="1.2"/><path d="M12,20V40" stroke="#2a160a" stroke-width="1" opacity=".7"/><ellipse cx="12" cy="17" rx="6.6" ry="4.4" fill="#7a4a1f" stroke="#2a160a" stroke-width="1"/><ellipse cx="12" cy="10.5" rx="4" ry="4.2" fill="#3a200c" stroke="#2a160a" stroke-width="1"/><ellipse cx="9.5" cy="24" rx="2" ry="6" fill="#fff" opacity=".18"/></svg>';
  const el = document.createElement('div'); el.className = 'cb-roach'; el.innerHTML = SVG; page.appendChild(el);
  let u = 1, spots = [], x = 0, y = 0, ang = 0, st = 'hide', t = 0, target = null, hidden = null, raf = 0, last = 0, mx = -9999, my = -9999, home = null;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const build = () => {
    const pr = page.getBoundingClientRect(); u = pr.width / 100; spots = [];
    const L = 4.2 * u, W = pr.width, H = pr.height;
    const add = (px, py, nx, ny) => spots.push({ px, py, nx, ny, hx: px - nx * L * .75, hy: py - ny * L * .75 });
    page.querySelectorAll('.wc-cmd, .wc-ex p, .wc-q li').forEach(n => {
      const r = n.getBoundingClientRect(), a = r.left - pr.left, b = r.top - pr.top, c = r.right - pr.left, d = r.bottom - pr.top;
      for (let i = 0; i < 2; i++) {
        add(rnd(a + r.width * .12, c - r.width * .12), b, 0, -1); add(rnd(a + r.width * .12, c - r.width * .12), d, 0, 1);
        add(a, rnd(b + r.height * .2, d - r.height * .2), -1, 0); add(c, rnd(b + r.height * .2, d - r.height * .2), 1, 0);
      }
    });
    for (let i = 0; i < 9; i++) { const yy = rnd(.28 * H, .95 * H); add(0, yy, 1, 0); add(W, yy, -1, 0); }
    for (let i = 0; i < 5; i++) add(rnd(.05 * W, .95 * W), H, 0, -1);
    add(0, H, 1, -1); add(W, H, -1, -1);   // corners: it comes in diagonally
    spots.forEach(s => { if (s.nx && s.ny) { const k = Math.SQRT1_2; s.nx *= k; s.ny *= k; s.hx = s.px - s.nx * L * .75; s.hy = s.py - s.ny * L * .75; } });
  };
  const place = () => { el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) rotate(' + (ang * 57.2958 + 90).toFixed(1) + 'deg)'; };
  const pick = (far, from) => {
    const pool = spots.filter(s => Math.hypot(s.px - mx, s.py - my) > far && (!from || Math.hypot(s.hx - from.x, s.hy - from.y) > 12 * u));
    return pool[Math.floor(Math.random() * pool.length)] || spots[0];
  };
  const goHide = s => { hidden = s; x = s.hx; y = s.hy; ang = Math.atan2(s.ny, s.nx); st = 'hide'; t = rnd(1.5, 4.5); el.classList.remove('run'); place(); };
  const dist = () => Math.hypot(x - mx, y - my);
  const loop = () => {
    const now = performance.now(), dt = Math.max(0, Math.min((now - last) / 1000, .05)); last = now;
    if (st === 'hide') { t -= dt; if (t <= 0) { const s = pick(24 * u); if (s) { target = s; hidden = s; x = s.hx; y = s.hy; ang = Math.atan2(s.ny, s.nx); st = 'out'; el.classList.remove('run'); } } }
    else if (st === 'out' || st === 'back') {
      const tx = st === 'out' ? target.px + target.nx * 1.5 * u : target.hx, ty = st === 'out' ? target.py + target.ny * 1.5 * u : target.hy;
      const d = Math.hypot(tx - x, ty - y), sp = 13 * u * dt;
      if (st === 'back') ang = Math.atan2(ty - y, tx - x);
      if (d <= sp) { x = tx; y = ty; if (st === 'out') { st = 'look'; t = rnd(.9, 2.2); el.classList.remove('run'); } else goHide(target); }
      else { x += (tx - x) / d * sp; y += (ty - y) / d * sp; el.classList.add('run'); }
    }
    else if (st === 'look') { t -= dt; ang += Math.sin(now / 240) * .004; if (t <= 0) { st = 'back'; } }
    else if (st === 'flee') {
      const tx = target.hx, ty = target.hy, d = Math.hypot(tx - x, ty - y), sp = 120 * u * dt;
      ang = Math.atan2(ty - y, tx - x);
      if (d <= sp) goHide(target); else { x += (tx - x) / d * sp; y += (ty - y) / d * sp; }
    }
    if ((st === 'out' || st === 'look' || st === 'back') && dist() < 17 * u) { target = pick(30 * u, { x, y }); st = 'flee'; el.classList.add('run'); }
    place(); raf = requestAnimationFrame(loop);
  };
  const start = () => {
    if (raf) return; build(); if (!spots.length) return;
    goHide(pick(24 * u)); el.classList.add('on'); last = performance.now(); raf = requestAnimationFrame(loop);
  };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; el.classList.remove('on'); };
  const sync = () => { if (sp.classList.contains('current')) start(); else stop(); };
  document.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return; const r = page.getBoundingClientRect();
    mx = e.clientX - r.left; my = e.clientY - r.top;
  });
  document.documentElement.addEventListener('mouseleave', () => { mx = my = -9999; });
  window.addEventListener('resize', () => { if (raf) { stop(); sync(); } });
  document.addEventListener('spreadchange', () => { stop(); setTimeout(sync, 60); });
  setTimeout(sync, 900);
})();

// ---- A strange situation (wc-7): the teacher marks your two versions in red as you write; a little squid watches the mouse ----
(() => {
  const sets = [['wc-ch7a', 'sc-ma', [[0, ''], [1, 'Hmm?'], [10, 'A squid?!', '5'], [25, 'Creative, but…', '6'], [40, 'See me after class.', '7½']]],
                ['wc-ch7b', 'sc-mb', [[0, ''], [1, 'Go on…'], [10, 'Good start!', '6'], [25, 'Nice and neat.', '7'], [40, 'Exactly what I asked!', '10']]]];
  sets.forEach(([id, mk, steps]) => {
    const ta = document.getElementById(id), mark = document.getElementById(mk); if (!ta || !mark) return;
    let cur = -1;
    const upd = () => {
      const n = (ta.value.trim().match(/\S+/g) || []).length; let i = 0;
      steps.forEach((s, k) => { if (n >= s[0]) i = k; });
      if (i === cur) return; cur = i;
      const s = steps[i]; mark.innerHTML = s[1] ? s[1] + (s[2] ? '<b>' + s[2] + '</b>' : '') : '';
    };
    ta.addEventListener('input', upd); document.addEventListener('spreadchange', upd); setTimeout(upd, 800);
  });
  // squid eyes
  const sq = document.getElementById('sq'); if (!sq) return;
  const eyes = [...sq.querySelectorAll('.sq-eye')].map(e => ({ p: e.querySelector('.sq-pupil'), c: e.querySelector('circle') }));
  let px = innerWidth / 2, py = innerHeight / 2, queued = false;
  const look = () => {
    queued = false;
    eyes.forEach(e => {
      const r = e.c.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const dx = px - cx, dy = py - cy, d = Math.hypot(dx, dy) || 1, k = Math.min(3.1, d / 14);
      e.p.setAttribute('transform', 'translate(' + (dx / d * k).toFixed(2) + ' ' + (dy / d * k).toFixed(2) + ')');
    });
  };
  document.addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; if (!queued) { queued = true; requestAnimationFrame(look); } });
  look();
})();

// ---- Dangerous, but why? (wc-9): the height chart plates turn from "looks like" to "is actually" (hover on a computer, tap on a phone) ----
(() => {
  const c = document.getElementById('dg-chart'); if (!c) return;
  const flip = () => c.classList.toggle('flip');
  c.addEventListener('click', flip);
  c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
})();

// ---- One-star review (wc-12): pick a product; the stars go out as you write; "too + adjective" gets a reply from the owner ----
(() => {
  const ta = document.getElementById('wc-ch12'); if (!ta) return;
  const $ = id => document.getElementById(id);
  let prod = 'The sun';
  document.querySelectorAll('.rv-chip').forEach(c => c.addEventListener('click', () => {
    document.querySelectorAll('.rv-chip').forEach(x => x.classList.toggle('on', x === c));
    prod = c.dataset.n; $('rv-emoji').textContent = c.dataset.e; $('rv-name').textContent = prod; $('rv-prod2').textContent = prod;
    ta.placeholder = prod + ': 1 star.'; upd();
  }));
  const LAB = ['Excellent!', 'Good', 'Okay…', 'Bad', 'Terrible!'];
  const upd = () => {
    const n = (ta.value.trim().match(/\S+/g) || []).length, lit = Math.max(1, 5 - Math.floor(n / 10));
    [...$('rv-stars').children].forEach((b, i) => b.classList.toggle('off', i >= lit));
    $('rv-lab').textContent = LAB[5 - lit];
    $('rv-help').textContent = (n * 17 + (n ? 3 : 0)).toLocaleString('en-US');
    const m = ta.value.match(/\btoo\s+([a-z]+)/i), r = $('rv-reply');
    if (m) { const a = m[1].toLowerCase(); $('rv-reply-t').textContent = 'We are sorry you found ' + prod.toLowerCase().replace(/^the /, 'the ') + ' too ' + a + '. We will try to be less ' + a + ' next time.'; r.hidden = false; } else r.hidden = true;
  };
  ta.addEventListener('input', upd); document.addEventListener('spreadchange', upd); setTimeout(upd, 800);
})();

// ---- The villain's diary (wc-10): the evil plan drops each time a "but / then / later / suddenly" appears ----
(() => {
  const ta = document.getElementById('wc-ch10'); if (!ta) return;
  const $ = id => document.getElementById(id);
  const MSG = ['Almost ready.', 'A small problem…', 'Hmm. Delays.', 'This is going badly.', 'Plan collapsing!', 'Back to the drawing board.'];
  const upd = () => {
    const t = ta.value.toLowerCase(), hits = (t.match(/\b(but|then|later|suddenly|however|unfortunately|forgot|forgotten|refused|broke|wrong)\b/g) || []).length;
    const p = Math.max(4, 98 - hits * 16);
    $('vd-fill').style.width = p + '%'; $('vd-pct').textContent = p + '%';
    $('vd-fill').style.background = p < 35 ? 'var(--pal-coral)' : p < 65 ? 'var(--pal-lemon)' : 'var(--pal-lilac)';
    $('vd-msg').textContent = MSG[Math.min(hits, 5)];
    $('vd-seal').classList.toggle('open', t.trim().length > 0);
  };
  ta.addEventListener('input', upd); document.addEventListener('spreadchange', upd); setTimeout(upd, 800);
})();

// ---- If I were invisible (wc-18): the outline figure shows itself on click; sentences fade out of the sheet while you write; click the sheet to see them again ----
(() => {
  const fig = document.getElementById('iv-fig');
  if (fig) fig.addEventListener('click', () => { fig.classList.add('seen'); setTimeout(() => fig.classList.remove('seen'), 1200); });
  const ta = document.getElementById('wc-ch18'); if (!ta) return;
  const cs0 = getComputedStyle(ta), box = ta.parentElement; if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
  const mir = document.createElement('div'); mir.className = 'iv-mirror'; box.appendChild(mir);
  let t0 = [], shown = false, timer = 0;
  const sync = () => {
    const cs = getComputedStyle(ta);
    Object.assign(mir.style, { left: ta.offsetLeft + 'px', top: ta.offsetTop + 'px', width: ta.offsetWidth + 'px', height: ta.offsetHeight + 'px', font: cs.font, lineHeight: cs.lineHeight, padding: cs.padding, border: cs.borderWidth + ' solid transparent', boxSizing: 'border-box' });
    mir.scrollTop = ta.scrollTop;
  };
  const render = () => {
    sync();
    const parts = ta.value.split(/(?<=[.!?])\s+/), now = performance.now();
    mir.innerHTML = '';
    let pos = 0;
    parts.forEach((p, i) => {
      const sp = document.createElement('span'); sp.textContent = p + ' ';
      const idle = i < parts.length - 1 || now - (t0[i] || now) > 4000;
      sp.style.opacity = shown ? 1 : (i < parts.length - 1 ? 0 : 1);
      mir.appendChild(sp);
    });
  };
  ta.classList.add('iv-fade');
  ta.addEventListener('input', () => { shown = false; t0[ta.value.split(/(?<=[.!?])\s+/).length - 1] = performance.now(); render(); });
  ta.addEventListener('click', () => { shown = true; render(); clearTimeout(timer); timer = setTimeout(() => { shown = false; render(); }, 2500); });
  ta.addEventListener('scroll', sync); window.addEventListener('resize', render);
  document.addEventListener('spreadchange', render); setTimeout(render, 800);
})();

// ---- 20 Achievable Resolutions (wc-24): tick the resolutions you could do; your own two appear live on the right ----
(() => {
  const ts = [...document.querySelectorAll('.rs-t')]; if (!ts.length) return;
  const KEY = 'wc-rs-ticks', $ = id => document.getElementById(id);
  let on = []; try { on = JSON.parse(localStorage.getItem(KEY)) || []; } catch { on = []; }
  const MSG = ['Click a resolution when you could do it.', 'A good start.', 'Very achievable.', 'Look at you!', 'Almost a hair-day expert.', 'Dangerously achievable.', 'All twenty. Suspiciously easy.'];
  const upd = () => {
    ts.forEach(t => t.classList.toggle('done', on.includes(t.dataset.n)));
    const n = on.length; $('rs-fill').style.width = n * 5 + '%'; $('rs-n').textContent = n + ' / 20';
    $('rs-msg').textContent = on.includes('19') ? 'You failed one, and that is okay. ✓' : MSG[Math.min(6, Math.ceil(n / 3.4))];
  };
  ts.forEach(t => t.addEventListener('click', () => { const n = t.dataset.n; on = on.includes(n) ? on.filter(x => x !== n) : [...on, n]; try { localStorage.setItem(KEY, JSON.stringify(on)); } catch {} upd(); }));
  upd();
  const a = $('wc-rd-8'), b = $('wc-rd-9'); if (!a || !b) return;
  const show = () => {
    $('rs-l1').textContent = a.value; $('rs-l2').textContent = b.value;
    const v = [a.value, b.value].filter(x => x.trim()), f = $('rs-flag');
    const good = v.length && v.every(x => /^\s*to\s+[a-z]+/i.test(x));
    const big = v.some(x => x.trim().split(/\s+/).length > 14);
    f.className = 'rs-flag' + (v.length ? (big ? ' big' : good ? ' ok' : '') : '');
    f.textContent = !v.length ? 'Write “To …”' : big ? 'Too big!' : good ? 'Achievable!' : 'Start with “To” + verb';
  };
  a.addEventListener('input', show); b.addEventListener('input', show); document.addEventListener('spreadchange', show); setTimeout(show, 800);
})();

// ---- wc-24 fireworks: they go off when you arrive on the page, and wherever you click in the sky ----
(() => {
  const page = document.querySelector('.wc-L.rs'); if (!page) return;
  const sp = page.closest('.spread'), cv = document.createElement('canvas'); cv.className = 'rs-fw'; cv.setAttribute('aria-hidden', 'true');
  page.insertBefore(cv, page.children[1] || null);
  const ctx = cv.getContext('2d'), COL = ['#c8f56b', '#92e5ee', '#fffa80', '#ffffff'];
  let W = 0, H = 0, dpr = 1, rockets = [], parts = [], raf = 0, last = 0;
  const size = () => { const r = cv.getBoundingClientRect(); if (!r.width) return; dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; };
  const launch = (x, y, delay = 0) => { rockets.push({ x, sy: H, x0: x + (Math.random() - .5) * W * .1, ty: y, t: -delay, col: COL[Math.random() * 3 | 0] }); go(); };
  const burst = (x, y, col) => {
    const n = 26 + (Math.random() * 10 | 0), v = W * (.16 + Math.random() * .1), twin = Math.random() < .4 ? COL[(COL.indexOf(col) + 1) % 3] : col;
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * .1, s = v * (.75 + Math.random() * .35); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0, max: 1.1 + Math.random() * .5, col: i % 2 ? twin : col }); }
  };
  const step = now => {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); ctx.lineCap = 'round';
    rockets = rockets.filter(r => {
      r.t += dt; if (r.t < 0) return true;
      const k = Math.min(1, r.t / .45), e = 1 - (1 - k) * (1 - k), x = r.x0 + (r.x - r.x0) * e, y = r.sy + (r.ty - r.sy) * e;
      ctx.strokeStyle = r.col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y + 12); ctx.lineTo(x, y); ctx.stroke();
      if (k >= 1) { burst(r.x, r.ty, r.col); return false; } return true;
    });
    parts = parts.filter(p => {
      p.life += dt; if (p.life > p.max) return false;
      const px = p.x, py = p.y; p.vx *= .985; p.vy = p.vy * .985 + W * .12 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      ctx.globalAlpha = 1 - p.life / p.max; ctx.strokeStyle = p.col; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(p.x, p.y); ctx.stroke(); return true;
    });
    ctx.globalAlpha = 1;
    raf = rockets.length || parts.length ? requestAnimationFrame(() => step(performance.now())) : 0;
  };
  const go = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(() => step(performance.now())); } };
  const show = () => { size(); if (!W) return; [[.2, .3], [.62, .22], [.85, .45], [.42, .5]].forEach((p, i) => launch(p[0] * W, p[1] * H, i * .35)); };
  cv.addEventListener('pointerdown', e => { size(); const r = cv.getBoundingClientRect(); launch(e.clientX - r.left, e.clientY - r.top); });
  let was = false;
  const chk = () => { const on = sp.classList.contains('current'); if (on && !was && !matchMedia('(prefers-reduced-motion: reduce)').matches) show(); was = on; };
  document.addEventListener('spreadchange', () => setTimeout(chk, 50)); setTimeout(chk, 900); window.addEventListener('resize', size);
})();

// ---- A fun one (wc-25): the mouse is a shooting star over the whole spread; seven stars light up as you write ----
(() => {
  const sp = document.querySelector('.spread[data-id="wc-25"]'); if (!sp) return;
  const cv = document.createElement('canvas'); cv.className = 'fn-sky'; cv.setAttribute('aria-hidden', 'true'); sp.appendChild(cv);
  const ctx = cv.getContext('2d'); let W = 0, H = 0, dpr = 1, trail = [], sparks = [], raf = 0, inside = false, mx = 0, my = 0, rot = 0, last = 0;
  const size = () => { const r = sp.getBoundingClientRect(); if (!r.width) return; dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; };
  const star = (x, y, R, a) => { ctx.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? R * .45 : R, t = a + i * Math.PI / 5 - Math.PI / 2; ctx[i ? 'lineTo' : 'moveTo'](x + Math.cos(t) * r, y + Math.sin(t) * r); } ctx.closePath(); ctx.fill(); };
  const draw = now => {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; rot += dt * 3;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H); ctx.lineCap = 'round';
    trail = trail.filter(p => now - p.t < 650);
    for (let i = 1; i < trail.length; i++) {
      const a = trail[i - 1], b = trail[i], k = 1 - (now - b.t) / 650;
      ctx.strokeStyle = `rgba(255, ${190 + 60 * k | 0}, ${90 + 90 * k | 0}, ${k * .9})`; ctx.lineWidth = 1 + k * 9; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    sparks = sparks.filter(s => { s.l += dt; if (s.l > s.m) return false; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 40 * dt; ctx.globalAlpha = 1 - s.l / s.m; ctx.fillStyle = s.c; star(s.x, s.y, s.r, s.l * 4); return true; });
    ctx.globalAlpha = 1;
    if (inside) { ctx.shadowColor = '#fffa80'; ctx.shadowBlur = 24; ctx.fillStyle = '#fffa80'; star(mx, my, 17, rot); ctx.shadowBlur = 0; ctx.fillStyle = '#fff'; star(mx, my, 7, rot); }
    raf = inside || trail.length || sparks.length ? requestAnimationFrame(() => draw(performance.now())) : 0;
    if (!raf) ctx.clearRect(0, 0, W, H);
  };
  const go = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(() => draw(performance.now())); } };
  sp.addEventListener('pointermove', e => {
    if (!W) size(); const r = sp.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top; inside = true;
    const now = performance.now(), p = trail[trail.length - 1];
    trail.push({ x: mx, y: my, t: now });
    if (!p || Math.hypot(mx - p.x, my - p.y) > 6) sparks.push({ x: mx, y: my, vx: (Math.random() - .5) * 50, vy: (Math.random() - .3) * 40, l: 0, m: .6 + Math.random() * .6, r: 2 + Math.random() * 3, c: ['#fffa80', '#e8c547', '#ff9884', '#fff'][Math.random() * 4 | 0] });
    go();
  });
  sp.addEventListener('pointerleave', () => { inside = false; });
  window.addEventListener('resize', size);
  // seven stars on the right page: one for every ten words
  const ta = document.getElementById('wc-ch24'), MSG = ['Light the stars: 10 words each.', 'First star!', 'Keep going…', 'Halfway through the sky.', 'Almost there.', 'Five stars.', 'Six… one more!', 'The whole sky is lit. Quest complete!'];
  const upd = () => { if (!ta) return; const n = (ta.value.trim().match(/\S+/g) || []).length, k = Math.min(7, Math.floor(n / 10));
    document.querySelectorAll('#fn-track b').forEach((b, i) => b.classList.toggle('on', i < k)); const m = document.getElementById('fn-msg'); if (m) m.textContent = MSG[k]; };
  if (ta) { ta.addEventListener('input', upd); document.addEventListener('spreadchange', upd); setTimeout(upd, 800); }
})();
