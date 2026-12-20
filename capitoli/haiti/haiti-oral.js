// The Haitian Revolution · oral test (teacher only): a pop-up for the whiteboard or the teacher's phone.
// Same tool as capitoli/orwell/orwell-oral.js: the teacher questions 2–5 pupils together; questions come at random, first the facts
// every pupil must know (MUST), then the details (DETAILS); ✓ / ✗ per pupil; register + grading grid (Content · Language · Fluency, 4–10).
// Sessions are saved in saved['ht-oral'] (this browser + the teacher's account). Opened by a button with data-ht-oral on [scaf-ht-oral].
// To add a question: add ['question', 'answer'] to a list (an emoji at the start = the clue to show).
(() => {
  const MUST = [
    ['🏝️ Where is Saint-Domingue today? Who owned it in 1789?', 'Today it is <b>Haiti</b>, on the island of Hispaniola, in the Caribbean. In 1789 it was a <b>French colony</b>.'],
    ['What did the plantations produce?', '<b>Sugar and coffee</b> (also cotton and indigo), for Europe.'],
    ['Who worked on the plantations? Did they have rights?', '<b>Enslaved people</b>, brought from Africa on ships. They had <b>no rights</b>: the law (the Code Noir) said they were <b>property</b>.'],
    ['About how many enslaved people lived in the colony?', 'About <b>500,000</b>: nine people in ten.'],
    ['What happened in France in 1789?', 'The <b>French Revolution</b>: people asked for liberty and equality. In Saint-Domingue, enslaved people heard the news.'],
    ['🔥 When and where did the great uprising begin?', 'In <b>August 1791</b> (22 August), in the <b>north</b> of Saint-Domingue. Workers set fire to plantations and thousands joined.'],
    ['What happened in the forest of Bois Caïman?', 'On the night of <b>14 August 1791</b> leaders met, prayed and promised to fight together. <i>According to tradition.</i>'],
    ['Who was Toussaint Louverture?', 'Born <b>enslaved</b>, later free. An excellent <b>general and leader</b> of the revolution. He wrote a constitution in <b>1801</b>.'],
    ['What happened to Toussaint?', 'In <b>1802</b> French soldiers <b>arrested</b> him (Napoleon’s order) and sent him to France. He <b>died in prison</b> in 1803.'],
    ['⚔️ What did Napoleon do in 1802? Why?', 'He sent a <b>big army</b> to take back control of the colony. People feared slavery would come back (it did in Guadeloupe).'],
    ['Who won the Battle of Vertières? When?', 'The <b>Haitian army</b>, led by Dessalines, on <b>18 November 1803</b>. Many French soldiers had <b>yellow fever</b>.'],
    ['When did Haiti become independent? Who declared it?', 'On <b>1 January 1804</b>. <b>Dessalines</b> declared it (at Gonaïves).'],
    ['What is special about Haiti?', 'The <b>first country</b> born from a revolution of <b>enslaved people</b>.'],
    ['What does “Haiti” mean?', 'A <b>Taíno</b> word: “<b>land of high mountains</b>”.'],
    ['💰 What did France ask Haiti to do in 1825? Why is it a problem?', 'France recognized independence but asked <b>150 million francs</b> for the planters’ “property” (the enslaved people too). It was <b>very hard</b> for a poor country.'],
    ['When did Haiti finish paying?', 'In <b>1947</b>: 122 years later.'],
    ['Why did France free the enslaved people in 1794? (because / so)', 'France was <b>at war</b> with Britain and Spain and <b>needed soldiers</b>, so the Convention abolished slavery (4 February 1794).'],
  ];
  const DETAILS = [
    ['✊ Who was Dutty Boukman?', 'A <b>Vodou priest</b>, enslaved, who helped to begin the uprising of 1791. French soldiers killed him in November 1791.'],
    ['Who was Sanité Bélair?', 'A young woman, <b>free from birth</b>. She was a sergeant and then a <b>lieutenant</b>, fought on horseback and was <b>captured in 1802</b>, aged 21. <i>According to tradition: “Long live liberty! Down with slavery!”</i>'],
    ['Who was Jean-Jacques Dessalines?', 'Born <b>enslaved</b> (about 1758). Toussaint’s general. He led the army after 1802, <b>declared independence</b> and ruled until 1806, when he was killed.'],
    ['Who was Cécile Fatiman?', 'A <b>priestess</b> who took part in the ceremony of Bois Caïman (according to tradition).'],
    ['What is Vodou?', 'A <b>religion</b> with roots in West Africa, practiced in Haiti. For enslaved people it was a way to keep their culture and feel part of a community. <i>Respect: not a joke.</i>'],
    ['Who were the free people of color?', 'About <b>5 in 100</b> people: free, some owned land, but they had <b>no political rights</b>.'],
    ['What were maroons?', 'People who <b>escaped</b> from the plantations to the mountains (<b>marronage</b>).'],
    ['What did Toussaint’s constitution of 1801 say?', 'That <b>slavery was forbidden forever</b>, but Saint-Domingue stayed <b>French</b>.'],
    ['When did slavery end for good in the French colonies?', 'In <b>1848</b>.'],
    ['Who wrote the declaration of independence?', '<b>Boisrond-Tonnerre</b>.'],
    ['In 1838 the sum became… What happened?', 'France <b>reduced</b> it to <b>90 million</b> francs. Haiti borrowed money from French banks.'],
    ['1816: who helped Simón Bolívar, and how?', 'Haiti’s president <b>Pétion</b> gave <b>ships, weapons and soldiers</b>; he asked Bolívar to free the enslaved people in the lands he freed.'],
    ['1776 and 1948: what words are in the two texts?', '“<b>All men are created equal</b>” (US) and “<b>All human beings are born free and equal in dignity and rights</b>” (UN, 1948).'],
    ['💬 In your opinion, was the debt fair? Why? (because / so / but)', 'Open. Accept any opinion with a reason in English.'],
    ['💬 Which of the four voices would you like to meet? Why?', 'Open: Boukman, Toussaint, Sanité Bélair or Dessalines, with a reason.'],
    ['💬 What does freedom mean to you? Has your idea changed?', 'Open: compare with 10.2 and 10.30 on the book.'],
    ['💬 Imagine you are on the Night Road: which two things do you take? Why?', 'Open: two items and two reasons (use <i>because</i>).'],
  ];

  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clue = q => { const m = q.match(/^(\p{Extended_Pictographic}(?:️)?)\s*/u); return m ? [m[1], q.slice(m[0].length)] : ['', q]; };
  const pickFrom = list => list[Math.floor(Math.random() * list.length)];

  /* ---------- where it is saved ----------
     The sessions are in saved['ht-oral'] (core/script.js): in this browser and, when the teacher is signed in,
     in her account (core/cloud.js), like the answers of the book. "Clear answers · whole book" would empty it:
     we put it back right after. */
  const KEY = 'ht-oral';
  const load = () => { try { return JSON.parse(saved[KEY] || '[]'); } catch { return []; } };
  let sessions = load();
  const store = () => { saved[KEY] = JSON.stringify(sessions); persist(); results(); };
  document.getElementById('clearBtn')?.addEventListener('click', () => setTimeout(() => { if (sessions.length) store(); }));

  /* ---------- the grading grid: three marks from 4 to 10 for each pupil ---------- */
  const CRITERIA = [
    { k: 'c', name: 'Content', sub: 'facts about the Haitian Revolution', bands: [
      'all the facts to know + details, causes with because / so', 'almost all the facts to know + some details', 'most of the facts to know, a few gaps', 'few facts, many gaps', 'can’t answer'] },
    { k: 'l', name: 'Language', sub: 'past simple, because / so / but, vocabulary', bands: [
      'past simple always right, rich vocabulary', 'a few mistakes', 'mistakes, but you understand', 'many mistakes', 'only single words'] },
    { k: 'f', name: 'Fluency', sub: 'pronunciation, speaks without help', bands: [
      'fluent and clear', 'some pauses', 'slow, needs some help', 'very slow, needs a lot of help', 'doesn’t answer'] },
  ];
  const BANDS = ['10', '9–8', '7–6', '5', '4'];
  const MARKS = ['', '4', '4.5', '5', '5.5', '6', '6.5', '7', '7.5', '8', '8.5', '9', '9.5', '10'];
  const round5 = x => Math.round(x * 2) / 2;

  // what the pupil did: answered / asked, for the facts to know and for the details.
  // A question with no mark for this pupil (not asked to him) is not counted.
  const tally = (s, p) => {
    const t = { must: [0, 0], detail: [0, 0] };
    s.q.forEach(x => { const m = x.m[p]; if (m) { t[x.kind][1]++; if (m === 'y') t[x.kind][0]++; } });
    return t;
  };
  // a suggested Content mark from the answers: the facts to know count most, each detail answered adds half a point (max 1)
  const suggest = (s, p) => {
    const t = tally(s, p);
    if (!t.must[1] && !t.detail[1]) return '';
    const m = t.must[1] ? t.must[0] / t.must[1] : t.detail[0] / t.detail[1];
    return String(Math.min(10, Math.max(4, round5(4 + 5 * m + Math.min(1, t.detail[0] * .5)))));
  };
  const finalMark = (s, p) => {
    const g = s.g[p] || {};
    const c = g.c || suggest(s, p);
    const v = [c, g.l, g.f].filter(Boolean).map(Number);
    return v.length === 3 ? String(round5(v.reduce((a, b) => a + b) / 3)) : '';
  };

  document.body.insertAdjacentHTML('beforeend', `
    <div class="gq-overlay rj-modal ow-modal ow-oral ht-oral-modal" id="htOral" role="dialog" aria-modal="true" aria-labelledby="htOralTitle" hidden>
      <div class="gq-box">
        <div class="gq-top">
          <button type="button" class="gq-back" id="htOralBack" hidden>← Sessions</button>
          <span class="gq-title" id="htOralTitle">🎤 Oral test · The Haitian Revolution</span>
          <button type="button" class="gq-close" id="htOralClose" aria-label="Close">✕</button>
        </div>
        <div class="gq-area" id="htOralArea"></div>
      </div>
    </div>`);
  const modal = $('htOral'), area = $('htOralArea');
  let cur = null; // the open session
  let shown = false; // the answer of the current question is visible
  let setupN = 3;

  /* ---------- 1. new session or an old one ---------- */
  function setup() {
    cur = null;
    $('htOralBack').hidden = true;
    const old = sessions.slice().reverse();
    area.innerHTML = `<div class="gq-card ow-oral-setup">
      <p class="gq-instr">Ask the same question to <em>2 – 5 pupils</em>: the questions come at random, first <em>the facts everybody must know</em>, then <em>the details</em>.</p>
      <p class="ow-oral-row"><b>Pupils</b>${[2, 3, 4, 5].map(v => `<button type="button" class="ow-oral-n${setupN === v ? ' on' : ''}" data-n="${v}">${v}</button>`).join('')}</p>
      <div class="ow-oral-names">${Array.from({ length: setupN }, (_, i) => `<input type="text" id="htOralName${i}" placeholder="Pupil ${i + 1}" autocomplete="off">`).join('')}</div>
      <div class="gq-row"><button type="button" class="gq-btn" id="htOralGo">▶ Start</button></div>
    </div>
    ${old.length ? `<div class="gq-card ow-oral-old"><h3>Saved sessions</h3><ul>${old.map(s => `
      <li><button type="button" class="ow-oral-open-s" data-id="${s.id}"><b>${new Date(s.date).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}</b>
        <span>${s.names.map(esc).join(' · ')}</span><small>${s.q.length} questions</small></button>
        <button type="button" class="ow-oral-del" data-id="${s.id}" aria-label="Delete this session">🗑</button></li>`).join('')}</ul></div>` : ''}`;
  }

  function start() {
    const names = Array.from({ length: setupN }, (_, i) => ($(`htOralName${i}`).value || '').trim() || `Pupil ${i + 1}`);
    cur = { id: Date.now().toString(36), date: new Date().toISOString(), names, q: [], g: names.map(() => ({})) };
    sessions.push(cur);
    draw();
  }

  /* ---------- 2. the questions ---------- */
  // a question not asked yet in this session: the facts to know first, then the details
  function draw(kind) {
    const asked = new Set(cur.q.map(x => x.q));
    const left = list => list.filter(([q]) => !asked.has(q));
    const must = left(MUST), det = left(DETAILS);
    const k = kind || (must.length ? 'must' : 'detail');
    const pool = k === 'must' ? must : det;
    if (!pool.length) { store(); return board(k === 'must' ? 'No more “must know” questions: go on with the details.' : 'No more questions!'); }
    const [q, a] = pickFrom(pool);
    cur.q.push({ q, a, kind: k, m: cur.names.map(() => '') });
    shown = false;
    store();
    board();
  }

  function board(note = '') {
    $('htOralBack').hidden = false;
    const it = cur.q[cur.q.length - 1];
    const asked = new Set(cur.q.map(x => x.q));
    const mustLeft = MUST.filter(([q]) => !asked.has(q)).length, detLeft = DETAILS.filter(([q]) => !asked.has(q)).length;
    const cols = `style="--cols:${cur.names.length}"`;
    const [icon, text] = it ? clue(it.q) : ['', ''];
    area.innerHTML = `
      ${it ? `<div class="gq-card ow-oral-card ${it.kind}">
        <div class="gq-count">${it.kind === 'must' ? 'Must know' : 'Details'} · question ${cur.q.length}</div>
        ${icon ? `<div class="ow-oral-clue" aria-hidden="true">${icon}</div>` : ''}
        <p class="ow-oral-q">${esc(text)}</p>
        <div class="ow-oral-a"${shown ? '' : ' hidden'}>${it.a}</div>
        <div class="ow-oral-pupils" ${cols}>${cur.names.map((n, p) => {
          const t = tally(cur, p);
          return `<div class="ow-oral-p"><b>${esc(n)}</b><small>must ${t.must[0]}/${t.must[1]} · details ${t.detail[0]}/${t.detail[1]}</small>
            <span class="ow-oral-yn"><button type="button" data-p="${p}" data-v="y" class="${it.m[p] === 'y' ? 'on' : ''}" title="answered">✓</button><button type="button" data-p="${p}" data-v="n" class="${it.m[p] === 'n' ? 'on' : ''}" title="didn’t know">✗</button></span></div>`;
        }).join('')}</div>
        <p class="ow-oral-legend">✓ answered · ✗ didn’t know · nothing = not asked to this pupil</p>
      </div>` : ''}
      ${note ? `<p class="ow-oral-note">${esc(note)}</p>` : ''}
      <div class="gq-row ow-oral-tools">
        ${it ? `<button type="button" class="gq-btn alt" id="htOralShow">${shown ? '🙈 Hide the answer' : '👁 Show the answer'}</button>` : ''}
        <button type="button" class="gq-btn" id="htOralNext"${mustLeft || detLeft ? '' : ' disabled'}>Next question ▶ <small>${mustLeft ? `must know · ${mustLeft} left` : `details · ${detLeft} left`}</small></button>
      </div>
      ${register()}
      ${grid()}`;
  }

  // every question asked, with the marks of each pupil (click a mark to change it)
  const register = () => cur.q.length ? `<div class="gq-card ow-oral-reg">
    <h3>Questions asked</h3>
    <table><thead><tr><th>#</th><th>Question</th>${cur.names.map(n => `<th>${esc(n)}</th>`).join('')}</tr></thead><tbody>
    ${cur.q.map((x, i) => `<tr class="${x.kind}"><td>${i + 1}</td><td>${esc(clue(x.q)[1])}<small>${x.kind === 'must' ? 'must know' : 'detail'}</small></td>${x.m.map((m, p) => `<td><button type="button" class="ow-oral-cell ${m}" data-q="${i}" data-p="${p}" aria-label="change">${m === 'y' ? '✓' : m === 'n' ? '✗' : '·'}</button></td>`).join('')}</tr>`).join('')}
    </tbody></table></div>` : '';

  // the grading grid: Content is suggested from the answers (you can change it), Language and Fluency are yours
  const grid = () => `<div class="gq-card ow-oral-grid">
    <h3>Grading grid</h3>
    <table><thead><tr><th></th>${cur.names.map(n => `<th>${esc(n)}</th>`).join('')}</tr></thead><tbody>
      ${CRITERIA.map(c => `<tr><th>${c.name}<small>${c.sub}</small></th>${cur.names.map((_, p) => {
        const v = (cur.g[p] || {})[c.k] || '';
        const s = c.k === 'c' ? suggest(cur, p) : '';
        return `<td><select data-p="${p}" data-k="${c.k}">${MARKS.map(m => `<option value="${m}"${m === v ? ' selected' : ''}>${m || (s ? `${s} ✦` : '–')}</option>`).join('')}</select></td>`;
      }).join('')}</tr>`).join('')}
      <tr class="fin"><th>Final mark<small>average of the three</small></th>${cur.names.map((_, p) => `<td><b>${finalMark(cur, p) || '–'}</b></td>`).join('')}</tr>
    </tbody></table>
    <p class="ow-oral-legend">✦ = suggested from the answers: the facts to know count most, each detail answered adds ½ point (max 1).</p>
    <details class="ow-oral-bands"><summary>What the marks mean</summary>
      <table><thead><tr><th></th>${BANDS.map(b => `<th>${b}</th>`).join('')}</tr></thead><tbody>
      ${CRITERIA.map(c => `<tr><th>${c.name}</th>${c.bands.map(b => `<td>${b}</td>`).join('')}</tr>`).join('')}
      </tbody></table></details>
  </div>`;

  /* ---------- clicks ---------- */
  area.addEventListener('click', e => {
    const n = e.target.closest('.ow-oral-n');
    if (n) { setupN = +n.dataset.n; return setup(); }
    if (e.target.closest('#htOralGo')) return start();
    const o = e.target.closest('.ow-oral-open-s');
    if (o) { cur = sessions.find(s => s.id === o.dataset.id); shown = false; return board(); }
    const d = e.target.closest('.ow-oral-del');
    if (d) {
      if (!confirm('Delete this session?')) return;
      sessions = sessions.filter(s => s.id !== d.dataset.id); store(); return setup();
    }
    if (!cur) return;
    const it = cur.q[cur.q.length - 1];
    const yn = e.target.closest('.ow-oral-yn button');
    if (yn && it) { const p = +yn.dataset.p; it.m[p] = it.m[p] === yn.dataset.v ? '' : yn.dataset.v; store(); return board(); }
    const cell = e.target.closest('.ow-oral-cell');
    if (cell) { const x = cur.q[+cell.dataset.q], p = +cell.dataset.p; x.m[p] = { '': 'y', y: 'n', n: '' }[x.m[p]]; store(); return board(); }
    if (e.target.closest('#htOralShow')) { shown = !shown; return board(); }
    if (e.target.closest('#htOralNext')) return draw();
  });
  area.addEventListener('change', e => {
    const s = e.target.closest('select[data-p]');
    if (!s || !cur) return;
    const p = +s.dataset.p;
    cur.g[p] = { ...(cur.g[p] || {}), [s.dataset.k]: s.value };
    store();
    board();
  });

  const open = () => {
    sessions = load();
    modal.hidden = false;
    document.documentElement.classList.add('gq-open');
    setup();
    $('htOralClose').focus();
  };
  const close = () => { modal.hidden = true; document.documentElement.classList.remove('gq-open'); };
  $('htOralClose').addEventListener('click', close);
  $('htOralBack').addEventListener('click', setup);
  modal.addEventListener('click', e => { if (e.target === modal) close(); });
  document.addEventListener('click', e => { if (e.target.closest('[data-ht-oral]')) open(); });
  // while the pop-up is open the arrow keys must not turn the book's pages
  document.addEventListener('keydown', e => {
    if (modal.hidden) return;
    if (e.key === 'Escape') close();
    e.stopPropagation();
  }, true);
  /* ---------- the results, under the button on [scaf-ow-bring]: export them, delete them when transcribed ---------- */
  const DATE = iso => new Date(iso).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
  const rowsOf = s => s.names.map((n, p) => {
    const t = tally(s, p), g = s.g[p] || {};
    return { name: n, must: t.must, det: t.detail, c: g.c || suggest(s, p), l: g.l || '', f: g.f || '', fin: finalMark(s, p),
      yes: s.q.filter(x => x.m[p] === 'y').map(x => clue(x.q)[1]), no: s.q.filter(x => x.m[p] === 'n').map(x => clue(x.q)[1]) };
  });
  // a CSV file for Excel (Italian Excel: “;” between the columns, “,” for the decimals)
  function exportCsv(list, keys) {                  // keys = only these pupils (`session.position`), the ones not yet in the register
    const cell = v => '"' + String(v).replace(/"/g, '""') + '"';
    const num = v => String(v).replace('.', ',');
    const head = ['Date', 'Pupil', 'Must know (answered)', 'Must know (asked)', 'Details (answered)', 'Details (asked)', 'Content', 'Language', 'Fluency', 'Final mark', 'Answered', 'Didn’t know'];
    const lines = [head.map(cell).join(';')];
    list.forEach(s => rowsOf(s).forEach((r, p) => (keys && !keys.includes(`${s.id}.${p}`)) || lines.push([DATE(s.date), r.name, r.must[0], r.must[1], r.det[0], r.det[1], num(r.c), num(r.l), num(r.f), num(r.fin), r.yes.join(' | '), r.no.join(' | ')].map(cell).join(';'))));
    const blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `haiti-oral-test-${list.length === 1 ? new Date(list[0].date).toISOString().slice(0, 10) : 'all'}.csv`;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function results() {
    const box = document.getElementById('htOralResults');
    if (!box) return;
    const list = load().slice().reverse();
    box.innerHTML = list.length ? `<div class="ow-res-top"><b>Results</b><small>saved in your account</small>
        <button type="button" data-htres="csv-all">⬇ Export all</button><button type="button" data-htres="del-all">🗑 Delete all</button></div>
      ${list.map(s => `<section class="ow-res-s"><header><b>${DATE(s.date)}</b><span>${s.q.length} questions</span>
          <button type="button" data-htres="open" data-id="${s.id}">✏️ Open</button><button type="button" data-htres="csv" data-id="${s.id}">⬇ Export</button><button type="button" data-htres="del" data-id="${s.id}">🗑 Delete</button></header>
        <table><thead><tr><th>Pupil</th><th>Must know</th><th>Details</th><th>Content</th><th>Language</th><th>Fluency</th><th>Final</th></tr></thead><tbody>
        ${rowsOf(s).map(r => `<tr><td>${esc(r.name)}</td><td>${r.must[0]}/${r.must[1]}</td><td>${r.det[0]}/${r.det[1]}</td><td>${r.c || '–'}</td><td>${r.l || '–'}</td><td>${r.f || '–'}</td><td><b>${r.fin || '–'}</b></td></tr>`).join('')}
        </tbody></table></section>`).join('')}`
      : '<p class="ow-res-none">No results yet: they appear here after an oral test.</p>';
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-htres]');
    if (!b) return;
    sessions = load();
    const s = sessions.find(x => x.id === b.dataset.id);
    const what = b.dataset.htres;
    if (what === 'csv-all') return sessions.length && exportCsv(sessions);
    if (what === 'csv' && s) return exportCsv([s]);
    if (what === 'open' && s) { open(); cur = s; shown = false; return board(); }
    if (what === 'del' && s && confirm(`Delete the results of ${DATE(s.date)} (${s.names.join(', ')})? Did you write them down or export them?`)) {
      sessions = sessions.filter(x => x !== s); store();
    }
    if (what === 'del-all' && confirm('Delete ALL the results of the oral tests? Did you write them down or export them?')) { sessions = []; store(); }
  });
  // the results come from the account after the sign-in: draw them again when the page is opened
  document.addEventListener('spreadchange', results);
  results();

  // the "Oral tests" page of the teacher (oral-hub.js): one record per pupil of a session, key = <session>.<pupil>
  (window.ORAL_SOURCES ||= []).push({
    id: 'ht',
    records: () => load().flatMap(s => rowsOf(s).map((r, p) => ({ key: `${s.id}.${p}`, date: s.date, name: r.name, final: r.fin,
      marks: [['Content', r.c], ['Language', r.l], ['Fluency', r.f]], notes: [['Answered', r.yes.join('; ')], ['Didn’t know', r.no.join('; ')]] }))),
    // the session goes away when all its pupils are deleted
    remove: (key, gone) => {
      const sid = key.split('.')[0];
      sessions = load();
      const s = sessions.find(x => x.id === sid);
      if (s && s.names.every((_, p) => gone(`${sid}.${p}`))) { sessions = sessions.filter(x => x !== s); store(); }
    },
    csv: keys => exportCsv(load(), keys),
  });

  window.HT_ORAL = { open, must: MUST, details: DETAILS };
})();
