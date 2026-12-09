/**
 * SOLITERARY - comprehension exercises (loaded before script.js).
 * After the table is cleared the player reads each story and answers a few questions: true/false, fill the gap, multiple choice.
 * A story is "conquered" only when ALL its exercises are right; the wrong ones can be tried once more (script.js).
 *
 * The exercises are made from the text of the story itself (the text of the level that is played), so every story has them.
 * To write your own for one story, add it to Exercises.CUSTOM:
 *   Exercises.CUSTOM.dragon = [
 *     { type: 'tf', q: 'The dragon lived in a hot desert.', answer: false, why: 'He lived in a cold cave.' },
 *     { type: 'mc', q: 'Who gave the dragon a pie?', options: ['Mia', 'Lucas', 'Rocky'], answer: 0 },
 *     { type: 'cloze', q: 'The dragon baked ____ for the village.', options: ['bread', 'cake', 'soup'], answer: 0 },
 *   ];
 * Custom exercises are mixed with the generated ones, and are always picked first.
 */
(() => {
  const PER_STORY = 5;       // questions for every story

  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = a => a[(Math.random() * a.length) | 0];

  const STOP = new Set(('a an the and or but so because if then than that this these those there here when while after before from with without into onto over under about above below up down out off on in at to of for by as is are was were be been am do does did done have has had having can could will would shall should may might must not no yes ' +
    'i me my mine we us our you your he him his she her it its they them their who whom whose what which where why how all any each every some many much more most other another such own same too very just only also even still again once ever never always ' +
    'said say says asked went came got get gets made make took take put let lets saw see look looked felt feel one two three four five six seven eight nine ten first last next day days night time way back away around through across along near ' +
    'began started wanted decided there’s don’t didn’t couldn’t wasn’t isn’t it’s let’s i’m').split(' '));
  const TIMEWORDS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday', 'morning', 'evening', 'midnight', 'winter', 'summer', 'spring', 'autumn'];

  // ---- the text of the story: sentences
  const textOf = g => (g.sets && g.sets.medium ? g.sets.medium : g.lines).join(' ').replace(/\s+/g, ' ').trim();
  function sentencesOf(text) {
    const raw = text.match(/[^.!?]+[.!?]+[”"’]?\s*|[^.!?]+$/g) || [text], out = [];
    let buf = '';
    const open = s => (s.match(/“/g) || []).length - (s.match(/”/g) || []).length;
    raw.forEach(r => {
      buf = (buf ? buf + ' ' : '') + r.trim();
      if (open(buf) > 0) return;                                                         // still inside a quotation: keep going
      out.push(buf); buf = '';
    });
    if (buf) out.push(buf);
    // “Stop!” Tom shouted.  -> one sentence (a quotation alone, followed by its speaker)
    const merged = [];
    out.forEach(s => {
      const p = merged[merged.length - 1];
      if (p && /^“[^”]*”$/.test(p) && (/^[a-z]/.test(s) || /^[A-Z][a-z]+ (said|shouted|cried|asked|whispered|laughed|replied|answered|called|yelled|screamed|warned|sighed)/.test(s))) merged[merged.length - 1] = p + ' ' + s;
      else merged.push(s);
    });
    return merged;
  }

  // ---- words of a sentence, with their position
  function tokens(s) {
    const t = [], re = /[A-Za-z]+/g; let m;
    while ((m = re.exec(s))) {
      const before = s[m.index - 1], after = s[m.index + m[0].length], after2 = s[m.index + m[0].length + 1];
      const contraction = before === '’' || before === "'" || ((after === '’' || after === "'") && after2 !== 's');
      t.push({ w: m[0], i: m.index, contraction });
    }
    return t;
  }
  // names of people and places: a capital letter in the middle of a sentence
  function namesOf(sents) {
    const n = new Set();
    sents.forEach(s => tokens(s).forEach(t => {
      const prev = s.slice(0, t.i).replace(/[“"‘'\s]+$/, '');
      const startsSentence = !prev || /[.!?]$/.test(prev);
      if (/^[A-Z]/.test(t.w) && t.w !== 'I' && !startsSentence && !STOP.has(t.w.toLowerCase())) n.add(t.w);
    }));
    return n;
  }

  // ---- true / false
  const PAIRS = [
    // only words that can be swapped without breaking the grammar around them
    'hot cold', 'big small', 'large small', 'huge tiny', 'happy sad', 'morning evening', 'early late', 'old new',
    'inside outside', 'brave scared', 'fast slow', 'quiet loud', 'dark bright', 'always never', 'good bad', 'kind mean',
    'beautiful ugly', 'rich poor', 'strong weak', 'easy difficult', 'many few', 'long short', 'wet dry', 'warm cold', 'clean dirty', 'sunny rainy', 'summer winter',
    'spring autumn', 'high low', 'nobody everybody', 'opened closed', 'laughed cried', 'smiled frowned',
    'loved hated', 'wasn’t was', 'weren’t were', 'couldn’t could', 'before after', 'smart silly', 'proud ashamed', 'lucky unlucky',
    'safe dangerous', 'black white',
  ];
  const OPP = new Map();
  PAIRS.forEach(p => { const [a, b] = p.split(' '); if (!OPP.has(a)) OPP.set(a, b); if (!OPP.has(b)) OPP.set(b, a); });
  const NUMBERS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const COLORS = ['red', 'blue', 'green', 'yellow', 'purple', 'pink', 'orange'];
  const cap = (src, w) => (/^[A-Z]/.test(src) ? w[0].toUpperCase() + w.slice(1) : w);

  // a false version of a sentence: one word changed into its opposite (or another number, day, color); '' when it cannot be done
  function falsify(s) {
    const opts = [];
    tokens(s).forEach(t => {
      const lw = t.w.toLowerCase(), apos = s.slice(t.i, t.i + t.w.length + 2).toLowerCase();
      let to = '';
      if ((apos === 'wasn’t' || apos === 'weren’t' || apos === 'couldn’t')) { opts.push({ from: s.slice(t.i, t.i + t.w.length + 2), at: t.i, to: apos === 'wasn’t' ? 'was' : apos === 'weren’t' ? 'were' : 'could' }); return; }
      if (t.contraction) return;
      if (NUMBERS.includes(lw) && lw !== 'one') to = pick(NUMBERS.filter(n => n !== lw && n !== 'one'));      // "one" is also "one day" / "one drop": never touched
      else if (DAYS.includes(t.w)) to = pick(DAYS.filter(d => d !== t.w));
      else if (COLORS.includes(lw)) to = pick(COLORS.filter(c => c !== lw));
      else if (OPP.has(lw)) to = OPP.get(lw);
      // "was" -> "wasn’t" would clash with "was no school", "could not move", "was only a dog"
      if (/n’t$/.test(to) && /^\s+(no|not|nothing|nobody|nowhere|only|never|hardly|ever)\b/i.test(s.slice(t.i + t.w.length))) return;
      if (to) opts.push({ from: t.w, at: t.i, to: cap(t.w, to) });
    });
    if (!opts.length) return '';
    const o = pick(opts);
    // a / an must still agree with the new word
    const head = s.slice(0, o.at).replace(/\b(a|an)(\s+)$/i, (m, art, sp) => (/^[A-Z]/.test(art) ? (/^[aeiou]/i.test(o.to) ? 'An' : 'A') : (/^[aeiou]/i.test(o.to) ? 'an' : 'a')) + sp);
    return head + o.to + s.slice(o.at + o.from.length);
  }

  // ---- the exercises
  const contentWords = s => tokens(s).filter(t => !t.contraction && t.w.length >= 4 && !STOP.has(t.w.toLowerCase())).map(t => t.w.toLowerCase());

  function makeTF(ctx) {
    const { sents, others } = ctx;
    const wantFalse = Math.random() < 0.5;
    if (wantFalse) {
      const fals = shuffle(sents.map((s, i) => ({ s, i })).filter(x => x.s.length >= 25));
      for (const x of fals) {
        const f = falsify(x.s);
        if (f && f !== x.s) return { type: 'tf', q: f, answer: false, why: 'The story says: “' + x.s + '”' };
      }
      // no sentence can be changed: a sentence from another story (it has no word in common with this one)
      const mine = new Set(sents.flatMap(contentWords));
      const alien = shuffle(others).find(s => s.length >= 30 && s.length <= 90 && contentWords(s).length >= 3 && !contentWords(s).some(w => mine.has(w)));
      if (alien) return { type: 'tf', q: alien, answer: false, why: 'That is not in this story.' };
    }
    const s = pick(sents.filter(x => x.length >= 25 && x.length <= 110) .concat(sents));
    return { type: 'tf', q: s, answer: true, why: 'Yes, it is in the story.' };
  }

  function makeCloze(ctx) {
    const { sents, names } = ctx, cands = [];
    sents.forEach((s, si) => {
      if (s.length < 25) return;
      tokens(s).forEach((t, ti) => {
        if (t.contraction) return;
        const lw = t.w.toLowerCase();
        let score = 0;
        if (names.has(t.w)) score = 4;
        else if (TIMEWORDS.includes(lw)) score = 3;
        else if (!STOP.has(lw) && t.w.length >= 5 && !/^[A-Z]/.test(t.w)) score = 1;
        else if (!STOP.has(lw) && t.w.length >= 4 && !/^[A-Z]/.test(t.w)) score = 0.5;
        if (!score) return;
        // the word must appear only once in its sentence, or the gap is ambiguous
        if (tokens(s).filter(u => u.w.toLowerCase() === lw).length > 1) return;
        for (let k = 0; k < score * 2; k++) cands.push({ s, t });
      });
    });
    if (!cands.length) return null;
    for (let tries = 0; tries < 10; tries++) {
      const { s, t } = pick(cands), wrong = distractors(t, ctx);
      if (!wrong) continue;
      const options = shuffle([t.w].concat(wrong));
      return { type: 'cloze', q: s.slice(0, t.i) + '____' + s.slice(t.i + t.w.length), options, answer: options.indexOf(t.w), full: s };
    }
    return null;
  }

  // two wrong words for a gap: they are NOT in this story, and look like the right one (a name, a day / part of the day / season, a word with the same ending)
  const TIMEGROUPS = [['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'], ['morning', 'evening', 'midnight'], ['winter', 'summer', 'spring', 'autumn']];
  const shape = w => (/ing$/.test(w) ? 'ing' : /ed$/.test(w) ? 'ed' : /ly$/.test(w) ? 'ly' : /[^s]s$/.test(w) ? 's' : 'x');
  function distractors(t, ctx) {
    const lw = t.w.toLowerCase(), group = TIMEGROUPS.find(g => g.includes(lw));
    let pool;
    if (ctx.names.has(t.w)) pool = [...ctx.otherNames].filter(n => !ctx.names.has(n) && !ctx.mine.has(n.toLowerCase()));
    else if (group) pool = group.filter(w => w !== lw);
    else pool = ctx.otherWords.filter(w => !ctx.mine.has(w) && shape(w) === shape(lw) && Math.abs(w.length - lw.length) <= 3);
    pool = [...new Set(pool)];
    if (pool.length < 2) return null;
    return shuffle(pool).slice(0, 2).map(w => cap(t.w, w));
  }

  function makeMC(ctx) {
    const { sents, names, otherNames } = ctx, kinds = [];
    if (sents.length >= 4) kinds.push('after', 'after', 'before', 'end');
    if (names.size) kinds.push('who');
    if (!kinds.length) return null;
    const kind = pick(kinds), n = sents.length;
    const three = (right, wrong) => { const o = shuffle([right].concat(shuffle(wrong).slice(0, 2))); return { options: o, answer: o.indexOf(right) }; };
    if (kind === 'after') {
      const i = (Math.random() * (n - 1)) | 0;
      return Object.assign({ type: 'mc', q: 'What happened right after this?', quote: sents[i] }, three(sents[i + 1], sents.filter((_, k) => k !== i && k !== i + 1)), { why: 'Next in the story: “' + sents[i + 1] + '”' });
    }
    if (kind === 'before') {
      const i = 1 + ((Math.random() * (n - 1)) | 0);
      return Object.assign({ type: 'mc', q: 'What happened right before this?', quote: sents[i] }, three(sents[i - 1], sents.filter((_, k) => k !== i && k !== i - 1)), { why: 'Before it: “' + sents[i - 1] + '”' });
    }
    if (kind === 'end') return Object.assign({ type: 'mc', q: 'How does the story end?' }, three(sents[n - 1], sents.slice(0, n - 1)), { why: 'The end: “' + sents[n - 1] + '”' });
    const right = pick([...names]), wrong = shuffle([...otherNames].filter(x => !names.has(x)));
    if (wrong.length < 2) return null;
    return Object.assign({ type: 'mc', q: 'Which of these names is in the story?' }, three(right, wrong), { why: right + ' is in the story.' });
  }

  // the other stories (for the wrong answers): their sentences and names
  let pool = null;
  function others(g) {
    if (!pool) pool = STORIES.map(s => { const se = sentencesOf(textOf(s)); return { id: s.id, sents: se, names: namesOf(se) }; });
    return pool.filter(p => p.id !== g.id);
  }

  /** the PER_STORY exercises of a story, in a random order and with a mix of the three kinds */
  function make(g) {
    const sents = sentencesOf(textOf(g)), names = namesOf(sents), oth = others(g);
    const allOthers = oth.flatMap(o => o.sents);
    const ctx = { sents, names, others: allOthers, otherNames: new Set(oth.flatMap(o => [...o.names])),
      mine: new Set(sents.flatMap(x => tokens(x).map(t => t.w.toLowerCase()))),
      otherWords: allOthers.flatMap(x => tokens(x).filter(t => !t.contraction && t.w.length >= 4 && !/^[A-Z]/.test(t.w) && !STOP.has(t.w.toLowerCase())).map(t => t.w)) };
    const custom = shuffle((window.Exercises && window.Exercises.CUSTOM[g.id]) || []).slice(0, PER_STORY);
    const order = shuffle(['tf', 'cloze', 'mc']);
    while (order.length < PER_STORY - custom.length) order.push(pick(['tf', 'cloze', 'mc']));
    const made = [], seen = new Set();
    const key = e => e.type + '|' + e.q + '|' + (e.quote || '');
    custom.forEach(e => { made.push(e); seen.add(key(e)); });
    shuffle(order.slice(0, PER_STORY - custom.length)).forEach(kind => {
      for (let tries = 0; tries < 12; tries++) {
        const e = kind === 'tf' ? makeTF(ctx) : kind === 'cloze' ? makeCloze(ctx) : makeMC(ctx);
        if (e && !seen.has(key(e))) { made.push(e); seen.add(key(e)); return; }
        if (!e) break;
      }
      // this kind is not possible for this story: true/false always is
      for (let tries = 0; tries < 12; tries++) { const e = makeTF(ctx); if (!seen.has(key(e))) { made.push(e); seen.add(key(e)); return; } }
    });
    return shuffle(made);
  }

  window.Exercises = { make, sentencesOf, textOf, PER_STORY, CUSTOM: {} };
})();
