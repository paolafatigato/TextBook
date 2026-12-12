/* Healthy relationships, road safety graphics (the traffic light of p.77 is in traffic-light.js):
   1. .opt.rl-tl: three little LED lamps (coral broken heart = control, mustard ? = not sure,
      lime smile = respect). The picture is faintly visible; the chosen lamp lights up.
   2. <i class="rs" data-sign="…">: road signs drawn here. */
(() => {
  /* ---- 1. lamps ---- */
  const PICTURES = {
    control: [
      '..oooo..oooo..',
      '.oooooo..oooo.',
      'oooooo..oooooo',
      'ooooo..ooooooo',
      'oooooo..oooooo',
      '.oooooo..oooo.',
      '..oooo..oooo..',
      '...oo..oooo...',
      '....oo..oo....',
      '.....o..o.....',
    ],
    'not sure': [
      '..oooooo..',
      '.oooooooo.',
      'ooo....ooo',
      'oo......oo',
      '.......ooo',
      '......ooo.',
      '....oooo..',
      '....ooo...',
      '....ooo...',
      '..........',
      '....ooo...',
      '....ooo...',
    ],
    respect: [
      '.....oooo.....',
      '...oo....oo...',
      '..o........o..',
      '.o..........o.',
      '.o.oo....oo.o.',
      'o..oo....oo..o',
      'o............o',
      'o............o',
      'o..o......o..o',
      '.o..o....o..o.',
      '.o...oooo...o.',
      '..o........o..',
      '...oo....oo...',
      '.....oooo.....',
    ],
  };
  const lamp = rows => {
    const STEP = 5, N = 17, top = Math.floor((N - rows.length) / 2), left = Math.floor((N - rows[0].length) / 2);
    let off = '', pic = '';
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const x = 50 + (c - (N - 1) / 2) * STEP, y = 50 + (r - (N - 1) / 2) * STEP;
      if (Math.hypot(x - 50, y - 50) > 41) continue;
      const dot = `M${x} ${y}h0`;
      if (rows[r - top]?.[c - left] === 'o') pic += dot; else off += dot;
    }
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><circle class="lens" cx="50" cy="50" r="46"/><path class="off" d="${off}"/><circle class="glow" cx="50" cy="50" r="46"/><path class="pic" d="${pic}"/><path class="visor" d="M2 46 C3 20 24 1 50 1 C76 1 97 20 98 46 C86 24 70 13 50 13 C30 13 14 24 2 46Z"/></svg>`;
  };
  document.querySelectorAll('.opt.rl-tl button').forEach(b => {
    const word = b.textContent;
    if (!PICTURES[word]) return;
    b.insertAdjacentHTML('beforeend', lamp(PICTURES[word]));
    b.title = word;
    b.setAttribute('aria-label', word);
  });

  /* ---- 2. road signs, in a 100 x 100 box ---- */
  const octagon = k => [[30, 4], [70, 4], [96, 30], [96, 70], [70, 96], [30, 96], [4, 70], [4, 30]]
    .map(([x, y]) => `${50 + (x - 50) * k},${50 + (y - 50) * k}`).join(' ');
  const disc = fill => `<circle cx="50" cy="50" r="47" class="${fill}"/>`;
  const SIGNS = {
    stop: `<polygon points="${octagon(1)}" class="red"/><polygon points="${octagon(.87)}" fill="none" class="line-w" stroke-width="3.5"/><text x="50" y="61" class="white" font-size="29">STOP</text>`,
    warn: `<path d="M50 9 L93 86 H7 Z" class="paper line-r" stroke-width="11" stroke-linejoin="round"/><path d="M50 36 V59" class="line-p" stroke-width="10" stroke-linecap="round"/><circle cx="50" cy="73" r="5.6" class="plum"/>`,
    noentry: `${disc('red')}<rect x="18" y="41" width="64" height="18" rx="3" class="white"/>`,
    forbidden: `<circle cx="50" cy="50" r="41" class="paper line-r" stroke-width="13"/><path d="M22 22 L78 78" class="line-r" stroke-width="10"/>`,
    must: `${disc('plum')}<path d="M50 14 L76 45 H59 V84 H41 V45 H24 Z" class="white"/>`,
    allowed: `<rect x="4" y="4" width="92" height="92" rx="17" class="leaf"/><path d="M24 52 L43 71 L77 31" fill="none" class="line-p" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/>`,
    free: `<circle cx="50" cy="50" r="44" class="paper line-p" stroke-width="5"/><path d="M26 66 L66 26 M34 74 L74 34" class="line-p" stroke-width="7"/>`,
    uturn: `${disc('plum')}<path d="M67 78 V43 C67 21 33 21 33 43 V56" fill="none" class="line-w" stroke-width="11"/><path d="M18 52 H48 L33 75 Z" class="white"/>`,
    sos: `<rect x="3" y="20" width="94" height="60" rx="11" class="red"/><rect x="8" y="25" width="84" height="50" rx="7" fill="none" class="line-w" stroke-width="2.5"/><text x="50" y="62" class="white" font-size="34">SOS</text>`,
  };
  /* signs that stand on a post */
  const svg = (name, post) => `<svg viewBox="0 0 100 ${post ? 150 : 100}" aria-hidden="true">${post ? '<rect x="46" y="70" width="8" height="80" rx="3" class="grey"/>' : ''}${SIGNS[name]}</svg>`;
  document.querySelectorAll('.rs[data-sign]').forEach(el => {
    if (SIGNS[el.dataset.sign]) el.innerHTML = svg(el.dataset.sign, el.classList.contains('post'));
  });
})();
