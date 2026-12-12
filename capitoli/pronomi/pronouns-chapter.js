/* Pronouns & To Be: the jackpot machine (pronoun / verb / adjective reels) */
(() => {
const POOL = {
  pronoun: ['I', 'you', 'he', 'she', 'it', 'we', 'they'],
  verb: ['am', 'is', 'are'],
  adjective: ['right', 'happy', 'ready', 'late', 'tired', 'slow', 'hungry', 'kind', 'funny', 'clever', 'brave', 'shy', 'tall', 'busy', 'sleepy', 'angry', 'cold', 'hot', 'thirsty', 'nervous', 'lazy', 'quiet', 'strong', 'famous',
    'a doctor', 'an athlete', 'a student', 'a singer', 'a nurse', 'a chef', 'students', 'friends', 'athletes', 'doctors', 'singers', 'teachers']
};
const VERB_OF = { I: 'am', you: 'are', he: 'is', she: 'is', it: 'is', we: 'are', they: 'are' };
// a singular noun needs a singular person, a plural noun a plural one ("you" works with both)
const SINGULAR_NOUN = /^an? /;
const PLURAL_NOUN = /^(students|friends|athletes|doctors|singers|teachers)$/;
const fits = (pronoun, word) =>
  SINGULAR_NOUN.test(word) ? ['I', 'you', 'he', 'she'].includes(pronoun)
  : PLURAL_NOUN.test(word) ? ['you', 'we', 'they'].includes(pronoun)
  : true;
const pick = list => list[Math.floor(Math.random() * list.length)];
const ITEM = .62; // item height as a share of the reel window

function setupJackpot(machine) {
  const lever = machine.querySelector('.vm-lever');
  const status = machine.querySelector('.vm-status');
  const reels = [...machine.querySelectorAll('.vm-reel')];

  const state = reels.map(reel => ({ reel, strip: reel.querySelector('.vm-strip'), kind: reel.dataset.kind, word: null }));

  function layout(r, words, index) {
    const h = r.reel.clientHeight, ih = h * ITEM;
    r.strip.innerHTML = words.map(w => `<span style="height:${ih}px">${w}</span>`).join('');
    const y = (h - ih) / 2 - index * ih;
    r.strip.style.transition = 'none';
    return { y, ih, h };
  }

  function show(r, word) {
    r.word = word;
    const above = pick(POOL[r.kind]), below = pick(POOL[r.kind]);
    const { y } = layout(r, [above, word, below], 1);
    r.strip.style.transform = `translateY(${y}px)`;
  }

  // the page is hidden until it is opened: lay the reels out once they have a size
  let inited = false;
  function init() {
    if (inited || !state.every(r => r.reel.clientHeight > 0)) return;
    inited = true;
    show(state[0], 'she'); show(state[1], 'is'); show(state[2], 'right');
  }
  new ResizeObserver(init).observe(machine);
  init();

  function spin(r, target, i) {
    return new Promise(done => {
      const count = 14 + i * 7;
      const words = [r.word];
      for (let n = 0; n < count; n++) words.push(pick(POOL[r.kind]));
      words.push(target, pick(POOL[r.kind]));
      const { y: y0 } = layout(r, words, 0);
      const { y: y1 } = { y: (r.reel.clientHeight - r.reel.clientHeight * ITEM) / 2 - (count + 1) * r.reel.clientHeight * ITEM };
      r.strip.style.transform = `translateY(${y0}px)`;
      void r.strip.offsetHeight;
      const ms = 1500 + i * 650;
      r.reel.classList.add('spin');
      r.strip.style.transition = `transform ${ms}ms cubic-bezier(.12,.72,.2,1.03)`;
      r.strip.style.transform = `translateY(${y1}px)`;
      window.setTimeout(() => r.reel.classList.remove('spin'), ms * .7);
      window.setTimeout(() => { r.word = target; done(); }, ms + 60);
    });
  }

  let busy = false;
  async function play() {
    if (busy || !inited) return;
    busy = true;
    machine.classList.remove('win');
    lever.classList.add('pull');
    status.textContent = '...';
    window.setTimeout(() => lever.classList.remove('pull'), 260);

    const pronoun = pick(POOL.pronoun);
    const verb = Math.random() < .4 ? VERB_OF[pronoun] : pick(POOL.verb);
    const adjective = pick(POOL.adjective);
    await Promise.all([spin(state[0], pronoun, 0), spin(state[1], verb, 1), spin(state[2], adjective, 2)]);

    if (VERB_OF[pronoun] === verb && fits(pronoun, adjective)) {
      machine.classList.add('win');
      status.textContent = `JACKPOT! ${pronoun} ${verb} ${adjective}`;
    } else {
      status.textContent = `${pronoun} ${verb} ${adjective}? Try again!`;
    }
    busy = false;
  }

  lever.addEventListener('click', play);
}

document.querySelectorAll('.pb-vending').forEach(setupJackpot);
})();
