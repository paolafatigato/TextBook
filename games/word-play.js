// games/word-wheel.html and games/word-matrix.html played on screen (on paper they stay the sheets).
// WORD_DATA is written in the page, a static copy of the lists in teacher-games.js:
//   wheel:  { type: 'wheel', levels: [{ big, ring, mid, words: [] }] }
//   matrix: { type: 'matrix', levels: [{ root, mean, words: [[word, meaning]] }] } (the matrix is the one of the sheet)
(() => {
  'use strict';
  const data = window.WORD_DATA, wheel = data.type === 'wheel';
  const game = document.getElementById('game');
  const sheets = [...document.querySelectorAll('.sheet')];
  const el = (tag, cls, html = '') => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    e.innerHTML = html;
    return e;
  };
  const found = data.levels.map(() => []); // kept while the page is open
  let level = 0, picked = []; // picked: the letters of the wheel that were tapped, in order

  const tabs = el('div', 'wp-tabs', data.levels.map((l, i) => `<button type="button">${wheel ? `Wheel ${i + 1}` : l.root}</button>`).join(''));
  const board = el('div', 'wp-board');
  const side = el('div', 'wp-side', `<p class="wp-how">${wheel
    ? 'Make words of <b>3 or more letters</b>. Every word needs the <b>middle letter</b>. Use each letter once. Can you find the <b>long word</b>?'
    : 'Make real words: <b>prefix + root + suffix</b>. Tap the pieces or type the word.'}</p>
    <form class="wp-form"><input id="wp-word" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Your word"><button type="submit">Check</button></form>
    <div class="wp-tools"><button type="button" data-do="back">⌫ Delete</button><button type="button" data-do="clear">Clear</button><button type="button" data-do="show">Show all the words</button></div>
    <p class="wp-msg" role="status"></p><p class="wp-count"></p><ul class="wp-found"></ul>`);
  const card = el('div', 'wp-card');
  card.append(board, side);
  game.append(tabs, card);
  const input = side.querySelector('input'), msg = side.querySelector('.wp-msg');
  const say = (text, good) => { msg.textContent = text; msg.className = `wp-msg ${good === true ? 'ok' : good === false ? 'no' : ''}`; };

  const words = () => (wheel ? data.levels[level].words.map(w => [w, '']) : data.levels[level].words);
  function list(all) {
    const mine = found[level], rows = words().filter(([w]) => all || mine.includes(w));
    side.querySelector('.wp-found').innerHTML = rows.map(([w, m]) =>
      `<li class="${mine.includes(w) ? '' : 'missed'}"><b>${w}</b>${m ? ` ${m}` : ''}</li>`).join('');
    side.querySelector('.wp-count').textContent = `${mine.length} / ${words().length} words found${mine.length === words().length ? ' 🎉' : ''}`;
  }
  function typed() {
    if (!wheel) return;
    board.querySelectorAll('button').forEach(b => b.classList.toggle('used', picked.includes(b)));
  }
  // letters typed on the keyboard take their places on the wheel
  function follow() {
    if (!wheel) return;
    picked = [];
    [...input.value.toUpperCase()].forEach(ch => {
      const b = [...board.querySelectorAll('button')].find(x => x.textContent === ch && !picked.includes(x));
      if (b) picked.push(b);
    });
    typed();
  }
  function choose(n) {
    level = n;
    [...tabs.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === n)));
    input.value = '';
    picked = [];
    say('');
    if (wheel) {
      const w = data.levels[n], ring = w.ring.split('');
      board.className = 'wp-board wp-wheel';
      board.innerHTML = ring.map((ch, i) => {
        const a = (i / ring.length) * 2 * Math.PI - Math.PI / 2;
        return `<button type="button" style="left:${50 + 37 * Math.cos(a)}%;top:${50 + 37 * Math.sin(a)}%">${ch}</button>`;
      }).join('') + `<button type="button" class="mid" style="left:50%;top:50%">${w.mid}</button>`;
    } else {
      board.className = 'wp-board wp-matrix';
      board.replaceChildren(sheets[n].querySelector('.tg-mx').cloneNode(true));
      board.querySelectorAll('.mxb span, .tg-mx-mid b').forEach(s => { s.tabIndex = 0; s.setAttribute('role', 'button'); });
    }
    list(false);
  }

  const pieceOf = e => e.target.closest(wheel ? 'button' : '.mxb span, .tg-mx-mid b');
  function tap(piece) {
    if (wheel) {
      if (picked.includes(piece)) return;
      picked.push(piece);
      input.value += piece.textContent.toLowerCase();
      typed();
    } else input.value += piece.textContent.trim().toLowerCase();
    say('');
  }
  board.addEventListener('click', e => { const p = pieceOf(e); if (p) tap(p); });
  board.addEventListener('keydown', e => {
    if (wheel || (e.key !== 'Enter' && e.key !== ' ')) return; // the letters of the wheel are real buttons
    const p = pieceOf(e);
    if (p) { e.preventDefault(); tap(p); }
  });
  input.addEventListener('input', () => { follow(); say(''); });
  side.querySelector('form').addEventListener('submit', e => {
    e.preventDefault();
    const w = input.value.trim().toLowerCase();
    if (!w) return;
    const match = words().find(([x]) => x.toLowerCase() === w);
    if (match && found[level].includes(match[0])) say(`You already have “${w}”.`);
    else if (match) {
      found[level].push(match[0]);
      const long = wheel && w === data.levels[level].big.toLowerCase();
      say(long ? `🌟 You found the long word: ${w}!` : `✓ Yes: ${w}!`, true);
    } else if (wheel && w.length < 3) say('Too short: 3 letters or more.', false);
    else if (wheel && !w.includes(data.levels[level].mid.toLowerCase())) say('Use the middle letter!', false);
    else say(`“${w}” is not in our list.`, false);
    input.value = '';
    follow();
    list(false);
  });
  side.querySelector('.wp-tools').addEventListener('click', e => {
    const what = e.target.dataset.do;
    if (!what) return;
    if (what === 'show') { list(true); return; }
    if (what === 'clear') input.value = '';
    else if (wheel) input.value = input.value.slice(0, -1);
    else input.value = input.value.slice(0, -1);
    follow();
    say('');
  });
  [...tabs.children].forEach((b, i) => b.addEventListener('click', () => choose(i)));
  document.getElementById('print').addEventListener('click', () => window.print());
  choose(0);
})();
