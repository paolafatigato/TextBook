/* Healthy relationships: "Green, yellow or red flag?", a class quiz for the interactive board.
   The teacher's screen (on the board) makes a room with a 4-letter code; every group joins from a
   phone or a computer and votes. It uses the same rooms as the Grammar Race: book.rooms and book.race
   (cloud.js). Only the teacher writes the room (field "rc"); every group writes only its own document.
   Without devices the cards can still be shown one by one. */
(() => {
  /* Three kinds of card, mixed. Flag cards: c = g (green), y (yellow: it depends) or r (red).
     Cloze cards: "to" is the flag to make, "o" the three fillings, the FIRST one is right (they are shuffled
     at every game). Most cards have a trap: sweet words that control, or hard words that are healthy. */
  const SAY = [
    { c: 'g', t: '“I’d rather you didn’t go, but it’s your choice.”', why: 'They say what they feel, and you really can decide. Check: do they punish you later?' },
    { c: 'g', t: '“We don’t have to text all day to be OK.”', why: 'It can sound cold, but trust does not need messages every minute.' },
    { c: 'y', t: '“Promise you’ll never leave me.”', why: 'Romantic, or heavy? Nobody can promise that. Can you say what you really think?' },
    { c: 'y', t: '“I’m not jealous. I just don’t trust him.”', why: 'Maybe there is a real reason. But does it end with “don’t see him”?' },
    { c: 'y', t: '“You’re so different when you’re with your friends.”', why: 'A simple observation, or “I don’t like your friends”? Ask what they mean.' },
    { c: 'r', t: '“I only get angry because I care so much.”', why: 'Trap! Love does not explain or excuse aggressive behavior.' },
    { c: 'r', t: '“If you trusted me, you’d show me your chats.”', why: 'Trap! It uses the word “trust” to take away your privacy.' },
    { c: 'r', t: '“I canceled my plans for you, so now you owe me.”', why: 'A present with a bill. You did not ask for it.' },
    { c: 'r', t: '“Nobody will ever understand you like I do.”', why: 'Trap! It sounds sweet, but it says: you don’t need other people.' },
  ];
  const STORY = [
    { c: 'g', t: 'Anna and Ben argue loudly about a film. Nobody insults anybody, and ten minutes later they are laughing.', why: 'Trap! Disagreeing is normal. Nobody was scared or put down.' },
    { c: 'g', t: 'Leo forgets his girlfriend’s birthday. She says she is sad, he listens, says sorry and they plan a day together.', why: 'Trap! Mistakes happen. What matters is what comes next.' },
    { c: 'g', t: 'Mia tells her boyfriend a serious secret. He is worried for her safety and says: “Let’s talk to an adult together.”', why: 'Trap! A secret that puts someone in danger should not stay secret.' },
    { c: 'y', t: 'Ali and Emma share their phone locations. They both wanted to do it.', why: 'It depends: can each of them turn it off without a fight?' },
    { c: 'y', t: 'Sara’s boyfriend waits for her outside school every single day. Her friends think it is very romantic.', why: 'Does she like it? Can she walk home with her friends? If not, it is control.' },
    { c: 'y', t: 'When Gaia is sad, her boyfriend says: “Do what you want.” He is never jealous.', why: 'Trap! No jealousy is not enough. Does he care how she feels?' },
    { c: 'y', t: 'Luca sees a message on his girlfriend’s screen. He says: “Sorry, I saw it. Who is Marco?”', why: 'He is honest and he asks. What he does after her answer decides the color.' },
    { c: 'r', t: 'Giulia says she doesn’t want to kiss yet. Tom says “OK”, then he is cold and silent all evening.', why: 'Trap! The word was OK, the behavior was a punishment for her “no”.' },
    { c: 'r', t: 'Marta asks her boyfriend not to post photos of her. He says “But you look beautiful!” and posts one more.', why: 'Trap! A compliment does not cancel a “no”.' },
    { c: 'r', t: 'Paolo says: “Go on the school trip, have fun.” Then he writes all day: “Are you having fun without me?”', why: 'Trap! He says yes, but he makes her feel guilty.' },
    { c: 'r', t: 'Every time Dan and Eva fight, he brings her flowers. He never talks about what happened.', why: 'Trap! Flowers are not an apology, and it happens again and again.' },
  ];
  const CLOZE = [
    { to: 'g', t: '“I love you, and you ____ give me your password.”', o: ['don’t have to', 'mustn’t', 'have to'], why: '“Don’t have to” = you are free. “Mustn’t” = it is forbidden, another rule!' },
    { to: 'g', t: '“You ____ tell me about your day.”', o: ['can', 'must', 'have to'], why: '“Can” leaves you free. “Must” and “have to” make a rule.' },
    { to: 'g', t: '“I’m sorry ____.”', o: ['for what I said', 'you feel that way', 'but you started it'], why: 'Trap! “Sorry you feel that way” is not an apology: it blames your feelings.' },
    { to: 'g', t: '“I was really angry yesterday. ____”', o: ['I shouldn’t have shouted.', 'You shouldn’t make me angry.', 'But you know how I am.'], why: 'Only one takes responsibility.' },
    { to: 'g', t: '“I feel a bit jealous. ____”', o: ['Can we talk about it?', 'So don’t see him again.', 'Show me you love me.'], why: 'A feeling is OK. An order or a test is not.' },
    { to: 'r', t: '“Of course you can go out. ____”', o: ['I’ll just sit here alone, as usual.', 'Send me a photo of the concert, if you like.', 'I might see my cousins.'], why: 'Trap! It starts with “of course”, then it makes you feel guilty.' },
    { to: 'r', t: '“You look great tonight. ____”', o: ['Who are you doing it for?', 'Is that a new jacket?', 'Can I take a photo, if you like?'], why: 'A compliment that becomes an interrogation.' },
    { to: 'r', t: '“I love your friends, ____”', o: ['but you never need them when you have me.', 'but I sometimes feel shy when they’re all together.', 'but Sunday is my day with my family.'], why: 'Sweet start, then it pushes your friends away.' },
    { to: 'r', t: '“You can say no, ____”', o: ['but don’t be surprised if I find someone else.', 'and I’ll understand.', 'but I might feel a bit sad and need a minute or two.'], why: 'Trap! Feeling sad is OK. A threat is not.' },
    { to: 'g', t: '“I don’t like your new haircut very much, ____”', o: ['but it’s your hair.', 'so change it for me.', 'and nobody else will.'], why: 'An honest opinion is OK when you stay free to choose.' },
    { to: 'r', t: '“I worry about you, ____”', o: ['so send me a photo every hour.', 'so call me if you need help.', 'so I asked if you got home OK.'], why: 'Trap! Worry is used as a reason to control.' },
  ];
  /* "Translations": what the sentence really says. The first meaning is the right one. */
  const TRANSLATE = [
    { t: '“Nobody will ever love you like I do.”', o: ['Stay, or you’ll end up alone.', 'I’m so in love.', 'You’re the most important person to me.'], why: 'Trap! It sounds like love, but it says: you have no other choice.' },
    { t: '“I was only joking. You’re so sensitive!”', o: ['The problem is you, not what I said.', 'I didn’t mean it.', 'I wanted to make you laugh, that’s all.'], why: 'No “sorry”, and the fault moves to you.' },
    { t: '“You made me do it.”', o: ['It’s not my fault, it’s yours.', 'I was so upset that I lost control.', 'We both made mistakes in that fight.'], why: 'Nobody can “make” another person shout, hit or break things.' },
    { t: '“I’m only jealous because I love you.”', o: ['So you have to accept it when I control you.', 'I’m scared of losing someone so special.', 'I know it’s a problem and I’m working on it.'], why: 'Trap! “Because I love you” turns a problem into a present.' },
    { t: '“Do what you want.” (in a cold voice)', o: ['Do it, and you’ll pay for it later.', 'It’s up to you, so have fun.', 'I’m tired, let’s not talk.'], why: 'The words say yes, the voice says no.' },
    { t: '“You’re not like your friends. You’re special.”', o: ['Choose me, not them.', 'I see something unique in your personality.', 'I like you more than I like your friends.'], why: 'Trap! A compliment to you is an attack on them.' },
    { t: '“If you loved me, you’d stay.”', o: ['Go, and I’ll make you feel guilty.', 'I’ll miss you a lot.', 'I’m a bit sad because I wanted to see you.'], why: 'Guilt is the punishment for doing what you want.' },
    { t: '“I need some time for myself tonight.”', o: ['I need a quiet evening. We’re still OK.', 'I’m getting tired of you.', 'I’m angry and I want you to notice.'], why: 'Trap! It can hurt, but it is a healthy boundary.' },
    { t: '“That hurt me. Can we talk?”', o: ['Let’s solve this together.', 'I want you to feel bad about what you did.', 'I need you to admit that I was right.'], why: 'They talk about their feeling, without attacking you.' },
    { t: '“I’ll change, I promise. Just don’t tell anyone.”', o: ['Help me keep my behavior a secret.', 'I’m so ashamed.', 'I’m sorry, and this time it’s different.'], why: 'Trap! It sounds sincere, but real change does not need a secret.' },
    { t: '“Why do you need friends? You have me.”', o: ['I want to be your only person.', 'You can count on me.', 'I feel left out when you’re with them.'], why: 'One person can’t be your whole world.' },
  ];
  const FLAG = { g: 'green', y: 'yellow', r: 'red' };
  const LABEL = { g: 'Green flag', y: 'Yellow flag', r: 'Red flag' };
  const HINT = { g: 'healthy', y: 'it depends', r: 'danger' };
  const KIND = { say: 'Which flag?', story: 'Real situation: which flag?', cloze: 'Complete it', tr: 'Translation: what does it really mean?' };
  const SECONDS = { say: 30, story: 45, cloze: 45, tr: 45 };

  const esc = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  const flag = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 2v20" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M6.5 4c4-2 7 2 12 0v9c-5 2-8-2-12 0z" fill="currentColor"/></svg>';
  const store = {
    get: k => { try { return JSON.parse(localStorage.getItem('fg-' + k)); } catch { return null; } },
    set: (k, v) => { try { localStorage.setItem('fg-' + k, JSON.stringify(v)); } catch { /* private window */ } },
  };
  const rand = () => Array.from({ length: 12 }, () => Math.random().toString(36)[2]).join('');
  const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
  /* the four kinds take turns: sentence, situation, cloze, translation… The three choices are shuffled here. */
  const deal = n => {
    const piles = { say: shuffle(SAY), story: shuffle(STORY), cloze: shuffle(CLOZE), tr: shuffle(TRANSLATE) };
    return Array.from({ length: n }, (_, i) => {
      const k = ['say', 'story', 'cloze', 'tr'][i % 4], x = piles[k].pop();
      if (!x.o) return { ...x, k };
      const o = shuffle(x.o);
      return { ...x, k, o, c: String(o.indexOf(x.o[0])) };
    });
  };

  function errorText(e) {
    const c = (e && (e.code || e.message)) || '';
    if (/operation-not-allowed|admin-restricted/.test(c)) return 'Sign in with your Google account to play.';
    if (/permission-denied/.test(c)) return 'The online game is not set up yet. Ask your teacher!';
    if (c === 'notfound') return 'There is no game with this code. Check the letters!';
    if (c === 'expired') return 'This game is too old. Ask your teacher for a new code.';
    return 'Could not connect. Check the internet and try again.';
  }

  /* ---------- the pop-up ---------- */
  const overlay = document.createElement('div');
  overlay.className = 'fg-overlay';
  overlay.hidden = true;
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Green, yellow or red flag?');
  overlay.innerHTML = `<div class="fg-box" tabindex="-1">
      <div class="fg-top">
        <button type="button" class="fg-title" data-fg="home">${flag} Green, yellow or red flag?</button>
        <button type="button" class="fg-ico" data-fg="full" aria-label="Full screen">⛶</button>
        <button type="button" class="fg-ico" data-fg="close" aria-label="Close">✕</button>
      </div>
      <div class="fg-area"></div>
    </div>`;
  document.body.append(overlay);
  const box = overlay.querySelector('.fg-box'), area = overlay.querySelector('.fg-area');

  /* ---------- state ---------- */
  let role = null;              // 'host' | 'show' (no devices) | 'group' | null
  let code = '', unsub = null, unsubPlayers = null, pollT = null, tickT = null;
  let deck = [], H = null, players = [];            // the teacher
  let me = null, R = null, seen = -1, seenAt = 0;   // a group

  const screen = html => { area.innerHTML = html; box.scrollTop = 0; };
  const stop = () => {
    unsub?.(); unsubPlayers?.(); clearInterval(pollT); clearInterval(tickT);
    unsub = unsubPlayers = pollT = tickT = null;
    role = null; code = ''; H = null; players = []; me = null; R = null; seen = -1;
  };

  function home(msg = '') {
    stop();
    const saved = store.get('me');
    screen(`
      <div class="fg-home">
        <section>
          <h3>Groups: join</h3>
          <label>Game code <input class="fg-code" data-in="code" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD" value="${esc(saved?.code || '')}"></label>
          <label>Group name <input data-in="name" maxlength="16" autocomplete="off" placeholder="The Foxes" value="${esc(saved?.n || '')}"></label>
          <button type="button" class="fg-btn" data-fg="join">Join ▶</button>
          <p class="fg-msg">${esc(msg)}</p>
        </section>
        <section class="teacher">
          <h3>Teacher: on the board</h3>
          <p>How many cards?</p>
          <div class="fg-n" role="radiogroup">${[8, 12, 16].map(n => `<button type="button" data-n="${n}"${n === 12 ? ' class="on"' : ''}>${n}</button>`).join('')}</div>
          <button type="button" class="fg-btn" data-fg="make">Make the game with a code ▶</button>
          <button type="button" class="fg-btn ghost" data-fg="show">Play without devices</button>
        </section>
      </div>`);
  }
  const howMany = () => +area.querySelector('.fg-n .on')?.dataset.n || 12;

  /* ================= the teacher ================= */
  async function make(btn) {
    const n = howMany();
    btn.disabled = true;
    try {
      code = await window.book.rooms.create('fg-' + rand());
      role = 'host';
      deck = deal(n);
      H = { game: 'flags', rid: rand(), phase: 'lobby', i: 0, n: deck.length, scores: {}, bonus: {} };
      await send();
      unsubPlayers = window.book.race.watchPlayers(code, list => {
        players = list.filter(p => p.rid === H.rid);
        if (H.phase === 'lobby') paintLobby();
        else if (H.phase === 'q') {
          paintCount();
          if (players.length && players.every(p => p.ans?.[H.i])) reveal();
        }
      });
      paintLobby();
    } catch (e) { home(errorText(e)); }
  }
  const send = () => window.book.rooms.update(code, { rc: H }).catch(() => { area.querySelector('.fg-msg')?.replaceChildren('No connection: the groups may not see this.'); });

  function paintLobby() {
    screen(`
      <div class="fg-lobby">
        <p class="fg-lead">Groups: open the book at</p>
        <p class="fg-url">${esc(location.host + location.pathname)}?flags=${code}</p>
        <p class="fg-big">${code}</p>
        <ul class="fg-groups">${players.map(p => `<li>${esc(p.n)}</li>`).join('') || '<li class="empty">waiting for the groups…</li>'}</ul>
        <button type="button" class="fg-btn" data-fg="next"${players.length ? '' : ' disabled'}>Start (${players.length} group${players.length === 1 ? '' : 's'}) ▶</button>
        <p class="fg-msg"></p>
      </div>`);
  }

  const card = () => deck[H.i];
  const pads = (rc, tag, extra = () => '') => rc.o
    ? `<div class="fg-opts">${rc.o.map((t, c) => `<${tag} class="fg-opt" data-c="${c}"><i>${'ABC'[c]}</i><span>${esc(t)}</span>${extra(String(c))}</${tag}>`).join('')}</div>`
    : `<div class="fg-pads">${Object.keys(FLAG).map(c => `<${tag} class="fg-pad ${FLAG[c]}" data-c="${c}">${flag}<b>${LABEL[c]}</b><small>${HINT[c]}</small>${extra(c)}</${tag}>`).join('')}</div>`;
  const heading = rc => rc.k === 'cloze'
    ? `<p class="fg-kind">Make it a <em class="${FLAG[rc.to]}">${flag} ${LABEL[rc.to].toLowerCase()}</em></p>`
    : `<p class="fg-kind">${KIND[rc.k]}</p>`;
  const sentence = rc => `<p class="fg-text ${rc.k}">${esc(rc.t)}</p>`;
  const verdict = rc => rc.o ? `${'ABC'[rc.a]}. ` : `${LABEL[rc.a]}. `;

  function question(i) {
    H.i = i; H.phase = 'q';
    delete H.a; delete H.why;
    const { t, k, to = null, o = null } = card();
    Object.assign(H, { t, k, to, o });
    const secs = SECONDS[k];
    if (role === 'host') send();
    clearInterval(tickT);
    screen(`
      <div class="fg-q">
        <p class="fg-num">Card ${i + 1} of ${H.n}<span class="fg-clock">${role === 'host' ? secs : ''}</span></p>
        ${heading(H)}${sentence(H)}
        ${pads(H, 'div')}
        <p class="fg-count"></p>
        <button type="button" class="fg-btn" data-fg="reveal">Show the answer</button>
        <p class="fg-msg"></p>
      </div>`);
    if (role !== 'host') return;
    paintCount();
    const end = Date.now() + secs * 1000;
    tickT = setInterval(() => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      const el = area.querySelector('.fg-clock');
      if (el) el.textContent = left;
      if (!left) reveal();
    }, 250);
  }
  const paintCount = () => { const el = area.querySelector('.fg-count'); if (el) el.textContent = `${players.filter(p => p.ans?.[H.i]).length} / ${players.length} groups have answered`; };

  function reveal() {
    if (H.phase !== 'q') return;
    clearInterval(tickT);
    H.phase = 'reveal'; H.a = card().c; H.why = card().why;
    if (role === 'host') {
      players.forEach(p => {
        const x = p.ans?.[H.i];
        H.scores[p.id] = (H.scores[p.id] || 0) + (x && x.c === H.a ? 100 + Math.round(50 * Math.max(0, 1 - x.ms / (SECONDS[H.k] * 1000))) : 0);
      });
      send();
    }
    const who = c => `<span class="who">${players.filter(p => p.ans?.[H.i]?.c === c).map(p => `<button type="button" data-star="${esc(p.id)}" title="Good reason: +50"${H.bonus[`${H.i}-${p.id}`] ? ' class="on"' : ''}>${esc(p.n)} ☆</button>`).join('')}</span>`;
    screen(`
      <div class="fg-q shown">
        <p class="fg-num">Card ${H.i + 1} of ${H.n}</p>
        ${heading(H)}${sentence(H)}
        ${pads(H, 'div', role === 'host' ? who : undefined)}
        <p class="fg-why"><b>${verdict(H)}</b>${esc(H.why)}</p>
        <p class="fg-ask">Did you choose something else? Say why!${role === 'host' ? ' <small>A good reason: click the group, +50.</small>' : ''}</p>
        <button type="button" class="fg-btn" data-fg="next">${H.i + 1 < H.n ? 'Next card ▶' : 'The end ▶'}</button>
        <p class="fg-msg"></p>
      </div>`);
    area.querySelector(`[data-c="${H.a}"]`).classList.add('right');
  }

  function star(btn) {
    const key = `${H.i}-${btn.dataset.star}`, on = !H.bonus[key];
    H.bonus[key] = on;
    H.scores[btn.dataset.star] = (H.scores[btn.dataset.star] || 0) + (on ? 50 : -50);
    btn.classList.toggle('on', on);
    send();
  }

  const ranking = scores => players.map(p => ({ n: p.n, id: p.id, pts: scores[p.id] || 0 })).sort((a, b) => b.pts - a.pts);
  function finish() {
    H.phase = 'end';
    if (role === 'host') { H.names = Object.fromEntries(players.map(p => [p.id, p.n])); send(); }
    screen(`
      <div class="fg-end">
        <h2>${role === 'host' ? 'The winners' : 'Well done!'}</h2>
        ${role === 'host' ? `<ol>${ranking(H.scores).map(r => `<li><b>${esc(r.n)}</b><span>${r.pts}</span></li>`).join('')}</ol>` : ''}
        <p class="fg-ask">Which card was a trap for your group? Why?</p>
        <button type="button" class="fg-btn" data-fg="home">Play again</button>
      </div>`);
  }

  function next() {
    if (H.phase === 'lobby') question(0);
    else if (H.i + 1 < H.n) question(H.i + 1);
    else finish();
  }

  /* ================= a group ================= */
  async function join(codeIn, nameIn) {
    const c = codeIn.trim().toUpperCase(), n = nameIn.trim().slice(0, 16);
    const msg = area.querySelector('.fg-msg');
    if (c.length !== 4 || !n) { msg.textContent = 'Write the code (4 letters) and a group name.'; return; }
    msg.textContent = 'Joining…';
    try {
      const room = await window.book.race.open(c);
      if (room.rc.game !== 'flags') throw Object.assign(new Error('notfound'), { code: 'notfound' });
      const saved = store.get('me');
      me = saved && saved.code === c && saved.rid === room.rc.rid ? { ...saved, n } : { code: c, rid: room.rc.rid, id: rand(), n, ans: {} };
      code = c; role = 'group'; R = room.rc; seen = -1;
      await push();
      unsub = window.book.rooms.watch(c, d => d?.rc && update(d.rc), () => {});
      pollT = setInterval(() => window.book.rooms.read(c).then(d => update(d.rc)).catch(() => {}), 8000);
      paintGroup();
    } catch (e) { msg.textContent = errorText(e); }
  }
  const push = () => { store.set('me', me); return window.book.race.setPlayer(code, me.id, { id: me.id, rid: me.rid, n: me.n, ans: me.ans }); };

  function update(rc) {
    if (role !== 'group' || rc.rid !== me.rid) return;
    const changed = !R || rc.phase !== R.phase || rc.i !== R.i || rc.scores?.[me.id] !== R.scores?.[me.id];
    R = rc;
    if (changed) paintGroup();
  }

  function paintGroup() {
    const pts = R.scores?.[me.id] || 0;
    const head = `<p class="fg-num">${esc(me.n)}<span class="fg-clock">${pts} pts</span></p>`;
    if (R.phase === 'lobby') return screen(`<div class="fg-g">${head}<p class="fg-text">You’re in! Look at the board.</p></div>`);
    if (R.phase === 'end') {
      const place = 1 + Object.values(R.scores || {}).filter(v => v > pts).length;
      return screen(`<div class="fg-g">${head}<p class="fg-text">The end! You are number ${place}.</p></div>`);
    }
    if (seen !== R.i) { seen = R.i; seenAt = Date.now(); }
    const mine = me.ans[R.i]?.c;
    const note = R.phase === 'reveal'
      ? `<p class="fg-why"><b>${mine === R.a ? 'Yes!' : mine ? 'Not this time.' : 'Too late!'} ${verdict(R)}</b>${esc(R.why)}</p>`
      : `<p class="fg-why">${mine ? 'Sent! Get ready to say why.' : 'Talk in your group, then tap one answer.'}</p>`;
    screen(`<div class="fg-g">${head}${heading(R)}${sentence(R)}${pads(R, 'button')}${note}</div>`);
    area.querySelectorAll('[data-c]').forEach(b => {
      b.type = 'button';
      b.disabled = !!mine || R.phase !== 'q';
      b.classList.toggle('mine', b.dataset.c === mine);
      b.classList.toggle('right', R.phase === 'reveal' && b.dataset.c === R.a);
    });
  }

  function vote(c) {
    if (role !== 'group' || R.phase !== 'q' || me.ans[R.i]) return;
    me.ans[R.i] = { c, ms: Date.now() - seenAt };
    push().catch(() => { delete me.ans[R.i]; paintGroup(); });
    paintGroup();
  }

  /* ================= opening, closing, clicks ================= */
  function open() {
    overlay.hidden = false;
    document.documentElement.classList.add('fg-open');
    if (!role) home();
    box.focus();
  }
  const close = () => {
    overlay.hidden = true;
    document.documentElement.classList.remove('fg-open');
    if (document.fullscreenElement) document.exitFullscreen();
  };

  overlay.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.n) { b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); return; }
    if (b.dataset.star) return star(b);
    if (b.dataset.c !== undefined) return vote(b.dataset.c);
    switch (b.dataset.fg) {
      case 'close': close(); break;
      case 'full': document.fullscreenElement ? document.exitFullscreen() : overlay.requestFullscreen?.(); break;
      case 'home': if (!role || (H && H.phase === 'end') || confirm('Leave this game?')) home(); break;
      case 'join': join(area.querySelector('[data-in="code"]').value, area.querySelector('[data-in="name"]').value); break;
      case 'make': make(b); break;
      case 'show': { const n = howMany(); role = 'show'; deck = deal(n); H = { phase: 'lobby', i: 0, n: deck.length, scores: {}, bonus: {} }; question(0); break; }
      case 'reveal': reveal(); break;
      case 'next': next(); break;
    }
  });
  overlay.addEventListener('input', e => { if (e.target.dataset.in === 'code') e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, ''); });
  /* the arrows must not turn the pages behind the pop-up */
  addEventListener('keydown', e => {
    if (overlay.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'Enter' && e.target.dataset?.in) area.querySelector('[data-fg="join"]').click();
    e.stopPropagation();
  }, true);

  document.addEventListener('click', e => { if (e.target.closest('[data-flags-open]')) { e.preventDefault(); open(); } });

  /* the link on the board: …?flags=ABCD opens the join screen with the code already written */
  const wanted = new URLSearchParams(location.search).get('flags');
  if (wanted !== null) {
    open();
    const input = area.querySelector('[data-in="code"]');
    if (input) input.value = wanted.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
  }
})();
