// STORY ROOMS in the book (folder story-rooms/): sets of story-solitaire stories about one chapter (Greek myths, Alice, Shakespeare).
// A room opens right here, in a full-screen frame on top of the book (not on the Soliterary site, which is an app for everybody):
// the pupil's conquered stories are kept in the book's saved answers (story-rooms/book-link.js), so they follow the account.
//  - SOLITERARY.rooms: id, emoji, name, colour, `chapters` (the chapter's first spread = `start` in contents.js). The ids of the stories are in story-rooms/rooms.js.
//  - the home Games pill is a drop-down made from it (home-puzzles.js).
//  - the toolbar button for PUPILS: on the pages of a chapter that has a room, a round button opens it.
// RULE of the toolbar: buttons for pupils sit just LEFT of the "Page" box (#pupilBtns, with the * of the writing challenges);
// buttons for the teacher sit on the LEFT, next to the chapter name (#asideBtns, script.js).
window.SOLITERARY = {
  site: 'https://paolafatigato.github.io/Soliterary/index.html#home',      // the public app (for everybody, outside the school)
  rooms: [
    { id: 'greek', emoji: '🏛️', name: 'Greek Myths Room', color: '#2e7db8', chapters: ['greek-gods'] },
    { id: 'alice', emoji: '🐇', name: 'Wonderland Room', color: '#8e3db5', chapters: ['alice-reading'] },
    { id: 'shakespeare', emoji: '🎭', name: 'Shakespeare Room', color: '#b23a48', chapters: ['shk-meet', 'rj-verona', 'mb-intro'] },
  ],
};

// open a room inside the book / close it
window.openStoryRoom = id => {
  const r = window.SOLITERARY.rooms.find(x => x.id === id); if (!r) return;
  window.closeStoryRoom();
  const ov = document.createElement('div');
  ov.id = 'storyRoom'; ov.className = 'story-room';
  ov.innerHTML = `<iframe title="${r.name}" src="story-rooms/index.html?set=${encodeURIComponent(id)}" allow="fullscreen"></iframe>`;
  document.body.append(ov);
  document.body.classList.add('story-room-open');
};
window.closeStoryRoom = () => { document.getElementById('storyRoom')?.remove(); document.body.classList.remove('story-room-open'); };

(() => {
  const box = document.getElementById('pupilBtns'); if (!box) return;
  const paint = () => {
    box.innerHTML = ''; box.hidden = true;
    if (typeof spreads === 'undefined' || typeof chapterOf === 'undefined') return;
    if (typeof home !== 'undefined' && home && !home.hidden) return;
    // a page's own games: data-bar="which:emoji:tip|…" on the spread (which = the data-ft of the Future games)
    const bar = (spreads[current].dataset.bar || '').split('|').filter(Boolean);
    bar.forEach(item => {
      const [ft, emoji, ...tip] = item.split(':');
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'aside-btn room'; b.textContent = emoji; b.style.background = '#1d1035'; b.dataset.ft = ft;
      b.dataset.tip = tip.join(':'); b.setAttribute('aria-label', b.dataset.tip);
      box.append(b);
    });
    box.hidden = !bar.length;
    const ch = chapterOf.get(spreads[current]); if (!ch || !ch.start) return;
    const rooms = window.SOLITERARY.rooms.filter(r => r.chapters.includes(ch.start));
    rooms.forEach(r => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'aside-btn room'; b.textContent = r.emoji; b.style.background = r.color;
      b.dataset.tip = 'Story room: ' + r.name; b.setAttribute('aria-label', b.dataset.tip);
      b.onclick = () => window.openStoryRoom(r.id);
      box.append(b);
    });
    // a chapter's own games (window.BAR_GAMES, added by the game's script, e.g. dragon-game.js)
    (window.BAR_GAMES || []).filter(g => g.chapters.includes(ch.start)).forEach(g => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'aside-btn room'; b.textContent = g.emoji; b.style.background = g.color;
      b.dataset.tip = g.name; b.setAttribute('aria-label', g.name);
      b.onclick = g.open;
      box.append(b);
    });
    box.hidden = !box.children.length;
  };
  document.addEventListener('spreadchange', paint);
  window.addEventListener('hashchange', () => setTimeout(paint, 60));
  setTimeout(paint, 900);
})();
