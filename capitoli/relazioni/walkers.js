/* Healthy relationships, p.87: when 4.40 is all correct, two LED-dot people (like the ones on a
   pedestrian light) walk hand in hand along the line at the foot of the page. They stop on the
   right with a beating heart; a click makes them walk again. */
(() => {
  const host = document.querySelector('[data-walkers]');
  const list = host && document.getElementById(host.dataset.walkers);
  const check = list && document.querySelector(`.check[data-tf="${list.id}"]`);
  if (!check) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  const COLS = 34, ROWS = 27, GROUND = 25.6, STEPS = 8;
  const THIGH = 5.2, SHIN = 5.4;

  /* one person as thick lines [x1, y1, x2, y2, radius]; p = where the legs are in the step */
  const person = (x, p, handX, handY, side, still) => {
    const leg = phase => {
      const a = still ? (phase ? -.12 : .12) : .5 * Math.sin(p + phase);
      const bend = still ? 0 : .75 * Math.max(0, Math.cos(p + phase)); /* the leg that swings forward bends */
      const kx = THIGH * Math.sin(a), ky = THIGH * Math.cos(a);
      return { kx, ky, fx: kx + SHIN * Math.sin(a - bend), fy: ky + SHIN * Math.cos(a - bend) };
    };
    const legs = [leg(0), leg(Math.PI)];
    const hip = GROUND - 1.1 - Math.max(legs[0].fy, legs[1].fy); /* the lower foot is on the ground */
    const neck = hip - 6.2;
    const swing = still ? 0 : 2.6 * Math.sin(p);
    return [
      [x + .5, neck - 4.1, x + .5, neck - 4.1, 2.6],                 /* head */
      [x + .5, neck + 1.4, x, hip - .4, 2],                           /* body */
      ...legs.flatMap(l => [[x, hip, x + l.kx, hip + l.ky, 1.35], [x + l.kx, hip + l.ky, x + l.fx, hip + l.fy, 1.15]]),
      [x + side * 1.2, neck + 1, handX, handY, .8],                  /* the arm to the friend */
      [x - side, neck + 1, x - side * 3.2 + swing * side, neck + 6, .8], /* the other arm */
    ];
  };
  const near = (px, py, [x1, y1, x2, y2, r]) => {
    const dx = x2 - x1, dy = y2 - y1;
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(px - x1 - t * dx, py - y1 - t * dy) <= r;
  };
  const dots = (i, still) => {
    const p = i / STEPS * 2 * Math.PI;
    const parts = [...person(9, p, 17, 16.5, 1, still), ...person(25, p + Math.PI, 17, 16.5, -1, still)];
    let d = '';
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++)
      if (parts.some(s => near(c + .5, r + .5, s))) d += `M${c + .5} ${r + .5}h0`;
    return d;
  };
  const HEART = ['.oo.oo.', 'ooooooo', 'ooooooo', '.ooooo.', '..ooo..', '...o...'];
  const heart = HEART.flatMap((row, r) => [...row].map((ch, c) => ch === 'o' ? `M${c + 14} ${r + 2.5}h0` : '')).join('');

  const frames = Array.from({ length: STEPS }, (_, i) => dots(i));
  const standing = dots(0, true);
  host.innerHTML = `<button type="button" class="rl-walk-pair" aria-label="Two friends walking hand in hand. Click to see them again." hidden>
    <svg viewBox="0 0 ${COLS} ${ROWS}" aria-hidden="true"><path class="people"/><path class="love" d="${heart}"/></svg></button>`;
  const pair = host.firstElementChild, people = pair.querySelector('.people');

  const FROM = -22, TO = 60, TIME = 7600; /* cqw of the page, ms */
  let frame = 0;
  const stand = () => {
    cancelAnimationFrame(frame);
    pair.style.left = TO + 'cqw';
    people.setAttribute('d', standing);
    pair.classList.add('there');
  };
  const walk = () => {
    cancelAnimationFrame(frame);
    pair.hidden = false;
    pair.classList.remove('there');
    if (reduced.matches) return stand();
    const start = performance.now();
    const tick = now => {
      const t = Math.max(0, now - start);
      if (t >= TIME) return stand();
      /* the dots jump from pose to pose, as on a real light */
      people.setAttribute('d', frames[Math.floor(t / 130) % STEPS]);
      pair.style.left = FROM + (TO - FROM) * t / TIME + 'cqw';
      frame = requestAnimationFrame(tick);
    };
    tick(start);
  };

  check.addEventListener('click', () => setTimeout(() => {
    if ([...list.querySelectorAll('.opt[data-answer]')].every(o => o.classList.contains('ok'))) walk();
  }));
  pair.addEventListener('click', walk);
  document.getElementById('clearBtn')?.addEventListener('click', () => { cancelAnimationFrame(frame); pair.hidden = true; });
})();
