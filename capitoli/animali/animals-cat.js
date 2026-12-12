/* p. "Animal idioms": a kitten comes out and pushes the word "idioms" down; then the word falls back into place.
   Plays every time the page is opened or reloaded. Digital only: not with reduced motion, never in print.
   The cat is the author's own drawing (8 s, 12 fps, img/animals/cat-atlas.png: one picture with all the frames, transparent);
   the word moves with the timeline below (times in seconds, values in the pixels of the first demo; PX turns them into em). */
(() => {
  const word = document.querySelector('.an-push');
  if (!word || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const spot = word.parentNode, spread = word.closest('.spread');

  /* ---------- the cat: frames [x, y, w, h, ox, oy] in the atlas (ox, oy = place inside the 1280x720 drawing); 0 = empty ---------- */
  const FPS = 12;
  const FRAMES = [
    0,0,0,0,0,[0,0,242,154,288,191],
    [242,0,242,154,288,191],[484,0,242,154,288,191],[726,0,242,154,288,191],[968,0,242,154,288,191],[1210,0,242,154,288,191],[1452,0,242,150,288,195],
    [1694,0,240,130,290,214],[0,154,239,125,290,219],[239,154,240,126,292,217],[479,154,240,122,293,221],[719,154,240,124,293,219],[959,154,240,124,293,219],
    [1199,154,240,124,293,219],[1439,154,240,124,293,219],[1679,154,240,126,293,218],[0,280,237,126,295,218],[237,280,237,129,295,218],[474,280,237,127,295,218],
    [711,280,237,126,295,218],[948,280,238,127,294,218],[1186,280,238,126,294,218],[1424,280,238,126,294,218],[1662,280,237,126,295,218],[0,409,238,126,294,218],
    [238,409,238,126,294,218],[476,409,238,125,294,218],[714,409,238,125,294,218],[952,409,238,125,294,218],[1190,409,238,125,294,218],[1428,409,238,125,294,218],
    [1666,409,238,125,294,218],[0,535,238,125,294,218],[238,535,238,127,294,218],[476,535,238,128,294,218],[714,535,238,125,294,218],[952,535,238,125,294,218],
    [1190,535,238,127,293,218],[1428,535,238,127,293,218],[1666,535,237,126,294,218],[0,663,237,126,294,218],[237,663,238,126,293,218],[475,663,238,126,293,218],
    [713,663,238,128,293,218],[951,663,238,128,293,218],[1189,663,238,126,293,218],[1427,663,238,127,293,218],[1665,663,243,126,293,218],[0,791,238,127,293,218],
    [238,791,238,127,293,218],[476,791,238,127,293,218],[714,791,238,127,293,218],[952,791,238,127,293,218],[1190,791,238,127,293,218],[1428,791,238,126,293,218],
    [1666,791,238,126,293,218],[0,918,239,123,291,222],[239,918,239,123,291,222],[478,918,239,123,291,222],[717,918,239,123,291,222],[956,918,239,123,291,222],
    [1195,918,239,123,291,222],[1434,918,239,123,291,222],[1673,918,239,124,291,222],[0,1042,239,124,291,222],[239,1042,239,124,291,222],[478,1042,239,124,291,222],
    [717,1042,239,124,291,222],[956,1042,239,124,291,222],[1195,1042,239,124,291,222],[1434,1042,239,124,291,222],[1673,1042,239,124,291,222],[0,1166,239,123,291,222],
    [239,1166,239,123,291,222],[478,1166,226,158,302,189],[704,1166,226,158,302,189],[930,1166,266,160,297,186],[1196,1166,267,163,416,184],[1463,1166,262,141,536,223],
    [1725,1166,254,211,616,227],[0,1377,255,212,693,325],0,0,0,0,
    0,0,0,0,0,0
  ];
  const U = { x0: 288, y0: 184, x1: 948, y1: 537 };        // box that holds every frame
  const REST = { right: 531, bottom: 345 };                  // where the resting cat's head ends and its belly touches the line
  const K = 0.0108;                                          // em of the title per pixel of the drawing
  const atlas = new Image(); atlas.src = 'img/animals/cat-atlas.png';
  const cv = document.createElement('canvas');
  cv.className = 'an-cat'; cv.setAttribute('aria-hidden', 'true');
  cv.width = U.x1 - U.x0; cv.height = U.y1 - U.y0;
  cv.style.cssText = `width:${cv.width * K}em;height:${cv.height * K}em;left:${(U.x0 - REST.right) * K - 0.05}em;bottom:${0.1 - (U.y1 - REST.bottom) * K}em`;
  spot.prepend(cv);
  const ctx = cv.getContext('2d');
  let shown = -2;
  const drawCat = t => {
    const i = Math.min(FRAMES.length, Math.floor(t * FPS));
    if (i === shown) return;
    shown = i; ctx.clearRect(0, 0, cv.width, cv.height);
    const f = FRAMES[i];
    if (f) ctx.drawImage(atlas, f[0], f[1], f[2], f[3], f[4] - U.x0, f[5] - U.y0, f[2], f[3]);
  };

  /* ---------- the word: [start, duration, value] per property; each move starts from where the last one ended ---------- */
  const WORD = {
    x: [[1.9, .1, 5], [2.2, .3, 10], [3.2, .1, 12], [3.5, .3, 17], [4, .1, 20], [4.3, .5, 30], [5.7, .1, 70], [5.9, .5, 90]],
    rotation: [[4.8, .1, 10], [5.7, .1, 60], [5.8, .1, 120], [5.9, .1, 270]],
    y: [[5.8, .5, 50], [5.9, .5, 550]],
    opacity: [[5.7, .5, 0]],
  };
  const BACK = 7.8, TOTAL = 8.8;   // then "idioms" drops back from above
  const ease = p => 1 - (1 - p) * (1 - p);
  const value = (steps, from, t) => {
    const on = steps.filter(s => s[0] <= t);
    return on.reduce((v, s, i) => {
      const until = i + 1 < on.length ? on[i + 1][0] : t;
      return v + (s[2] - v) * ease(Math.min(1, (until - s[0]) / s[1]));
    }, from);
  };
  const PX = 2.5 / 240;   // demo pixels -> em of the title
  const draw = t => {
    const v = (p, from) => value(WORD[p], from, t);
    word.style.transform = `translate(${v('x', 0) * PX}em, ${v('y', 0) * PX}em) rotate(${v('rotation', 0)}deg)`;
    word.style.opacity = v('opacity', 1);
    if (t >= BACK) {
      const p = ease(Math.min(1, t - BACK));
      word.style.transform = `translateY(${(p - 1) * 1.6}em)`;
      word.style.opacity = p;
    }
    drawCat(t);
  };

  let raf = 0;
  const stop = () => { cancelAnimationFrame(raf); raf = 0; word.style.transform = ''; word.style.opacity = ''; cv.classList.remove('on'); ctx.clearRect(0, 0, cv.width, cv.height); shown = -2; };
  const start = () => {
    stop(); cv.classList.add('on');
    const go = () => {
      const t0 = performance.now();
      const tick = now => {
        const t = Math.max(0, (now - t0) / 1000);
        if (t >= TOTAL) { stop(); return; }
        draw(t);
        raf = requestAnimationFrame(tick);
      };
      draw(0);
      raf = requestAnimationFrame(tick);
    };
    atlas.complete ? go() : atlas.addEventListener('load', go, { once: true });   // the picture is ready before the first frame
  };

  // play when the title comes into view; again only after leaving the page
  let played = false;
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !played) { played = true; start(); }
    else if (!e.isIntersecting && !spread.classList.contains('current')) { played = false; stop(); }
  }, { threshold: .6 }).observe(spot.closest('h1'));
  addEventListener('beforeprint', stop);
})();
