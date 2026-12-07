// A round "*" in the toolbar (next to the page box) joins a book page with its Writing challenge, and back:
// on the book page it opens the challenge(s) that practise the same grammar, on the challenge it goes back to the book page(s).
// To link a new pair, add a line here: [challenge spread id, book spread id].
(() => {
  const PAIRS = [
    ['wc-4', 'meta-workshop'],            // a mukarni is a metaphor riddle
    ['wc-3', 'pers-adjectives'], ['wc-6', 'pers-adjectives'],
    ['wc-11', 'sp-like'],                 // I love / I hate
    ['wc-12', 'alice-tiny'],              // too + adjective
    ['wc-9', 'pers-villain-reading'], ['wc-10', 'pers-villain-mine'],
    ['wc-21', 'jobs-dating-cv'], ['wc-23', 'dt-profile'],
    ['wc-14', 'trip-call'],               // questions on the phone
    ['wc-16', 'ps-routine-linking'],      // first, then, finally
    ['wc-17', 'alice-can'],               // can / can't rules
    ['wc-24', 'fut-going-to-questions'], ['wc-25', 'fut-going-to-questions'], ['wc-25', 'hb-plan'],
    ['wc-15', 'fut-which-sort'],
    ['wc-27', 'trip-plan'],
    ['wc-1', 'pst-was'], ['wc-7', 'pst-strange'], ['wc-5', 'pst-strange'], ['wc-19', 'pst-mix'],
    ['wc-20', 'summer-letters'], ['wc-22', 'emo-diary'],
  ];
  // the colour of each challenge page: the * wears it, on the challenge and on the book pages that lead to it
  const COLORS = {"wc-2":["#c97ff7","#0a0010"],"wc-4":["#c97ff7","#0a0010"],"wc-20":["#92e5ee","#0a0010"],"wc-11":["#ff9884","#0a0010"],"wc-3":["#67288a","#fff"],"wc-12":["#49acf0","#fff"],"wc-9":["#7a5244","#fff"],"wc-21":["#ffa59d","#0a0010"],"wc-23":["#ffa59d","#0a0010"],"wc-13":["#ffa59d","#0a0010"],"wc-16":["#ff9884","#0a0010"],"wc-17":["#c97ff7","#0a0010"],"wc-14":["#92e5ee","#0a0010"],"wc-24":["#dfec72","#0a0010"],"wc-25":["#f06054","#fff"],"wc-15":["#f06054","#fff"],"wc-26":["#ff9884","#0a0010"],"wc-27":["#92e5ee","#0a0010"],"wc-1":["#49acf0","#fff"],"wc-7":["#f06054","#fff"],"wc-10":["#c97ff7","#0a0010"],"wc-5":["#fffa80","#0a0010"],"wc-6":["#92e5ee","#0a0010"],"wc-19":["#ffa59d","#0a0010"],"wc-8":["#5c5c66","#fff"],"wc-22":["#92e5ee","#0a0010"],"wc-18":["#ffa59d","#0a0010"]};
  const box = document.getElementById('starLinks'); if (!box) return;
  const byId = id => document.querySelector(`.spread[data-id="${id}"]`);
  const nameOf = el => (el.dataset.name || el.dataset.title || el.dataset.id).replace(/^Writing challenge /, 'Challenge ');
  const open = el => { if (typeof show === 'function' && typeof spreads !== 'undefined') show(spreads.indexOf(el)); else location.hash = '#s=' + el.dataset.id; };
  const pageOf = el => { try { return 'p. ' + sh(pagesOf(el)[0]) + ' · '; } catch { return ''; } };
  const ok = el => { try { return !el || typeof canSee !== 'function' || canSee(el); } catch { return true; } };
  const paint = () => {
    box.innerHTML = ''; box.hidden = true;
    const cur = document.querySelector('.spread.current'); if (!cur || (typeof home !== 'undefined' && home && !home.hidden)) return;
    const id = cur.dataset.id, isWc = id.startsWith('wc-');
    const targets = PAIRS.filter(p => (isWc ? p[0] : p[1]) === id).map(p => byId(isWc ? p[1] : p[0])).filter((el, i, a) => el && a.indexOf(el) === i && ok(el));
    if (!targets.length) return;
    const label = el => (isWc ? 'Book page: ' + pageOf(el) : '') + nameOf(el);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'aside-btn star'; b.textContent = '*';
    const tip = isWc ? 'Practise this in the book' : 'Writing challenge';
    b.dataset.tip = targets.length === 1 ? tip + ': ' + nameOf(targets[0]) : tip; b.setAttribute('aria-label', b.dataset.tip);
    b.onclick = () => {
      if (targets.length === 1) { open(targets[0]); return; }
      const old = box.querySelector('.aside-menu'); if (old) { old.remove(); return; }
      const menu = document.createElement('div'); menu.className = 'aside-menu back';
      targets.forEach(t => { const it = document.createElement('button'); it.type = 'button'; it.textContent = label(t); it.onclick = () => open(t); menu.append(it); });
      b.after(menu);
    };
    const cc = COLORS[isWc ? id : targets[0].dataset.id];
    if (cc) { b.style.background = cc[0]; b.style.color = cc[1]; }
    box.append(b); box.hidden = false;
  };
  document.addEventListener('spreadchange', paint);
  document.addEventListener('click', e => { if (!e.target.closest('.aside-btn.star')) box.querySelector('.aside-menu')?.remove(); });
  window.addEventListener('hashchange', () => setTimeout(paint, 60)); setTimeout(paint, 900);
})();
