// Prizes for the avatar (avatar.js), as a surprise:
// 1. All the exercises of a chapter done and checked → the pieces of that chapter (PRIZES: the piece is outlined in the
//    color of the chapter, dashed while it is locked). With no mistakes (correcting them is fine: the last Check counts)
//    → a pair of glasses too, drawn at random from those not won yet. A new piece with lock "chapter" goes in PRIZES.
// 2. The golden tickets of the INVALSI pages: all those of a school year → ticket1, ticket2, ticket3; the whole book → legend.
// Only the pages the students can see count: a page the teacher keeps hidden never blocks a prize.
// Saved with the answers: 'ex-done' { exercise: 1 done | 2 no mistakes }, 'avatar-prizes' { chapter or ticket: 1 | 2 }.
(() => {
  if (!window.avatar || typeof CHAPTERS === 'undefined' || isPrintCopy) return;
  const get = k => window.book.getSaved()[k] || {};
  const read = id => { try { return JSON.parse(window.book.getSaved()[id] || '[]'); } catch { return []; } };
  const $$ = (s, r) => [...r.querySelectorAll(s)];

  /* ================= is this exercise finished? ================= */
  // each kind: the boxes of the exercise → [how many answers it wants, how many are there, how many are right]
  // (the right ones: after Check, script.js has put the class "ok" on them)
  const count = (els, filled) => [els.length, els.filter(filled).length, els.filter(e => e.classList.contains('ok')).length];
  const typed = boxes => count(boxes.flatMap(b => $$('input[data-answer]', b)), i => i.value.trim());
  const KINDS = {
    list: typed,
    gaps: typed,
    tf: boxes => count(boxes.flatMap(b => $$('.tf[data-answer], .opt[data-answer]', b)), t => t.querySelector('button.on')),
    match: boxes => boxes.reduce((sum, box) => {
      const root = box.closest('.match-set') || box;
      const words = $$(box.dataset.words || '.match-words button', root).map(b => b.dataset.key);
      const defs = $$(box.dataset.defs || '.match-defs button', root).map(b => b.dataset.key);
      const links = read(box.id);
      const pairs = [...new Set(words)].reduce((t, k) => t + Math.min(words.filter(w => w === k).length, defs.filter(d => d === k).length), 0);
      return [sum[0] + pairs, sum[1] + Math.min(pairs, links.length), sum[2] + links.filter(([w, d]) => words[w] === defs[d]).length];
    }, [0, 0, 0]),
    dd: ([set]) => {
      const [slots, done, right] = count($$('.dd-slot:not(.given)', set), s => s.querySelector('.dd-chip'));
      return [Math.min(slots, $$('.dd-chip', set).length), done, right];
    },
    toggles: ([box]) => {
      const all = $$('.toggle[data-should]', box), wanted = all.filter(t => t.dataset.should === '1').length;
      return [wanted, all.filter(t => t.classList.contains('on')).length, all.every(t => t.classList.contains('ok')) ? wanted : 0];
    },
    apos: ([list]) => [1, $$('.apos.changed', list).length, $$('li', list).every(li => li.classList.contains('ok')) ? 1 : 0],
    order: ([list]) => [1, window.book.getSaved()[list.id] ? 1 : 0, [...list.children].every(li => li.classList.contains('ok')) ? 1 : 0],
    maze: ([box]) => {
      const cells = $$('.mz-cell', box);
      return [1, read(box.id).length > 1 ? 1 : 0, cells.every(c => (c.dataset.should === '1') === c.classList.contains('ok') && !c.classList.contains('no')) ? 1 : 0];
    },
    rhyme: ([box]) => count($$('.sh-rhyme', box), b => window.book.getSaved()[b.id]),
    slash: ([box]) => [1, read(box.id).length ? 1 : 0, document.getElementById(`${box.id}-score`)?.textContent.includes('🎉') ? 1 : 0],
    task: ([card]) => { // INVALSI: invalsi.js marks the rows
      const all = [...$$('.opt[data-answer]', card), ...$$('input.inv-in-a', card)];
      const right = /🎉/.test(card.querySelector('.inv-score')?.textContent || '');
      return [all.length, all.filter(e => (e.tagName === 'INPUT' ? e.value.trim() : e.querySelector('button.on'))).length, right ? all.length : 0];
    },
  };
  // one button can correct more kinds of questions in the same box: data-list, data-gaps and data-tf together
  const kindsOf = btn => Object.keys(KINDS).filter(k => btn.dataset[k] !== undefined);
  const nameOf = btn => kindsOf(btn).slice(0, 1).map(k => `${k}:${btn.dataset[k]}`)[0];
  function look(btn) {
    const kinds = kindsOf(btn), seen = new Set(), sum = [0, 0, 0];
    kinds.forEach(k => {
      const boxes = btn.dataset[k].split(' ')
        .map(id => document.querySelector(`${k === 'match' ? '.match' : ''}[id="${id}"]`)) // (two exercises may share an id: a .match and a list)
        .filter(box => box && !(KINDS[k] === typed && seen.has(box)));
      if (KINDS[k] === typed) boxes.forEach(box => seen.add(box)); // list and gaps count the same boxes: once is enough
      if (boxes.length) KINDS[k](boxes).forEach((n, i) => { sum[i] += n; });
    });
    return sum;
  }

  /* ================= chapters ================= */
  const CHECKS = '.check, .inv-check';
  const keyOf = ch => ch.key || ch.start;
  const exercisesOf = ch => new Set(ch.items.filter(s => isVisible(s) && !isUnnumbered(s))
    .flatMap(s => $$(CHECKS, s)).filter(b => kindsOf(b).length && look(b)[0]).map(nameOf));
  const progress = ch => {
    const done = get('ex-done'), all = [...exercisesOf(ch)];
    return { all: all.length, done: all.filter(n => done[n]).length, right: all.filter(n => done[n] === 2).length };
  };

  document.addEventListener('click', e => {
    const btn = e.target.closest?.(CHECKS);
    if (btn && kindsOf(btn).length) setTimeout(() => checked(btn)); // after the scripts that correct the exercise
  });
  function checked(btn) {
    const [want, have, right] = look(btn), ch = chapterOf.get(btn.closest('.spread'));
    if (!want || have < want || !ch || ch.teacher) return;
    const done = get('ex-done'), name = nameOf(btn), now = right >= want ? 2 : 1;
    if ((done[name] || 0) >= now) return;
    window.book.setKey('ex-done', { ...done, [name]: now });
    chapterPrize(ch);
  }
  // chapter (its key or start in contents.js) → what it gives. Alice and the Romans & Longobards: all the pieces with that
  // lock, after Ms. Fatigato's drawings
  const PRIZES = {
    'gk-guess': ['head-chick'], 'bank-intro': ['hair-bowl'], 'tobe-intro': ['hair-pigtails'], 'greek-gods': ['top-toga'],
    'own-adjectives': ['head-dog'], 'ps-affirmative': ['head-gecko'], 'ps-routine-pictures': ['head-sloth'], 'ps-clil-guess': 'clil',
    'home-coraline': ['legs-dotted'], 'alice-reading': 'alice', 'sp-talents': ['top-soccer', 'legs-soccer-shorts'], 'emo-intro': ['top-heart'],
    'hb-intro': ['head-hedgehog'], 'teach-intro': ['head-owl'], 'wh-intro': ['hair-wizard-hat'], 'people-body': ['top-skeleton'],
    'meta-intro': ['head-black-flower'], 'pers-big5': ['top-zigzag-vest'], 'shk-meet': ['top-ruff', 'legs-pumpkin'], 'rj-verona': ['hair-waves'],
    'clothes-vocab': ['top-polka', 'legs-tutu'], 'mk-intro': ['top-tuxedo'], 'dp-intro': ['head-giraffe'], 'pst-intro': ['hair-afro'],
    'ht-intro': ['legs-star-trousers'], 'fd-plates': ['top-chef'], 'summer-homework': ['head-camel'], 'trip-intro': ['head-moth'],
    'jobs-reading': ['top-bee-jumper'], 'dt-intro': ['hair-buns'], 'rl-intro': ['head-fluff'], 'author-meet': ['head-horse'],
    'fut-intro': ['hair-straight'], 'mb-intro': ['hair-paper-crown', 'legs-kilt'], 'present-perfect': ['legs-pirate'], 'rcl-intro': ['head-duck'],
    'ce-intro': ['legs-checkered'], 'mus-intro': ['hair-punk', 'legs-holey'],
  };
  const everyPiece = () => KINDS_OF_PIECES.flatMap(k => window.avatar.pieces[k]);
  const locked = lock => everyPiece().filter(p => p.lock === lock);
  const prizesOf = key => { const g = PRIZES[key] || []; return typeof g === 'string' ? locked(g) : everyPiece().filter(p => g.includes(p.key)); };
  // the chapter a piece is tied to (glasses: the chapter where this pupil won them)
  function chapterFor(p) {
    const key = p.lock === 'perfect' ? get('avatar-from')[p.key] : Object.keys(PRIZES).find(k => PRIZES[k] === p.lock || PRIZES[k].includes?.(p.key));
    return key && CHAPTERS.find(ch => !ch.teacher && keyOf(ch) === key);
  }
  const colorOf = p => (/^(ticket|legend)/.test(p.lock || '') ? '#e3b505' : (p.lock && chapterFor(p)?.color) || ''); // golden tickets: gold
  function chapterPrize(ch) {
    const p = progress(ch), key = keyOf(ch), had = get('avatar-prizes')[key] || 0;
    if (!p.all) return;
    const level = p.right === p.all ? 2 : p.done === p.all ? 1 : 0;
    if (level > had) {
      const glasses = level === 2 && draw('glasses', 'perfect');
      if (glasses) window.book.setKey('avatar-from', { ...get('avatar-from'), [glasses.key]: key });
      const won = [...(had < 1 ? prizesOf(key) : []), glasses].filter(Boolean);
      give(key, level, won, level === 2 ? `You did all the exercises of “${ch.title}” with no mistakes!` : `You did all the exercises of “${ch.title}”!`,
        level === 1 ? 'Correct your mistakes and press Check again: there is one more prize.' : '');
    } else if (had < 1) toast(`🎁 ${ch.title}: ${p.done} / ${p.all} exercises done`);
    else if (had < 2) toast(`✨ ${ch.title}: ${p.right} / ${p.all} with no mistakes`);
  }
  // a piece not won yet, at random
  const draw = (kind, lock) => {
    const left = window.avatar.pieces[kind].filter(p => p.lock === lock && !window.avatar.won(p));
    return left[Math.floor(Math.random() * left.length)];
  };
  // for the padlocks of the avatar pop-up: how to win this piece
  function hint(p) {
    const ch = p.lock !== 'perfect' && chapterFor(p);
    if (ch) { const { all, done } = progress(ch); return `Do all the exercises of the chapter “${ch.title}” and press Check!${done ? ` ${all - done} to go.` : ''}`; }
    if (p.lock !== 'perfect') return '';
    const prizes = get('avatar-prizes');
    const best = CHAPTERS.filter(c => !c.teacher && c.items.length && (prizes[keyOf(c)] || 0) < 2)
      .map(c => ({ c, p: progress(c) })).filter(({ p }) => p.right && p.right < p.all)
      .sort((a, b) => (a.p.all - a.p.right) - (b.p.all - b.p.right))[0];
    return `Do all the exercises of a chapter with no mistakes!${best ? ` Closest: ${best.c.title}, ${best.p.all - best.p.right} to go.` : ''}`;
  }

  /* ================= golden tickets ================= */
  function tickets() {
    const got = new Set(window.book.getSaved()['inv-gold'] || []), prizes = get('avatar-prizes');
    const all = spreads.flatMap(s => $$('.inv-gold', s).map(b => ({ id: b.dataset.gold, year: PAGES.yearOf(pagesOf(s)[0]), open: isVisible(s) })));
    [0, 1, 2].forEach(year => {
      const mine = all.filter(t => t.year === year && (t.open || got.has(t.id)));
      if (!mine.length || prizes[`ticket${year + 1}`] || !mine.every(t => got.has(t.id))) return;
      give(`ticket${year + 1}`, 1, locked(`ticket${year + 1}`), `You found all the golden tickets of the ${PAGES.years[year].tag}!`);
    });
    if (all.length && !prizes.legend && all.every(t => got.has(t.id))) give('legend', 1, locked('legend'), 'You found every golden ticket of the book. You are a legend!');
  }
  const KINDS_OF_PIECES = ['head', 'eyes', 'hair', 'glasses', 'top', 'legs', 'shoes'];
  document.addEventListener('goldticket', tickets);

  /* ================= the surprise ================= */
  let box, queue = [];
  function give(key, level, pieces, title, more = '') {
    window.book.setKey('avatar-prizes', { ...get('avatar-prizes'), [key]: level });
    if (!pieces.length) { toast(`🏆 ${title}`); return; } // everything has been won already
    window.avatar.unlock(pieces.map(p => p.key));
    queue.push({ pieces, title, more });
    if (queue.length === 1) setTimeout(surprise, 1100); // first a look at the corrected exercise
  }
  function surprise() {
    const { pieces, title, more } = queue[0];
    if (!box) {
      box = document.createElement('dialog');
      box.className = 'av-prize';
      box.setAttribute('aria-labelledby', 'avPrizeTitle');
      document.body.append(box);
      box.addEventListener('close', () => { queue.shift(); if (queue.length) setTimeout(surprise, 300); });
      box.addEventListener('click', e => {
        if (e.target === box || e.target.closest('.av-later')) { box.close(); return; }
        if (!e.target.closest('.av-try')) return;
        const wear = Object.fromEntries(queue[0].pieces.map(p => [p.key.split('-')[0], p.id]).reverse());
        queue = queue.slice(0, 1); // the other surprises are already in the pop-up
        box.close();
        window.avatar.open(wear);
      });
    }
    box.innerHTML = `
      <h2 id="avPrizeTitle">Surprise!</h2>
      <p>${esc(title)}</p>
      <ul>${pieces.map((p, i) => `<li style="--i:${i};--ch:${colorOf(p) || 'transparent'}">${window.avatar.thumb(p.key.split('-')[0], p)}<span>${esc(p.name)}</span></li>`).join('')}</ul>
      ${more ? `<p class="av-more">${esc(more)}</p>` : ''}
      <div><button type="button" class="av-later">Later</button><button type="button" class="av-try">Try them on</button></div>`;
    box.showModal();
    box.scrollTop = 0; // (on a phone the focus on the button would scroll past the pieces)
    box.querySelector('.av-try').focus();
  }

  let hide;
  function toast(text) {
    let t = document.querySelector('.av-toast');
    if (!t) { t = document.createElement('div'); t.className = 'av-toast'; t.setAttribute('role', 'status'); document.body.append(t); }
    t.textContent = text;
    t.classList.add('on');
    clearTimeout(hide);
    hide = setTimeout(() => t.classList.remove('on'), 3200);
  }

  window.rewards = { hint, colorOf, prizesOf, progress, look, kindsOf };
})();
