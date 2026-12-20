// The Games list on the home page: the chapters that have no pill of their own in the script of their games.
// (School trip is here too; Jobs, Witch hunt, Emotions, Sports, Personality and Present simple make theirs; script.js puts all the pills in the order of the book.)
// A link goes to the page of the game. If it has `open`, the pop-up of the game opens when the page is there;
// without it the game is on the page itself (the maze, the house).
window.addEventListener('load', () => {
  const list = document.getElementById('gameList');
  if (!list || typeof PAGES === 'undefined') return;
  const pills = [
    { title: 'Owners & animals', color: '#8fb82e', games: [['🧭 Possessive maze', 'own-mistakes:R']] },
    { title: 'Home', color: '#c9de3c', games: [['🛋️ Decorate the house', 'home-vocab:R']] },
    { title: 'Romeo &amp; Juliet', color: '#d6334f', games: [
      ['⚡ Speed round', 'rj-verona', () => window.RJ_GAMES?.open('speed')],
      ['🎯 The final choice', 'rj-verona', () => window.RJ_GAMES?.open('choice')],
      ['🃏 Memory pairs', 'rj-verona', () => window.RJ_GAMES?.open('memory')],
      ['🌹 The falling rose', 'rj-verona', () => window.RJ_GAMES?.open('rose')],
    ] },
    { title: 'School trip', color: '#f06054', games: [['✈️ Travel Agent', 'trip-budget', () => window.TRIP_AGENCY?.open()]] },
    { title: 'Experiences', color: '#3a7a41', games: [['🍻 Never have I ever', 'xp-find', () => window.XP_NEVER?.open()]] },
    { title: 'Music', color: '#c43a8f', games: [/* ['🎵 Name that tune', 'mus-guess', () => window.MUS_GAME?.open()], */ ['🎤 Sarabanda', 'mus-guess', () => window.MUS_SARA?.open()]] },
    { title: 'Orwell', color: '#262626', games: [
      ['🎯 Who am I?', 'af-rules', () => window.ORWELL_GAMES?.open('who')],
      ['🃏 Memory: Farm &amp; history', 'af-rules', () => window.ORWELL_GAMES?.open('memory')],
      ['🎰 Silly sentence machine', 'af-anthem', () => window.ORWELL_GAMES?.open('silly')],
      ['🎤 Rhyme time', 'af-beasts', () => window.ORWELL_GAMES?.open('couplets')],
      ['🔔 Rhyme or not?', 'af-beasts', () => window.ORWELL_GAMES?.open('rhymeyn')],
      ['🃏 Rhyme match', 'af-anthem', () => window.ORWELL_GAMES?.open('rhymematch')],
      ['🎼 Anthem puzzle', 'af-beasts', () => window.ORWELL_GAMES?.open('verses')],
      ['🐷 Animal Farm Cards', 'af-rules', openFarmCards],
    ] },
  ];
  // Animal Farm Cards (folder farm-cards/): the card game vs Robo, in a new browser tab
  function openFarmCards() { window.open('farm-cards/index.html', '_blank'); }
  openFarmCards.direct = true; // opens at once on the click (a tab opened later would be blocked by the browser)
  pills.forEach(({ title, color, games }) => {
    const pill = document.createElement('details');
    pill.className = 'game-topic';
    pill.style.setProperty('--c', color);
    pill.innerHTML = `<summary>${title} <small>${games.length}</small></summary><div class="topic-pages">${games.map(([t, where], i) =>
      `<a href="#p${PAGES.of(where)}" data-hp="${i}">${t}</a>`).join('')}</div>`;
    list.append(pill);
    document.addEventListener('click', e => { if (!e.target.closest('#gameList')) pill.open = false; });
    pill.querySelectorAll('[data-hp]').forEach(a => {
      const run = games[+a.dataset.hp][2];
      if (!run) return; // the game is on the page: the link only goes there
      a.addEventListener('click', e => {
        e.preventDefault();
        pill.open = false;
        if (run.direct) { run(); return; }
        if (location.hash === a.getAttribute('href')) { run(); return; }
        document.addEventListener('spreadchange', run, { once: true });
        location.hash = a.getAttribute('href');
      });
    });
  });
  // Soliterary (the standalone site, repo Soliterary): the story solitaire with login, conquered stories, trophies and theme rooms (Greek myths, Alice, Shakespeare...); a link to its home, in a new tab.
  // The old in-book copy (folder story-solitaire/) is still there for the teacher's class game, but the home button goes to the site.
  const solitaire = document.createElement('details');
  solitaire.className = 'game-topic';
  solitaire.style.setProperty('--c', '#3e8e4b');
  // a drop-down: Play (the public site) or one of the story rooms, which open inside the book (core/pupil-links.js has the list)
  const SOL = window.SOLITERARY;
  solitaire.innerHTML = '<summary>Soliterary <small>' + (SOL.rooms.length + 1) + '</small></summary><div class="topic-pages"><a href="' + SOL.site + '" target="_blank" rel="noopener">▶ Play</a>' +
    SOL.rooms.map(r => '<a href="#" data-story-room="' + r.id + '">' + r.emoji + ' ' + r.name + '</a>').join('') + '</div>';
  solitaire.addEventListener('click', e => { const a = e.target.closest('[data-story-room]'); if (!a) return; e.preventDefault(); solitaire.open = false; window.openStoryRoom(a.dataset.storyRoom); });
  list.append(solitaire);
  document.addEventListener('click', e => { if (!e.target.closest('#gameList')) solitaire.open = false; });
  // Error Breaker (folder error-breaker/): sentences fall, shoot the mistake and fix it; the mistakes are the folders of auction-data.js (Jobs, Summer, ...)
  const breaker = document.createElement('details');
  breaker.className = 'game-topic';
  breaker.style.setProperty('--c', '#7a4fb5');
  breaker.innerHTML = '<summary>Error Breaker <small>1</small></summary><div class="topic-pages"><a href="error-breaker/index.html" target="_blank" rel="noopener">🧱 Error Breaker</a></div>';
  list.append(breaker);
  document.addEventListener('click', e => { if (!e.target.closest('#gameList')) breaker.open = false; });
  // Paradigm Drop (folder paradigm-drop/): a story line with a gap, catch the right verb form; mistakes freeze the corrected line at the top
  const drop = document.createElement('details');
  drop.className = 'game-topic';
  drop.style.setProperty('--c', '#f06054');
  drop.innerHTML = '<summary>Paradigm Drop <small>1</small></summary><div class="topic-pages"><a href="paradigm-drop/index.html" target="_blank" rel="noopener">🧺 Paradigm Drop</a></div>';
  list.append(drop);
  document.addEventListener('click', e => { if (!e.target.closest('#gameList')) drop.open = false; });
  // Verb Telephone (folder paradigm-phone/): practice rounds alone at home, and the class game (the pupils write the code of the teacher's room)
  const phone = document.createElement('details');
  phone.className = 'game-topic';
  phone.style.setProperty('--c', '#0b4e87');
  phone.innerHTML = '<summary>Verb Telephone <small>1</small></summary><div class="topic-pages"><a href="paradigm-phone/index.html?practice" target="_blank" rel="noopener">📞 Verb Telephone</a></div>';
  list.append(phone);
  document.addEventListener('click', e => { if (!e.target.closest('#gameList')) phone.open = false; });
  // Word Flight (folder word-flight/): every column is a word; touch the words of the level (fruit, verbs, adjectives...), fly past the others
  const flight = document.createElement('details');
  flight.className = 'game-topic';
  flight.style.setProperty('--c', '#8e3db5');
  flight.innerHTML = '<summary>Word Flight <small>1</small></summary><div class="topic-pages"><a href="word-flight/index.html" target="_blank" rel="noopener">🐦 Word Flight</a></div>';
  list.append(flight);
  document.addEventListener('click', e => { if (!e.target.closest('#gameList')) flight.open = false; });
  // Place Quest (folder place-quest/): side-scrolling game about prepositions of place
  const quest = document.createElement('details');
  quest.className = 'game-topic';
  quest.style.setProperty('--c', '#3e7d3c');
  quest.innerHTML = '<summary>Place Quest <small>1</small></summary><div class="topic-pages"><a href="place-quest/index.html" target="_blank" rel="noopener">🧭 Place Quest</a></div>';
  list.append(quest);
  document.addEventListener('click', e => { if (!e.target.closest('#gameList')) quest.open = false; });
  list.addEventListener('toggle', e => {
    if (e.target.open) list.querySelectorAll('.game-topic').forEach(o => { if (o !== e.target) o.open = false; });
  }, true);
  window.hideClosedGames?.(); // hide a pill whose page is not open to the students
});
