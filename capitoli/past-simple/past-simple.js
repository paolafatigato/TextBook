// Past simple ([pst-intro … pst-strange]): the small tools of the chapter.
// 1. 🔊 buttons: [data-say="walked"] reads a word aloud (speech synthesis, US English) — [pst-ed].
// 2. "Your rule": the pupil writes first, then taps "Compare" to see the book's rule (.pst-rule) — several pages.
// 3. The gang sorter: tap a verb card, then the gang it belongs to; "Check" colours the cards ([pst-mix:L]).
// 4. Story dice: a random who / where / strange thing / time, and a first sentence ([pst-strange:L]).
// 5. Hints in the tables: hold the 💡 button to see the first letters of the answer, one more letter each time; they disappear when you let go.
// Nothing here is a game against the computer and nothing is sent anywhere: only what script.js saves (inputs, toggles, choices).

(() => {
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const pick = a => a[Math.floor(Math.random() * a.length)];

  /* ================= 1 · speak ================= */
  const speak = text => {
    const synth = window.speechSynthesis;
    if (!synth) return;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US'; u.rate = .85;
    synth.speak(u);
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('.pst-say');
    if (b) speak(b.dataset.say);
  });

  /* ================= 2 · compare with the book's rule ================= */
  $$('.pst-rule').forEach(box => {
    const go = box.querySelector('.go');
    if (!go) return;
    go.addEventListener('click', () => {
      const open = box.classList.toggle('open');
      go.textContent = open ? 'Hide the rule' : 'Compare with the book';
    });
  });

  /* ================= 3 · the gang sorter ================= */
  // <div class="pst-sort"> .bins: <button class="bin" data-g="peas"> … ; .pool: <button data-g="peas">cut – cut – cut</button> …
  $$('.pst-sort').forEach(box => {
    const pool = box.querySelector('.pool');
    const msg = box.querySelector('.msg');
    const placed = [];                       // [{ card, bin }]
    let sel = null;
    const select = card => {
      sel = sel === card ? null : card;
      $$('.pool button', box).forEach(b => b.classList.toggle('sel', b === sel));
    };
    $$('.pool button', box).forEach(card => card.addEventListener('click', () => select(card)));
    $$('.bin', box).forEach(bin => bin.addEventListener('click', () => {
      if (!sel) return;
      const chip = document.createElement('span');
      chip.textContent = sel.textContent;
      chip.dataset.g = sel.dataset.g;
      chip.title = 'Tap to take it back';
      bin.querySelector('.got').append(chip);
      chip.addEventListener('click', ev => {
        ev.stopPropagation();
        const card = placed.find(p => p.chip === chip)?.card;
        if (card) { card.hidden = false; placed.splice(placed.findIndex(p => p.chip === chip), 1); }
        chip.remove();
        msg.textContent = '';
      });
      placed.push({ card: sel, chip, bin });
      sel.hidden = true;
      sel.classList.remove('sel');
      sel = null;
      msg.textContent = '';
    }));
    const check = box.querySelector('.check');
    if (check) check.addEventListener('click', () => {
      let good = 0;
      placed.forEach(p => {
        const ok = p.chip.dataset.g === p.bin.dataset.g;
        p.chip.classList.toggle('ok', ok);
        p.chip.classList.toggle('no', !ok);
        if (ok) good++;
      });
      const left = $$('.pool button', box).filter(b => !b.hidden).length;
      msg.textContent = `${good} / ${placed.length} in the right gang${left ? ` · ${left} card${left > 1 ? 's' : ''} still to place` : ' 🎉'}`;
    });
  });

  /* ================= 4 · story dice ================= */
  const WHO = ['my little brother', 'my best friend', 'our math teacher', 'my grandma', 'a famous singer', 'a talking dog', 'my cousin', 'the new student'];
  const WHERE = ['at the supermarket', 'on the bus', 'in the school gym', 'at the beach', 'in a dark forest', 'at the airport', 'in my kitchen', 'at the cinema'];
  const WHAT = ['find a mysterious key', 'lose all the money', 'see a ghost', 'win a trip to Japan', 'get stuck in the elevator', 'meet a famous actor', 'fall into a pool', 'hear a strange voice'];
  const WHEN = ['last Tuesday', 'two weeks ago', 'yesterday', 'last night', 'on my birthday', 'last summer', 'three days ago', 'on Friday the 13th'];
  $$('.pst-dice').forEach(box => {
    const cells = $$('.cells > div span', box);
    const out = box.querySelector('.starter');
    const roll = () => {
      const v = [pick(WHO), pick(WHERE), pick(WHAT), pick(WHEN)];
      cells.forEach((c, i) => { c.textContent = v[i]; });
      out.innerHTML = `<b>${v[3][0].toUpperCase() + v[3].slice(1)}</b>, ${v[0]} <b>was</b> ${v[1]}. Then… (${v[2]}) → write what happened, in the past!`;
    };
    box.querySelector('.roll').addEventListener('click', roll);
  });

  /* ================= 5 · hold-to-see hints in the tables ================= */
  // Every empty box of a .pst-par table gets a 💡 button. Press and HOLD: the first letter of the answer shows above the box;
  // each new press shows one more letter (never the whole word); let go and the hint is gone. The pupil still has to type the answer.
  $$('.pst-par input.blank[data-answer]').forEach(inp => {
    const td = inp.closest('td');
    if (!td) return;
    const answer = inp.dataset.answer.split('|')[0];
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'pst-hint'; btn.textContent = '💡';
    btn.title = 'Hold to see a hint'; btn.setAttribute('aria-label', 'Hold to see a hint, one more letter each time');
    const tip = document.createElement('span');
    tip.className = 'pst-tip'; tip.hidden = true; tip.setAttribute('aria-hidden', 'true');
    td.append(btn, tip);
    let n = 0;
    const show = () => {
      n = Math.min(n + 1, Math.max(1, answer.length - 1));
      tip.textContent = answer.slice(0, n) + '_'.repeat(answer.length - n);
      tip.hidden = false; btn.classList.add('held');
    };
    const hide = () => { tip.hidden = true; btn.classList.remove('held'); };
    btn.addEventListener('pointerdown', e => { e.preventDefault(); btn.setPointerCapture?.(e.pointerId); show(); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => btn.addEventListener(t, hide));
    btn.addEventListener('contextmenu', e => e.preventDefault());
    btn.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); show(); } });
    btn.addEventListener('keyup', hide);
    btn.addEventListener('blur', hide);
  });
})();
