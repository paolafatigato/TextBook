// Music ([mus-intro … mus-project]): the small tools of the chapter. Screen only, nothing is sent anywhere.
// 1. Genre cards ([mus-words]): tap a genre and the equalizer moves to show its energy, with what you usually hear.
// 2. "Now playing" bar with stops ([mus-listen]): tap Before / First / Second / After to move the bar and read what to do at that step.
// 3. Tick counters ([mus-joy], [mus-project]): the steps and the "I can" lines are `.toggle`s (script.js saves them); this only moves the bar.
// Everything else (exercises, check buttons, saved answers) is done by script.js. The guessing pop-up is in music-game.js.

(() => {
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ================= 1 · genre cards ================= */
  // [name, what you usually hear, what it is like, heights (0–1) of the 12 equalizer bars: a hint of the energy, not a measure]
  const GENRES = {
    pop: ['Pop', 'voice · synthesizers · drums', 'a catchy chorus, easy to sing', [.5, .8, .6, .9, .7, .95, .6, .85, .7, .9, .55, .75]],
    rock: ['Rock', 'electric guitar · bass · drums', 'loud, strong and full of energy', [.9, .6, .95, .7, 1, .65, .9, .75, 1, .7, .95, .8]],
    hiphop: ['Hip hop', 'a beat · samples · rap', 'words said fast, in rhythm, over a strong beat', [.95, .3, .8, .3, .95, .35, .8, .3, .95, .3, .85, .35]],
    classical: ['Classical', 'orchestra · violins · piano', 'often no words, from very quiet to very big', [.3, .45, .6, .8, .95, .8, .6, .45, .3, .5, .7, .4]],
    jazz: ['Jazz', 'saxophone · trumpet · double bass', 'musicians invent music while they play', [.4, .9, .5, .7, .95, .35, .8, .55, .9, .4, .7, .6]],
    reggae: ['Reggae', 'guitar · bass · drums', 'a relaxed rhythm from Jamaica', [.55, .35, .6, .35, .55, .35, .6, .35, .55, .35, .6, .35]],
    electronic: ['Electronic', 'synthesizers · computer · drum machine', 'a steady beat made for dancing', [.8, .8, .8, .8, .8, .8, .8, .8, .8, .8, .8, .8]],
    folk: ['Folk', 'acoustic guitar · violin · voices', 'old songs that tell the stories of a place', [.35, .5, .4, .55, .45, .6, .4, .5, .35, .55, .4, .45]],
    country: ['Country', 'guitar · banjo · violin', 'stories of everyday life, from the USA', [.5, .6, .55, .65, .5, .7, .55, .6, .5, .65, .55, .6]],
    rnb: ['R&B', 'smooth voice · keyboards · soft beat', 'a warm voice, slow or medium rhythm', [.4, .6, .75, .5, .65, .8, .5, .6, .7, .45, .6, .5]],
    latin: ['Latin', 'percussion · guitar · trumpets', 'rhythms from Latin America and Spain', [.8, .5, .9, .4, .85, .55, .9, .45, .8, .5, .9, .45]],
    kpop: ['K-pop', 'voices · synthesizers · dance steps', 'pop from South Korea, with bright videos and group dances', [.7, .9, .6, .95, .7, .85, .65, .9, .6, .95, .7, .8]],
  };
  $$('.mu-genres').forEach(box => {
    const say = document.getElementById(box.dataset.say);
    if (!say) return;
    const tx = say.querySelector('.tx');
    const bars = $$('.mu-eq i', say);
    const show = key => {
      const g = GENRES[key];
      if (!g) return;
      $$('button', box).forEach(b => b.classList.toggle('on', b.dataset.g === key));
      tx.innerHTML = `<b>${g[0]}</b><br>You usually hear: ${g[1]}.<br>It is: ${g[2]}.`;
      bars.forEach((b, i) => b.style.setProperty('--h', g[3][i % g[3].length]));
    };
    box.addEventListener('click', e => { const b = e.target.closest('button[data-g]'); if (b) show(b.dataset.g); });
  });

  /* ================= 2 · now playing with stops ================= */
  $$('.mu-np[data-stops]').forEach(np => {
    const steps = JSON.parse(np.dataset.stops);   // [[label, time, text], …]
    const what = np.querySelector('.what');
    const clock = np.querySelector('.t');
    const btns = $$('.stops button', np);
    const go = i => {
      btns.forEach((b, k) => b.classList.toggle('on', k === i));
      np.style.setProperty('--p', (steps.length === 1 ? 100 : (i / (steps.length - 1)) * 100) + '%');
      what.innerHTML = steps[i][2];
      if (clock) clock.textContent = steps[i][1];
    };
    btns.forEach((b, i) => b.addEventListener('click', () => go(i)));
    go(0);
  });

  /* ================= 3 · tick counters ================= */
  // an element with data-count holds .toggle items; the bar (.mu-prog i) and the number (.mu-count) are named in data-bar / data-num
  $$('[data-count]').forEach(box => {
    const bar = document.getElementById(box.dataset.bar);
    const num = document.getElementById(box.dataset.num);
    const count = () => {
      const all = $$('.toggle', box);
      const n = all.filter(t => t.classList.contains('on')).length;
      bar?.style.setProperty('--p', (all.length ? (n / all.length) * 100 : 0) + '%');
      if (num) num.textContent = `${n} / ${all.length}`;
    };
    // script.js flips the class on click and then saves: count after it
    box.addEventListener('click', () => setTimeout(count));
    setTimeout(count, 300);
  });
})();
