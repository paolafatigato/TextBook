// Sarabanda (LyricSwap) in a window of the book: capitoli/musica/sarabanda/index.html is a copy of the standalone site.
// Opens from the mp3 key on [mus-guess:R] (data-mus-sara) and from the pill "Music" of the Games list (window.MUS_SARA.open()).
(function () {
  'use strict';
  let box = null, frame = null;
  function build() {
    box = document.createElement('div');
    box.className = 'mu-modal mu-sara';
    box.hidden = true;
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'Sarabanda');
    box.innerHTML = '<div class="mu-box mu-sara-box"><div class="mu-top"><span class="ttl">Sarabanda · guess the song</span>' +
      '<a class="mu-sara-tab" href="capitoli/musica/sarabanda/index.html" target="_blank" rel="noopener">open in a tab</a>' +
      '<button type="button" data-x>✕ Close</button></div><iframe title="Sarabanda" loading="lazy"></iframe></div>';
    document.body.appendChild(box);
    frame = box.querySelector('iframe');
    box.querySelector('[data-x]').addEventListener('click', close);
    box.addEventListener('click', e => { if (e.target === box) close(); });
  }
  function open() {
    if (!box) build();
    if (!frame.getAttribute('src')) frame.src = 'capitoli/musica/sarabanda/index.html';
    box.hidden = false;
    setTimeout(() => frame.focus(), 50);
  }
  function close() { if (box) box.hidden = true; }
  // while the window is open the keys must not turn the pages of the book
  document.addEventListener('keydown', e => {
    if (!box || box.hidden) return;
    if (e.key === 'Escape') { close(); e.stopImmediatePropagation(); return; }
    e.stopImmediatePropagation();
  }, true);
  document.addEventListener('click', e => { if (e.target.closest('[data-mus-sara]')) { e.preventDefault(); open(); } });
  window.MUS_SARA = { open, close };
})();
