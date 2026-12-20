// Orwell · oral test on his life (teacher only): a pop-up for the whiteboard or the teacher's phone.
// The teacher questions 2–5 pupils together. One question at a time comes at random: first the facts every pupil
// must know (MUST), then the details pupils may have studied on their own (DETAILS). Under the question, each pupil
// has ✓ (answered) / ✗ (didn't know) / nothing (not asked to him): a question nobody answered can go to another pupil.
// After a ✓, like in the Present simple oral exam: 💬 = spoke on their own and expanded, 🇮🇹 = said it in Italian first,
// an optional Language mark; after ✓ or ✗ a comment. ⏭ Skip = a question the teacher does not want to ask to anybody.
// Below: the register of the questions asked and the grading grid (Content · Language · Fluency, 4–10).
// Every session is saved in saved['ow-oral'] (this browser + the teacher's account) and can be opened again.
// Opened by a button with data-ow-oral on the scaffolding spread [scaf-ow-bring].
// To add a question: add ['question', 'answer'] to a list (an emoji at the start = the clue to show).
(() => {
  const MUST = [
    ['Where was he born?', 'In <b>India</b> (Motihari, 1903).'],
    ['Why was he born in India?', 'India was a <b>British colony</b>: his father worked there for the British government.'],
    ['Was his family rich or poor?', '<b>Rich</b>: they were British in the colony, they had money and servants.'],
    ['👮 The Indian police hat: what was his job in Asia?', 'He was a <b>policeman</b> of the Indian Imperial Police (in Burma).'],
    ['What did he see in India and Burma? Did he like it?', 'He saw the <b>poverty of the Indian people</b>, while the British were rich. He <b>didn’t like it</b>: it made him angry.'],
    ['Why did he become left-wing?', 'Because he saw <b>poverty and injustice</b> in the colony and he hated it. <i>“He was a communist” is OK too.</i>'],
    ['What was his job, after the police?', 'He was a <b>journalist</b> (and a writer).'],
    ['🚩 What war did he go to?', 'The <b>Spanish Civil War</b> (1936–37): he went to Spain to fight against the fascists.'],
    ['🩹 The scar on my neck: what happened to him in Spain?', 'A <b>bullet hit him in the throat</b>, but he <b>didn’t die</b>.'],
    ['What was the Spanish Civil War?', 'A war in Spain (1936–39) between the <b>Republicans</b> (the left, the government) and <b>Franco’s Nationalists</b> (the fascists, helped by Hitler and Mussolini).'],
    ['Who won the Spanish Civil War?', '<b>Franco</b>, the fascists. He was the dictator of Spain until 1975.'],
    ['📸 Who was Eileen?', 'His <b>wife</b>.'],
    ['✉️ What did Eileen do in Spain?', 'She went to Spain too, and she <b>drove ambulances</b>.'],
    ['Tell me the title of one of his books.', '<b>Animal Farm</b> (1945) or <b>Nineteen Eighty-Four / 1984</b> (1949).'],
    ['🚗 The toy car says “Richard”: who was Richard?', 'His <b>son</b>: he and Eileen <b>adopted</b> him (1944).'],
    ['Was “George Orwell” his real name?', '<b>No</b>, it was his <b>pen name</b>. His real name was <b>Eric Arthur Blair</b>.'],
    ['Why “Orwell”?', 'In honor of an <b>English river</b>, the River Orwell.'],
    ['🩸 The handkerchief: how did he die?', 'Of <b>tuberculosis</b>, in 1950.'],
    ['Why was he so ill?', 'He <b>smoked a lot</b>, and he loved smoking.'],
  ];
  const DETAILS = [
    ['🛂 The passport: when and where was he born?', 'On <b>June 25th, 1903</b>, in <b>Motihari</b>, India.'],
    ['🛂 What name is on the passport?', '<b>Eric Arthur Blair</b>.'],
    ['When did he die? How old was he?', 'In <b>January 1950</b>, in London. He was <b>46</b>.'],
    ['Where did he go to school?', 'At <b>Eton</b>, a famous school in England.'],
    ['In which country was he a policeman?', 'In <b>Burma</b> (today Myanmar), from 1922 to 1927.'],
    ['Why did he leave the police?', 'He <b>hated the British empire</b> and his job in it.'],
    ['🎫 The Paris metro ticket: what did he do in Paris?', 'He lived there (1928–29) and he was <b>poor</b>: he <b>washed dishes</b> in hotels and restaurants.'],
    ['💍 When did he marry Eileen?', 'In <b>1936</b>.'],
    ['What happened to Eileen?', 'She <b>died in 1945</b>, during an operation.'],
    ['Did he marry again?', '<b>Yes</b>: Sonia, in 1949, a few months before he died.'],
    ['🚩 The poster says POUM: what was the POUM?', 'A <b>Spanish left-wing party</b>. Orwell fought in its <b>militia</b>.'],
    ['🚩 The poster: who is the soldier, and what is the ugly frog with the swastika?', 'The soldier is a <b>POUM fighter</b>; the frog with the swastika is <b>fascism</b>: he throws a stone at it.'],
    ['🧣 Why do I wear a scarf around my arm?', 'The <b>militia</b> fighters in Spain wore one: it was their sign.'],
    ['🚬 The cigarettes say “Labor de guerra”: what does it mean?', '“<b>War work</b>”: they were made in Spain during the Civil War.'],
    ['Was he for Stalin?', '<b>No</b>, he was <b>against Stalin</b>. In Spain the communists of Stalin attacked the POUM, and he had to escape.'],
    ['What is the title of his book about the war in Spain?', '<b>Homage to Catalonia</b> (1938).'],
    ['What is the title of his book about Paris?', '<b>Down and Out in Paris and London</b> (1933).'],
    ['What did he do during the Second World War?', 'He worked for the <b>BBC radio</b> (1941–43).'],
    ['Where did he write 1984?', 'On <b>Jura</b>, a small, wild island in Scotland.'],
    ['When did he start to use the name George Orwell?', 'In <b>1933</b>, for his first book.'],
    ['What did he like to drink?', '<b>Tea</b>, very strong: he wrote an article about how to make a nice cup of tea!'],
    ['What animals did he keep?', '<b>Goats and hens</b>.'],
    ['What river is the River Orwell in?', 'In the <b>east of England</b> (Suffolk). <i>Any “England” is OK.</i>'],
  ];

  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clue = q => { const m = q.match(/^(\p{Extended_Pictographic}(?:️)?)\s*/u); return m ? [m[1], q.slice(m[0].length)] : ['', q]; };
  const pickFrom = list => list[Math.floor(Math.random() * list.length)];

  /* ---------- where it is saved ----------
     The sessions are in saved['ow-oral'] (core/script.js): in this browser and, when the teacher is signed in,
     in her account (core/cloud.js), like the answers of the book. "Clear answers · whole book" would empty it:
     we put it back right after. */
  const KEY = 'ow-oral';
  const load = () => { try { return JSON.parse(saved[KEY] || '[]'); } catch { return []; } };
  let sessions = load();
  const store = () => { saved[KEY] = JSON.stringify(sessions); persist(); results(); };
  document.getElementById('clearBtn')?.addEventListener('click', () => setTimeout(() => { if (sessions.length) store(); }));

  /* ---------- the grading grid: three marks from 4 to 10 for each pupil ---------- */
  const CRITERIA = [
    { k: 'c', name: 'Content', sub: 'facts about his life', bands: [
      'all the facts to know + details, linked with because / so', 'almost all the facts to know + some details', 'most of the facts to know, a few gaps', 'few facts, many gaps', 'can’t answer'] },
    { k: 'l', name: 'Language', sub: 'past simple, grammar & vocabulary', bands: [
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
  // what the teacher noted on one answer: ex (💬), it (🇮🇹), l (Language mark), c (comment)
  const note = (x, p) => (x.d && x.d[p]) || {};
  const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? Math.min(10, Math.max(4, n)) : null; };
  const mean = a => (a.length ? String(round5(a.reduce((x, y) => x + y, 0) / a.length)) : '');
  // Fluency, as in the Present simple exam: in Italian first 5.5, on their own 9, only answered 7, didn't know 5
  // (only for sessions that have these buttons, v2: the older ones have no information about it)
  const suggestF = (s, p) => (s.v === 2 ? mean(s.q.filter(x => x.m[p]).map(x => { const d = note(x, p); return x.m[p] !== 'y' ? 5 : d.it ? 5.5 : d.ex ? 9 : 7; })) : '');
  const suggestL = (s, p) => mean(s.q.filter(x => x.m[p] === 'y').map(x => num(note(x, p).l)).filter(v => v !== null));
  const SUGGEST = { c: suggest, l: suggestL, f: suggestF };
  const markOf = (s, p, k) => (s.g[p] || {})[k] || SUGGEST[k](s, p);
  const finalMark = (s, p) => {
    const v = ['c', 'l', 'f'].map(k => markOf(s, p, k)).filter(Boolean).map(Number);
    return v.length === 3 ? String(round5(v.reduce((a, b) => a + b) / 3)) : '';
  };

  document.body.insertAdjacentHTML('beforeend', `
    <div class="gq-overlay rj-modal ow-modal ow-oral" id="owOral" role="dialog" aria-modal="true" aria-labelledby="owOralTitle" hidden>
      <div class="gq-box">
        <div class="gq-top">
          <button type="button" class="gq-back" id="owOralBack" hidden>← Sessions</button>
          <span class="gq-title" id="owOralTitle">🎤 Oral test · his life</span>
          <button type="button" class="gq-close" id="owOralClose" aria-label="Close">✕</button>
        </div>
        <div class="gq-area" id="owOralArea"></div>
      </div>
    </div>`);
  const modal = $('owOral'), area = $('owOralArea');
  let cur = null; // the open session
  let shown = false; // the answer of the current question is visible
  let setupN = 3;

  /* ---------- 1. new session or an old one ---------- */
  function setup() {
    cur = null;
    $('owOralBack').hidden = true;
    const old = sessions.slice().reverse();
    area.innerHTML = `<div class="gq-card ow-oral-setup">
      <p class="gq-instr">Ask the same question to <em>2 – 5 pupils</em>: the questions come at random, first <em>the facts everybody must know</em>, then <em>the details</em>.</p>
      <p class="ow-oral-row"><b>Pupils</b>${[2, 3, 4, 5].map(v => `<button type="button" class="ow-oral-n${setupN === v ? ' on' : ''}" data-n="${v}">${v}</button>`).join('')}</p>
      <div class="ow-oral-names">${Array.from({ length: setupN }, (_, i) => `<input type="text" id="owOralName${i}" placeholder="Pupil ${i + 1}" autocomplete="off">`).join('')}</div>
      <div class="gq-row"><button type="button" class="gq-btn" id="owOralGo">▶ Start</button></div>
    </div>
    ${old.length ? `<div class="gq-card ow-oral-old"><h3>Saved sessions</h3><ul>${old.map(s => `
      <li><button type="button" class="ow-oral-open-s" data-id="${s.id}"><b>${new Date(s.date).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}</b>
        <span>${s.names.map(esc).join(' · ')}</span><small>${s.q.length} questions</small></button>
        <button type="button" class="ow-oral-del" data-id="${s.id}" aria-label="Delete this session">🗑</button></li>`).join('')}</ul></div>` : ''}`;
  }

  function start() {
    const names = Array.from({ length: setupN }, (_, i) => ($(`owOralName${i}`).value || '').trim() || `Pupil ${i + 1}`);
    cur = { id: Date.now().toString(36), date: new Date().toISOString(), names, q: [], skip: [], v: 2, g: names.map(() => ({})) };
    sessions.push(cur);
    draw();
  }

  /* ---------- 2. the questions ---------- */
  const used = () => new Set([...cur.q.map(x => x.q), ...(cur.skip || [])]); // asked or skipped: they do not come back
  // a question not asked yet in this session: the facts to know first, then the details
  function draw(kind) {
    const asked = used();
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

  function board(msg = '') {
    $('owOralBack').hidden = false;
    const it = cur.q[cur.q.length - 1];
    const asked = used();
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
          const d = note(it, p);
          return `<div class="ow-oral-p"><b>${esc(n)}</b><small>must ${t.must[0]}/${t.must[1]} · details ${t.detail[0]}/${t.detail[1]}</small>
            <span class="ow-oral-yn"><button type="button" data-p="${p}" data-v="y" class="${it.m[p] === 'y' ? 'on' : ''}" title="answered">✓</button><button type="button" data-p="${p}" data-v="n" class="${it.m[p] === 'n' ? 'on' : ''}" title="didn’t know">✗</button></span>
            ${it.m[p] === 'y' ? `<span class="ow-oral-how"><button type="button" data-t="ex" data-p="${p}" class="${d.ex ? 'on' : ''}" title="spoke on their own, expanded the answer">💬</button><button type="button" data-t="it" data-p="${p}" class="${d.it ? 'on' : ''}" title="said it in Italian first">🇮🇹</button><label title="Language mark (optional, double click = 10)">L<input type="text" inputmode="decimal" data-d="l" data-p="${p}" value="${esc(d.l || '')}"></label></span>` : ''}
            ${it.m[p] ? `<input type="text" class="ow-oral-c" data-d="c" data-p="${p}" placeholder="comment" aria-label="comment" value="${esc(d.c || '')}">` : ''}</div>`;
        }).join('')}</div>
        <p class="ow-oral-legend">✓ answered · ✗ didn’t know · nothing = not asked to this pupil · 💬 speaks on their own, expands · 🇮🇹 in Italian first</p>
      </div>` : ''}
      ${msg ? `<p class="ow-oral-note">${esc(msg)}</p>` : ''}
      <div class="gq-row ow-oral-tools">
        ${it ? `<button type="button" class="gq-btn alt" id="owOralShow">${shown ? '🙈 Hide the answer' : '👁 Show the answer'}</button>` : ''}
        ${it && !it.m.some(Boolean) ? '<button type="button" class="gq-btn alt" id="owOralSkip" title="Do not ask this question to anybody">⏭ Skip</button>' : ''}
        <button type="button" class="gq-btn" id="owOralNext"${mustLeft || detLeft ? '' : ' disabled'}>Next question ▶ <small>${mustLeft ? `must know · ${mustLeft} left` : `details · ${detLeft} left`}</small></button>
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

  // the grading grid: the marks are suggested from the answers, you can change them
  const grid = () => `<div class="gq-card ow-oral-grid">
    <h3>Grading grid</h3>
    <table><thead><tr><th></th>${cur.names.map(n => `<th>${esc(n)}</th>`).join('')}</tr></thead><tbody>
      ${CRITERIA.map(c => `<tr><th>${c.name}<small>${c.sub}</small></th>${cur.names.map((_, p) => {
        const v = (cur.g[p] || {})[c.k] || '';
        const s = SUGGEST[c.k](cur, p);
        return `<td><select data-p="${p}" data-k="${c.k}">${MARKS.map(m => `<option value="${m}"${m === v ? ' selected' : ''}>${m || (s ? `${s} ✦` : '–')}</option>`).join('')}</select></td>`;
      }).join('')}</tr>`).join('')}
      <tr class="fin"><th>Final mark<small>average of the three</small></th>${cur.names.map((_, p) => `<td><b>${finalMark(cur, p) || '–'}</b></td>`).join('')}</tr>
    </tbody></table>
    <p class="ow-oral-legend">✦ = suggested. Content: the facts to know count most, each detail answered adds ½ point (max 1). Language: average of the L marks. Fluency: 💬 on their own 9, only answered 7, 🇮🇹 5.5, didn’t know 5.</p>
    <details class="ow-oral-bands"><summary>What the marks mean</summary>
      <table><thead><tr><th></th>${BANDS.map(b => `<th>${b}</th>`).join('')}</tr></thead><tbody>
      ${CRITERIA.map(c => `<tr><th>${c.name}</th>${c.bands.map(b => `<td>${b}</td>`).join('')}</tr>`).join('')}
      </tbody></table></details>
  </div>`;

  /* ---------- clicks ---------- */
  area.addEventListener('click', e => {
    const n = e.target.closest('.ow-oral-n');
    if (n) { setupN = +n.dataset.n; return setup(); }
    if (e.target.closest('#owOralGo')) return start();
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
    if (yn && it) { const p = +yn.dataset.p; setMark(it, p, it.m[p] === yn.dataset.v ? '' : yn.dataset.v); store(); return board(); }
    const how = e.target.closest('.ow-oral-how button');
    if (how && it) { const d = edit(it, +how.dataset.p); d[how.dataset.t] = d[how.dataset.t] ? '' : '1'; store(); return board(); }
    if (e.target.closest('#owOralSkip') && it) { (cur.skip = cur.skip || []).push(cur.q.pop().q); return draw(); }
    const cell = e.target.closest('.ow-oral-cell');
    if (cell) { const x = cur.q[+cell.dataset.q], p = +cell.dataset.p; setMark(x, p, { '': 'y', y: 'n', n: '' }[x.m[p]]); store(); return board(); }
    if (e.target.closest('#owOralShow')) { shown = !shown; return board(); }
    if (e.target.closest('#owOralNext')) return draw();
  });
  const edit = (x, p) => { x.d = x.d || cur.names.map(() => ({})); return (x.d[p] = x.d[p] || {}); };
  // 💬 🇮🇹 and the L mark belong to a ✓: they go away with it
  const setMark = (x, p, v) => { x.m[p] = v; if (v !== 'y' && x.d && x.d[p]) { const { c } = x.d[p]; x.d[p] = c ? { c } : {}; } };
  // typed L marks and comments: only the grid is drawn again, so the next click is not lost
  area.addEventListener('input', e => {
    const f = e.target.closest('input[data-d]');
    const it = cur && cur.q[cur.q.length - 1];
    if (!f || !it) return;
    edit(it, +f.dataset.p)[f.dataset.d] = f.value;
    store();
    const g = area.querySelector('.ow-oral-grid');
    const wasOpen = g.querySelector('details').open;
    g.outerHTML = grid();
    if (wasOpen) area.querySelector('.ow-oral-grid details').open = true;
  });
  area.addEventListener('dblclick', e => {
    const f = e.target.closest('input[data-d="l"]');
    if (f) { f.value = '10'; f.dispatchEvent(new Event('input', { bubbles: true })); }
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
    $('owOralClose').focus();
  };
  const close = () => { modal.hidden = true; document.documentElement.classList.remove('gq-open'); };
  $('owOralClose').addEventListener('click', close);
  $('owOralBack').addEventListener('click', setup);
  modal.addEventListener('click', e => { if (e.target === modal) close(); });
  document.addEventListener('click', e => { if (e.target.closest('[data-ow-oral]')) open(); });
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
    const yes = s.q.filter(x => x.m[p] === 'y'), no = s.q.filter(x => x.m[p] === 'n');
    // the comments for the register: what was answered (Content) and how (Fluency)
    const line = x => clue(x.q)[1] + (note(x, p).c ? ` (${note(x, p).c})` : '');
    const cc = yes.length + no.length ? [`Ha risposto ${yes.length} su ${yes.length + no.length}${yes.length ? ': ' + yes.map(line).join('; ') : '.'}`, no.length ? `Non sapeva: ${no.map(line).join('; ')}` : ''].filter(Boolean).join(' ') : '';
    const own = yes.filter(x => note(x, p).ex).length, ita = yes.filter(x => note(x, p).it).length;
    const fc = s.v === 2 && yes.length ? `Risposte autonome e ampliate: ${own} su ${yes.length}${ita ? `; prima in italiano: ${ita}` : ''}.` : '';
    return { name: n, must: t.must, det: t.detail, c: g.c || suggest(s, p), l: markOf(s, p, 'l'), f: markOf(s, p, 'f'), fin: finalMark(s, p),
      yes: yes.map(x => clue(x.q)[1]), no: no.map(x => clue(x.q)[1]), cc, fc };
  });
  // a CSV file for Excel (Italian Excel: “;” between the columns, “,” for the decimals)
  function exportCsv(list, keys) {                  // keys = only these pupils (`session.position`), the ones not yet in the register
    const cell = v => '"' + String(v).replace(/"/g, '""') + '"';
    const num = v => String(v).replace('.', ',');
    const head = ['Date', 'Pupil', 'Must know (answered)', 'Must know (asked)', 'Details (answered)', 'Details (asked)', 'Content', 'Language', 'Fluency', 'Final mark', 'Answered', 'Didn’t know', 'Content - commento', 'Fluency - commento'];
    const lines = [head.map(cell).join(';')];
    list.forEach(s => rowsOf(s).forEach((r, p) => (keys && !keys.includes(`${s.id}.${p}`)) || lines.push([DATE(s.date), r.name, r.must[0], r.must[1], r.det[0], r.det[1], num(r.c), num(r.l), num(r.f), num(r.fin), r.yes.join(' | '), r.no.join(' | '), r.cc, r.fc].map(cell).join(';'))));
    const blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `orwell-oral-test-${list.length === 1 ? new Date(list[0].date).toISOString().slice(0, 10) : 'all'}.csv`;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function results() {
    const box = document.getElementById('owOralResults');
    if (!box) return;
    const list = load().slice().reverse();
    box.innerHTML = list.length ? `<div class="ow-res-top"><b>Results</b><small>saved in your account</small>
        <button type="button" data-res="csv-all">⬇ Export all</button><button type="button" data-res="del-all">🗑 Delete all</button></div>
      ${list.map(s => `<section class="ow-res-s"><header><b>${DATE(s.date)}</b><span>${s.q.length} questions</span>
          <button type="button" data-res="open" data-id="${s.id}">✏️ Open</button><button type="button" data-res="csv" data-id="${s.id}">⬇ Export</button><button type="button" data-res="del" data-id="${s.id}">🗑 Delete</button></header>
        <table><thead><tr><th>Pupil</th><th>Must know</th><th>Details</th><th>Content</th><th>Language</th><th>Fluency</th><th>Final</th></tr></thead><tbody>
        ${rowsOf(s).map(r => `<tr><td>${esc(r.name)}</td><td>${r.must[0]}/${r.must[1]}</td><td>${r.det[0]}/${r.det[1]}</td><td>${r.c || '–'}</td><td>${r.l || '–'}</td><td>${r.f || '–'}</td><td><b>${r.fin || '–'}</b></td></tr>`).join('')}
        </tbody></table></section>`).join('')}`
      : '<p class="ow-res-none">No results yet: they appear here after an oral test.</p>';
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-res]');
    if (!b) return;
    sessions = load();
    const s = sessions.find(x => x.id === b.dataset.id);
    const what = b.dataset.res;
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
    id: 'ow',
    records: () => load().flatMap(s => rowsOf(s).map((r, p) => ({ key: `${s.id}.${p}`, date: s.date, name: r.name, final: r.fin,
      marks: [['Content', r.c], ['Language', r.l], ['Fluency', r.f]], notes: [['Content', r.cc], ['Fluency', r.fc]] }))),
    // the session goes away when all its pupils are deleted
    remove: (key, gone) => {
      const sid = key.split('.')[0];
      sessions = load();
      const s = sessions.find(x => x.id === sid);
      if (s && s.names.every((_, p) => gone(`${sid}.${p}`))) { sessions = sessions.filter(x => x !== s); store(); }
    },
    csv: keys => exportCsv(load(), keys),
  });

  window.OW_ORAL = { open, must: MUST, details: DETAILS };
})();
