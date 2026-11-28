// Orwell · oral test on his life (teacher only): a pop-up for the whiteboard or the teacher's phone.
// It draws questions at random: first the facts every pupil must know (MUST), then details pupils may have
// studied on their own (DETAILS). The answer is hidden until the teacher shows it; she marks ✓ · ½ · ✗.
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
  const shuffle = a => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
  // a bag: every question comes once before any comes again (also from one pupil to the next)
  const bag = list => { let q = []; return () => { if (!q.length) q = shuffle(list); return q.pop(); }; };
  const nextMust = bag(MUST), nextDetail = bag(DETAILS);
  const clue = q => { const m = q.match(/^(\p{Extended_Pictographic}(?:️)?)\s*/u); return m ? [m[1], q.slice(m[0].length)] : ['', q]; };

  document.body.insertAdjacentHTML('beforeend', `
    <div class="gq-overlay rj-modal ow-modal ow-oral" id="owOral" role="dialog" aria-modal="true" aria-labelledby="owOralTitle" hidden>
      <div class="gq-box">
        <div class="gq-top">
          <span class="gq-title" id="owOralTitle">🎤 Oral test · his life</span>
          <span class="gq-score" id="owOralScore"></span>
          <button type="button" class="gq-close" id="owOralClose" aria-label="Close">✕</button>
        </div>
        <div class="gq-area" id="owOralArea"></div>
      </div>
    </div>`);
  const modal = $('owOral'), area = $('owOralArea');
  let howMany = { must: 5, details: 2 };
  let run = null; // { name, list: [{ q, a, kind, mark }], i, shown }

  function setup() {
    run = null;
    $('owOralScore').textContent = '';
    const pick = (k, values) => values.map(v => `<button type="button" class="ow-oral-n${howMany[k] === v ? ' on' : ''}" data-k="${k}" data-v="${v}">${v === 99 ? 'all' : v}</button>`).join('');
    area.innerHTML = `<div class="gq-card ow-oral-setup">
      <p class="gq-instr">Questions at random: first the <em>facts everybody must know</em>, then <em>details</em> pupils may have studied on their own.</p>
      <label class="ow-oral-name">Pupil <input type="text" id="owOralName" placeholder="name (optional)" autocomplete="off"></label>
      <p class="ow-oral-row"><b>Must know</b>${pick('must', [3, 5, 8])}<small>of ${MUST.length}</small></p>
      <p class="ow-oral-row"><b>Details</b>${pick('details', [0, 2, 3, 5])}<small>of ${DETAILS.length}</small></p>
      <div class="gq-row"><button type="button" class="gq-btn" id="owOralGo">▶ Start</button></div>
    </div>`;
  }

  function start() {
    const list = [];
    for (let k = 0; k < howMany.must; k++) list.push({ ...pair(nextMust()), kind: 'must' });
    for (let k = 0; k < howMany.details; k++) list.push({ ...pair(nextDetail()), kind: 'detail' });
    run = { name: ($('owOralName')?.value || '').trim(), list, i: 0, shown: false };
    show();
  }
  const pair = ([q, a]) => ({ q, a, mark: '' });

  function show() {
    const it = run.list[run.i];
    const [icon, text] = clue(it.q);
    const mustDone = run.list.filter(x => x.kind === 'must').length;
    const label = it.kind === 'must' ? `Must know · ${run.i + 1} / ${mustDone}` : `Details · ${run.i + 1 - mustDone} / ${run.list.length - mustDone}`;
    $('owOralScore').textContent = run.name;
    area.innerHTML = `<div class="gq-card ow-oral-card ${it.kind}">
      <div class="gq-count">${label}</div>
      ${icon ? `<div class="ow-oral-clue" aria-hidden="true">${icon}</div>` : ''}
      <p class="ow-oral-q">${esc(text)}</p>
      <div class="ow-oral-a"${run.shown ? '' : ' hidden'}>${it.a}</div>
      <div class="gq-row">
        <button type="button" class="gq-btn alt" id="owOralShow">${run.shown ? '🙈 Hide the answer' : '👁 Show the answer'}</button>
        <button type="button" class="gq-btn alt" id="owOralSwap" title="Another question of the same kind">🔄 Another question</button>
      </div>
      <div class="ow-oral-marks">${['✓', '½', '✗'].map(m => `<button type="button" data-m="${m}" class="${it.mark === m ? 'on' : ''}">${m}</button>`).join('')}</div>
      <div class="gq-row"><button type="button" class="gq-btn" id="owOralNext">${run.i + 1 < run.list.length ? 'Next ▶' : 'Finish ▶'}</button></div>
    </div>`;
  }

  function summary() {
    const val = { '✓': 1, '½': .5, '✗': 0 };
    const tot = kind => { const l = run.list.filter(x => x.kind === kind); return l.length ? `${l.reduce((t, x) => t + (val[x.mark] ?? 0), 0)} / ${l.length}` : '–'; };
    area.innerHTML = `<div class="gq-card ow-oral-sum">
      <p class="gq-instr">${run.name ? `<span>${esc(run.name)}</span> · ` : ''}Must know <span>${tot('must')}</span> · Details <span>${tot('detail')}</span></p>
      <ol>${run.list.map(x => `<li class="${x.kind}"><i>${x.mark || '–'}</i>${esc(clue(x.q)[1])}</li>`).join('')}</ol>
      <div class="gq-row"><button type="button" class="gq-btn" id="owOralAgain">🎤 Next pupil</button></div>
    </div>`;
  }

  area.addEventListener('click', e => {
    const n = e.target.closest('.ow-oral-n');
    if (n) { howMany[n.dataset.k] = Math.min(+n.dataset.v, n.dataset.k === 'must' ? MUST.length : DETAILS.length); setup(); return; }
    if (e.target.closest('#owOralGo')) return start();
    if (e.target.closest('#owOralAgain')) return setup();
    if (!run) return;
    const it = run.list[run.i];
    if (e.target.closest('#owOralShow')) { run.shown = !run.shown; return show(); }
    if (e.target.closest('#owOralSwap')) { Object.assign(it, pair(it.kind === 'must' ? nextMust() : nextDetail())); run.shown = false; return show(); }
    const m = e.target.closest('.ow-oral-marks button');
    if (m) { it.mark = it.mark === m.dataset.m ? '' : m.dataset.m; return show(); }
    if (e.target.closest('#owOralNext')) {
      run.shown = false;
      if (++run.i < run.list.length) show(); else summary();
    }
  });

  const open = () => {
    modal.hidden = false;
    document.documentElement.classList.add('gq-open');
    setup();
    $('owOralClose').focus();
  };
  const close = () => { modal.hidden = true; document.documentElement.classList.remove('gq-open'); };
  $('owOralClose').addEventListener('click', close);
  modal.addEventListener('click', e => { if (e.target === modal) close(); });
  document.addEventListener('click', e => { if (e.target.closest('[data-ow-oral]')) open(); });
  // while the pop-up is open the arrow keys must not turn the book's pages
  document.addEventListener('keydown', e => {
    if (modal.hidden) return;
    if (e.key === 'Escape') close();
    e.stopPropagation();
  }, true);
  window.OW_ORAL = { open, must: MUST, details: DETAILS };
})();
