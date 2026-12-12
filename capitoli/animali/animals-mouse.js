/* Animals chapter: the mouse pointer is the author's mouse, wagging its tail (img/animals/mouse-run.png, 10 frames,
   made from Mouse_tail_moving.gif). It turns toward where you move it; the nose is the click point.
   Computer only. With reduced motion it stays the still picture set in the CSS (mouse-still.png). Never in print. */
(() => {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!document.querySelector('.spread.an-ch')) return;
  const mouse = document.createElement('div');
  mouse.className = 'an-mouse'; mouse.setAttribute('aria-hidden', 'true');
  mouse.innerHTML = '<b><i></i></b>';
  const body = mouse.firstChild;
  let angle = -120, ax = 0, ay = 0;                    // nose up-left to start, like an arrow pointer
  body.style.rotate = angle + 'deg';
  const hide = () => mouse.classList.remove('on');
  // the tail: a slow wag while the mouse moves, almost still when it stops
  let rest = 0;
  const wag = rate => body.firstChild.getAnimations?.().forEach(a => a.updatePlaybackRate(rate));

  const img = new Image();
  img.onload = () => {
    document.body.appendChild(mouse);
    document.documentElement.classList.add('an-mouse-live');   // only now is the normal pointer taken away
    document.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return hide();
      // shown where the CSS says "no pointer": the chapter pages, not on buttons, boxes to write in or stickers
      mouse.classList.toggle('on', e.target instanceof Element && getComputedStyle(e.target).cursor === 'none');
      mouse.style.translate = `${e.clientX}px ${e.clientY}px`;
      wag(1); clearTimeout(rest); rest = setTimeout(() => wag(.12), 250);
      const dx = e.clientX - ax, dy = e.clientY - ay;
      if (Math.hypot(dx, dy) < 8) return;
      ax = e.clientX; ay = e.clientY;
      angle += ((Math.atan2(dy, dx) * 180 / Math.PI - angle) % 360 + 540) % 360 - 180;   // the short way round
      body.style.rotate = angle + 'deg';
    });
    document.documentElement.addEventListener('pointerleave', hide);
    addEventListener('hashchange', hide);
    addEventListener('beforeprint', hide);
  };
  img.src = 'img/animals/mouse-run.png';
})();
