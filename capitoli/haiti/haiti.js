// CLIL: The Haitian Revolution (ht-*): the small tools of the chapter.
// 1. "Your rule" (.ht-rule): the pupil writes first, then taps "Compare with the book".
// 2. Jigsaw tabs (.ht-tabs): one card at a time ([ht-voices]); on paper all the cards print.
// 3. The "choose four things" counter of the group sheet ([ht-road]).
// 4. "The Night Road" pop-up ([ht-road], button [data-ht-road]): a decision game for a small group. The text and the numbers are in
//    haiti-road-data.js. No dice and no points: every choice has a price, and the group sees it. Nothing is saved or sent anywhere.
(() => {
  const $ = id => document.getElementById(id);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- 1 · your rule ---------- */
  $$('.ht-rule').forEach(box => box.querySelector('.go')?.addEventListener('click', () => box.classList.toggle('open')));

  /* ---------- 2 · jigsaw tabs ---------- */
  $$('.ht-tabs').forEach(tabs => {
    const panes = $(tabs.dataset.for);
    tabs.addEventListener('click', e => {
      const b = e.target.closest('button[data-pane]'); if (!b) return;
      const on = b.classList.contains('on');
      $$('button', tabs).forEach(x => x.classList.remove('on'));
      $$('.pane', panes).forEach(p => p.classList.remove('on'));
      if (!on) { b.classList.add('on'); panes.querySelector(`.pane[data-pane="${b.dataset.pane}"]`)?.classList.add('on'); }
    });
  });

  /* ---------- 3 · four things only ---------- */
  const countEl = $('ht-road-count');
  if (countEl) {
    const items = $$('.ht-items li');
    const paint = () => { const n = items.filter(li => li.classList.contains('on')).length; countEl.textContent = `Chosen: ${n} of 4`; countEl.classList.toggle('over', n > 4); };
    items.forEach(li => li.addEventListener('click', () => setTimeout(paint)));
    paint();
  }

  /* ---------- 4 · the Night Road ---------- */
  const R = window.HT_ROAD;
  if (!R) return;
  document.body.insertAdjacentHTML('beforeend', `
    <div class="gq-overlay ht-modal" id="htModal" role="dialog" aria-modal="true" aria-labelledby="htTitle" hidden>
      <div class="gq-box">
        <div class="gq-top"><span class="gq-title" id="htTitle">The Night Road</span><span class="gq-score" id="htStep"></span><button type="button" class="gq-close" id="htClose" aria-label="Close">✕</button></div>
        <div class="gq-area" id="htArea"></div>
      </div>
    </div>`);
  const modal = $('htModal'), area = $('htArea'), stepEl = $('htStep');
  let S = null, timer = null;

  const fresh = () => ({ items: [], i: 0, m: null, log: [], phase: 'pick', last: null });
  const kitHTML = () => `<div class="kit">${S.items.map(id => { const it = R.ITEMS.find(x => x.id === id); return `<span>${it.ico} ${esc(it.name)}</span>`; }).join('')}</div>`;
  const metersHTML = () => `<aside class="meters"><h4>Your three numbers</h4>${R.METERS.map(mt => {
    const v = S.m[mt.id];
    return `<div class="m ${v <= 2 ? 'low' : ''}"><span>${mt.ico} ${mt.name}</span><span class="pips" style="--c:${mt.color}">${Array.from({ length: R.MAX }, (_, k) => `<i class="${k < v ? 'on' : ''}"></i>`).join('')}</span></div>`;
  }).join('')}${kitHTML()}</aside>`;
  const stepsHTML = () => `<div class="step">${R.SCENES.map((_, k) => `<i class="${k < S.i ? 'on' : k === S.i ? 'now' : ''}"></i>`).join('')}</div>`;
  const deltaHTML = d => { const keys = Object.keys(d); if (!keys.length) return '<div class="delta"><span>nothing changes</span></div>'; return `<div class="delta">${keys.map(k => { const mt = R.METERS.find(x => x.id === k); return `<span class="${d[k] > 0 ? 'up' : 'dn'}">${mt.ico} ${mt.name} ${d[k] > 0 ? '+' : ''}${d[k]}</span>`; }).join('')}</div>`; };
  const setStep = t => { stepEl.textContent = t || ''; };

  function pick() {
    S.phase = 'pick'; setStep('');
    area.innerHTML = `<div class="hg"><div>
      <p class="kick">22 August 1791 · a decision game for a group</p>
      <h3>The Night Road <em>to the hills</em></h3>
      <p>The plantations of the north are burning. You are a group of five people. You must reach the rebel camp before the morning. Choose <b>four things</b> to take: you cannot carry more.</p>
      <div class="pick">${R.ITEMS.map(it => `<button type="button" data-it="${it.id}"><span class="e">${it.ico}</span><span><b>${esc(it.name)}</b>${esc(it.desc)}</span></button>`).join('')}</div>
      <button type="button" class="go" id="htGo" disabled>Start the night · <span id="htN">0</span> of 4</button></div>
      <aside class="meters"><h4>How it works</h4><p style="font:400 15px/1.5 Nunito,sans-serif;color:#fff;margin:0 0 10px">Six places on the road. In each one you read, talk for one minute, and <b>choose together</b>.</p><p style="font:400 15px/1.5 Nunito,sans-serif;color:#fff;margin:0">Three things can run out: 🥖 Supplies, 🤫 Silence, 🤝 Trust. If one of them reaches zero, the night is over. There are no points: every choice has a price.</p></aside></div>`;
    const go = $('htGo'), n = $('htN');
    area.querySelector('.pick').addEventListener('click', e => {
      const b = e.target.closest('button[data-it]'); if (!b) return;
      const id = b.dataset.it, k = S.items.indexOf(id);
      if (k >= 0) S.items.splice(k, 1); else if (S.items.length < 4) S.items.push(id);
      $$('button[data-it]', area).forEach(x => x.classList.toggle('on', S.items.includes(x.dataset.it)));
      n.textContent = S.items.length; go.disabled = S.items.length !== 4;
    });
    go.addEventListener('click', () => { S.m = R.start(S.items); S.i = 0; scene(); });
  }

  function scene() {
    S.phase = 'scene'; clearInterval(timer);
    const sc = R.SCENES[S.i]; setStep(`Place ${S.i + 1} of ${R.SCENES.length}`);
    area.innerHTML = `<div class="hg"><div>${stepsHTML()}<div class="scene"><p class="kick">${sc.ico} Place ${S.i + 1}</p><h3>${esc(sc.title)}</h3><p>${esc(sc.text)}</p><p class="q">${esc(sc.q)}</p>
      <p style="font:700 13px Nunito,sans-serif;color:#3d5148;margin:0 0 10px">⏱ Talk for one minute: <b id="htT">1:00</b>. Then choose together.</p>
      <div class="choices">${sc.choices.map((c, k) => `<button type="button" data-c="${k}"><b>${'ABC'[k]}</b>${esc(c.t)}</button>`).join('')}</div></div></div>${metersHTML()}</div>`;
    let t = 60; const el = $('htT');
    timer = setInterval(() => { t = Math.max(0, t - 1); if (el) el.textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; if (!t) clearInterval(timer); }, 1000);
    area.querySelector('.choices').addEventListener('click', e => { const b = e.target.closest('button[data-c]'); if (b) choose(+b.dataset.c); });
  }

  function choose(k) {
    clearInterval(timer);
    const sc = R.SCENES[S.i], ch = sc.choices[k], out = R.resolve(ch, S.items);
    const before = { ...S.m };
    S.m = R.apply(S.m, out.d);
    const it = out.item && R.ITEMS.find(x => x.id === out.item);
    S.log.push({ sc: sc.title, ico: sc.ico, c: ch.t, r: out.r, d: out.d, item: it });
    const dead = Object.values(S.m).some(v => v <= 0);
    S.phase = 'result';
    area.innerHTML = `<div class="hg"><div>${stepsHTML()}<div class="scene"><p class="kick">${sc.ico} ${esc(sc.title)} · you chose ${'ABC'[k]}</p><p class="q" style="margin-top:0">${esc(ch.t)}</p>
      <div class="result ${Object.values(out.d).some(v => v < 0) && !Object.values(out.d).some(v => v > 0) ? 'bad' : ''}">${it ? `<b>${it.ico} ${esc(it.name)} helps.</b> ` : ''}${esc(out.r)}${deltaHTML(out.d)}</div>
      <div class="note"><b>History:</b> ${esc(sc.note)}</div>
      <p style="margin:14px 0 0"><button type="button" class="go" id="htNext">${dead || S.i === R.SCENES.length - 1 ? 'Go on' : 'Next place →'}</button></p></div></div>${metersHTML()}</div>`;
    $('htNext').addEventListener('click', () => { if (dead) end(); else if (S.i === R.SCENES.length - 1) dawn(); else { S.i++; scene(); } });
  }

  function dawn() {
    S.phase = 'dawn'; setStep('Dawn');
    area.innerHTML = `<div class="hg"><div><div class="scene"><p class="kick">🌅 Dawn</p><h3>Smoke from a camp</h3><p>You see smoke between the trees and hear a drum. A guard steps out and calls: <i>“Who goes there?”</i></p><p class="q">Before you answer, tell the guard in English: what does <b>freedom</b> mean to your group?</p>
      <textarea id="htFree" placeholder="For us, freedom is … because …"></textarea><p style="margin:12px 0 0"><button type="button" class="go" id="htEnd">Answer the guard</button></p></div></div>${metersHTML()}</div>`;
    $('htEnd').addEventListener('click', end);
  }

  function end() {
    S.phase = 'end'; setStep('The end');
    const e = R.ending(S.m);
    const worst = ['su', 'si', 'tr'].sort((a, b) => S.m[a] - S.m[b])[0];
    const wm = R.METERS.find(x => x.id === worst);
    area.innerHTML = `<div class="hg"><div class="end"><div class="scene"><p class="kick">${e.bad ? 'The road ends here' : 'The end of the night'}</p><h3>${esc(e.title)}</h3><div class="result ${e.bad ? 'bad' : ''}">${esc(e.t)}</div>
      ${e.key === 'cost' ? `<p>Your lowest number: <b>${wm.ico} ${wm.name} ${S.m[worst]}</b>.</p>` : ''}
      <div class="note"><b>History:</b> ${esc(R.FINAL_NOTE)}</div>
      <p style="margin:12px 0 4px;font:800 14px Nunito,sans-serif;color:#073226">Your choices</p><ul>${S.log.map(l => `<li>${l.ico} <b>${esc(l.sc)}</b>: ${esc(l.c)}</li>`).join('')}</ul>
      <p style="margin:12px 0 4px;font:800 14px Nunito,sans-serif;color:#073226">Talk about it</p><ul><li>Which choice was the hardest? Why?</li><li>Which choice would you change? What would happen, in your opinion?</li><li>Which item did you not take, and why?</li></ul>
      <p style="margin:14px 0 0"><button type="button" class="go" id="htAgain">Play again, with other things</button> <button type="button" class="go" id="htShut" style="background:#e2ebb2">Close</button></p></div></div>${metersHTML()}</div>`;
    $('htAgain').addEventListener('click', open); $('htShut').addEventListener('click', close);
  }

  function open() { S = fresh(); modal.hidden = false; document.documentElement.classList.add('gq-open'); pick(); $('htClose').focus(); }
  function close() { clearInterval(timer); modal.hidden = true; document.documentElement.classList.remove('gq-open'); }
  $('htClose').addEventListener('click', close);
  modal.addEventListener('click', e => { if (e.target === modal) close(); });
  document.addEventListener('keydown', e => { if (modal.hidden) return; if (e.key === 'Escape') close(); e.stopPropagation(); }, true);
  $$('[data-ht-road]').forEach(b => b.addEventListener('click', open));
  window.HT_ROAD_GAME = { open, close };
})();
