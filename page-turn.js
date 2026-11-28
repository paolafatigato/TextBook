// The page-turning effect (script.js, step): the page is taken by its outer corner and folds over to the
// other side, like in turn.js: the bottom corner if the bottom of the book is on the screen, if not the top one.
// Same duration and same movement (quick start, soft landing) as turn.js. The browser takes a picture of the two pages before and after (view transition); here the pictures
// are cut along the fold, and the back of the turning sheet is the next page.
// Only the arrows turn the pages: nothing happens when the mouse is on a corner.
// No effect on narrow screens (one page under the other), with "reduce motion" switched on, or in browsers
// without view transitions: the page just changes.

(() => {
  const TIME = 1500;  // milliseconds
  const FRAMES = 90;
  // the road of the corner, a curve from one side of the book to the other (parts of the page width, measured
  // from the fold and from the corner's edge): it leaves the corner diagonally, so the page is taken by its tip
  const ROAD = [[1, 0], [.5, .5], [-.4, .35], [-1, 0]];
  const QUICK = 600;  // pressed again sooner than this: the pages change at once, without the effect
  let turns = 0;      // only the last turn tidies up (the arrows can be pressed again while a page is turning)
  let lastPress = -QUICK;
  let running = null; // the turn on the screen now

  // while a page is turning the browser does not let the mouse reach the buttons: a click on an arrow
  // arrives to the whole document, so it is passed on to the arrow under it
  document.addEventListener('click', e => {
    if (!running || e.target !== document.documentElement) return;
    const arrow = ['prevBtn', 'nextBtn'].map(id => document.getElementById(id)).find(b => {
      const r = b.getBoundingClientRect();
      return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    });
    arrow?.click();
  });

  function pagesSideBySide(spread) {
    const [left, right] = spread.querySelectorAll(':scope > .page');
    return !!right && !spread.classList.contains('pv-turned')
      && right.getBoundingClientRect().left >= left.getBoundingClientRect().right - 1;
  }

  // the part of a polygon on one side of the fold (side 1 or -1)
  function cut(points, dist, side) {
    const out = [];
    points.forEach((a, i) => {
      const b = points[(i + 1) % points.length];
      const da = dist(a) * side, db = dist(b) * side;
      if (da >= 0) out.push(a);
      if (da * db < 0) { const k = da / (da - db); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); }
    });
    return out;
  }

  // a clip-path with always the same number of points, so the browser can move smoothly from one frame to the next
  function polygon(points) {
    const p = points.length ? [...points] : [[0, 0]];
    while (p.length < 6) p.push(p[p.length - 1]);
    return `polygon(${p.map(([x, y]) => `${x.toFixed(2)}px ${y.toFixed(2)}px`).join(',')})`;
  }

  // a shadow that starts on the fold and goes in the direction dir; box = the two pages
  function shadow(dir, mid, width, height, stops) {
    const angle = Math.atan2(dir[0], -dir[1]);
    const length = Math.abs(width * dir[0]) + Math.abs(height * dir[1]);
    const fold = (mid[0] - width / 2) * dir[0] + (mid[1] - height / 2) * dir[1] + length / 2;
    return `linear-gradient(${angle}rad, ${stops.map(([at, colour]) => `${colour} ${(fold + at).toFixed(1)}px`).join(', ')})`;
  }

  // One moment of the turn (t from 0 to 1), worked out for a forward turn from the top corner: x = 0 is the fold
  // of the book, the right page goes from 0 to w. A backward turn is the same picture in a mirror,
  // a turn from the bottom corner (low) is the same picture upside down in a mirror.
  function frame(t, w, h, back, low) {
    const quick = Math.sqrt(1 - (t - 1) ** 2);
    const s = quick * quick * (3 - 2 * quick);                       // how far along the road (0 to 1)
    const corner = [w, 0];
    const now = [0, 1].map(k => w * ((1 - s) ** 3 * ROAD[0][k] + 3 * s * (1 - s) ** 2 * ROAD[1][k]
      + 3 * s * s * (1 - s) * ROAD[2][k] + s ** 3 * ROAD[3][k]));    // where the corner is now
    const angle = Math.PI * Math.max(0, Math.min(1, (w - now[0]) / (2 * w))); // for the shadows
    const far = Math.hypot(corner[0] - now[0], corner[1] - now[1]);
    const n = far < .01 ? [.707, -.707] : [(corner[0] - now[0]) / far, (corner[1] - now[1]) / far];
    const mid = far < .01 ? corner : [(corner[0] + now[0]) / 2, (corner[1] + now[1]) / 2];
    const dist = ([x, y]) => (x - mid[0]) * n[0] + (y - mid[1]) * n[1];
    const reflect = p => { const d = 2 * dist(p); return [p[0] - d * n[0], p[1] - d * n[1]]; };

    const page = [[0, 0], [w, 0], [w, h], [0, h]];
    const flat = far < .01 ? page : cut(page, dist, -1);   // still lying down
    const lifted = far < .01 ? [] : cut(page, dist, 1);    // taken up: here we see the page under it
    const flap = lifted.map(reflect);                      // the back of the sheet

    // where the picture of the back goes: first as a mirror image over the fold, then folded along the line
    const place = ([x, y]) => { const [px, py] = reflect([w - x, y]); return [px + w, py]; };
    const o = place([0, 0]), ex = place([1, 0]), ey = place([0, 1]);
    let [a, b, c, d, e, f] = [ex[0] - o[0], ex[1] - o[1], ey[0] - o[0], ey[1] - o[1], o[0], o[1]];

    const flipY = y => (low ? h - y : y);
    const mx = ([x, y]) => [back ? w - x : x, flipY(y)];             // inside one page
    const both = ([x, y]) => [back ? w - x : x + w, flipY(y)];       // over the two pages
    if (back) [b, c, e, f] = [-b, -c, w - a * w - e, b * w + f];
    if (low) [b, c, e, f] = [-b, -c, e + c * h, h - d * h - f];

    const strength = Math.min(1, Math.sin(angle) * 2);
    const dark = v => `rgba(40,25,15,${(v * strength).toFixed(3)})`;
    const light = v => `rgba(255,255,255,${(v * strength).toFixed(3)})`;
    const size = Math.max(60, w * .35 * Math.sin(angle));
    const dir = [back ? -n[0] : n[0], low ? -n[1] : n[1]];
    const at = both(mid);
    return {
      still: { clipPath: polygon(flat.map(mx)) },
      turning: { clipPath: polygon(lifted.map(([x, y]) => mx([w - x, y]))), transform: `matrix(${a},${b},${c},${d},${e},${f})` },
      under: {
        clipPath: polygon(lifted.map(both)),
        backgroundImage: shadow(dir, at, 2 * w, h, [[0, dark(.34)], [size * .6, dark(0)]]),
      },
      over: {
        clipPath: polygon(flap.map(both)),
        backgroundImage: shadow([-dir[0], -dir[1]], at, 2 * w, h,
          [[0, dark(.22)], [size * .18, light(.28)], [size * .55, dark(.06)], [size * 1.6, dark(0)]]),
      },
    };
  }

  // go() shows the other spread; spread = the one open now; dir = 1 forward, -1 back
  window.turnPage = (dir, spread, go) => {
    const quick = performance.now() - lastPress < QUICK;
    lastPress = performance.now();
    if (quick) running?.skipTransition();
    if (quick || !document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches
        || !pagesSideBySide(spread)) { go(); return; }
    const root = document.documentElement, turn = ++turns;
    const back = dir < 0;
    document.querySelectorAll('.turn-shade').forEach(el => el.remove());
    root.classList.remove('turn-next', 'turn-prev');
    root.classList.add(back ? 'turn-prev' : 'turn-next');

    let shade, size, low;
    const moves = []; // the animations of the pictures: they must be cancelled, or they would act on the next turn too
    const transition = document.startViewTransition(() => {
      go();
      const open = document.querySelector('.spread.current');
      if (!open || !pagesSideBySide(open)) return;
      const [l, r] = [...open.querySelectorAll(':scope > .page')].map(p => p.getBoundingClientRect());
      size = [l.width, l.height];
      low = l.bottom <= innerHeight + 40;
      shade = document.createElement('div');
      shade.className = 'turn-shade';
      shade.style.cssText = `left:${l.left}px;top:${l.top}px;width:${r.right - l.left}px;height:${l.height}px`;
      shade.innerHTML = '<i></i><i></i>';
      document.body.append(shade);
    });

    running = transition;
    transition.ready.then(() => {
      if (!size) return;
      const frames = Array.from({ length: FRAMES + 1 }, (_, i) => frame(i / FRAMES, ...size, back, low));
      const timing = { duration: TIME, fill: 'both' };
      const picture = (pseudoElement, key) => moves.push(root.animate(frames.map(f => f[key]), { ...timing, pseudoElement }));
      picture(`::view-transition-old(${back ? 'page-l' : 'page-r'})`, 'still');
      picture(`::view-transition-new(${back ? 'page-r' : 'page-l'})`, 'turning');
      const [under, over] = shade.children;
      under.animate(frames.map(f => f.under), timing);
      over.animate(frames.map(f => f.over), timing);
    }).catch(() => { /* the turn was skipped: the page has changed anyway */ });

    transition.finished.finally(() => {
      shade?.remove();
      moves.forEach(m => m.cancel());
      if (running === transition) running = null;
      if (turn === turns) root.classList.remove('turn-next', 'turn-prev');
    });
  };
})();
