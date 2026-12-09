/**
 * SOLITERARY - THEME ROOMS: a room is a small set of stories about one subject (a chapter of the textbook, an author...).
 * In a room the game draws its 4 stories only from the room's list, and the stories you conquer there are kept in your account (cloud.js).
 * When ALL the stories of a room are conquered, a big "master" trophy opens.
 * (Not to be confused with the code rooms of Profile > Rooms, where friends play the same deal.)
 *
 * To make a room: add a block to ROOMS. ids = story ids (stories.js / classics.js / chapters.js). symbols = small emoji that decorate the room.
 *   game.html?set=<id>   plays that room.   index.html#themes   is the page with all the rooms.
 */
(() => {
  const ROOMS = [
    { id: 'greek', name: 'Greek Myths Room', emoji: '🏛️', color: '#2e7db8', dark: '#164f7e', tint: '#d6ecf8', chapter: 'Greek mythology',
      blurb: 'Myths in the present simple: gods, fire and a headache.', master: 'Master of Olympus',
      symbols: ['🏛️', '🏺', '⚡', '🦉', '🫒', '🔱'],
      ids: ['persephone', 'prometheus', 'orpheus-pres', 'zeus'] },
    { id: 'alice', name: 'Wonderland Room', emoji: '🐇', color: '#8e3db5', dark: '#4d1f6d', tint: '#eadcf5', chapter: 'Alice in Wonderland',
      blurb: 'Down the rabbit hole with Lewis Carroll.', master: 'Keeper of the Looking-Glass',
      symbols: ['🐇', '🫖', '🎩', '♠️', '🗝️', '🍄'],
      ids: ['rabbit', 'teaparty', 'croquet', 'mirror', 'tweedle', 'humpty'] },
    { id: 'shakespeare', name: 'Shakespeare Room', emoji: '🎭', color: '#b23a48', dark: '#6b1624', tint: '#f6dadd', chapter: 'Shakespeare',
      blurb: 'Tragedies and comedies, scene by scene.', master: 'Bard of the Globe',
      symbols: ['🎭', '🪶', '👑', '🗡️', '🌹', '💀'],
      ids: ['balcony', 'portia', 'lear', 'donkey', 'yorick', 'dagger', 'handkerchief', 'witches', 'sleepwalk', 'hamlet', 'caesar', 'midsummer', 'twelfth', 'tempest'] },
  ];

  const known = id => (window.STORIES || []).some(s => s.id === id);
  ROOMS.forEach(r => { r.ids = r.ids.filter(known); });
  const rooms = () => ROOMS.filter(r => r.ids.length);
  const get = id => ROOMS.find(r => r.id === id) || null;
  const roomsOf = sid => ROOMS.filter(r => r.ids.includes(sid));
  const conq = () => (window.Progress ? Progress.conquered() : []);
  // the state of a room for this player
  const state = r => { const c = new Set(conq()), s = new Set(window.Progress ? Progress.solved() : []); return { done: r.ids.filter(i => c.has(i)).length, open: r.ids.filter(i => s.has(i) && !c.has(i)).length, total: r.ids.length }; };
  // the room that the story that has just been conquered completes (only when it was the last one)
  const completedBy = sid => rooms().find(r => r.ids.includes(sid) && r.ids.every(i => conq().includes(i))) || null;
  // a faint pattern of the room's symbols, as a CSS background (for the table and the room page)
  const pattern = (r, opacity) => {
    const sy = r.symbols.slice(0, 6), cell = 150;
    const t = sy.map((e, i) => `<text x='${(i % 3) * 50 + 25}' y='${Math.floor(i / 3) * 75 + 50}' font-size='26' text-anchor='middle' transform='rotate(${i % 2 ? 14 : -12} ${(i % 3) * 50 + 25} ${Math.floor(i / 3) * 75 + 40})'>${e}</text>`).join('');
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${cell}' height='${cell}' opacity='${opacity || 0.12}'>${t}</svg>`;
    return `url(data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, "%27").replace(/\(/g, "%28").replace(/\)/g, "%29")})`;     // no quotes: it goes into style="..." attributes
  };

  // game.html?set=ID: a badge with the room, and the BACK of the face-down cards in the style of the room (like a poker deck)
  // the back of a card: the room's dark colour, a lattice of its symbols, a white frame and a medallion (style.css .card.back)
  const backImage = r => {
    const s = r.symbols, a = s[0], b = s[1] || a, c = s[2] || a, d = s[3] || b;
    const sy = (e, x, y, rot) => "<text x='" + x + "' y='" + y + "' font-size='15' text-anchor='middle' transform='rotate(" + rot + " " + x + " " + (y - 5) + ")'>" + e + "</text>";
    const svg = "<svg xmlns='http://www.w3.org/2000/svg' width='44' height='44'><path d='M0 22L22 0L44 22L22 44Z' fill='none' stroke='white' stroke-opacity='.22' stroke-width='1.2'/><g opacity='.9'>" + sy(a, 22, 27, 0) + "</g><g opacity='.8'>" + sy(b, 0, 5, -12) + sy(c, 44, 5, 12) + sy(d, 0, 49, 12) + sy(b, 44, 49, -12) + "</g></svg>";
    return 'url(data:image/svg+xml,' + encodeURIComponent(svg).replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29') + ')';
  };
  const setId = new URLSearchParams(location.search).get('set'), cur = setId && get(setId);
  if (cur) {
    const root = document.documentElement.style;
    root.setProperty('--back-dark', cur.dark || cur.color); root.setProperty('--back-img', backImage(cur)); root.setProperty('--back-em', "'" + cur.emoji + "'");
    document.addEventListener('DOMContentLoaded', () => {
      const b = document.querySelector('.brand'), t = document.getElementById('table');
      if (b) { const c = document.createElement('span'); c.className = 'room-chip'; c.style.cssText = 'margin-left:8px;padding:2px 10px;border-radius:99px;font:700 13px Nunito,sans-serif;background:' + cur.tint + ';color:' + cur.color + ';white-space:nowrap'; const paint = () => { const s = state(cur); c.textContent = cur.emoji + ' ' + cur.name + ' · 🏵️ ' + s.done + '/' + s.total; }; paint(); window.addEventListener('soliterary:conquered', () => setTimeout(paint, 0)); b.after(c); }
      document.title = 'Soliterary · ' + cur.name;
    });
  }

  window.Rooms = { list: rooms, get, roomsOf, state, completedBy, pattern };
})();
