// Sonnet 130 · oral test: the teacher's record sheet (teacher only), a pop-up opened by [data-shk-oral] on [scaf-shk-oral] and [scaf-shk-oral-alt].
// One sheet per pupil, filled while they speak: name, line, and for every column of the grading grid a ✓ / ✗, a mark (4–10)
// and a comment. Everything is saved at once, while typing (saved['shk-oral:<id>'] = one entry per pupil, browser + teacher's account,
// like the Present simple oral exam). The final mark is the average of the marks, to .5 (it can be changed).
// ⬇ exports a CSV for teacherREGISTRO: "Student", criterion, "criterion - commento" (the names are the ones of
// "Sonnet 130 · Oral test" in textbook-verifiche.js: Meaning, Form, Figures of speech, Words & message, Speaking).
// Grid A = the standard grid; grid B = the second grid, with the card on the desk (Italian names).
(() => {
  const GRIDS = {
    a: {
      name: 'Standard grid',
      rows: [
        ['meaning', 'Meaning', 'translation and understanding', ['cannot translate the line, even with help', 'translates the main words; the meaning is not clear', 'translates the line correctly', 'translates it and explains it clearly in English']],
        ['form', 'Form', 'syllables, quatrain / couplet, rhyme', ['does not know where the line is or what it rhymes with', 'gives one or two pieces of information', 'syllables, position and rhyme are correct', 'all correct, with the rhyme scheme and iambic pentameter']],
        ['figures', 'Figures of speech', 'names them and explains them', ['names none', 'names one, without explaining', 'names the main figures and quotes the words', 'names all of them and explains why they are there']],
        ['words', 'Words & message', 'key words, double meanings, the whole poem', ['no comment on the words', 'one simple comment', 'explains a key word and links it to the poem', 'double meanings, irony, the twist: makes connections on their own']],
        ['speaking', 'Speaking', 'fluency, pronunciation, technical words', ['needs constant questions; many mistakes', 'speaks with pauses, some mistakes', 'speaks in order, uses the sentence starters', 'fluent, accurate, uses the technical words naturally']],
      ],
    },
    b: {
      name: 'Second grid (card on the desk)',
      rows: [
        ['meaning', 'Significato', 'traduzione e comprensione', ['traduce poche parole, anche con la scheda', 'traduce le parole principali con la scheda', 'legge la traduzione e spiega il senso del verso', 'spiega il senso con parole sue, anche in inglese semplice']],
        ['form', 'Forma e figure', 'dove è, rima, figure', ['non dice nulla su forma o figure', 'dice dove è il verso o con chi rima, con la scheda', 'dice posizione, rima e una figura', 'posizione, rima e più figure, spiegate']],
        ['words', 'Messaggio', 'parole chiave e poesia', ['nessun commento', 'un commento semplice su una parola', 'spiega una parola chiave e la collega alla poesia', 'collega il verso al tutto: ironia, svolta, scherzo sui poeti']],
      ],
    },
  };
  const MARKS = ['', '4', '4.5', '5', '5.5', '6', '6.5', '7', '7.5', '8', '8.5', '9', '9.5', '10'];
  const BANDS = ['4–5', '6', '7–8', '9–10'];
  const bandOf = m => (m < 5.75 ? 0 : m < 7 ? 1 : m < 9 ? 2 : 3);
  const PK = 'shk-oral:';
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const half = x => Math.round(x * 2) / 2;
  const $ = id => document.getElementById(id);

  document.head.insertAdjacentHTML('beforeend', `<style>
    .shr-open { display: flex; align-items: center; gap: 1.2cqw; margin: 1.2cqw 0 0; }
    .shr-open button { flex: 0 0 auto; padding: 1cqw 2cqw; border: 0; border-radius: 999px; background: #c2185b; color: #fff; font: 800 1.6cqw/1 'Nunito', sans-serif; cursor: pointer; white-space: nowrap; }
    .shr-open small { font: 400 1.2cqw/1.3 'Nunito', sans-serif; color: #6b5d6b; }
    .shr-modal { position: fixed; inset: 0; z-index: 9000; display: flex; align-items: flex-start; justify-content: center; overflow: auto; padding: 24px 12px; background: rgba(60, 20, 45, .6); font-family: 'Nunito', sans-serif; }
    .shr-modal[hidden] { display: none; }
    .shr-box { width: 100%; max-width: 1000px; border-radius: 18px; background: #fff8f2; color: #2b2723; box-shadow: 0 10px 40px rgba(0, 0, 0, .35); }
    .shr-top { display: flex; align-items: center; gap: 10px; padding: 12px 16px; border-bottom: 2px solid #ecd9cf; }
    .shr-top b { flex: 1; font: 400 24px 'Gloock', Georgia, serif; }
    .shr-top button, .shr-btn { padding: 8px 14px; border: 0; border-radius: 999px; background: #fff; box-shadow: inset 0 0 0 2px #e5cfc3; font: 800 15px 'Nunito', sans-serif; cursor: pointer; color: inherit; }
    .shr-btn.pri { background: #c2185b; color: #fff; box-shadow: none; }
    .shr-btn.del { color: #d8473a; }
    .shr-area { padding: 16px; }
    .shr-saved { margin-left: auto; font-size: 13px; font-weight: 700; color: #3a8a4a; }
    .shr-head { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-bottom: 14px; }
    .shr-head input, .shr-head select { padding: 9px 12px; border: 2px solid #e5cfc3; border-radius: 10px; font: 700 16px 'Nunito', sans-serif; background: #fff; }
    .shr-head input.nm { flex: 1; min-width: 180px; }
    .shr-row { display: grid; grid-template-columns: 170px 1fr; gap: 12px; margin-bottom: 10px; padding: 10px 12px; border-radius: 12px; background: #fff; box-shadow: inset 0 0 0 2px #ecd9cf; }
    .shr-row h4 { margin: 0; font: 800 17px 'Nunito', sans-serif; }
    .shr-row h4 small { display: block; margin-top: 2px; font: 400 12px/1.3 'Nunito', sans-serif; color: #8a7f72; }
    .shr-ctl { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .shr-ck { width: 44px; height: 44px; border: 0; border-radius: 50%; background: #f6efe3; box-shadow: inset 0 0 0 2px #e5cfc3; font: 800 22px 'Nunito', sans-serif; color: #8a7f72; cursor: pointer; }
    .shr-ck.on.y { background: #3aa04a; color: #fff; box-shadow: none; }
    .shr-ck.on.n { background: #d8473a; color: #fff; box-shadow: none; }
    .shr-ctl select { padding: 8px 10px; border: 2px solid #e5cfc3; border-radius: 10px; font: 800 17px 'Nunito', sans-serif; background: #fff; }
    .shr-ctl textarea { flex: 1 1 260px; min-height: 44px; padding: 8px 10px; border: 2px solid #e5cfc3; border-radius: 10px; font: 400 15px/1.3 'Nunito', sans-serif; resize: vertical; }
    .shr-band { flex-basis: 100%; font-size: 12.5px; color: #8a7f72; }
    .shr-band b { color: #c2185b; }
    .shr-fin { display: flex; align-items: center; gap: 12px; margin: 14px 0 4px; font-weight: 800; }
    .shr-fin output { display: inline-block; min-width: 54px; padding: 8px 14px; border-radius: 999px; background: #2b2723; color: #fff; font-size: 20px; text-align: center; }
    .shr-fin select { padding: 8px 10px; border: 2px solid #e5cfc3; border-radius: 10px; font: 800 16px 'Nunito', sans-serif; }
    .shr-list { width: 100%; border-collapse: collapse; font-size: 15px; }
    .shr-list th { padding: 6px 8px; text-align: center; border-bottom: 2px solid #2b2723; }
    .shr-list td { padding: 7px 8px; text-align: center; border-bottom: 1px solid #ecd9cf; }
    .shr-list td:first-child, .shr-list th:first-child { text-align: left; }
    .shr-list td small { display: block; color: #8a7f72; font-size: 12px; }
    .shr-list .go { cursor: pointer; font-weight: 800; background: none; border: 0; font: 800 16px 'Nunito', sans-serif; text-align: left; color: #c2185b; }
    .shr-tools { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 14px; }
    .shr-none { color: #8a7f72; }
    @media (max-width: 640px) { .shr-row { grid-template-columns: 1fr; } }
  </style>`);

  document.body.insertAdjacentHTML('beforeend', `<div class="shr-modal" id="shrModal" role="dialog" aria-modal="true" aria-labelledby="shrTitle" hidden>
    <div class="shr-box"><div class="shr-top"><button type="button" id="shrBack" hidden>← Pupils</button><b id="shrTitle">🎤 Sonnet 130 · oral test</b><span class="shr-saved" id="shrSaved"></span><button type="button" id="shrClose" aria-label="Close">✕</button></div>
    <div class="shr-area" id="shrArea"></div></div></div>`);
  const modal = $('shrModal'), area = $('shrArea');

  /* ---------- saved: one entry per pupil; a deleted pupil stays as {"del":1} so that other devices do not bring it back ---------- */
  const read = v => { try { return JSON.parse(v); } catch { return null; } };
  const load = () => Object.keys(saved).filter(k => k.startsWith(PK)).map(k => read(saved[k])).filter(s => s && !s.del && s.id)
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const putOne = s => { saved[PK + s.id] = JSON.stringify(s); };
  let cur = null, timer = null, notice = null;
  const grid = s => GRIDS[s.grid] || GRIDS.a;
  const persistNow = () => {
    if (cur) putOne(cur);
    persist();
    $('shrSaved').textContent = '✓ saved';
    clearTimeout(notice);
    notice = setTimeout(() => { $('shrSaved').textContent = ''; }, 1500);
  };
  const keep = () => { $('shrSaved').textContent = '…'; clearTimeout(timer); timer = setTimeout(persistNow, 400); };
  document.getElementById('clearBtn')?.addEventListener('click', () => setTimeout(() => { const l = load(); if (l.length) { l.forEach(putOne); persist(); } }));

  const marks = s => grid(s).rows.map(([k]) => parseFloat(String((s.rows[k] || {}).m || '').replace(',', '.'))).filter(Number.isFinite);
  const suggested = s => { const v = marks(s); return v.length ? String(half(v.reduce((a, b) => a + b, 0) / v.length)) : ''; };
  const finalOf = s => s.final || suggested(s);

  /* ---------- the list of pupils ---------- */
  function showList() {
    flush();
    cur = null;
    $('shrBack').hidden = true;
    const list = load();
    area.innerHTML = `<div class="shr-tools"><button type="button" class="shr-btn pri" data-n="a">＋ New pupil</button><button type="button" class="shr-btn" data-n="b">＋ New pupil · second grid</button>
      ${list.length ? '<button type="button" class="shr-btn" data-x="csv">⬇ Export CSV for the register</button>' : ''}</div>
      ${list.length ? `<table class="shr-list"><thead><tr><th>Pupil</th><th>Line</th><th>Final</th><th></th></tr></thead><tbody>${list.map(s => `<tr>
        <td><button type="button" class="go" data-open="${s.id}">${esc(s.name) || '(no name)'}</button><small>${new Date(s.date).toLocaleDateString('en-US', { day: 'numeric', month: 'short' })} · ${grid(s).rows.map(([k, n]) => `${esc(n.split(' ')[0])} ${esc((s.rows[k] || {}).m || '–')}`).join(' · ')}</small></td>
        <td>${esc(s.line) || '–'}</td><td><b>${finalOf(s) || '–'}</b></td>
        <td><button type="button" class="shr-btn del" data-del="${s.id}" aria-label="Delete">🗑</button></td></tr>`).join('')}</tbody></table>`
        : '<p class="shr-none">No pupils yet. Press “New pupil” and fill the sheet while they speak: everything is saved at once.</p>'}`;
  }

  /* ---------- one pupil ---------- */
  function newPupil(g) {
    cur = { id: Date.now().toString(36), date: new Date().toISOString(), name: '', line: '', grid: g, rows: {}, final: '' };
    showSheet();
  }
  function showSheet() {
    $('shrBack').hidden = false;
    const s = cur, G = grid(s);
    area.innerHTML = `<div class="shr-head"><input class="nm" id="shrName" type="text" placeholder="Pupil's name" autocomplete="off" value="${esc(s.name)}">
        <select id="shrLine" aria-label="Line"><option value="">Line…</option>${Array.from({ length: 14 }, (_, i) => `<option value="${i + 1}"${String(s.line) === String(i + 1) ? ' selected' : ''}>Line ${i + 1}</option>`).join('')}<option value="whole"${s.line === 'whole' ? ' selected' : ''}>Whole poem</option></select>
        <small>${esc(G.name)}</small></div>
      ${G.rows.map(([k, n, sub, bands]) => rowHtml(s, k, n, sub, bands)).join('')}
      <div class="shr-fin">Final mark <output id="shrFinal">${finalOf(s) || '–'}</output><label>change it <select id="shrFinSel">${MARKS.map(m => `<option value="${m}"${m === (s.final || '') ? ' selected' : ''}>${m || (suggested(s) ? `${suggested(s)} ✦` : '–')}</option>`).join('')}</select></label>
        <small>✦ = average of the marks, to .5</small></div>`;
  }
  function rowHtml(s, k, n, sub, bands) {
    const r = s.rows[k] || {};
    const m = parseFloat(String(r.m || '').replace(',', '.'));
    return `<div class="shr-row" data-k="${k}"><h4>${esc(n)}<small>${esc(sub)}</small></h4><div class="shr-ctl">
      <button type="button" class="shr-ck y ${r.ck === 'y' ? 'on' : ''}" data-ck="y" aria-label="yes">✓</button><button type="button" class="shr-ck n ${r.ck === 'n' ? 'on' : ''}" data-ck="n" aria-label="no">✗</button>
      <select data-f="m" aria-label="${esc(n)}: mark">${MARKS.map(v => `<option value="${v}"${v === (r.m || '') ? ' selected' : ''}>${v || 'mark'}</option>`).join('')}</select>
      <textarea data-f="c" placeholder="comment" aria-label="${esc(n)}: comment">${esc(r.c || '')}</textarea>
      <div class="shr-band" data-band>${Number.isFinite(m) ? `<b>${BANDS[bandOf(m)]}</b> · ${esc(bands[bandOf(m)])}` : ''}</div></div></div>`;
  }
  const refreshFinal = () => {
    $('shrFinal').textContent = finalOf(cur) || '–';
    const sel = $('shrFinSel');
    sel.options[0].textContent = suggested(cur) ? `${suggested(cur)} ✦` : '–';
  };
  // leaving a sheet with no name and nothing in it: do not keep an empty pupil
  function flush() {
    if (!cur) return;
    clearTimeout(timer);
    const empty = !cur.name.trim() && !cur.line && !cur.final && !Object.values(cur.rows).some(r => r && (r.ck || r.m || (r.c || '').trim()));
    if (empty) { saved[PK + cur.id] = JSON.stringify({ del: 1 }); persist(); } else persistNow();
  }

  area.addEventListener('input', e => {
    if (!cur) return;
    const t = e.target;
    if (t.id === 'shrName') { cur.name = t.value; return keep(); }
    const row = t.closest('.shr-row');
    if (row && t.dataset.f) { (cur.rows[row.dataset.k] = cur.rows[row.dataset.k] || {})[t.dataset.f] = t.value; if (t.dataset.f === 'm') { markChanged(row); } keep(); }
  });
  area.addEventListener('change', e => {
    if (!cur) return;
    const t = e.target;
    if (t.id === 'shrLine') { cur.line = t.value; return keep(); }
    if (t.id === 'shrFinSel') { cur.final = t.value; refreshFinal(); return keep(); }
    const row = t.closest('.shr-row');
    if (row && t.dataset.f === 'm') { cur.rows[row.dataset.k] = { ...(cur.rows[row.dataset.k] || {}), m: t.value }; markChanged(row); keep(); }
  });
  function markChanged(row) {
    const G = grid(cur).rows.find(([k]) => k === row.dataset.k);
    const m = parseFloat(String((cur.rows[row.dataset.k] || {}).m || '').replace(',', '.'));
    row.querySelector('[data-band]').innerHTML = Number.isFinite(m) ? `<b>${BANDS[bandOf(m)]}</b> · ${esc(G[3][bandOf(m)])}` : '';
    refreshFinal();
  }
  area.addEventListener('click', e => {
    const n = e.target.closest('[data-n]');
    if (n) return newPupil(n.dataset.n);
    const o = e.target.closest('[data-open]');
    if (o) { cur = load().find(s => s.id === o.dataset.open); return cur && showSheet(); }
    const d = e.target.closest('[data-del]');
    if (d) { const s = load().find(x => x.id === d.dataset.del); if (s && confirm(`Delete the sheet of ${s.name || 'this pupil'}? Export first if you need it!`)) { saved[PK + s.id] = JSON.stringify({ del: 1 }); persist(); showList(); } return; }
    if (e.target.closest('[data-x="csv"]')) return exportCsv();
    const ck = e.target.closest('[data-ck]');
    if (ck && cur) {
      const k = ck.closest('.shr-row').dataset.k, r = (cur.rows[k] = cur.rows[k] || {});
      r.ck = r.ck === ck.dataset.ck ? '' : ck.dataset.ck;
      ck.closest('.shr-ctl').querySelectorAll('[data-ck]').forEach(b => b.classList.toggle('on', b.dataset.ck === r.ck));
      keep();
    }
  });
  area.addEventListener('dblclick', e => {            // double click on a mark = 10
    const t = e.target;
    if (t.matches && t.matches('select[data-f="m"]')) { t.value = '10'; t.dispatchEvent(new Event('change', { bubbles: true })); }
  });

  /* ---------- CSV for the register (Italian Excel: ";" and decimal comma) ---------- */
  function exportCsv(keys) {                         // keys = only the tests not yet in the register
    const list = load().reverse().filter(s => !Array.isArray(keys) || keys.includes(s.id));
    const cell = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    const dec = v => String(v ?? '').replace('.', ',');
    const crit = [];
    list.forEach(s => grid(s).rows.forEach(([, n]) => { if (!crit.includes(n)) crit.push(n); }));
    const lines = [['Date', 'Line', 'Student', ...crit.flatMap(n => [n, `${n} - commento`]), 'Final mark'].map(cell).join(';')];
    list.forEach(s => {
      const byName = Object.fromEntries(grid(s).rows.map(([k, n]) => [n, s.rows[k] || {}]));
      lines.push([new Date(s.date).toISOString().slice(0, 10), s.line === 'whole' ? 'whole poem' : s.line, s.name,
        ...crit.flatMap(n => { const r = byName[n]; return r ? [dec(r.m), [r.ck === 'y' ? '✓' : r.ck === 'n' ? '✗' : '', (r.c || '').trim()].filter(Boolean).join(' ')] : ['', '']; }),
        dec(finalOf(s))].map(cell).join(';'));
    });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    a.download = `sonnet-130-oral-test-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // the "Oral tests" page of the teacher (oral-hub.js)
  (window.ORAL_SOURCES ||= []).push({
    id: 'shk',
    records: () => load().map(s => ({ key: s.id, date: s.date, name: s.name, final: finalOf(s),
      marks: grid(s).rows.map(([k, n]) => [n, (s.rows[k] || {}).m]),
      notes: grid(s).rows.map(([k, n]) => { const r = s.rows[k] || {}; return [n, [r.ck === 'y' ? '✓' : r.ck === 'n' ? '✗' : '', (r.c || '').trim()].filter(Boolean).join(' ')]; }) })),
    remove: key => { saved[PK + key] = JSON.stringify({ del: 1 }); persist(); },
    csv: keys => exportCsv(keys),
  });

  /* ---------- open / close ---------- */
  const open = () => { modal.hidden = false; document.documentElement.classList.add('gq-open'); showList(); };
  const close = () => { flush(); cur = null; modal.hidden = true; document.documentElement.classList.remove('gq-open'); };
  $('shrClose').addEventListener('click', close);
  $('shrBack').addEventListener('click', showList);
  modal.addEventListener('click', e => { if (e.target === modal) close(); });
  document.addEventListener('click', e => { if (e.target.closest('[data-shk-oral]')) open(); });
  window.addEventListener('pagehide', () => { if (cur) persistNow(); });
  document.addEventListener('keydown', e => {          // while the sheet is open the arrow keys must not turn the book's pages
    if (modal.hidden) return;
    if (e.key === 'Escape') close();
    e.stopPropagation();
  }, true);
})();
