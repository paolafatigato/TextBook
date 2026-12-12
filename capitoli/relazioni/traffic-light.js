/* Healthy relationships, "He's so sweet… sometimes": a pink pedestrian light.
   Red = broken heart, green = smile. It turns green (or blinks, if it is
   already green) when a check on the facing page is all correct; a click
   changes it. Both screens are LED dots drawn here. */
(() => {
  const btn = document.querySelector('[data-traffic-light]');
  if (!btn) return;

  const NS = 'http://www.w3.org/2000/svg';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const EASE_OUT = 'cubic-bezier(.23, 1, .32, 1)';

  /* ---- casing, traced from the reference photo ---- */
  /* Each unit, back to front: the side of the box, the visor with its two inner
     walls in light shadow, the square screen, and the right flank of the visor
     ON TOP of the screen, which hides a wedge of it. */
  const UNITS = {
    top: {
      box: 'M316 80 L342 89 Q353 93 353 104 L353 297 Q353 309 341 312 L320 297 Z',
      hood: 'M52 75 L243 46 L320 80 L322 291 L340 312 L140 331 L112 305 Z',
      roof: 'M62 83 L243 55 L263 98 L148 117 Z',
      wall: 'M62 83 L148 117 L149 303 L121 301 Z',
      flank: 'M243 46 L320 80 L322 291 L301 291 Z',
      screen: [[147, 116], [291, 96], [300, 289], [149, 303]],
    },
    bottom: {
      box: 'M317 353 L343 362 Q354 366 354 376 L354 570 Q354 581 342 584 L320 570 Z',
      hood: 'M50 346 L243 333 L320 355 L322 568 L340 584 L142 590 L108 573 Z',
      roof: 'M60 354 L243 342 L262 374 L147 380 Z',
      wall: 'M60 354 L147 380 L146 562 L117 563 Z',
      flank: 'M243 333 L320 355 L322 568 L303 569 Z',
      screen: [[146, 379], [290, 363], [300, 563], [146, 563]],
    },
  };
  const hood = u => `<path class="tl-box" d="${u.box}"/><path class="tl-face" d="${u.hood}"/>
    <path class="tl-roof" d="${u.roof}"/><path class="tl-wall" d="${u.wall}"/>
    <path class="tl-spill" d="${u.roof} ${u.wall}"/>`;
  const flank = u => `<path class="tl-side" d="${u.flank}"/>`;

  /* ---- the two pictures, dot by dot ---- */
  const HEART = {
    parts: { L: 'half-l', R: 'half-r' },
    rows: [
      '..LLLL..RRRR..',
      '.LLLLLL..RRRR.',
      'LLLLLL..RRRRRR',
      'LLLLL..RRRRRRR',
      'LLLLLL..RRRRRR',
      '.LLLLLL..RRRR.',
      '..LLLL..RRRR..',
      '...LL..RRRR...',
      '....LL..RR....',
      '.....L..R.....',
    ],
  };
  /* eyes are squares of four dots; "w" is the top of the winking one */
  const SMILE = {
    parts: { o: 'ring', e: 'eye', w: 'wink', m: 'mouth' },
    rows: [
      '.....oooo.....',
      '...oo....oo...',
      '..o........o..',
      '.o..........o.',
      '.o.ee....ww.o.',
      'o..ee....ee..o',
      'o............o',
      'o............o',
      'o..m......m..o',
      '.o..m....m..o.',
      '.o...mmmm...o.',
      '..o........o..',
      '...oo....oo...',
      '.....oooo.....',
    ],
  };

  const COLS = 19, ROWS = 22, LEFT = 1; /* pictures sit left of the part the flank hides */
  const screen = (q, picture) => {
    const lerp = (a, b, t) => a + (b - a) * t;
    const top = Math.round((ROWS - picture.rows.length) / 2);
    const wide = picture.rows[0].length;
    let off = '', glint = '';
    const lit = {};
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const u = (c + .75) / (COLS + .5), v = (r + .75) / (ROWS + .5);
        const px = lerp(lerp(q[0][0], q[1][0], u), lerp(q[3][0], q[2][0], u), v);
        const py = lerp(lerp(q[0][1], q[1][1], u), lerp(q[3][1], q[2][1], u), v);
        off += `M${px.toFixed(1)} ${py.toFixed(1)}h0`;
        glint += `M${(px - .5).toFixed(1)} ${(py - .5).toFixed(1)}h0`;
        const part = picture.parts[picture.rows[r - top]?.[c - LEFT]];
        if (part) {
          const d = Math.round(Math.hypot(c - LEFT - (wide - 1) / 2, r - (ROWS - 1) / 2) * 40);
          (lit[part] ||= []).push(`<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="3.1" style="--d:${d}ms"/>`);
        }
      }
    }
    const shape = `M${q[0]} L${q[1]} L${q[2]} L${q[3]} Z`;
    return `<path class="tl-screen" d="${shape}"/><path class="tl-off" d="${off}"/><path class="tl-glint" d="${glint}"/>
      <path class="tl-glow" d="${shape}"/>
      <g class="tl-lit">${Object.entries(lit).map(([k, v]) => `<g class="tl-${k}">${v.join('')}</g>`).join('')}</g>`;
  };

  btn.innerHTML = `<svg xmlns="${NS}" viewBox="40 38 370 624" aria-hidden="true">
    <defs>
      <radialGradient id="tlSpillRed" gradientUnits="userSpaceOnUse" cx="218" cy="205" r="185"><stop offset=".3" style="stop-color:var(--tl-red);stop-opacity:.75"/><stop offset=".65" style="stop-color:var(--tl-red);stop-opacity:.35"/><stop offset="1" style="stop-color:var(--tl-red);stop-opacity:0"/></radialGradient>
      <radialGradient id="tlSpillGreen" gradientUnits="userSpaceOnUse" cx="218" cy="466" r="185"><stop offset=".3" style="stop-color:var(--tl-green);stop-opacity:1"/><stop offset=".65" style="stop-color:var(--tl-green);stop-opacity:.6"/><stop offset="1" style="stop-color:var(--tl-green);stop-opacity:0"/></radialGradient>
      <radialGradient id="tlGlowRed"><stop offset="0" style="stop-color:var(--tl-red);stop-opacity:.45"/><stop offset="1" style="stop-color:var(--tl-red);stop-opacity:0"/></radialGradient>
      <radialGradient id="tlGlowGreen"><stop offset="0" style="stop-color:var(--tl-green);stop-opacity:.4"/><stop offset="1" style="stop-color:var(--tl-green);stop-opacity:0"/></radialGradient>
    </defs>
    <!-- the post with its plate, the mount under the lower box and the two bolts -->
    <path class="tl-side" d="M338 44 L383 41 L385 66 L398 92 L400 602 L390 608 L390 662 L340 662 L340 608 Z"/>
    <path class="tl-post" d="M338 44 L370 42 L372 66 L374 92 L374 662 L340 662 Z"/>
    <path class="tl-bolt" d="M283 49 h15 v14 h-15 Z M284 640 h14 v13 h-14 Z"/>
    <path class="tl-side" d="M258 608 L340 605 L340 628 L366 626 L366 657 L338 657 L312 636 L260 632 Z"/>
    <path class="tl-post" d="M258 608 L318 607 L318 633 L260 632 Z M318 625 L340 628 L338 657 L312 636 Z"/>
    <path class="tl-face" d="M143 590 L342 584 L398 590 L390 606 L146 607 Z"/>
    <g class="tl-unit tl-red">${hood(UNITS.top)}${screen(UNITS.top.screen, HEART)}${flank(UNITS.top)}</g>
    <g class="tl-unit tl-green">${hood(UNITS.bottom)}${screen(UNITS.bottom.screen, SMILE)}${flank(UNITS.bottom)}</g>
  </svg>`;

  let state = 'red';
  let running = [];
  const stop = () => { running.forEach(a => a.cancel()); running = []; };
  const play = (el, frames, opts) => { if (el) running.push(el.animate(frames, opts)); };

  /* The little moment after the dots are on: the heart cracks apart, the smile winks. */
  const moment = () => {
    if (reduced.matches) return;
    if (state === 'green') {
      play(btn.querySelector('.tl-wink'), [{ opacity: 1 }, { opacity: 0, offset: .25 }, { opacity: 0, offset: .75 }, { opacity: 1 }], { duration: 320, delay: 750 });
    } else {
      [['.tl-half-l', -3.5], ['.tl-half-r', 3.5]].forEach(([sel, dx]) =>
        play(btn.querySelector(sel), [{ transform: 'none' }, { transform: `translate(${dx}px, ${Math.abs(dx)}px)` }], { duration: 420, delay: 480, easing: 'cubic-bezier(.77, 0, .175, 1)', fill: 'forwards' }));
    }
  };

  const set = next => {
    stop();
    state = next;
    btn.dataset.state = next;
    btn.setAttribute('aria-label', `Traffic light: ${next === 'green' ? 'green, a smile' : 'red, a broken heart'}. Click to change it.`);
    moment();
  };
  const blink = () => {
    stop();
    ['.tl-green .tl-lit', '.tl-green .tl-spill'].forEach(sel => play(btn.querySelector(sel), [{ opacity: 1 }, { opacity: .08, offset: .4 }, { opacity: .08, offset: .6 }, { opacity: 1 }], { duration: 360, iterations: reduced.matches ? 1 : 3, easing: EASE_OUT }));
  };

  btn.addEventListener('click', () => set(state === 'red' ? 'green' : 'red'));

  btn.closest('.spread').querySelectorAll('.page-right .check[data-tf]').forEach(check => check.addEventListener('click', () => setTimeout(() => {
    const items = [...document.getElementById(check.dataset.tf).querySelectorAll('.opt[data-answer]')];
    if (!items.length || !items.every(o => o.classList.contains('ok'))) return;
    if (state === 'green') blink(); else set('green');
  })));

  document.getElementById('clearBtn')?.addEventListener('click', () => set('red'));

  /* first paint: red, without the entrance */
  set('red');
})();
