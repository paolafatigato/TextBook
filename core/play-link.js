// Links from the games page (games/index.html) that open a game of the book on its own:
//   index.html#play=sp-like:R/sports-day-race → the link "Sports Day race" of the Games list, on that spread
//   index.html#play=grammar-poker             → a game of the Games list with no page of its own
//   index.html#play=teacher/Four%20corners    → a game for the teacher (only a signed-in teacher can open it)
// The book is not shown: behind the game there is only a "stage" with "Play", "All games" and "Open the textbook",
// which is what is left when the game is closed. A game opens even if its page of the book is not open yet
// (not the games for the teacher, and not the ones in CLOSED).
(() => {
  'use strict';
  const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const wait = ms => new Promise(r => setTimeout(r, ms));
  // these follow the visibility of their page, as in the book (they carry the names of the classes)
  const CLOSED = ['villain-2a-2b'];
  // pages and sign-in arrive from the cloud a moment after the page
  async function until(test) {
    for (let i = 0; i < 24; i++) { if (test()) return true; await wait(250); }
    return test();
  }
  function read(hash) {
    const m = hash.match(/^#play=(.+)$/);
    if (!m) return null;
    let key;
    try { key = decodeURIComponent(m[1]); } catch { return null; }
    const cut = key.indexOf('/');
    return { hash, where: cut < 0 ? '' : key.slice(0, cut), name: key.slice(cut + 1) };
  }

  let stage = null, game = null;
  function showStage() {
    if (!stage) {
      stage = document.createElement('div');
      stage.className = 'game-stage';
      stage.innerHTML = `<nav class="sheet-bar" aria-label="Game">
          <a href="games/" data-all>← All games</a><strong></strong>
          <span class="sheet-actions"><a href="#home" data-book>📖 Open the textbook</a></span></nav>
        <div class="gst-card"><p class="gst-icon" aria-hidden="true">🎮</p><h1></h1><p class="gst-msg" role="status"></p>
          <div class="gst-actions"><button type="button" data-play>▶ Play</button><button type="button" data-in hidden>Sign in</button>
          <a href="games/" data-all>All games</a></div></div>`;
      // "back" keeps the place where the reader was in the games page
      stage.querySelectorAll('[data-all]').forEach(a => a.addEventListener('click', e => {
        if (!/\/games\/(index\.html)?([?#]|$)/.test(document.referrer) || history.length < 2) return;
        e.preventDefault();
        history.back();
      }));
      stage.querySelector('[data-book]').addEventListener('click', () => {
        stage.remove();
        stage = null;
        document.body.classList.remove('game-solo');
      });
      stage.querySelector('[data-play]').addEventListener('click', () => start());
      stage.querySelector('[data-in]').addEventListener('click', () => window.book.signIn?.());
      document.body.classList.add('game-solo');
      document.body.append(stage);
      document.documentElement.classList.remove('solo-wait'); // the stage covers the book now
    }
  }
  const message = (text, signIn = false) => {
    if (!stage) return;
    stage.querySelector('.gst-msg').textContent = text;
    stage.querySelector('[data-in]').hidden = !signIn;
  };
  function title(name) {
    if (!stage) return;
    stage.querySelectorAll('strong, h1').forEach(e => { e.textContent = name; });
    document.title = `${name} · Online game | English Textbook`;
  }

  async function start() {
    const { where, name, hash } = game;
    message('Loading the game…');

    if (where === 'teacher') {
      await Promise.race([userReady, wait(6000)]);
      title(name);
      if (!await until(isTeacher)) { message('This game is for teachers. Sign in with your teacher account, then press Play.', true); return; }
      const b = document.createElement('button'); // teacher-games.js opens a game on a click on [data-tg-game]
      b.dataset.tgGame = name;
      b.hidden = true;
      document.body.append(b);
      b.click();
      b.remove();
      message('Press Play to start the game again.');
      return;
    }

    const closed = CLOSED.includes(name);
    if (closed) await Promise.race([userReady, wait(6000)]);
    if (where && !await until(() => { const s = PAGES.spread(where.split(':')[0]); return !!s && (!closed || canSee(s)); })) {
      message(closed ? 'This game is not open yet. Sign in, or ask your teacher.' : 'This game was not found.', closed);
      return;
    }
    const href = where ? '#p' + PAGES.of(where) : '#';
    const link = [...document.querySelectorAll('#gameList .topic-pages a')]
      .find(a => slug(a.textContent) === name && a.getAttribute('href') === href);
    if (!link) { message('This game was not found.'); return; }
    title(link.textContent.replace(/^[^\p{L}\p{N}]+/u, '').trim());
    // the games wait for their page of the book before they open: say that we are already there
    // (replaceState does not turn the pages, so also a page that is not open yet stays closed)
    if (where) history.replaceState(null, '', href);
    link.click();
    history.replaceState(null, '', hash); // a reload opens the game again
    message('Press Play to start the game again.');
  }

  function play() {
    const found = read(location.hash);
    if (!found) return;
    game = found;
    showStage();
    start();
  }

  // the stage covers the book at once; the game starts after "load", when every game has added its link
  if (read(location.hash)) { game = read(location.hash); showStage(); message('Loading the game…'); }
  window.addEventListener('load', () => setTimeout(play, 50));
  window.addEventListener('hashchange', play);
})();
