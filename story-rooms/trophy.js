/**
 * SOLITERARY - the 3D trophy that opens when a story is CONQUERED (all its exercises right).
 * Pure CSS 3D (no library): a gift box whose lid flips open, a golden cup made of stacked slices rises and turns, symbols of the story fly out.
 *   Trophy.show({ emoji, title, line, symbols: ['🏛️', ...], master: true|false })
 * game.js / script.js listens to 'soliterary:conquered' (see the bottom of this file): it also knows when a whole ROOM is complete (rooms.js) and then gives the big "master" trophy.
 * prefers-reduced-motion: the box is already open and the cup stands still.
 */
(() => {
  const css = `
  .tr-ov{position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;
    background:radial-gradient(circle at 50% 42%,rgba(255,226,120,.28),rgba(14,22,60,.93) 62%);opacity:0;transition:opacity .35s;cursor:pointer;font-family:'Fredoka','Nunito',system-ui,sans-serif;color:#fff;text-align:center;padding:16px;overflow:hidden}
  .tr-ov.in{opacity:1}
  .tr-stage{perspective:900px;width:300px;height:330px;position:relative;flex:none}
  .tr-scene{position:absolute;left:50%;top:62%;width:0;height:0;transform-style:preserve-3d;transform:rotateX(-22deg) rotateY(-28deg);animation:tr-sway 6s ease-in-out infinite alternate}
  @keyframes tr-sway{from{transform:rotateX(-22deg) rotateY(-36deg)}to{transform:rotateX(-18deg) rotateY(-14deg)}}
  .tr-scene *{transform-style:preserve-3d;box-sizing:border-box}
  .tr-f{position:absolute;backface-visibility:visible;border:2px solid #7a2a1a;background:linear-gradient(135deg,#e5493a,#b92d22)}
  .tr-front{width:180px;height:80px;left:-90px;top:-40px;transform:translateZ(60px)}
  .tr-back{width:180px;height:80px;left:-90px;top:-40px;transform:rotateY(180deg) translateZ(60px);background:linear-gradient(135deg,#c93a2e,#a02219)}
  .tr-right{width:120px;height:80px;left:-60px;top:-40px;transform:rotateY(90deg) translateZ(90px);background:linear-gradient(135deg,#d6402f,#a72419)}
  .tr-left{width:120px;height:80px;left:-60px;top:-40px;transform:rotateY(-90deg) translateZ(90px);background:linear-gradient(135deg,#d6402f,#a72419)}
  .tr-floor{width:180px;height:120px;left:-90px;top:-60px;transform:rotateX(90deg) translateZ(-40px);background:#2a0d08}
  .tr-ribbon{position:absolute;left:50%;top:0;width:22px;height:100%;margin-left:-11px;background:linear-gradient(90deg,#f5c542,#ffe68a,#f5c542)}
  .tr-hinge{position:absolute;left:0;top:0;transform:translate3d(0,-40px,-60px) rotateX(0);transition:transform 1.1s cubic-bezier(.3,1.5,.5,1)}
  .tr-open .tr-hinge{transform:translate3d(0,-40px,-60px) rotateX(112deg)}
  .tr-lid{position:absolute;width:186px;height:126px;left:-93px;top:0;transform-origin:50% 0;transform:rotateX(90deg);border:2px solid #7a2a1a;background:linear-gradient(135deg,#f0584a,#c8322a);border-radius:4px}
  .tr-lid::after{content:'';position:absolute;left:50%;top:0;width:22px;height:100%;margin-left:-11px;background:linear-gradient(90deg,#f5c542,#ffe68a,#f5c542)}
  .tr-cupwrap{position:absolute;left:0;top:0;transform:translate3d(0,0,0);transition:transform 1.5s cubic-bezier(.2,.9,.25,1.15) .55s,opacity .3s .5s;opacity:0}
  .tr-open .tr-cupwrap{transform:translate3d(0,-185px,0);opacity:1}
  .tr-spin{position:absolute;left:0;top:0;animation:tr-turn 5s linear infinite}
  @keyframes tr-turn{to{transform:rotateY(360deg)}}
  .tr-cup{position:absolute;left:-60px;top:-75px;width:120px;height:150px}
  .tr-cup .bowl{position:absolute;left:10px;top:0;width:100px;height:74px;border-radius:6px 6px 50px 50px;background:linear-gradient(100deg,#b8860b,#ffe27a 38%,#f3b61f 62%,#a8750a)}
  .tr-cup .stem{position:absolute;left:51px;top:70px;width:18px;height:46px;background:linear-gradient(90deg,#a8750a,#ffe27a,#a8750a)}
  .tr-cup .base{position:absolute;left:26px;top:114px;width:68px;height:18px;border-radius:5px;background:linear-gradient(100deg,#a8750a,#ffe27a 45%,#b8860b)}
  .tr-cup .base2{position:absolute;left:18px;top:130px;width:84px;height:14px;border-radius:4px;background:linear-gradient(100deg,#8a5d08,#e8b92e 45%,#8a5d08)}
  .tr-cup .h{position:absolute;top:8px;width:34px;height:42px;border:7px solid #e8b92e;border-radius:50%}
  .tr-cup .h.l{left:-14px;border-right-color:transparent}.tr-cup .h.r{right:-14px;border-left-color:transparent}
  .tr-cup .em{position:absolute;left:0;top:14px;width:100%;text-align:center;font-size:36px;line-height:1.1;filter:drop-shadow(0 1px 1px rgba(0,0,0,.35))}
  .tr-shadow{position:absolute;left:-95px;top:-60px;width:190px;height:130px;background:radial-gradient(ellipse,rgba(0,0,0,.5),transparent 68%);transform:rotateX(90deg) translateZ(-48px)}
  .tr-ov h2{margin:0;font-size:30px;font-weight:700;color:#ffe27a;text-shadow:0 2px 0 rgba(0,0,0,.35);opacity:0;transform:translateY(12px);transition:all .6s 1.6s}
  .tr-ov p{margin:0;font-size:17px;font-weight:600;max-width:340px;opacity:0;transform:translateY(12px);transition:all .6s 1.9s;font-family:'Nunito',system-ui,sans-serif}
  .tr-ov small{opacity:0;transition:opacity .6s 2.6s;font-size:13px;font-family:'Nunito',system-ui,sans-serif}
  .tr-open h2,.tr-open p{opacity:1;transform:none}.tr-open small{opacity:.75}
  .tr-bits{position:absolute;left:50%;top:44%;width:0;height:0;pointer-events:none}
  .tr-bits i{position:absolute;font-style:normal;font-size:24px;opacity:0;animation:tr-fly 2.4s ease-out forwards;animation-delay:calc(var(--d) + .7s)}
  @keyframes tr-fly{0%{opacity:0;transform:translate(0,40px) scale(.3) rotate(0)}12%{opacity:1}100%{opacity:0;transform:translate(var(--x),var(--y)) scale(1.1) rotate(var(--r))}}
  .tr-master .tr-cup{transform:scale(1.18)}
  @media (prefers-reduced-motion:reduce){.tr-scene,.tr-spin{animation:none}.tr-hinge,.tr-cupwrap,.tr-ov h2,.tr-ov p,.tr-ov small{transition:none}.tr-bits{display:none}}
  `;
  let styled = false;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function cupHTML(emoji, withEmoji) {
    return `<div class="tr-cup"><div class="h l"></div><div class="h r"></div><div class="bowl"></div><div class="stem"></div><div class="base"></div><div class="base2"></div>${withEmoji ? `<div class="em">${emoji}</div>` : ''}</div>`;
  }

  function show(o) {
    o = o || {};
    if (!styled) { const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st); styled = true; }
    const old = document.getElementById('trophy'); if (old) old.remove();
    const symbols = (o.symbols && o.symbols.length ? o.symbols : ['✨', '⭐', '🏵️']);
    const slices = [];
    for (let i = -4; i <= 4; i++) {
      const edge = Math.abs(i) === 4;
      slices.push(`<div style="position:absolute;left:0;top:0;transform:translateZ(${i * 3}px);${edge ? '' : 'filter:brightness(' + (0.72 + 0.04 * (4 - Math.abs(i))) + ')'}">${cupHTML(esc(o.emoji || '🏆'), edge)}</div>`);
    }
    // the back slice shows its emoji mirrored: rotate it so that it reads correctly when the cup has turned around
    slices[0] = slices[0].replace('class="em"', 'class="em" style="transform:scaleX(-1)"');
    const bits = Array.from({ length: 22 }, (_, i) => {
      const a = (i / 22) * Math.PI * 2 + Math.random() * 0.4, r = 110 + Math.random() * 150;
      return `<i style="--x:${Math.round(Math.cos(a) * r)}px;--y:${Math.round(Math.sin(a) * r * 0.8 - 70)}px;--r:${Math.round(Math.random() * 360 - 180)}deg;--d:${(Math.random() * 0.5).toFixed(2)}s">${symbols[i % symbols.length]}</i>`;
    }).join('');
    const ov = document.createElement('div');
    ov.id = 'trophy'; ov.className = 'tr-ov' + (o.master ? ' tr-master' : '');
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Trophy');
    ov.innerHTML = `<div class="tr-bits">${bits}</div>
      <div class="tr-stage"><div class="tr-scene">
        <div class="tr-shadow"></div>
        <div class="tr-f tr-floor"></div><div class="tr-f tr-back"></div><div class="tr-f tr-left"></div>
        <div class="tr-cupwrap"><div class="tr-spin">${slices.join('')}</div></div>
        <div class="tr-f tr-right"></div><div class="tr-f tr-front"><div class="tr-ribbon"></div></div>
        <div class="tr-hinge"><div class="tr-lid"></div></div>
      </div></div>
      <h2>${esc(o.master ? '🏆 ' + (o.head || 'Room conquered!') : (o.head || 'Story conquered!'))}</h2>
      <p>${esc(o.title || '')}${o.line ? '<br>' + esc(o.line) : ''}</p>
      <small>Tap to close</small>`;
    document.body.appendChild(ov);
    const close = () => { ov.classList.remove('in'); setTimeout(() => ov.remove(), 350); document.removeEventListener('keydown', key); if (o.onClose) o.onClose(); };
    const key = e => { if (e.key === 'Escape' || e.key === 'Enter') close(); };
    ov.addEventListener('click', close); document.addEventListener('keydown', key);
    requestAnimationFrame(() => requestAnimationFrame(() => { ov.classList.add('in'); setTimeout(() => ov.classList.add('tr-open'), 450); }));
    return ov;
  }

  // ------------------------------------------------ the game: a story was conquered -> trophy (a bigger one if it completes a room)
  window.Trophy = { show };
  window.addEventListener('soliterary:conquered', e => {
    const s = (window.STORIES || []).find(x => x.id === e.detail); if (!s) return;
    const R = window.Rooms, room = R && R.completedBy(s.id);
    if (room) {
      show({ emoji: room.emoji, symbols: room.symbols, master: true, head: room.name + ' conquered!', title: 'You conquered all ' + room.ids.length + ' stories of this room.', line: room.master });
      return;
    }
    const rm = R && R.roomsOf(s.id)[0];
    show({ emoji: s.emoji, symbols: rm ? rm.symbols : [s.emoji, '✨', '⭐'], title: s.title, line: s.source ? 'from ' + s.source.book : '' });
  });
})();
