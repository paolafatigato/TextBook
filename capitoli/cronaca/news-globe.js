/* ---------- News sphere, under 10.2 [ce-intro]: a sphere made only of turning lines of 2025 headlines.
   White in front, green behind. Drag (mouse or finger) to spin it.
   Headlines are written for the book from real 2025 events.
   Drawn on a fixed 700 x 700 board, so it does not depend on the size of the page. ---------- */
(() => {
  const S = 700, C = S / 2, R = 325, FONT = 45, ROLL = 0.24, RAD = Math.PI / 180;
  const NEWS = [
    'LOS ANGELES: WILDFIRES DESTROY THOUSANDS OF HOMES',
    'THIEVES STEAL JEWELS FROM THE LOUVRE',
    'JAPAN GETS ITS FIRST WOMAN PRIME MINISTER',
    'NEPAL: YOUNG PEOPLE PROTEST',
    'GREEN SEA TURTLES ARE NO LONGER ENDANGERED',
    'SPAIN AND PORTUGAL LEFT IN THE DARK',
    'LEO XIV: FIRST POPE FROM THE U.S.',
    'MYANMAR: STRONG EARTHQUAKE',
    'AUSTRALIA: NO SOCIAL MEDIA UNDER 16',
    'ITALIAN COOKING JOINS UNESCO LIST'
  ];
  const LATS = [-77, -66, -55, -44, -33, -22, -11, 0, 11, 22, 33, 44, 55, 66, 77];

  function build(box) {
    const canvas = box.querySelector('canvas');
    const g = canvas.getContext('2d');
    canvas.width = S * 2; canvas.height = S * 2;
    const css = getComputedStyle(box);
    const green = css.getPropertyValue('--pal-green').trim() || '#4e964c';
    const font = `800 ${FONT}px Nunito, sans-serif`;
    let turn = 0, tilt = 0.42, push = 0, clock = 0, drag = null, frame = 0, last = 0, rings = [];

    /* each line of the sphere: whole headlines closed into one circle (squeezed or stretched a little to fit) */
    function measure() {
      g.font = font;
      rings = LATS.map((lat, i) => {
        const around = 2 * Math.PI * R * Math.cos(lat * RAD);
        let n = (i * 3) % NEWS.length, text = '';
        do { text += NEWS[n++ % NEWS.length] + ' · '; } while (g.measureText(text).width < around * 0.85);
        const fit = around / g.measureText(text).width;
        let x = 0;
        const chars = [...text].map(c => {
          const w = g.measureText(c).width;
          const a = (x + w / 2) * fit / (around / (2 * Math.PI));
          x += w;
          return { c, a };
        });
        return { sin: Math.sin(lat * RAD), cos: Math.cos(lat * RAD), fit, chars, start: i * 1.7, v: (i % 2 ? -1 : 1) * (0.035 + (i % 3) * 0.012) };
      });
    }

    /* every letter lies flat on the sphere: its baseline goes east, its top goes north */
    function letters(front) {
      const st = Math.sin(tilt), ct = Math.cos(tilt), sr = Math.sin(ROLL), cr = Math.cos(ROLL);
      const view = (x, y, z) => { // tip towards the reader, then lean to one side; y turns into screen "down"
        const sx = x, sy = -(y * ct - z * st);
        return [sx * cr - sy * sr, sx * sr + sy * cr, y * st + z * ct];
      };
      g.fillStyle = front ? '#fff' : green;
      rings.forEach(ring => ring.chars.forEach(ch => {
        const a = ch.a + ring.start + turn + clock * ring.v;
        const sa = Math.sin(a), ca = Math.cos(a);
        const p = view(ring.cos * sa, ring.sin, ring.cos * ca);
        if ((p[2] >= 0) !== front) return;
        const east = view(ca, 0, -sa);
        const north = view(-ring.sin * sa, ring.cos, -ring.sin * ca);
        g.setTransform(2 * east[0] * ring.fit, 2 * east[1] * ring.fit, -2 * north[0], -2 * north[1], 2 * (C + R * p[0]), 2 * (C + R * p[1]));
        g.globalAlpha = front ? 0.55 + 0.45 * Math.min(1, p[2] * 2) : 0.7;
        g.fillText(ch.c, 0, 0);
      }));
    }

    function draw() {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, S * 2, S * 2);
      g.font = font;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      letters(false);
      letters(true);
      g.globalAlpha = 1;
    }

    /* slow turning only while the page is on screen; not at all with "reduce motion" */
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    function tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;
      if (!drag) {
        turn += push * dt;
        push *= Math.pow(0.2, dt); // the push of the hand slows down
        if (!still.matches) { clock += dt; turn += dt * 0.12; }
      }
      draw();
      frame = requestAnimationFrame(tick);
    }
    new IntersectionObserver(([e]) => {
      cancelAnimationFrame(frame);
      last = 0;
      if (e.isIntersecting) frame = requestAnimationFrame(tick);
    }).observe(canvas);

    canvas.addEventListener('pointerdown', e => {
      e.stopPropagation();
      canvas.setPointerCapture(e.pointerId);
      drag = { x: e.clientX, y: e.clientY, t: e.timeStamp };
      push = 0;
    });
    canvas.addEventListener('pointermove', e => {
      if (!drag) return;
      const scale = S / canvas.getBoundingClientRect().width / R;
      const d = (e.clientX - drag.x) * scale;
      turn += d;
      tilt = Math.max(-0.9, Math.min(0.9, tilt + (e.clientY - drag.y) * scale));
      push = Math.max(-5, Math.min(5, d / Math.max(0.016, (e.timeStamp - drag.t) / 1000)));
      drag = { x: e.clientX, y: e.clientY, t: e.timeStamp };
    });
    const drop = e => {
      if (drag && e.timeStamp - drag.t > 120) push = 0; // held still before letting go
      drag = null;
    };
    canvas.addEventListener('pointerup', drop);
    canvas.addEventListener('pointercancel', drop);
    canvas.addEventListener('click', e => e.stopPropagation());

    const redraw = () => { measure(); draw(); };
    redraw();
    document.fonts.load(font).then(redraw);
  }

  document.querySelectorAll('.ce-globe').forEach(build);
})();
