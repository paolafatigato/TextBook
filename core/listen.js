// "Listen" button on the long texts of core/voices.js. It plays the recording audio/voices/<id>.* when it is there,
// otherwise the browser voice reads the text. Not printed. invalsi.js uses window.VoiceClip for its own player.
(() => {
  const EXT = ['mp3', 'm4a', 'wav', 'mp4'];
  const found = {};
  let now = null; // { audio, done }
  const probe = src => new Promise(res => {
    const a = new Audio();
    a.preload = 'metadata';
    a.onloadedmetadata = () => res(a);
    a.onerror = () => res(null);
    a.src = src;
  });
  const clip = {
    async find(id) {
      if (found[id]) return found[id];
      for (const e of EXT) { const a = await probe(`audio/voices/${id}.${e}`); if (a) return (found[id] = a); }
      return null;
    },
    play(audio) {
      clip.stop();
      return new Promise(done => {
        now = { audio, done };
        audio.currentTime = 0;
        audio.onended = () => clip.stop();
        audio.play().catch(() => clip.stop());
      });
    },
    stop() { if (!now) return; const n = now; now = null; n.audio.pause(); n.done(); },
  };
  window.VoiceClip = clip;

  const synth = window.speechSynthesis;
  const MALE = /(?<!fe)male|david|mark|guy|james|george|daniel|alex|fred|ryan|christopher|eric|davis|tony|brian|andrew|roger|steffan/i;
  const browserVoice = male => {
    const en = synth.getVoices().filter(v => v.lang.replace('_', '-').startsWith('en'));
    const pool = [...en.filter(v => v.lang.replace('_', '-') === 'en-US'), ...en];
    return pool.find(v => MALE.test(v.name) === male) || pool[0] || null;
  };

  let run = 0, active = null, keep = null; // keep: Chrome forgets utterances that nothing holds
  const stop = () => {
    run++;
    clip.stop();
    synth?.cancel();
    if (active) { active.textContent = '🔊'; active.classList.remove('on'); active = null; }
  };
  const say = (text, male) => new Promise(done => {
    const u = keep = new SpeechSynthesisUtterance(text);
    const v = browserVoice(male);
    if (v) u.voice = v;
    u.lang = v?.lang || 'en-US';
    u.rate = .9;
    u.pitch = male ? (v && MALE.test(v.name) ? .95 : .7) : 1.1;
    u.onend = u.onerror = done;
    synth.speak(u);
  });
  const listen = async (item, btn) => {
    const same = active === btn;
    stop();
    if (same) return; // a second click stops it
    const id = run;
    active = btn;
    btn.textContent = '⏹';
    btn.classList.add('on');
    const a = await clip.find(item.id);
    if (id !== run) return;
    if (a) await clip.play(a);
    else if (synth) {
      for (const [who, text] of item.turns) {
        // one sentence at a time: long utterances stop halfway in some browsers
        for (const part of text.match(/[^.!?;\n]+[.!?;”]*/g)) {
          if (id !== run) return;
          await say(part.trim(), item.cast[who].male);
        }
      }
    }
    if (id === run) stop();
  };

  const css = document.createElement('style');
  css.textContent = `.listen-btn{position:absolute;z-index:6;left:calc(var(--x)*1%);top:calc(var(--y)*1cqw);width:3.6cqw;height:3.6cqw;flex:none;display:grid;place-items:center;padding:0;font-size:1.7cqw;line-height:1;border:1px solid rgba(0,0,0,.14);border-radius:50%;background:#fff;color:#333;box-shadow:0 1px 4px rgba(0,0,0,.12);cursor:pointer}
.listen-btn.in{position:static;margin-left:auto}
.listen-btn:hover{background:#f1f6fc}
.listen-btn.on{background:#ffe1e6;border-color:#f3a9b6}
@media print{.listen-btn{display:none!important}}`;
  document.head.append(css);

  (window.VOICES || []).filter(item => item.at || item.into).forEach(item => {
    const page = document.querySelector(`.spread[data-id="${item.spread || item.id}"] ${item.into || '.page-left'}`);
    if (!page) return;
    synth?.getVoices(); // some browsers load the list only after the first request
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = item.at ? 'listen-btn abs' : 'listen-btn in';
    if (item.at) btn.style.cssText = `--x:${item.at.x};--y:${item.at.y}`;
    btn.textContent = '🔊';
    btn.title = 'Listen';
    btn.setAttribute('aria-label', 'Listen');
    btn.addEventListener('click', e => { e.stopPropagation(); listen(item, btn); });
    page.append(btn);
  });
  document.addEventListener('spreadchange', stop);
  window.addEventListener('beforeprint', stop);
})();
