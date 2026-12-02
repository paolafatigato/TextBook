// Verb Telephone · the rules, with no screen: the sentences, the modifier cards, the routes of the teams and the check of a game.
// It works in the browser (window.PhoneEngine) and in Node (require), where the tests live.
// A sentence is a small state: { s: subject, v: verb forms, rest, t: 'present' | 'past' | 'perfect', neg, q }. A modifier card changes the state
// and the sentence is written again from it, so the right answer of every step is known: the game checks the whole chain by itself.
(function (root, factory) {
  const verbs = (typeof module === 'object' && module.exports)
    ? (root.window && root.window.PARADIGM_DROP) || (root.PARADIGM_DROP)
    : root.PARADIGM_DROP;
  const api = factory(verbs);
  if (typeof module === 'object' && module.exports) module.exports = api; else root.PhoneEngine = api;
})(typeof window !== 'undefined' ? window : globalThis, function (DATA) {
  'use strict';

  /* ---------- verbs (the 47 of the paradigms) ---------- */
  const FORMS = {};
  DATA.verbs.forEach(v => { FORMS[v[1]] = { base: v[1], past: v[2], pp: v[3] }; });
  const third = b => (/(s|sh|ch|x|z|o)$/.test(b) ? b + 'es' : /[^aeiou]y$/.test(b) ? b.slice(0, -1) + 'ies' : b + 's');

  /* ---------- the sentences every team starts from: [subject, verb, the rest] ---------- */
  const P = { I: { s: 'I', p: 1 }, you: { s: 'you', p: 2 }, we: { s: 'we', p: 2 }, they: { s: 'they', p: 2 }, he: { s: 'he', p: 3 }, she: { s: 'she', p: 3 } };
  const N = (s, proper = true) => ({ s, p: 3, proper });
  const STARTS = [
    [P.I, 'sing', 'in the shower'], [N('Leo'), 'break', 'a plate'], [N('Mia'), 'write', 'a long email'], [P.they, 'see', 'a ghost'],
    [N('Grandpa'), 'drive', 'a red car'], [P.you, 'take', 'the bus'], [N('Rocky'), 'steal', 'my sandwich'], [P.I, 'speak', 'English with my friends'],
    [N('Mia'), 'choose', 'a funny hat'], [P.they, 'swim', 'in the lake'], [N('Leo'), 'buy', 'a new phone'], [P.we, 'teach', 'Grandpa a song'],
    [P.you, 'know', 'the secret'], [N('Ms. Brown'), 'read', 'a scary story'], [P.I, 'drink', 'a lot of milk'], [N('Mia'), 'fly', 'to Scotland'],
    [N('the dog', false), 'run', 'in the park'], [P.we, 'eat', 'pizza at lunch'], [N('Leo'), 'throw', 'the ball'], [P.they, 'win', 'the game'],
  ].map(([s, v, rest]) => ({ s, v: FORMS[v], rest }));

  /* ---------- the modifier cards ---------- */
  const MODS = {
    PAST: { id: 'PAST', icon: '🕰️', name: 'Past simple', text: 'Put the sentence in the past simple.', ex: 'I sing → I sang', color: '#f06054', apply: st => { st.t = 'past'; } },
    PERFECT: { id: 'PERFECT', icon: '✅', name: 'Have / has + participle', text: 'Use have / has and the past participle.', ex: 'I sang → I have sung', color: '#0b4e87', apply: st => { st.t = 'perfect'; } },
    PRESENT: { id: 'PRESENT', icon: '⏮️', name: 'Back to the present', text: 'Go back to the present simple.', ex: 'I sang → I sing', color: '#7a5cc9', apply: st => { st.t = 'present'; } },
    NEGATIVE: { id: 'NEGATIVE', icon: '🚫', name: 'Negative', text: 'Make the sentence negative (use the short form: didn’t, don’t, haven’t).', ex: 'I sang → I didn’t sing', color: '#b23a48', apply: st => { st.neg = true; } },
    QUESTION: { id: 'QUESTION', icon: '❓', name: 'Question', text: 'Make a yes / no question.', ex: 'I sang → Did I sing…?', color: '#e8820c', apply: st => { st.q = true; } },
    SHE: { id: 'SHE', icon: '👩', name: 'Subject: she', text: 'Change the subject to SHE.', ex: 'I sing → She sings', color: '#de3796', apply: st => { st.s = P.she; } },
    THEY: { id: 'THEY', icon: '👥', name: 'Subject: they', text: 'Change the subject to THEY.', ex: 'He sings → They sing', color: '#2e9a62', apply: st => { st.s = P.they; } },
    WE: { id: 'WE', icon: '🙌', name: 'Subject: we', text: 'Change the subject to WE.', ex: 'She sings → We sing', color: '#49acf0', apply: st => { st.s = P.we; } },
  };
  const MOD_IDS = Object.keys(MODS);
  const PRESETS = {
    easy: { label: '3 cards: past · negative · question', mods: ['PAST', 'NEGATIVE', 'QUESTION'] },
    normal: { label: '4 cards: + have / has + participle', mods: ['PAST', 'PERFECT', 'NEGATIVE', 'QUESTION'] },
    hard: { label: '5 cards: + subject she', mods: ['PAST', 'PERFECT', 'NEGATIVE', 'QUESTION', 'SHE'] },
  };

  /* ---------- state → sentence ---------- */
  const clone = st => ({ s: st.s, v: st.v, rest: st.rest, t: st.t || 'present', neg: !!st.neg, q: !!st.q });
  const makeState = i => clone(STARTS[i]);
  const cap = x => x.charAt(0).toUpperCase() + x.slice(1);
  function render(st) {
    const { s, v, rest, t, neg, q } = st;
    const p3 = s.p === 3;
    const mid = (s.proper || s.s === 'I') ? s.s : s.s.toLowerCase();
    let words;
    if (!q) {
      const first = cap(s.s);
      if (t === 'present') words = neg ? [first, p3 ? 'doesn’t' : 'don’t', v.base] : [first, p3 ? third(v.base) : v.base];
      else if (t === 'past') words = neg ? [first, 'didn’t', v.base] : [first, v.past];
      else words = [first, neg ? (p3 ? 'hasn’t' : 'haven’t') : (p3 ? 'has' : 'have'), v.pp];
    } else if (t === 'present') words = [neg ? (p3 ? 'Doesn’t' : 'Don’t') : (p3 ? 'Does' : 'Do'), mid, v.base];
    else if (t === 'past') words = [neg ? 'Didn’t' : 'Did', mid, v.base];
    else words = [neg ? (p3 ? 'Hasn’t' : 'Haven’t') : (p3 ? 'Has' : 'Have'), mid, v.pp];
    return words.join(' ') + ' ' + rest + (q ? '?' : '.');
  }
  const apply = (modId, st) => { const n = clone(st); MODS[modId].apply(n); return n; };
  const startSentence = i => render(makeState(i));

  /* ---------- reading what a pupil wrote ---------- */
  const norm = s => String(s == null ? '' : s).toLowerCase()
    .replace(/[’`]/g, '\'')
    .replace(/\b(did|does|do|have|has) not\b/g, (m, a) => a + 'n\'t')
    .replace(/[.,?!;:]/g, ' ').replace(/\s+/g, ' ').trim();
  const same = (a, b) => norm(a) === norm(b);

  /* ---------- a seeded random, the routes ---------- */
  const rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  const shuffle = (arr, r) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const perms = a => (a.length <= 1 ? [a.slice()] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p])));
  // the SAME cards for everybody, in a DIFFERENT order for every team
  function routes(mods, teams, seed) {
    const r = rng(seed + 7);
    const all = shuffle(perms(mods), r);
    return Array.from({ length: teams }, (_, i) => all[i % all.length]);
  }
  // the sentences the pupils start from (one for each place in a team; the same for every team)
  const pickStarts = (seed, n = 8) => shuffle(STARTS.map((_, i) => i), rng(seed + 1)).slice(0, n);

  /* ---------- teams: [{ n: 'Team 1', m: [player ids in order], o: [card ids in order] }] ---------- */
  function makeTeams(playerIds, teamCount, rc) {
    const r = rng(Date.now() % 2147483647);
    const ids = shuffle(playerIds, r);
    const k = Math.max(1, Math.min(teamCount, Math.floor(ids.length / 2) || 1));
    const route = routes(rc.mods, k, rc.seed);
    const teams = Array.from({ length: k }, (_, i) => ({ n: 'Team ' + (i + 1), m: [], o: route[i] }));
    ids.forEach((id, i) => teams[i % k].m.push(id));
    return teams;
  }

  /* ---------- a chain: chain c is written in round r by the player in place (c + r) % n ---------- */
  const mod = (a, n) => ((a % n) + n) % n;
  function chainText(rc, team, players, c, r) {
    const n = team.m.length;
    for (let k = r; k >= 0; k--) {
      const w = players[team.m[mod(c + k, n)]];
      const t = w && w.w && w.w[k];
      if (t != null && String(t).trim() !== '') return String(t).trim();
    }
    return startSentence(rc.starts[c]);
  }
  // what the pupil in place `slot` sees at round r: the sentence to change (ready: the sentence of the teammate has arrived)
  function inputFor(rc, team, players, slot, r) {
    const n = team.m.length, c = mod(slot - r, n);
    if (r === 0) return { text: startSentence(rc.starts[c]), ready: true, chain: c };
    const prev = players[team.m[mod(slot - 1, n)]];
    const arrived = !!(prev && prev.w && prev.w[r - 1] != null);
    return { text: chainText(rc, team, players, c, r - 1), ready: arrived, chain: c };
  }

  /* ---------- the result of a team and of the game ---------- */
  function evaluate(rc, teams, players) {
    return teams.map(team => {
      const n = team.m.length, chains = [];
      for (let c = 0; c < n; c++) {
        let st = makeState(rc.starts[c]);
        const steps = [];
        let firstBad = -1;
        team.o.forEach((m, r) => {
          st = apply(m, st);
          const expected = render(st), by = team.m[mod(c + r, n)];
          const written = (players[by] && players[by].w && players[by].w[r]) || '';
          const ok = same(written, expected);
          if (!ok && firstBad < 0) firstBad = r;
          steps.push({ mod: m, expected, written, ok, by });
        });
        chains.push({ c, start: startSentence(rc.starts[c]), steps, ok: steps[steps.length - 1].ok, firstBad });
      }
      const finals = chains.filter(x => x.ok).length;
      const stepsOk = chains.reduce((a, x) => a + x.steps.filter(y => y.ok).length, 0);
      return { n: team.n, size: n, chains, finals, stepsOk, stepsAll: n * team.o.length };
    });
  }
  const rank = list => list.map((t, i) => ({ ...t, i })).sort((a, b) => (b.finals / b.size - a.finals / a.size) || (b.stepsOk / b.stepsAll - a.stepsOk / a.stepsAll) || (a.i - b.i));

  return { STARTS, MODS, MOD_IDS, PRESETS, FORMS, makeState, apply, render, startSentence, norm, same, rng, shuffle, perms, routes, pickStarts, makeTeams, chainText, inputFor, evaluate, rank, mod };
});
