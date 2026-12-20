// Oral exam on the Conversation Game, after p.63 ([scaf-ps-oral], teacher only): a conversation with up to 6 pupils together.
// The teacher types the names, then draws an ORANGE question (random verb, affirmative / negative / interrogative), a PURPLE
// question (from the board) or a ❓ card (only Saxon genitive cards). Each question shows at the
// top: ✓ / ✗ for every pupil who answers and a comment. Three criteria: GRAMMAR = the orange and ❓ questions, CONTENT = the
// purple questions, FLUENCY = on the purple questions: only answered, or 💬 expanded and argued. After a purple ✓ the marks C and
// F can be typed (4–10, double click = 10; 🇮🇹 = answered in Italian first and then translated: Fluency 5–6). The same question can go to
// more pupils. A purple ✓ has no automatic Content mark: it is chosen with the grid (10 / 8 / 6 / 5 or typed), and until
// then Content and the final mark stay empty and the pupil cannot be saved. Under it: what each pupil has done, with marks that can be changed, then 💾 saves them in saved['ps-oral']
// (browser + teacher account) and ⬇ exports a CSV for teacherREGISTRO ("Student", criterion, "criterion - commento"; the
// criteria are the ones of "Present simple · Conversation" in textbook-verifiche.js: Grammar, Content, Fluency).
// The same tool opens in a pop-up on p.63 ("Simulate your oral exam") so that pupils can assess themselves: no saving there.
(() => {
  const MAXN = 6;
  const CRIT = [['g', 'Grammar', 'G'], ['t', 'Content', 'C'], ['f', 'Fluency', 'F']];
  const PURPLE_CRIT = CRIT.filter(([k]) => k !== 'g');   // the marks typed after a purple ✓
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];

  /* ---------- the grid (Italian), drawn in every [data-oe-grid] ---------- */
  // Grammar = orange and ❓ questions; Content = purple questions; Fluency = answered only, or expanded and argued (purple)
  const GRID = [
    ['10', 'sempre corretto (do / does, -s, to be / have)', 'risponde a tutte le domande viola, con risposte complete e pertinenti', 'scorrevole: amplia e argomenta ogni risposta (perché, esempi) senza che glielo si chieda'],
    ['9–8', 'pochi errori', 'risponde a tutte, qualche informazione manca', 'qualche pausa; amplia e argomenta quasi sempre'],
    ['7–6', 'errori, ma si capisce', 'risponde, ma in modo parziale o serve aiuto', 'lenta; risposte brevi (1–2 frasi), risponde e basta, non argomenta; serve un po’ di aiuto'],
    ['5', 'molti errori', 'risponde a poche domande, o con una parola', 'molto lenta, risposte di una parola, serve molto aiuto'],
    ['4', 'solo parole isolate / parla in italiano', 'non risponde', 'quasi in silenzio'],
  ];
  const gridHtml = () => `<table class="oral-grid"><thead><tr><th></th><th>Grammar <small>domande 🟠 e ❓</small></th><th>Content <small>domande 🟣</small></th><th>Fluency <small>risponde solo / amplia e argomenta</small></th></tr></thead><tbody>
    ${GRID.map(r => `<tr><th>${r[0]}</th><td>${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td></tr>`).join('')}</tbody></table>
    <p class="oral-it">🇮🇹 <b>Se prima risponde in italiano e poi traduce: Fluency 5 o 6.</b></p>
    <p class="oral-it">⚖️ <b>Sufficienza = conosce il present simple e ha un po’ di lessico per comunicare. Se sbaglia le coniugazioni (Grammar sotto il 6), recupera solo parlando tanto e con molto lessico (Content e Fluency alti): altrimenti la prova è insufficiente.</b></p>`;
  const fillGrids = () => document.querySelectorAll('[data-oe-grid]').forEach(g => { if (!g.innerHTML.trim()) g.innerHTML = gridHtml(); });

  /* ---------- the questions ---------- */
  const VERBS = ['be', 'have', 'like', 'love', 'go', 'watch', 'study', 'play', 'live', 'work', 'eat', 'drink', 'speak', 'read', 'write', 'do', 'get up', 'wash', 'teach', 'dance', 'cook', 'listen', 'help', 'want', 'need', 'know', 'sleep', 'run', 'finish', 'try', 'fly', 'walk', 'draw'];
  const KINDS = ['affirmative', 'negative', 'interrogative'];
  const third = v => {
    const [w, ...rest] = v.split(' ');
    const s = w === 'have' ? 'has' : /(s|sh|ch|x|z|o)$/.test(w) ? w + 'es' : /[^aeiou]y$/.test(w) ? w.slice(0, -1) + 'ies' : w + 's';
    return [s, ...rest].join(' ');
  };
  const PRON = ['I', 'you', 'he / she / it', 'we', 'you', 'they'];
  const forms = (v, kind) => {
    if (v === 'be') {
      if (kind === 'affirmative') return ['I am', 'you are', 'he / she / it is', 'we are', 'you are', 'they are'];
      if (kind === 'negative') return ['I’m not', 'you aren’t', 'he / she / it isn’t', 'we aren’t', 'you aren’t', 'they aren’t'];
      return ['Am I?', 'Are you?', 'Is he / she / it?', 'Are we?', 'Are you?', 'Are they?'];
    }
    const t = third(v);
    return PRON.map((p, i) => {
      const he = i === 2;
      if (kind === 'affirmative') return `${p} ${he ? t : v}`;
      if (kind === 'negative') return `${p} ${he ? 'doesn’t' : 'don’t'} ${v}`;
      return `${he ? 'Does' : 'Do'} ${p} ${v}?`;
    });
  };
  // model answers: a 10-mark answer for every purple question, the key of every open ❓ card
  const PKEY = {
    "In what room do you study?": "I study in my bedroom, at my desk. It’s quiet there and I have all my books.",
    "Where do you live?": "I live in a small apartment with my family. It’s near my school, so I like it.",
    "How do you get to school?": "I get to school on foot because I live really close. It takes 7 minutes.",
    "What is your city like?": "My city is small but very nice. It has a big park and a lot of old buildings, and it’s never boring.",
    "What does your best friend do as a hobby?": "My best friend plays soccer. He trains three times a week and he loves it.",
    "What’s your favorite food?": "My favorite food is pizza. I eat it every Friday with my family, and I love it with mushrooms.",
    "What is your favorite season?": "My favorite season is summer. I don’t go to school, I swim in the sea and I see my friends every day.",
    "What is your favorite hobby?": "My favorite hobby is drawing. I draw every afternoon and I want to be an artist.",
    "What languages do you speak?": "I speak Italian and English. I study French at school, but I don’t speak it very well.",
    "Do you have any brothers or sisters?": "Yes, I do. I have a younger sister. Her name is Anna and she is eight. / No, I don’t. I’m an only child, but I have two cousins.",
    "What is your home like?": "My home is a big apartment on the second floor. It has three bedrooms, and my room is small but cozy.",
    "Do you play any instruments?": "Yes, I do. I play the violin. I am really good at it.",
    "Do you have any pets?": "Yes, I do. I have a dog called Max. He is brown and very friendly, and I walk him every day.",
    "Do you like board games?": "Yes, I do. I like Monopoly. I play it with my cousins on Sundays.",
    "Where does your best friend live?": "My best friend lives near my house. We walk to school together.",
    "Where do you like to travel to?": "I like to travel to Spain because the weather is warm and the food is great.",
    "Do you help at home?": "Yes, I do. I set the table and I clean my room every Saturday.",
    "What is your favorite color?": "My favorite color is blue because it’s calm. My room is blue, too.",
    "What is your favorite subject?": "My favorite subject is English because I like talking and listening to songs.",
    "What is your favorite movie?": "My favorite movie is Frozen. I watch it every winter and I know all the songs.",
    "Do you study with the music on?": "No, I don’t. I can’t concentrate with music, so I study in silence.",
    "Which subject do you find the most difficult?": "Math is the most difficult subject for me, but I study every day and my teacher helps me.",
    "What makes you laugh?": "My brother makes me laugh because he does funny voices at dinner.",
    "What’s your favorite sport?": "My favorite sport is volleyball. I play twice a week with my team.",
    "Who is your best friend?": "My best friend is Sara. We are in the same class and we sit together.",
    "Do you have a favorite book?": "Yes, I do. My favorite book is Wonder. It is about a boy called Auggie, and it’s very touching."
  };
  const CKEY = {
    "WRITE THE 3RD PERSON SINGULAR: RUN, STUDY, WATCH.": "runs · studies · watches",
    "WRITE THE 3RD PERSON SINGULAR: CARRY, FIX, WASH.": "carries · fixes · washes",
    "WRITE THE 3RD PERSON SINGULAR: FLY, TEACH, CRY.": "flies · teaches · cries",
    "CHANGE TO THE NEGATIVE: I LIKE HORROR FILMS.": "I don't like horror films.",
    "CHANGE TO THE NEGATIVE: SHE PLAYS THE PIANO EVERY DAY.": "She doesn't play the piano every day.",
    "CHANGE TO THE NEGATIVE: WE READ BOOKS IN ENGLISH.": "We don't read books in English.",
    "CHANGE TO THE NEGATIVE: MY DOG SLEEPS ON MY BED.": "My dog doesn't sleep on my bed.",
    "CHANGE TO THE NEGATIVE: TOM EATS VEGETABLES.": "Tom doesn't eat vegetables.",
    "CHANGE TO THE NEGATIVE: ANNA STUDIES FRENCH.": "Anna doesn't study French.",
    "CHANGE TO THE NEGATIVE: MY BABY BROTHER CRIES AT NIGHT.": "My baby brother doesn't cry at night.",
    "CHANGE TO THE AFFIRMATIVE: THEY DON'T PLAY TENNIS.": "They play tennis.",
    "CHANGE TO THE AFFIRMATIVE: HE DOESN'T WATCH CARTOONS.": "He watches cartoons.",
    "CHANGE TO THE INTERROGATIVE: YOU LIKE MUSIC.": "Do you like music?",
    "CHANGE TO THE INTERROGATIVE: SHE PLAYS THE PIANO.": "Does she play the piano?",
    "CHANGE TO THE INTERROGATIVE: THEY LIVE IN MILAN.": "Do they live in Milan?",
    "CHANGE TO THE INTERROGATIVE: WE GO TO THE SAME GYM.": "Do we go to the same gym?",
    "CHANGE TO THE INTERROGATIVE: YOU GO TO BED AT 10.": "Do you go to bed at 10?",
    "CHANGE TO THE INTERROGATIVE: HE HAS A DOG.": "Does he have a dog?",
    "JOIN THESE PAIRS WITH THE POSSESSIVE 'S OR ': THE BOYS / BIKES": "the boys' bikes",
    "JOIN THESE PAIRS WITH THE POSSESSIVE 'S OR ': MY PARENTS / CAR": "my parents' car",
    "JOIN THESE PAIRS WITH THE POSSESSIVE 'S OR ': THE TEACHER / PURSE": "the teacher's purse",
    "JOIN THESE PAIRS WITH THE POSSESSIVE 'S OR ': EMILY / BROTHER": "Emily's brother",
    "JOIN THESE PAIRS WITH THE POSSESSIVE 'S OR ': THE TWINS / BEDROOM": "the twins' bedroom",
    "WRITE THE POSSESSIVE FORM: THE DOG OF LUCA": "Luca's dog",
    "WRITE THE POSSESSIVE FORM: THE SHOES OF THE GIRLS": "the girls' shoes",
    "WRITE THE POSSESSIVE FORM: THE BEDROOM OF MY BROTHER": "my brother's bedroom",
    "WRITE THE POSSESSIVE FORM: THE BIKE OF YOUR DAD": "your dad's bike",
    "WRITE THE POSSESSIVE FORM: THE FRIENDS OF MARIA": "Maria's friends",
    "WRITE THE POSSESSIVE FORM: THE TOYS OF THE BABIES": "the babies' toys",
    "COMPLETE WITH POSSESSIVE ADJECTIVE: SHE HAS ___ PHONE IN HER HAND.": "her",
    "COMPLETE WITH POSSESSIVE ADJECTIVE: THE CAT EATS ___ FOOD.": "its",
    "COMPLETE WITH POSSESSIVE ADJECTIVE: ___ NAME IS LUCA.": "His",
    "COMPLETE WITH POSSESSIVE ADJECTIVE: WE DO ___ HOMEWORK IN THE EVENING.": "our",
    "COMPLETE WITH POSSESSIVE ADJECTIVE: TOM AND ANNA CLEAN ___ BIKES.": "their",
    "COMPLETE WITH POSSESSIVE ADJECTIVE: ___ NAME IS JULIE.": "Her"
  };
  const purples = () => [...document.querySelectorAll('.oral-pu li')].map(li => li.textContent);
  // the ❓ cards of the board; a Saxon genitive card = 's / s' (not the possessive adjectives)
  const cards = () => (typeof GAME_QUESTIONS !== 'undefined' ? GAME_QUESTIONS : []);
  const isSaxon = c => (typeof c === 'string' ? /POSSESSIVE 'S|POSSESSIVE FORM/.test(c) : (c.options || []).length > 0 && c.options.every(x => /^((THE|YOUR|OUR|THEIR|MY) )?\w+'S?$/.test(x)));
  const cardText = c => (typeof c === 'string' ? c : c.text);

  // Content after a purple ✓: the marks of the grid
  const C_MARKS = [['10', 'completa e pertinente'], ['8', 'qualche informazione manca'], ['6', 'parziale o serve aiuto'], ['5', 'una parola']];
  const half = x => Math.round(x * 2) / 2;
  const avg = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
  const num = v => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? Math.min(10, Math.max(1, n)) : null; };

  function mount(root, o) {
    const N = o.single ? 1 : MAXN;            // the pupils' pop-up is for one pupil only: no names
    const q = r => root.querySelector(`[data-r="${r}"]`);
    root.innerHTML = `<div class="oe-card">
        <div class="oe-names"${o.single ? ' hidden' : ''}>${Array.from({ length: N }, (_, i) => `<input type="text" data-oe-name="${i}" placeholder="Pupil ${i + 1}" aria-label="Pupil ${i + 1}">`).join('')}</div>
        <div class="oe-btns"><button type="button" data-r="orange" class="or">🟠 Orange question</button><button type="button" data-r="purple">🟣 Purple question</button><button type="button" data-r="card" class="cd">❓ Card</button></div>
        <div data-r="cur" class="oe-cur"></div>
        <div data-r="hist" class="oe-hist"></div>
      </div>
      <div data-r="sum" class="oe-sum"></div>${o.teacher ? '<div data-r="list" class="oe-list"></div>' : ''}`;

    /* saved pupils (teacher only) */
    const KEY = 'ps-oral';
    // every pupil is its own entry saved['ps-oral:<id>'] (one big list was overwritten by the device that saved last).
    // A deleted pupil stays as {"del":1} so that the other devices do not bring it back. 'ps-oral' = the old single list.
    const PK = KEY + ':';
    const read = v => { try { return JSON.parse(v); } catch { return null; } };
    const load = () => {
      const old = read(saved[KEY]); // old list: moved into single entries
      if (Array.isArray(old) && old.length) { old.forEach(s => { if (saved[PK + s.id] === undefined) saved[PK + s.id] = JSON.stringify(s); }); saved[KEY] = ''; persist(); }
      return Object.keys(saved).filter(k => k.startsWith(PK)).map(k => read(saved[k])).filter(s => s && !s.del && s.name)
        .sort((x, y) => String(x.date).localeCompare(String(y.date)) || x.id - y.id);
    };
    let list = o.teacher ? load() : [];
    const putOne = s => { saved[PK + s.id] = JSON.stringify(s); };
    const delOne = id => { saved[PK + id] = JSON.stringify({ del: 1 }); };
    const store = () => { persist(); list = load(); renderList(); };
    if (o.teacher) document.getElementById('clearBtn')?.addEventListener('click', () => setTimeout(() => { if (list.length) { list.forEach(putOne); store(); } }));

    /* the session in progress (kept in this browser if the page is reloaded) */
    const fresh = () => ({ names: Array(N).fill('').map(() => (o.single ? 'Tu' : '')), log: [], cur: -1, usedP: [], usedO: [], usedC: [], ov: Array.from({ length: N }, () => ({})) });
    let S = fresh();
    try {
      const d = JSON.parse(localStorage.getItem(o.draft) || '{}');
      // a draft saved by an older version (3 pupils) does not fit: start again
      if (d.names && d.names.length === N && (d.log || []).every(x => x.r.length === N) && (d.ov || []).length === N) S = { ...fresh(), ...d };
    } catch { /* no draft */ }
    const keep = () => { try { localStorage.setItem(o.draft, JSON.stringify(S)); } catch { /* private window */ } };
    const idxs = [...Array(N).keys()];
    const named = i => S.names[i].trim() !== '';
    const name = i => S.names[i].trim() || `Pupil ${i + 1}`;
    // t = Content mark, f = Fluency mark, ex = expanded and argued (purple), it = answered in Italian first
    const emptyRes = () => idxs.map(() => ({ ok: '', t: '', f: '', c: '', it: '', ex: '' }));

    const addOrange = () => {
      const free = VERBS.filter(v => !S.usedO.includes(v));
      const v = pick(free.length ? free : VERBS);
      S.usedO = free.length > 1 ? [...S.usedO, v] : [v];
      const kind = pick(KINDS);
      S.log.push({ t: 'o', q: `${v} (${kind})`, key: forms(v, kind).join(' · '), r: emptyRes() });
      S.cur = S.log.length - 1;
    };
    const addPurple = () => {
      const all = purples();
      const free = all.filter(x => !S.usedP.includes(x));
      const x = pick(free.length ? free : all);
      S.usedP = free.length > 1 ? [...S.usedP, x] : [x];
      S.log.push({ t: 'p', q: x, key: PKEY[x] ? 'Example for a 10: ' + PKEY[x] : '', r: emptyRes() });
      S.cur = S.log.length - 1;
    };
    const addCard = () => {
      const all = cards().filter(isSaxon);                   // the ❓ cards of the exam are only on the Saxon genitive
      if (!all.length) return;
      const free = all.filter(c => !S.usedC.includes(cardText(c)));
      const c = pick(free.length ? free : all);
      S.usedC = free.length > 1 ? [...S.usedC, cardText(c)] : [cardText(c)];
      S.log.push({ t: 'c', q: cardText(c), opts: typeof c === 'string' ? [] : c.options, key: typeof c === 'string' ? (CKEY[c] || '') : c.answer, r: emptyRes() });
      S.cur = S.log.length - 1;
    };

    /* marks from the answers */
    function stats(i) {
      const ex = t => S.log.filter(x => x.t === t && x.r[i].ok);
      const oc = [...ex('o'), ...ex('c')], p = ex('p');
      const pYes = p.filter(x => x.r[i].ok === 'y');
      const yes = x => x.r[i].ok === 'y';
      // Grammar (orange and ❓): right 10, wrong 5; if not every orange one is right, between 5 and 6 (more right = nearer 6).
      // Content (purple): the mark chosen with the grid, wrong 5; a ✓ without a mark leaves Content empty.
      // Fluency (purple): the mark typed, else 🇮🇹 5.5, 💬 expanded and argued 9, only answered 7, no answer 5.
      const sug = {
        g: avg(oc.map(x => (yes(x) ? 10 : 5))),
        t: avg(p.map(x => (yes(x) ? num(x.r[i].t) : 5))),
        f: avg(p.map(x => (yes(x) ? (num(x.r[i].f) ?? (x.r[i].it ? 5.5 : x.r[i].ex ? 9 : 7)) : 5))),
      };
      const pend = pYes.some(x => num(x.r[i].t) === null);    // Content still to choose
      if (pend) sug.t = null;
      if (ex('o').some(x => !yes(x))) sug.g = 5 + oc.filter(yes).length / oc.length;
      CRIT.forEach(([k]) => { sug[k] = sug[k] !== null ? String(half(sug[k])) : ''; });
      const cnt = t => { const l = ex(t); return [l.filter(yes).length, l.length]; };
      return { pend, o: cnt('o'), c: cnt('c'), p: [pYes.length, p.length], ex: pYes.filter(x => x.r[i].ex).length, sug, it: p.some(x => x.r[i].it) };
    }
    const eff = (i, k) => (S.ov[i][k] !== undefined && S.ov[i][k] !== '' ? S.ov[i][k] : stats(i).sug[k]);
    const missingC = i => stats(i).pend && num(eff(i, 't')) === null;
    const finalOf = i => {
      if (missingC(i)) return '';
      const v = CRIT.map(([k]) => num(eff(i, k))).filter(x => x !== null);
      return v.length ? String(half(avg(v))) : '';
    };
    function autoNotes(i) {
      // Grammar: answered or not the orange and ❓ questions, with the teacher's comments;
      // Content: the same for the purple questions; Fluency: on the purple ones, only answered or expanded and argued
      const g = [], t = [], f = [];
      S.log.forEach(x => {
        const r = x.r[i];
        if (!r.ok) return;
        const ans = r.ok === 'y' ? '✓' : '✗';
        const line = `${x.q.slice(0, 60)}: ${ans}${r.c ? ` (${r.c})` : ''}`;
        if (x.t === 'p') {
          t.push(line);
          f.push(`${x.q.slice(0, 60)}: ${r.ok !== 'y' ? '✗' : r.ex ? 'expanded and argued' : 'answered only'}${r.it ? ' (in Italian first, then translated)' : ''}`);
        } else g.push(`${x.t === 'o' ? 'orange' : 'card'} ${line}`);
      });
      return { g: g.join(' · '), t: t.join(' · '), f: f.join(' · ') };
    }

    /* drawing */
    function drawCur() {
      const x = S.log[S.cur], box = q('cur');
      const who = idxs.filter(named);
      if (!x) { box.innerHTML = `<p class="oe-hint">${o.teacher ? 'Type the names (up to 6), then press <b>🟠</b> <b>🟣</b> or <b>❓</b>. Mark ✓ or ✗ for each pupil who answers; after a purple ✓ choose the Content mark (C 10 / 8 / 6 / 5) and press 💬 if the pupil expands and argues. You can ask the same question to a second pupil.' : 'Premi <b>🟠</b> <b>🟣</b> oppure <b>❓</b>. Rispondi a voce, poi segna ✓ o ✗. Dopo un ✓ viola premi 💬 se hai ampliato e argomentato (non hai solo risposto) e scegli il voto di Content (C 10 / 8 / 6 / 5). Se rispondi prima in italiano e poi traduci, premi 🇮🇹.'}</p>`; return; }
      const head = x.t === 'o' ? `🟠 Conjugate <b>${esc(x.q.replace(/ \(.*/, ''))}</b> in the <b>${esc(x.q.replace(/.*\(|\)/g, ''))}</b> form`
        : x.t === 'p' ? '🟣 ' + esc(x.q) : '❓ ' + esc(x.q) + (x.opts && x.opts.length ? ` <em>(${esc(x.opts.join(' / '))})</em>` : '');
      // skip = a question nobody is asked: only while no pupil has ✓ / ✗ on it
      const skip = x.r.some(r => r.ok) ? '' : `<button type="button" data-oe-skip class="key" title="${o.teacher ? 'Do not ask this question to anybody: draw another one' : 'Salta questa domanda'}">⏭ ${o.teacher ? 'skip' : 'salta'}</button>`;
      box.innerHTML = `<div class="oe-q ${x.t}"><span>${head}</span>${x.key ? '<button type="button" data-oe-key class="key">key</button>' : ''}${skip}</div>${x.key ? `<small class="oe-key" hidden>${esc(x.key)}</small>` : ''}
        ${who.length ? who.map(i => {
          const r = x.r[i];
          return `<div class="oe-pr" data-i="${i}"><b>${esc(name(i))}</b>
            <button type="button" class="yn ${r.ok === 'y' ? 'on y' : ''}" data-oe-yn="y" aria-label="yes">✓</button><button type="button" class="yn ${r.ok === 'n' ? 'on n' : ''}" data-oe-yn="n" aria-label="no">✗</button>
            ${x.t === 'p' && r.ok === 'y' ? `<button type="button" class="ex ${r.ex ? 'on' : ''}" data-oe-ex title="${o.teacher ? 'Expanded and argued the answer (not only answered)' : 'Hai ampliato e argomentato la risposta (non hai solo risposto)'}">💬</button>${C_MARKS.map(([v, d]) => `<button type="button" class="cm ${r.t === v ? 'on' : ''}" data-oe-cm="${v}" title="Content ${v}: ${d}">C ${v}</button>`).join('')}<button type="button" class="it ${r.it ? 'on' : ''}" data-oe-it title="Ha risposto prima in italiano e poi ha tradotto">🇮🇹</button>` + PURPLE_CRIT.map(([k, n, L]) => `<label title="${n}">${L}<input type="text" inputmode="decimal" data-oe-num="${k}" value="${esc(r[k])}"></label>`).join('') : ''}
            ${r.ok ? `<input type="text" class="note" data-oe-c placeholder="${o.teacher ? 'comment' : 'commento'}" value="${esc(r.c)}" aria-label="comment">` : ''}</div>`;
        }).join('') : `<p class="oe-hint">${o.teacher ? 'Write the names of the pupils above.' : 'Scrivete i nomi qui sopra.'}</p>`}`;
    }
    function drawHist() {
      q('hist').innerHTML = S.log.length ? S.log.map((x, k) => `<button type="button" data-oe-go="${k}" class="${x.t} ${k === S.cur ? 'on' : ''}" title="${esc(x.q)}">${{ o: '🟠', p: '🟣', c: '❓' }[x.t]}${k + 1}</button>`).join('') + '<button type="button" data-oe-undo class="undo" title="Delete the last question">↶</button>' : '';
    }
    function drawSum() {
      const used = idxs.filter(named);
      if (!used.length) { q('sum').innerHTML = ''; return; }
      const fr = ([a, b]) => (b ? `${a}/${b}` : '–');
      q('sum').innerHTML = `<table><thead><tr><th>Pupil</th><th>🟠</th><th>❓</th><th>🟣</th><th title="💬 expanded and argued">💬</th>${CRIT.map(([, n]) => `<th>${n}</th>`).join('')}<th>${o.teacher ? 'Final' : 'Voto'}</th></tr></thead><tbody>
        ${used.map(i => { const st = stats(i); return `<tr data-i="${i}"><td>${esc(name(i))}</td><td>${fr(st.o)}</td><td>${fr(st.c)}</td><td>${fr(st.p)}</td><td>${st.p[0] ? `${st.ex}/${st.p[0]}` : '–'}</td>
          ${CRIT.map(([k]) => `<td><input type="text" inputmode="decimal" class="mk" data-oe-ov="${k}" value="${esc(eff(i, k))}" aria-label="${k}"></td>`).join('')}<td><b data-oe-fin>${finalOf(i) || '–'}</b></td></tr>`; }).join('')}</tbody></table>
        <div class="oe-end"><small>${o.teacher ? 'Marks are suggested: Grammar = orange and ❓ (✓ = 10, ✗ = 5; an orange ✗ = between 5 and 6); Content = purple (after a ✓ choose C 10 / 8 / 6 / 5 from the grid, ✗ = 5); Fluency = purple (only answered 7, 💬 expanded 9, no answer 5, or your number). You can type over them. Final = average, to .5.' : 'I voti sono suggeriti: Grammar = arancioni e ❓ (✓ = 10, ✗ = 5; con un’arancione sbagliata tra 5 e 6); Content = viola (dopo un ✓ scegli C 10 / 8 / 6 / 5 con la griglia, ✗ = 5); Fluency = viola (solo risposto 7, 💬 ampliato 9, nessuna risposta 5 o il tuo numero). Puoi cambiarli. Voto = media, a .5.'}</small>${o.teacher ? '<button type="button" data-r="save">💾 Save these pupils</button>' : ''}<button type="button" data-r="new" class="ghost">${o.teacher ? 'New group' : (o.single ? 'Ricomincia' : 'Nuovo gruppo')}</button></div>`;
    }
    const drawAll = () => { root.querySelectorAll('[data-oe-name]').forEach(inp => { if (document.activeElement !== inp) inp.value = S.names[+inp.dataset.oeName]; }); drawCur(); drawHist(); drawSum(); keep(); };

    /* events */
    q('orange').addEventListener('click', () => { addOrange(); drawAll(); });
    q('purple').addEventListener('click', () => { addPurple(); drawAll(); });
    q('card').addEventListener('click', () => { addCard(); drawAll(); });
    root.addEventListener('input', e => {
      const t = e.target, x = S.log[S.cur];
      if (t.dataset.oeName !== undefined) { S.names[+t.dataset.oeName] = t.value; drawHist(); drawCur(); drawSum(); keep(); return; }
      const i = +t.closest('.oe-pr, tr')?.dataset.i;
      if (t.dataset.oeNum && x) { x.r[i][t.dataset.oeNum] = t.value; drawSum(); keep(); return; }
      if (t.hasAttribute('data-oe-c') && x) { x.r[i].c = t.value; keep(); return; }
      if (t.dataset.oeOv) { S.ov[i][t.dataset.oeOv] = t.value; t.closest('tr').querySelector('[data-oe-fin]').textContent = finalOf(i) || '–'; keep(); }
    });
    root.addEventListener('dblclick', e => {            // double click on a mark box = 10
      const t = e.target;
      if (t.dataset && (t.dataset.oeNum || t.dataset.oeOv)) { t.value = '10'; t.dispatchEvent(new Event('input', { bubbles: true })); }
    });
    root.addEventListener('click', e => {
      const x = S.log[S.cur];
      const yn = e.target.closest('[data-oe-yn]');
      if (yn && x) {
        const r = x.r[+yn.closest('.oe-pr').dataset.i];
        r.ok = r.ok === yn.dataset.oeYn ? '' : yn.dataset.oeYn;
        if (r.ok !== 'y') { r.t = r.f = ''; r.it = ''; r.ex = ''; }
        return drawAll();
      }
      const cm = e.target.closest('[data-oe-cm]');
      if (cm && x) {                                     // Content mark of this purple answer, from the grid
        const r = x.r[+cm.closest('.oe-pr').dataset.i];
        r.t = r.t === cm.dataset.oeCm ? '' : cm.dataset.oeCm;
        return drawAll();
      }
      const exb = e.target.closest('[data-oe-ex]');
      if (exb && x) {                                    // expanded and argued the purple answer: Fluency
        const r = x.r[+exb.closest('.oe-pr').dataset.i];
        r.ex = r.ex ? '' : '1';
        return drawAll();
      }
      const it = e.target.closest('[data-oe-it]');
      if (it && x) {                                     // answered in Italian first and then translated: Fluency 5–6
        const r = x.r[+it.closest('.oe-pr').dataset.i];
        r.it = r.it ? '' : '1';
        if (r.it) r.f = '5.5'; else if (r.f === '5.5') r.f = '';
        return drawAll();
      }
      if (e.target.closest('[data-oe-skip]') && x) {      // another question of the same colour instead of this one
        S.log.splice(S.cur, 1);
        ({ o: addOrange, p: addPurple, c: addCard })[x.t]();
        return drawAll();
      }
      if (e.target.closest('[data-oe-key]')) { const k = q('cur').querySelector('.oe-key'); if (k) k.hidden = !k.hidden; return; }
      const go = e.target.closest('[data-oe-go]');
      if (go) { S.cur = +go.dataset.oeGo; return drawAll(); }
      if (e.target.closest('[data-oe-undo]')) { S.log.pop(); S.cur = S.log.length - 1; return drawAll(); }
      if (e.target.closest('[data-r="new"]')) { if (!S.log.length || confirm(o.teacher ? 'Start a new group? What is not saved will be lost.' : 'Ricominciare? Quello che c’è ora si cancella.')) { S = fresh(); drawAll(); } return; }
      if (e.target.closest('[data-r="save"]')) return save();
    });

    /* save, list, export (teacher) */
    function save() {
      const ids = idxs.filter(named);
      if (!ids.length) { alert('Write the names of the pupils first.'); return; }
      const no = ids.filter(missingC);
      if (no.length) { alert(`Choose the Content mark (C 10 / 8 / 6 / 5) for: ${no.map(name).join(', ')}.`); return; }
      const when = new Date().toISOString();
      ids.forEach(i => {
        const st = stats(i);
        putOne({ id: Date.now() + i, date: when, name: S.names[i].trim(), orange: st.o, card: st.c, ans: st.p,
          m: { g: eff(i, 'g'), t: eff(i, 't'), f: eff(i, 'f') }, notes: autoNotes(i), final: finalOf(i) });
      });
      store();
      S = fresh();
      drawAll();
    }
    const DATE = iso => new Date(iso).toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
    // a pupil ticked "in the register" in the Oral tests page is archived there and leaves this list
    const archived = s => saved[`oral-state:ps:${s.id}`] === '1';
    function renderList() {
      const box = q('list');
      if (!box) return;
      const all = list, list_ = all.filter(s => !archived(s)), gone = all.length - list_.length;
      const fr = a => (a && a[1] ? a[0] + '/' + a[1] : '–');
      box.innerHTML = list_.length || gone ? `<div class="oe-lt"><b>Saved pupils</b><small>${list_.length} to register${gone ? ` · ${gone} in the archive (Oral tests)` : ''}</small>
        <button type="button" data-oe-x="csv">⬇ Export CSV for the register</button><button type="button" data-oe-x="del-all">🗑 Delete all</button></div>
        <table><thead><tr><th>Pupil</th><th>🟠</th><th>❓</th><th>🟣</th><th>G</th><th>C</th><th>F</th><th>Final</th><th></th></tr></thead><tbody>
        ${list_.map(s => `<tr><td>${esc(s.name)}<small>${DATE(s.date)}</small></td><td>${fr(s.orange)}</td><td>${fr(s.card)}</td><td>${fr(s.ans)}</td><td>${esc(s.m.g) || '–'}</td><td>${esc(s.m.t) || '–'}</td><td>${esc(s.m.f) || '–'}</td><td><b>${s.final || '–'}</b></td><td style="white-space:nowrap"><button type="button" data-oe-x="edit" data-id="${s.id}" aria-label="Change the name" title="Change the name">✏️</button><button type="button" data-oe-x="del" data-id="${s.id}" aria-label="Delete">🗑</button></td></tr>`).join('')}
        </tbody></table>` : '';
    }
    // pupils saved before 2026-12-03 have all the comments in Grammar: the purple questions ("Where do you live?: …")
    // go to Content (a comment without its own question stays with the question before it)
    function oldNotes(s) {
      const n = s.notes || {};
      if (n.t !== undefined || !n.g) return n;
      const g = [], t = [];
      let to = g;
      n.g.split(' · ').forEach(item => {
        if (/^(orange|card) /.test(item)) to = g;
        else if (/\?: /.test(item)) to = t;
        to.push(item);
      });
      return { g: g.join(' · '), t: t.join(' · '), f: n.f || '' };
    }
    const short = v => String(v || '').replace(/✓ answered/g, '✓').replace(/✗ no answer/g, '✗').replace(/: no answer/g, ': ✗');
    function exportCsv(keys) {                         // keys = only these pupils (the ones not yet in the register)
      const cell = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
      const dec = v => String(v ?? '').replace('.', ',');
      const lines = [['Student', ...CRIT.flatMap(([, n]) => [n, `${n} - commento`])].map(cell).join(';')];
      list.filter(s => (keys ? keys.includes(String(s.id)) : !archived(s))).forEach(s => { const notes = oldNotes(s); lines.push([s.name, ...CRIT.flatMap(([k]) => [dec(s.m[k]), short(notes[k])])].map(cell).join(';')); });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
      a.download = `present-simple-conversation-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }
    q('list')?.addEventListener('click', e => {
      const b = e.target.closest('[data-oe-x]');
      if (!b) return;
      if (b.dataset.oeX === 'csv') return exportCsv();
      if (b.dataset.oeX === 'del-all') { if (confirm('Delete all the pupils still to register? (the archived ones stay in the archive) Export first!')) { list.filter(s => !archived(s)).forEach(s => delOne(s.id)); store(); } return; }
      if (b.dataset.oeX === 'edit') {
        const p = list.find(s => String(s.id) === b.dataset.id);
        const n = p && prompt('Name of the pupil:', p.name)?.trim();
        if (n) { putOne({ ...p, name: n }); store(); }
        return;
      }
      if (b.dataset.oeX === 'del') { delOne(b.dataset.id); store(); }
    });
    document.addEventListener('oral-state', renderList);
    renderList();
    drawAll();

    // the "Oral tests" page of the teacher (oral-hub.js)
    if (o.teacher) (window.ORAL_SOURCES ||= []).push({
      id: 'ps',
      records: () => load().map(s => { const n = oldNotes(s); return { key: String(s.id), date: s.date, name: s.name, final: s.final,
        marks: CRIT.map(([k, label]) => [label, s.m[k]]), notes: CRIT.map(([k, label]) => [label, short(n[k])]) }; }),
      remove: key => { delOne(key); store(); },
      csv: keys => { list = load(); exportCsv(keys); },
    });
  }

  /* ---------- the teacher's page ---------- */
  fillGrids();
  const page = document.getElementById('oe');
  if (page) mount(page.querySelector('[data-oe-mount]'), { teacher: true, draft: 'ps-oral-draft' });

  /* ---------- p.63: "Simulate your oral exam" (pupils, self-assessment, nothing is saved) ---------- */
  let modal = null;
  const openSim = () => {
    if (!modal) {
      modal = document.createElement('div');
      modal.className = 'oe-modal';
      modal.hidden = true;
      modal.innerHTML = `<div class="oe-dlg" role="dialog" aria-label="Simulate your oral exam"><header><b>🎤 Simula la tua interrogazione</b><button type="button" data-oe-close aria-label="Chiudi">✕</button></header>
        <p class="oe-intro">Immagina di essere interrogato/a: premi una domanda (arancione, viola o ❓), rispondi a voce e segna ✓ o ✗. Poi metti tu i voti guardando la griglia: <b>Grammar</b> (arancioni e ❓), <b>Content</b> (viola), <b>Fluency</b> (nelle viola: solo risposto o ampliato e argomentato).</p>
        <details class="oe-gr" open><summary>📐 Griglia di valutazione</summary><div data-oe-grid></div></details>
        <div data-oe-mount></div></div>`;
      document.body.append(modal);
      fillGrids();
      mount(modal.querySelector('[data-oe-mount]'), { teacher: false, single: true, draft: 'ps-oral-sim-1' });
      modal.addEventListener('click', e => { if (e.target === modal || e.target.closest('[data-oe-close]')) closeSim(); });
    }
    modal.hidden = false;
    document.documentElement.classList.add('gq-open');
  };
  const closeSim = () => { if (modal) modal.hidden = true; document.documentElement.classList.remove('gq-open'); };
  document.addEventListener('click', e => { if (e.target.closest('[data-ps-sim]')) openSim(); });
  document.addEventListener('keydown', e => {              // while the pop-up is open the arrow keys must not turn the pages
    if (!modal || modal.hidden) return;
    if (e.key === 'Escape') closeSim();
    e.stopPropagation();
  }, true);
})();
