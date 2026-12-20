// "Oral tests" (For the teacher, first of the part): every section that has an oral test, with its buttons, and the
// tests saved in the book that still have to be copied into the register.
// ✓ on a pupil = copied into the register → it goes to the Archive (from there: back to "to do", or delete).
// The saved tests are given by the recording tools themselves (window.ORAL_SOURCES: oral-exam.js, shk-oral-record.js,
// orwell-oral.js, haiti-oral.js). The state of a record is saved['oral-state:<source>:<key>']:
// '1' = in the register (archived), 'x' = deleted here, '0' / nothing = to do.
(() => {
  // go = a spread to open (data-id) · open = the attribute that opens the tool's pop-up · src = the recording tool
  const SECTIONS = [
    { title: 'Present simple · conversation', color: '#c97df6', src: 'ps', links: [['🎤 Oral exam', 'scaf-ps-oral'], ['📐 Second grid', 'scaf-ps-oral-alt'], ['🖨️ Card for the desk', 'scaf-ps-oral-map']] },
    { title: 'Sonnet 130', color: '#b23a48', src: 'shk', open: 'data-shk-oral', links: [['📐 Grid', 'scaf-shk-oral'], ['📐 Second grid', 'scaf-shk-oral-alt'], ['🖨️ Card for the desk', 'scaf-shk-oral-map'], ['💬 Line by line', 'scaf-shk-lines']] },
    { title: 'Meet the author · Orwell', color: '#d8473a', src: 'ow', open: 'data-ow-oral', links: [['📐 Test page', 'scaf-ow-oral'], ['📐 Second grid', 'scaf-ow-oral-alt'], ['🖨️ Map', 'scaf-ow-oral-map']] },
    { title: 'The Haitian Revolution', color: '#2f6fd6', src: 'ht', open: 'data-ht-oral', links: [['📐 Test page', 'scaf-ht-oral'], ['📐 Second grid', 'scaf-ht-oral-alt'], ['🖨️ Map', 'scaf-ht-oral-map']] },
    { title: 'Describing photos', color: '#4aa8ec', links: [['📐 Lesson plan and grid', 'scaf-dp-lessons'], ['📐 Second grid', 'scaf-dp-oral-alt'], ['🖨️ Card for the desk', 'scaf-dp-card']] },
    { title: 'Persephone’s play', color: '#7b3fc4', links: [['📐 Grading grid', 'scaf-greek-grid']] },
  ];
  const PK = 'oral-state:';
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const DATE = iso => new Date(iso).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
  const source = id => (window.ORAL_SOURCES || []).find(s => s.id === id);
  const state = (id, key) => saved[`${PK}${id}:${key}`] || '0';
  const setState = (id, key, v) => { saved[`${PK}${id}:${key}`] = v; persist(); document.dispatchEvent(new Event('oral-state')); };   // the recording tools hide what is archived
  const recordsOf = sec => (sec.src && source(sec.src)?.records() || []).filter(r => state(sec.src, r.key) !== 'x')
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const count = v => SECTIONS.reduce((n, sec) => n + recordsOf(sec).filter(r => state(sec.src, r.key) === v).length, 0);
  let archive = false; // which tab is open
  let shown = -1;      // which section is open (-1 = none: only the boxes with their numbers)

  const style = document.createElement('style');
  style.textContent = `
    .oh-tile { grid-column: 1 / -1; display: flex; align-items: center; gap: 14px; padding: 16px 22px; border: 0; border-radius: 16px; background: #c2185b; color: #fff; font: 700 22px 'Fredoka', 'Nunito', sans-serif; text-align: left; cursor: pointer; }
    .oh-tile small { font: 600 14px 'Nunito', sans-serif; opacity: .9; }
    .oh-tile b { margin-left: auto; padding: 6px 14px; border-radius: 999px; background: #fff; color: #c2185b; font: 800 15px 'Nunito', sans-serif; white-space: nowrap; }
    .oh { position: fixed; inset: 0; z-index: 8000; overflow: auto; padding: 0 14px 40px; background: #fff8f2; color: #2b2723; font-family: 'Nunito', sans-serif; }
    .oh[hidden] { display: none; }
    .oh-in { max-width: 1000px; margin: 0 auto; }
    .oh-top { position: sticky; top: 0; z-index: 1; display: flex; flex-wrap: wrap; align-items: center; gap: 10px; padding: 16px 0 12px; background: #fff8f2; }
    .oh-top h2 { flex: 1; margin: 0; font: 400 30px 'Gloock', Georgia, serif; }
    .oh button, .oh a.oh-go { display: inline-block; padding: 8px 14px; border: 0; border-radius: 999px; background: #fff; box-shadow: inset 0 0 0 2px #e5cfc3; color: inherit; font: 800 14px 'Nunito', sans-serif; text-decoration: none; cursor: pointer; }
    .oh button.on { background: #2b2723; color: #fff; box-shadow: none; }
    .oh button.pri { background: var(--c, #c2185b); color: #fff; box-shadow: none; }
    .oh button.del { color: #d8473a; }
    .oh section { margin: 0 0 16px; padding: 14px 16px; border-radius: 16px; background: #fff; box-shadow: inset 0 0 0 2px #ecd9cf; border-top: 8px solid var(--c); }
    .oh-boxes { display: flex; flex-wrap: wrap; gap: 14px 10px; margin: 8px 0 18px; }
    .oh .oh-box { position: relative; flex: 1 1 140px; min-height: 76px; padding: 12px 10px; border-radius: 16px; border-top: 8px solid var(--c); box-shadow: inset 0 0 0 2px #ecd9cf; font: 700 16px/1.2 'Fredoka', 'Nunito', sans-serif; }
    .oh .oh-box.on { background: var(--c); color: #fff; box-shadow: none; }
    .oh-box i { position: absolute; top: -16px; right: -6px; min-width: 30px; padding: 0 8px; border-radius: 999px; border: 3px solid #fff8f2; background: #e5243b; color: #fff; font: 800 15px/28px 'Nunito', sans-serif; font-style: normal; }
    .oh h3 { display: flex; flex-wrap: wrap; align-items: baseline; gap: 10px; margin: 0 0 10px; font: 700 20px 'Fredoka', 'Nunito', sans-serif; }
    .oh h3 small { font: 800 13px 'Nunito', sans-serif; color: #c2185b; }
    .oh-links { display: flex; flex-wrap: wrap; gap: 8px; }
    .oh-none { margin: 10px 0 0; font-size: 13px; color: #8a7f72; }
    .oh-rec { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-top: 8px; padding: 10px 12px; border-radius: 12px; background: #fff8f2; }
    .oh-rec > label { display: flex; align-items: center; gap: 8px; min-width: 210px; cursor: pointer; }
    .oh-rec input { width: 22px; height: 22px; accent-color: #3aa04a; }
    .oh-rec label small { display: block; font-size: 12px; color: #8a7f72; }
    .oh-marks { flex: 1 1 280px; font-size: 14px; }
    .oh-marks em { font-style: normal; font-weight: 800; margin-right: 10px; white-space: nowrap; }
    .oh-marks em.fin { padding: 2px 10px; border-radius: 999px; background: #2b2723; color: #fff; }
    .oh-marks details { margin-top: 4px; font-size: 13px; color: #5c5349; }
    .oh-marks details p { margin: 4px 0 0; }
    @media print { .oh, .oh-tile { display: none !important; } }`;
  document.head.append(style);
  document.body.insertAdjacentHTML('beforeend', '<div class="oh" id="oralHub" role="dialog" aria-label="Oral tests" hidden><div class="oh-in" id="oralHubIn"></div></div>');
  const box = document.getElementById('oralHub'), inner = document.getElementById('oralHubIn');

  function recHtml(sec, r) {
    const notes = (r.notes || []).filter(([, v]) => v);
    return `<div class="oh-rec" data-src="${sec.src}" data-key="${esc(r.key)}">
      <label><input type="checkbox" data-oh="done"${archive ? ' checked' : ''}><span><b>${esc(r.name) || '(no name)'}</b><small>${DATE(r.date)}${archive ? ' · in the register' : ' · tick when it is in the register'}</small></span></label>
      <div class="oh-marks">${r.marks.map(([n, v]) => `<em>${esc(n)} ${esc(v) || '–'}</em>`).join('')}<em class="fin">Final ${esc(r.final) || '–'}</em>
        ${notes.length ? `<details><summary>comments</summary>${notes.map(([n, v]) => `<p><b>${esc(n)}:</b> ${esc(v)}</p>`).join('')}</details>` : ''}</div>
      <button type="button" class="del" data-oh="del" aria-label="Delete">🗑</button></div>`;
  }

  function draw() {
    const todo = count('0'), done = count('1');
    inner.innerHTML = `<div class="oh-top"><h2>🎤 Oral tests</h2>
        <button type="button" data-oh="todo" class="${archive ? '' : 'on'}">To register (${todo})</button>
        <button type="button" data-oh="arch" class="${archive ? 'on' : ''}">🗄️ Archive (${done})</button>
        <button type="button" data-oh="close" aria-label="Close">✕</button></div>
      <div class="oh-boxes">${SECTIONS.map((sec, i) => {
        const n = recordsOf(sec).filter(r => state(sec.src, r.key) === (archive ? '1' : '0')).length;
        return `<button type="button" class="oh-box${i === shown ? ' on' : ''}" style="--c:${sec.color}" data-oh="sec" data-i="${i}" aria-expanded="${i === shown}">${esc(sec.title)}${n ? `<i>${n}</i>` : ''}</button>`;
      }).join('')}</div>
      ${shown < 0 ? '' : sectionHtml(SECTIONS[shown])}`;
  }

  function sectionHtml(sec) {
    const list = recordsOf(sec).filter(r => state(sec.src, r.key) === (archive ? '1' : '0'));
    return `<section style="--c:${sec.color}"><h3>${esc(sec.title)}${!archive && list.length ? `<small>● ${list.length} to register</small>` : ''}</h3>
      ${!archive ? `<div class="oh-links">
        ${sec.open ? `<button type="button" class="pri" ${sec.open}>🎤 Record the oral test</button>` : ''}
        ${sec.links.map(([label, id]) => `<a class="oh-go" data-oh="go" href="#s=${id}">${label}</a>`).join('')}
        ${list.length && source(sec.src).csv ? `<button type="button" data-oh="csv" data-src="${sec.src}">⬇ CSV for the register</button>` : ''}</div>`
        : list.length ? `<div class="oh-links"><button type="button" class="del" data-oh="del-arch" data-src="${sec.src}">🗑 Delete all these</button></div>` : ''}
      ${list.map(r => recHtml(sec, r)).join('')}
      ${!sec.src ? '<p class="oh-none">Grid on paper only: nothing is saved in the book.</p>' : !list.length ? `<p class="oh-none">${archive ? 'Nothing in the archive.' : 'Nothing to register ✓'}</p>` : ''}</section>`;
  }

  const open = () => { archive = false; shown = -1; box.hidden = false; document.documentElement.classList.add('gq-open'); draw(); box.scrollTop = 0; };
  const close = () => {
    if (box.hidden) return;
    box.hidden = true;
    document.documentElement.classList.remove('gq-open');
    renderHome(); // the number on the button
  };

  const remove = (id, rec) => {
    setState(id, rec.key, 'x');
    source(id).remove(rec.key, k => state(id, k) === 'x');
  };

  box.addEventListener('click', e => {
    // a tool's pop-up takes the place of this page (its own listener opens it)
    if (e.target.closest('[data-shk-oral],[data-ow-oral],[data-ht-oral]')) { box.hidden = true; return; }
    const b = e.target.closest('[data-oh]');
    if (!b) return;
    const what = b.dataset.oh;
    if (what === 'close' || what === 'go') return close();
    if (what === 'todo' || what === 'arch') { archive = what === 'arch'; return draw(); }
    if (what === 'sec') { shown = shown === +b.dataset.i ? -1 : +b.dataset.i; return draw(); }
    if (what === 'csv') {                 // only what is not archived yet (not ticked as "in the register")
      const sec = SECTIONS.find(s => s.src === b.dataset.src);
      return source(sec.src).csv(recordsOf(sec).filter(r => state(sec.src, r.key) === '0').map(r => r.key));
    }
    if (what === 'del') {
      const row = b.closest('.oh-rec'), id = row.dataset.src;
      const rec = source(id).records().find(r => r.key === row.dataset.key);
      if (rec && confirm(`Delete the oral test of ${rec.name || 'this pupil'} (${DATE(rec.date)})? It cannot be undone.`)) { remove(id, rec); draw(); }
      return;
    }
    if (what === 'del-arch') {
      const sec = SECTIONS.find(s => s.src === b.dataset.src);
      const list = recordsOf(sec).filter(r => state(sec.src, r.key) === '1');
      if (confirm(`Delete ${list.length} archived oral test(s) of “${sec.title}”? It cannot be undone.`)) { list.forEach(r => remove(sec.src, r)); draw(); }
    }
  });
  box.addEventListener('change', e => {
    if (e.target.dataset.oh !== 'done') return;
    const row = e.target.closest('.oh-rec');
    setState(row.dataset.src, row.dataset.key, e.target.checked ? '1' : '0');
    draw();
  });
  document.addEventListener('click', e => { if (e.target.closest('[data-oral-hub]')) { e.preventDefault(); open(); } });
  document.addEventListener('keydown', e => { // while the page is open the arrow keys must not turn the book's pages
    if (box.hidden) return;
    if (e.key === 'Escape') close();
    e.stopPropagation();
  }, true);
  // "Clear answers · whole book" must not bring the archived tests back to "to register"
  document.getElementById('clearBtn')?.addEventListener('click', () => {
    const keep = Object.entries(saved).filter(([k]) => k.startsWith(PK));
    setTimeout(() => { if (keep.length) { keep.forEach(([k, v]) => { saved[k] = v; }); persist(); } });
  });

  window.ORAL_HUB = {
    tile() {
      const n = count('0');
      return `<button type="button" class="oh-tile" data-oral-hub>🎤 Oral tests <small>all the sections · what is still to register · archive</small>${n ? `<b>${n} to register</b>` : ''}</button>`;
    },
    toc: () => '<a class="toc-games" href="#home" data-oral-hub>🎤 Oral tests</a>',
    open,
  };
  if (isTeacher()) renderHome();
})();
