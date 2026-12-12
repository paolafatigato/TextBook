// Sticker effect: under the mouse (or a tap) a corner of a shape or picture peels off and shows its back.
// Nothing to wrap: just add data-peel to the element.
//
//   <i class="oc-tape" data-peel></i>
//   <img src="…" data-peel data-peel-angle="120" data-peel-amount=".4" data-peel-back="#27ae60">
//
//   data-peel-angle   where it peels from, in degrees: 0 left side · 90 top · 180 right · -90 bottom ·
//                     45 top-left corner · 135 top-right corner (default 45)
//   data-peel-amount  how much comes off, 0–1 (default .35)
//   data-peel-back    color of the back (default: a paler shade of the element's background)
//
// The element's own shape is followed: clip-path polygon() / circle() / ellipse(), border-radius,
// and for an <img> its transparency. Screen only: nothing is peeled in print.

(() => {
  const SPEED = 500;
  const state = new Map(); // element → { flap, from, to, start, now, clip, shape, … }

  // "3%", "4px", "calc(100% - 4px)" → px
  const len = (v, size) => (v.match(/-?\s*[\d.]+(%|px)?/g) || []).reduce((sum, t) => {
    const n = parseFloat(t.replace(/\s/g, ''));
    return sum + (t.includes('%') ? n * size / 100 : n);
  }, 0);

  // the outline of the element as a polygon in its own px (before any transform)
  function outline(el, w, h) {
    const cs = getComputedStyle(el);
    const clip = cs.clipPath;
    if (clip.startsWith('polygon(')) {
      return clip.slice(8, -1).replace(/^(nonzero|evenodd),/, '').split(/,(?![^(]*\))/).map(pair => {
        const [x, y] = pair.trim().match(/calc\([^)]*\)|\S+/g);
        return [len(x, w), len(y, h)];
      });
    }
    const arc = (cx, cy, rx, ry, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => {
      const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180;
      return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
    });
    if (clip.startsWith('circle(') || clip.startsWith('ellipse(')) {
      const [size, at = '50% 50%'] = clip.slice(clip.indexOf('(') + 1, -1).split('at ').map(s => s.trim());
      const [x, y = '50%'] = at.split(' ');
      const r = size.split(' ').filter(Boolean);
      const circle = clip.startsWith('circle(');
      const rx = r[0] ? len(r[0], circle ? Math.hypot(w, h) / Math.SQRT2 : w) : Math.min(w, h) / 2;
      const ry = circle ? rx : len(r[1] || '50%', h);
      return arc(len(x, w), len(y, h), rx, ry, 0, 360, 48);
    }
    const v = cs.borderTopLeftRadius.split(' ')[0];
    let rx = len(v, w), ry = len(v, v.includes('%') ? h : w);
    const k = Math.min(1, w / 2 / (rx || 1), h / 2 / (ry || 1));
    rx *= k; ry *= k;
    if (!rx) return [[0, 0], [w, 0], [w, h], [0, h]];
    return [...arc(w - rx, ry, rx, ry, -90, 0, 10), ...arc(w - rx, h - ry, rx, ry, 0, 90, 10),
      ...arc(rx, h - ry, rx, ry, 90, 180, 10), ...arc(rx, ry, rx, ry, 180, 270, 10)];
  }

  // the part of the polygon where side(p) >= 0
  function cut(poly, side) {
    const out = [];
    poly.forEach((p, i) => {
      const q = poly[(i + 1) % poly.length];
      const a = side(p), b = side(q);
      if (a >= 0) out.push(p);
      if ((a >= 0) !== (b >= 0)) out.push([p[0] + (q[0] - p[0]) * a / (a - b), p[1] + (q[1] - p[1]) * a / (a - b)]);
    });
    return out;
  }
  const css = poly => poly.length > 2 ? `polygon(${poly.map(p => `${p[0].toFixed(2)}px ${p[1].toFixed(2)}px`).join(',')})` : 'polygon(0 0,0 0,0 0)';

  function prepare(el) {
    const cs = getComputedStyle(el);
    const w = el.offsetWidth, h = el.offsetHeight;
    const holder = document.createElement('span'); // carries the shadow and sits exactly on the element
    const flap = document.createElement('span');   // the back of the sticker
    holder.className = 'sticker-flap';
    holder.setAttribute('aria-hidden', 'true');
    Object.assign(holder.style, {
      position: 'absolute', display: 'block', margin: '0', pointerEvents: 'none',
      left: el.offsetLeft + 'px', top: el.offsetTop + 'px', width: w + 'px', height: h + 'px',
      transform: cs.transform, transformOrigin: cs.transformOrigin, rotate: cs.rotate, scale: cs.scale, translate: cs.translate,
      zIndex: cs.zIndex === 'auto' ? '1' : cs.zIndex,
      filter: 'drop-shadow(0 2px 4px rgba(0,0,0,.3))',
    });
    const own = cs.backgroundColor === 'rgba(0, 0, 0, 0)' ? '#d9d4c7' : cs.backgroundColor;
    Object.assign(flap.style, {
      position: 'absolute', inset: '0', transformOrigin: '0 0',
      background: el.dataset.peelBack || `color-mix(in srgb, ${own} 60%, #fff)`,
    });
    if (el.tagName === 'IMG') {
      const fit = { contain: 'contain', cover: 'cover' }[cs.objectFit] || '100% 100%';
      const mask = `url("${el.currentSrc || el.src}") ${cs.objectPosition} / ${fit} no-repeat`;
      flap.style.mask = mask;
      flap.style.webkitMask = mask;
    }
    holder.append(flap);
    el.after(holder);

    const angle = parseFloat(el.dataset.peelAngle ?? 45) * Math.PI / 180;
    const nx = Math.cos(angle), ny = Math.sin(angle);
    const shape = outline(el, w, h);
    const reach = shape.map(p => p[0] * nx + p[1] * ny);
    const min = Math.min(...reach);
    return {
      holder, flap, shape, nx, ny, min, extent: Math.max(...reach) - min,
      amount: parseFloat(el.dataset.peelAmount || .35), clip: el.style.clipPath, now: 0, frame: 0,
    };
  }

  function draw(el, s) {
    const d = s.min + s.extent * s.now; // the fold line: n·p = d
    const side = p => p[0] * s.nx + p[1] * s.ny - d;
    el.style.clipPath = css(cut(s.shape, side));
    s.flap.style.clipPath = css(cut(s.shape, p => -side(p)));
    // mirror the peeled part over the fold line
    const { nx, ny } = s;
    s.flap.style.transform = `matrix(${1 - 2 * nx * nx},${-2 * nx * ny},${-2 * nx * ny},${1 - 2 * ny * ny},${2 * d * nx},${2 * d * ny})`;
  }

  function clear(el) {
    const s = state.get(el);
    if (!s) return;
    cancelAnimationFrame(s.frame);
    el.style.clipPath = s.clip;
    s.holder.remove();
    state.delete(el);
  }

  function go(el, open) {
    if (!el) return;
    let s = state.get(el);
    if (!s) {
      if (!open || !el.offsetWidth) return;
      s = prepare(el);
      state.set(el, s);
    }
    if (s.open === open) return;
    s.open = open;
    cancelAnimationFrame(s.frame);
    const from = s.now, to = open ? s.amount : 0;
    const time = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : SPEED;
    const start = performance.now();
    const step = t => {
      const k = Math.min(1, Math.max(0, t - start) / time);
      s.now = from + (to - from) * (k < .5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k));
      draw(el, s);
      if (k < 1) s.frame = requestAnimationFrame(step);
      else if (!open) clear(el);
    };
    s.frame = requestAnimationFrame(step);
  }

  // The peeled part is clipped away, so "mouse out" is judged on the element's whole box, not on what is left of it.
  function follow(e) {
    for (const el of state.keys()) {
      const r = el.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) go(el, false);
    }
  }
  const enter = e => { const el = e.target.closest?.('[data-peel]'); if (el) go(el, true); };

  window.stickerPeel = go;   // for scripts that move a sticker and want it pressed back down
  document.addEventListener('pointerover', enter);
  document.addEventListener('pointerdown', e => { follow(e); enter(e); });
  document.addEventListener('pointermove', follow);
  // turning the page, scrolling, printing: put every sticker back
  const reset = () => [...state.keys()].forEach(clear);
  addEventListener('beforeprint', reset);
  addEventListener('hashchange', reset);
  addEventListener('resize', reset);
})();
