/* p.38 (spread own-adjectives): "That's its dinner". The fox walks in from the right edge of the page, takes the word
   "dinner" (on a little rectangle as green as its table row) in its mouth and stays there, paws on the line of the text.
   The word does not move until the fox grabs it (frame GRAB). It plays again every time the page is opened.
   img/fox/NNN.webp = the frames of "Dream 5.MP4" (12 fps): only the beige background and the lime rectangle are cut away,
   the drawing itself is the user's own, never redraw or outline it. Cropped to 1194×662 px of the 1920×1080 video from
   (668, 298). POSES = where the lime rectangle was in each frame
   [centre x, centre y, angle], in video px: the word goes there. The rectangle is see-through in the frames, so the
   word is drawn UNDER the fox and the muzzle stays on top of it. */
(() => {
  const POSES = [[740,943,0],[739,944,0.1],[739,944,0],[739,944,-0.1],[739,944,-0.1],[739,944,0],[739,944,0],[739,944,0],[739,944,0],[739,944,0],[739,944,0],[739,944,0],[739,944,0],[739,944,0],[739,944,0],[740,945,0],[740,945,0],[740,945,0],[740,945,0],[740,945,0],[740,945,0],[740,945,0],[740,945,0],[740,945,0],[740,945,0],[740,945,0],[740,945,0],[739,945,0.8],[739,945,0.8],[739,945,-1.4],[739,945,-1.4],[739,945,-1.4],[751,903,-9.8],[751,903,-9.9],[747,849,-1],[749,818,-0.1],[749,800,1.5],[749,776,1.4],[762,723,1.7],[801,681,2.5],[830,649,1.1],[846,631,1.2],[867,601,1.4],[867,601,1.4],[867,601,1.4],[867,601,1.4],[867,601,1.4],[867,601,1.4],[867,601,1.4],[867,601,1.4],[867,601,1.4],[867,601,1.4],[867,601,1.4],[867,601,1.4],[867,601,1.4],[867,601,1.4]];
  const BOX_X = 668, BOX_Y = 298, BOX_W = 1194, BOX_H = 662;
  const RECT_H = 75, GRAB = 32, PAWS = 939;   // height of the rectangle; first frame in the mouth; paws in the last frame
  const RECT_W = 183, CUT_X = 1856;       // width of the rectangle; right edge of the video picture (the fox is cut there)
  const FPS = 12, DELAY = 900, LAST = POSES.length - 1;
  const clamp = v => Math.max(0, Math.min(1, v));

  const setup = spread => {
    const word = spread.querySelector('.fox-word');
    if (!word) return;
    const page = word.closest('.page');
    const cv = document.createElement('canvas');
    cv.className = 'fox-cv';
    cv.setAttribute('aria-hidden', 'true');
    page.append(cv);

    const imgs = [];
    let loading = null, visible = false, raf = 0, timer = 0, frame = -1;
    const load = () => loading || (loading = Promise.all(POSES.map((_, n) => new Promise(res => {
      const im = new Image();
      im.onload = () => { imgs[n] = im; res(); };
      im.onerror = () => res();
      im.src = 'img/fox/' + String(n).padStart(3, '0') + '.webp?v=3';
    }))));

    const draw = () => {
      const pw = page.clientWidth, ph = page.clientHeight;
      if (!pw || frame < 0 || !imgs[frame]) return;
      let wx = word.offsetWidth / 2, wy = word.offsetHeight / 2;   // centre of the word in the sentence, page px
      for (let el = word; el && el !== page; el = el.offsetParent) { wx += el.offsetLeft; wy += el.offsetTop; }
      const s = 1.3 * word.offsetWidth / RECT_W;                   // page px for one video px
      const [px, py, deg] = POSES[frame], [sx, sy] = POSES[0];
      // while the video cuts the fox, the cut stays on the page edge; then he walks to his place
      const edge = (pw - (wx + (CUT_X - sx) * s)) * (1 - clamp((frame - 20) / 11));
      const enter = (1 - clamp(frame / 14)) * (CUT_X - 1320) * s;   // first steps: from outside the page
      const dx = edge + enter;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(pw * dpr), h = Math.round(ph * dpr);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      const ctx = cv.getContext('2d');
      ctx.clearRect(0, 0, w, h);
      ctx.imageSmoothingQuality = 'high';                          // keep the thin pencil line when scaled down
      // after the grab the fox settles down a little, until its paws are on the baseline of the sentence
      const fs = parseFloat(getComputedStyle(word).fontSize);
      const base = wy + fs * 0.34;
      const dy = (base - (wy + (PAWS - sy) * s)) * clamp((frame - GRAB) / 12);
      const held = frame >= GRAB;
      if (held) {                                                  // the word on its green rectangle, in the mouth
        const cs = getComputedStyle(word), row = word.closest('tr');
        const bg = row && getComputedStyle(row).backgroundColor;
        ctx.save();
        ctx.translate((wx + (px - sx) * s) * dpr, (wy + (py - sy) * s + dy) * dpr);
        ctx.rotate(deg * Math.PI / 180);
        const rw = (RECT_W + 6) * s * dpr, rh = (RECT_H + 4) * s * dpr;
        ctx.fillStyle = bg && bg !== 'rgba(0, 0, 0, 0)' ? bg : '#f4f9d3';
        ctx.fillRect(-rw / 2, -rh / 2, rw, rh);
        ctx.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + fs * dpr + 'px ' + cs.fontFamily;
        ctx.fillStyle = cs.color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(word.textContent, 0, 2 * dpr);
        ctx.restore();
      }
      spread.classList.toggle('fox-on', held);
      ctx.drawImage(imgs[frame], (wx + (BOX_X - sx) * s + dx) * dpr, (wy + (BOX_Y - sy) * s + dy) * dpr, BOX_W * s * dpr, BOX_H * s * dpr);

    };

    const reset = () => {
      clearTimeout(timer); cancelAnimationFrame(raf); raf = 0; frame = -1;
      cv.getContext('2d').clearRect(0, 0, cv.width, cv.height);
      spread.classList.remove('fox-on');
    };
    const play = () => {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) { frame = LAST; draw(); return; }
      const t0 = performance.now();
      const tick = now => {
        const n = Math.max(0, Math.min(LAST, Math.floor((now - t0) * FPS / 1000)));
        if (n !== frame) { frame = n; draw(); }
        raf = n < LAST ? requestAnimationFrame(tick) : 0;
      };
      raf = requestAnimationFrame(tick);
    };

    new IntersectionObserver(es => {
      const now = es.some(e => e.isIntersecting);
      if (now === visible) return;
      visible = now;
      reset();
      if (visible) load().then(() => { if (visible) { clearTimeout(timer); timer = setTimeout(play, DELAY); } });
    }, { threshold: 0.4 }).observe(page);
    new ResizeObserver(draw).observe(page);
  };

  const go = () => document.querySelectorAll('.spread[data-id="own-adjectives"]').forEach(setup);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
