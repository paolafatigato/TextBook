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

  /* ---- casing ---- */
  /* each unit: the hood, then the square screen, then the right flank ON TOP of
     the screen, which hides part of it */
  const hood = dy => `
    <path class="tl-face" d="M64 ${52 + dy} L232 ${27 + dy} L281 ${55 + dy} L284 ${232 + dy} L307 ${236 + dy} L306 ${245 + dy} L140 ${251 + dy} L126 ${241 + dy} Z"/>
    <path class="tl-under" d="M70 ${56 + dy} L232 ${31 + dy} L244 ${72 + dy} L136 ${80 + dy} Z"/>
    <path class="tl-inner" d="M68 ${60 + dy} L136 ${80 + dy} L138 ${234 + dy} L126 ${236 + dy} Z"/>
    <path class="tl-lip" d="M126 ${239 + dy} L138 ${235 + dy} L260 ${226 + dy} L304 ${236 + dy} L140 ${249 + dy} Z"/>`;
  const flank = dy => `<path class="tl-side" d="M232 ${29 + dy} L278 ${56 + dy} L281 ${229 + dy} L256 ${227 + dy} Z"/>`;

  /* screen corners: top left, top right, bottom right, bottom left */
  const TOP = [[136, 80], [262, 69], [267, 222], [138, 234]];
  const BOTTOM = TOP.map(([x, y]) => [x, y + 212]);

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

  const COLS = 18, ROWS = 22, LEFT = 1; /* pictures sit left of the part the flank hides */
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
          (lit[part] ||= []).push(`<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="2.9" style="--d:${d}ms"/>`);
        }
      }
    }
    const shape = `M${q[0]} L${q[1]} L${q[2]} L${q[3]} Z`;
    return `<path class="tl-screen" d="${shape}"/><path class="tl-off" d="${off}"/><path class="tl-glint" d="${glint}"/>
      <path class="tl-glow" d="${shape}"/>
      <g class="tl-lit">${Object.entries(lit).map(([k, v]) => `<g class="tl-${k}">${v.join('')}</g>`).join('')}</g>`;
  };

  btn.innerHTML = `<svg xmlns="${NS}" viewBox="50 16 300 530" aria-hidden="true">
    <defs>
      <radialGradient id="tlGlowRed"><stop offset="0" style="stop-color:var(--tl-red);stop-opacity:.5"/><stop offset="1" style="stop-color:var(--tl-red);stop-opacity:0"/></radialGradient>
      <radialGradient id="tlGlowGreen"><stop offset="0" style="stop-color:var(--tl-green);stop-opacity:.45"/><stop offset="1" style="stop-color:var(--tl-green);stop-opacity:0"/></radialGradient>
    </defs>
    <rect class="tl-side" x="292" y="22" width="45" height="530" rx="3"/>
    <rect class="tl-face" x="292" y="22" width="30" height="530" rx="3"/>
    <rect class="tl-face" x="270" y="40" width="74" height="440" rx="8"/>
    <path class="tl-inner" d="M230 482 H320 V522 L295 520 V498 L230 494 Z"/>
    <rect class="tl-bolt" x="250" y="27" width="18" height="14" rx="3"/>
    <rect class="tl-bolt" x="251" y="504" width="14" height="16" rx="3"/>
    <g class="tl-unit tl-red">${hood(0)}${screen(TOP, HEART)}${flank(0)}</g>
    <g class="tl-unit tl-green">${hood(212)}${screen(BOTTOM, SMILE)}${flank(212)}</g>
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
    play(btn.querySelector('.tl-green .tl-lit'), [{ opacity: 1 }, { opacity: .08, offset: .4 }, { opacity: .08, offset: .6 }, { opacity: 1 }], { duration: 360, iterations: reduced.matches ? 1 : 3, easing: EASE_OUT });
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
