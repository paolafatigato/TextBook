/* p. "Animal idioms": a kitten comes out and pushes the word "idioms" down; then the word falls back into place.
   Plays every time the page is opened or reloaded. Digital only: not with reduced motion, never in print.
   Cat drawing and moves adapted from a GSAP demo chosen by the author, here without libraries. */
(() => {
  const word = document.querySelector('.an-push');
  if (!word || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const spot = word.parentNode, spread = word.closest('.spread');

  spot.insertAdjacentHTML('afterbegin', `
  <svg class="an-cat" viewBox="0 0 207.68 163.77" preserveAspectRatio="none" aria-hidden="true">
    <circle data-k="backc" cx="76.86" cy="83.31" r="45.5"/>
    <circle data-k="frontc" cx="150.86" cy="83.31" r="45.5"/>
    <rect data-k="between" x="74.65" y="37.89" width="83.04" height="90.61"/>
    <circle data-k="head" cx="161.76" cy="52.75" r="45.92"/>
    <circle class="eye" data-k="eyel" cx="153.51" cy="46.5" r="8.25"/>
    <circle class="eye" data-k="eyer" cx="185.76" cy="46.5" r="8.25"/>
    <g data-k="ears">
      <polygon data-k="earl" points="132.76 19 132.76 0 149.55 8.81"/>
      <polygon data-k="earr" points="179.44 11.2 197 4.06 195.16 22.9"/>
    </g>
    <rect data-k="tail" x="-11" y="32.87" width="107" height="20" rx="9.58"/>
    <g data-k="backlegs">
      <path transform="translate(-1.58 -.92)" d="M74,124.85a6,6,0,0,0-4.7-7.07l-4.41-.89a6,6,0,0,0-7.07,4.7l-6.31,31.35a8.25,8.25,0,1,0,15.64,5,5.94,5.94,0,0,0,.44-1.33Z"/>
      <path transform="translate(-1.58 -.92)" d="M88.22,125.86a6,6,0,0,0-4.38-7.27l-4.37-1.08a6,6,0,0,0-7.27,4.38l-7.69,31a8.25,8.25,0,1,0,15.41,5.72,5.94,5.94,0,0,0,.5-1.31Z"/>
    </g>
    <g data-k="frontlegs">
      <path data-k="paw" d="M162.89,120.91a6,6,0,0,0-7.65-3.68L151,118.72a6,6,0,0,0-3.68,7.65l10.57,30.18a8.25,8.25,0,1,0,16-3.65,5.94,5.94,0,0,0-.3-1.37Z"/>
      <path transform="translate(-1.58 -.92)" d="M175.77,120.08a6,6,0,0,0-7.48-4l-4.31,1.3a6,6,0,0,0-4,7.48l9.22,30.62a8.25,8.25,0,1,0,16.17-2.94,5.94,5.94,0,0,0-.24-1.38Z"/>
    </g>
  </svg>`);
  const cat = spot.querySelector('.an-cat');
  const el = { cat, word };
  cat.querySelectorAll('[data-k]').forEach(n => { el[n.dataset.k] = n; });

  /* ---------- a very small timeline (same positions as GSAP: "label+=0.1", "+=0.5") ---------- */
  const tracks = {}, labels = {};
  let end = 0;
  const track = (k, p) => ((tracks[k] ||= {})[p] ||= { from: p.startsWith('scale') || p === 'opacity' ? 1 : 0, steps: [] });
  const set = (k, v) => Object.entries(v).forEach(([p, n]) => { track(k, p).from = n; });
  const at = pos => {
    if (pos === undefined) return end;
    const [, name, sign, num] = pos.match(/^\s*([a-z]*)\s*(?:([+-]?)=\s*(-?[\d.]+))?$/i);
    return (name ? labels[name] : end) + (num ? (sign === '-' ? -num : +num) : 0);
  };
  const to = (keys, d, v, pos) => {
    const s = at(pos);
    keys.split(' ').forEach(k => Object.entries(v).forEach(([p, n]) => track(k, p).steps.push({ s, d, v: n })));
    end = Math.max(end, s + d);
  };
  const label = name => { labels[name] = end; };
  const HEAD = 'head eyel eyer ears';

  // starting pose: a little crouched cat
  set('cat', { opacity: 0 });
  set('head', { x: 30, y: 20 }); set('eyel', { x: 30, y: 20 }); set('eyer', { x: 30, y: 20 }); set('ears', { x: 30, y: 20 });
  set('backc', { x: 40, y: 35 }); set('frontc', { x: 10, y: 35 }); set('between', { x: 45, y: 35, scaleX: .5 });
  set('tail', { x: 30, y: 110 }); set('backlegs', { x: 50, y: 55, rotation: -100 }); set('paw', { x: -1.58, y: -.92 });

  to('cat', .3, { opacity: 1 }, '+=0.4');
  to(HEAD, .2, { x: 30, y: 45 }, '+=0.2');
  label('twink');
  to('eyel eyer', .1, { scaleY: .1, y: 55 }, 'twink');
  to('eyel eyer', .1, { scaleY: 1, y: 45 }, 'twink+=0.1');
  to('earl', .1, { x: -5, y: 8, rotation: -20 }, 'twink+=0.1');
  to('earr', .1, { x: -15, y: 16, rotation: -60 }, 'twink+=0.1');
  // paw pats: the word slides a bit more each time (word values are the demo's pixels)
  const pat = (x, extra, pos) => to('paw', .1, { x, y: 35, rotation: -60, ...extra }, pos);
  pat(15, {}, '+=0.5'); to('word', .1, { x: 5 }); pat(5); pat(15); to('word', .3, { x: 10 }); pat(-5);
  pat(25, {}, '+=0.5'); to('word', .1, { x: 12 }); pat(5); pat(25); to('word', .3, { x: 17 }); pat(-5);
  pat(35); to('word', .1, { x: 20 }); pat(-5); to('paw', .1, { x: 30, y: 30, rotation: -60, scaleY: 1.2 });
  to('word', .5, { x: 30 }); to('word', .1, { rotation: 10 }); pat(-15, { scaleY: 1 });
  // wiggle before the big push
  label('wiggle');
  to(HEAD, .1, { y: 48 }, 'wiggle');
  to('earl', .1, { x: -5, y: 10, rotation: -20 }, 'wiggle');
  to('earr', .1, { x: -15, y: 18, rotation: -60 }, 'wiggle');
  to('backc', .1, { x: 40, y: 30 }, 'wiggle-=0.2');
  to('backc', .1, { x: 37, y: 30 }, 'wiggle-=0.1');
  to('backc', .1, { x: 40, y: 35 }, 'wiggle');
  for (let i = 0; i < 2; i++) { to('backc', .1, { x: 40, y: 30 }); to('backc', .1, { x: 37, y: 30 }); to('backc', .1, { x: 40, y: 35 }); }
  // down goes "idioms"
  label('push');
  to('paw', .1, { x: 30, y: 35, rotation: -60, scaleY: 1.25 }, 'push-=0.1');
  to('word', .1, { rotation: 60, x: 70 }, 'push');
  to('word', .5, { y: 50 }, 'push+=0.1');
  to('word', .1, { rotation: 120 }, 'push+=0.1');
  to('word', .1, { rotation: 270 }, 'push+=0.2');
  to('word', .5, { y: 550, x: 90 }, 'push+=0.2');
  to('word', .5, { opacity: 0 }, 'push');
  pat(-15, { scaleY: 1 });
  // the cat jumps away
  label('jump');
  to(HEAD, .1, { y: 5 }, 'jump');
  to('frontc', .1, { x: 5, y: 15 }, 'jump');
  to('between', .1, { x: 25, y: 38, rotation: -25 }, 'jump');
  to('paw', .1, { x: 0, y: 0, rotation: 0 }, 'jump');
  to('tail', .1, { x: 20, y: 115, rotation: -10 }, 'jump');
  to('frontlegs', .1, { y: -20 }, 'jump+=0.1');
  to(HEAD, .1, { x: 75, y: 5 }, 'jump+=0.2');
  to('frontc', .1, { x: 55, y: 5 }, 'jump+=0.2');
  to('between', .1, { scaleX: 1, x: 45, y: 25, rotation: -15 }, 'jump+=0.2');
  to('backc', .1, { x: 50, y: 25 }, 'jump+=0.2');
  to('backlegs', .1, { x: 70 }, 'jump+=0.2');
  to('frontlegs', .1, { x: 250, y: 5, rotation: -45 }, 'jump+=0.3');
  to('frontc', .1, { x: 250 }, 'jump+=0.3');
  to('backc', .1, { x: 250, y: 0 }, 'jump+=0.3');
  to('between', .1, { x: 255, y: 0, scaleX: 1, rotation: 4 }, 'jump+=0.3');
  to(HEAD, .1, { x: 275 }, 'jump+=0.3');
  to('tail', .1, { x: 230, y: 25, rotation: 15 }, 'jump+=0.3');
  to('backlegs', .1, { x: 250, y: -25, rotation: 45 }, 'jump+=0.3');
  [[.4, 0], [.5, 1]].forEach(([t, i]) => {
    const p = `jump+=${t}`, dx = i * 80, dy = i * 100;
    to('frontlegs', .1, { x: 340 + dx, y: 105 + dy, rotation: -15 }, p);
    to('frontc', .1, { x: 340 + dx, y: 105 + dy }, p);
    to('backc', .1, { x: 350 + dx, y: 60 + dy }, p);
    to('between', .1, { x: 380 + dx, y: 70 + dy, scaleX: 1, rotation: 35 }, p);
    to(HEAD, .1, { x: 385 + dx, y: 125 + dy }, p);
    to('tail', .1, { x: 370 + dx, y: 50 + dy, rotation: 35 }, p);
    to('backlegs', .1, { x: 350 + dx, y: 5 + dy * .9, rotation: 95 }, p);
  });
  to('cat', .5, { opacity: 0 }, 'jump+=0.3');
  const BACK = end + .5, TOTAL = BACK + 1;   // then "idioms" drops back from above

  const ease = p => 1 - (1 - p) * (1 - p);
  const value = (tr, t) => {
    const steps = tr.steps.filter(x => x.s <= t);
    return steps.reduce((v, st, i) => {
      const until = i + 1 < steps.length ? steps[i + 1].s : t;
      return v + (st.v - v) * ease(Math.min(1, (until - st.s) / st.d));
    }, tr.from);
  };
  Object.values(tracks).forEach(props => Object.values(props).forEach(tr => tr.steps.sort((a, b) => a.s - b.s)));

  const PX = 2.5 / 240;   // demo pixels -> em of the title (the cat is 2.5em wide, 240px in the demo)
  const draw = t => {
    Object.entries(tracks).forEach(([k, props]) => {
      const v = p => props[p] ? value(props[p], t) : (p.startsWith('scale') || p === 'opacity' ? 1 : 0);
      const u = k === 'word' ? PX : 1, unit = k === 'word' ? 'em' : 'px';
      el[k].style.transform = `translate(${v('x') * u}${unit}, ${v('y') * u}${unit}) rotate(${v('rotation')}deg) scale(${v('scaleX')}, ${v('scaleY')})`;
      el[k].style.opacity = v('opacity');
    });
    if (t >= BACK) {
      const p = ease(Math.min(1, t - BACK));
      word.style.transform = `translateY(${(p - 1) * 1.6}em)`;
      word.style.opacity = p;
    }
  };
  const clear = () => Object.values(el).forEach(n => { n.style.transform = ''; n.style.opacity = ''; });

  let raf = 0;
  const stop = () => { cancelAnimationFrame(raf); raf = 0; clear(); cat.classList.remove('on'); };
  const start = () => {
    stop(); cat.classList.add('on');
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

  // play when the title comes into view; again only after leaving the page
  let played = false;
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !played) { played = true; start(); }
    else if (!e.isIntersecting && !spread.classList.contains('current')) { played = false; stop(); }
  }, { threshold: .6 }).observe(spot.closest('h1'));
  addEventListener('beforeprint', stop);
})();
