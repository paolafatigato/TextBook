// The card carousel of [mus-guess:L]: click a card (or the arrows) and the songs scroll; the English words appear below.
(function () {
  'use strict';
  const host = document.querySelector('[data-mus-car]');
  const songs = window.MUSIC_FREE;
  if (!host || !songs || !songs.length) return;
  const n = songs.length;
  let cur = 0, timer = null;
  const yt = q => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q);

  host.innerHTML = '<div class="mu-car-stage">' + songs.map((s, i) =>
    `<button type="button" class="mu-car-card" data-i="${i}" aria-label="${s.title}"><span class="cov" style="--a:${s.g[0]};--b:${s.g[1]}"><i>${s.icon}</i></span><span class="lab"><b>${s.title}</b><small>${s.by}</small></span></button>`).join('') + '</div>' +
    '<div class="mu-car-words"><h4></h4><p></p><a target="_blank" rel="noopener" class="screen-only">listen on YouTube</a></div>' +
    '<div class="mu-car-bar screen-only"><button type="button" data-a="prev" aria-label="Previous song">⏮</button><button type="button" data-a="play" aria-label="Play: change song automatically">▶</button><button type="button" data-a="next" aria-label="Next song">⏭</button>' +
    '<span class="now"><b></b><i><u></u></i></span></div>';
  const cards = [...host.querySelectorAll('.mu-car-card')];
  const h4 = host.querySelector('.mu-car-words h4'), p = host.querySelector('.mu-car-words p'), link = host.querySelector('.mu-car-words a');
  const nowB = host.querySelector('.now b'), prog = host.querySelector('.now u'), playBtn = host.querySelector('[data-a="play"]');

  function show(i) {
    cur = (i + n) % n;
    cards.forEach((c, k) => {
      let d = k - cur;
      if (d > n / 2) d -= n; if (d < -n / 2) d += n;
      c.dataset.pos = Math.abs(d) > 2 ? 'x' : String(d);
      c.tabIndex = d === 0 ? 0 : -1;
    });
    const s = songs[cur];
    h4.textContent = s.title;
    p.innerHTML = s.lines.length ? s.lines.map(l => `<span>${l}</span>`).join('') : '<span class="empty">…</span>';
    link.href = yt(s.title + ' ' + s.by.split('·')[0].trim());
    nowB.textContent = s.title;
    prog.style.animation = 'none'; void prog.offsetWidth; prog.style.animation = '';
  }
  function stop() { clearInterval(timer); timer = null; host.classList.remove('playing'); playBtn.textContent = '▶'; }
  function play() {
    if (timer) return stop();
    host.classList.add('playing'); playBtn.textContent = '❚❚';
    timer = setInterval(() => show(cur + 1), 6000);
  }
  host.addEventListener('click', e => {
    const c = e.target.closest('.mu-car-card'); if (c) { stop(); show(+c.dataset.i); return; }
    const a = e.target.closest('[data-a]'); if (!a) return;
    if (a.dataset.a === 'play') play(); else { stop(); show(cur + (a.dataset.a === 'next' ? 1 : -1)); }
  });
  host.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.stopPropagation(); e.preventDefault(); stop(); show(cur + (e.key === 'ArrowRight' ? 1 : -1)); }
  });
  show(0);
})();
