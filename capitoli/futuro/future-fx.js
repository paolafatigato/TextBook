/* Future chapter, "futuristic" effects. Plain JS versions of two React Bits components (reactbits.dev):
   - WarpText    → the chapter title on the cover and the titles Will, Be going to, Present continuous: liquid glass letters that bend under the mouse
   - MagnetLines → a light field of little lines in the background of [fut-will-analysis] (p. 151-152)
   Screen only: on paper (and if WebGL is missing) the normal title stays and there are no lines. */
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  // runs tick(ms since last frame, seconds) only while el is on screen
  function whileVisible(el, tick) {
    let raf = 0, last = 0;
    const loop = now => { tick(Math.min(now - last, 50), now / 1000); last = now; raf = requestAnimationFrame(loop); };
    new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf); raf = 0;
      if (e.isIntersecting) { last = performance.now(); raf = requestAnimationFrame(loop); }
    }).observe(el);
  }

  /* ---------------- title: warp text ---------------- */
  const VERT = `#version 300 es
  in vec2 p; out vec2 vUv;
  void main() { vUv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;
  const FRAG = `#version 300 es
  precision highp float;
  uniform sampler2D uText; uniform vec2 uRes, uPointer; uniform float uActive, uTime, uIntro, uReveal, uDark; uniform vec4 uClicks[4];
  in vec2 vUv; out vec4 color;
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), u.x), u.y); }
  float fbm(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.02; a *= .5; } return v; }
  void main() {
    vec2 uv = vUv; float aspect = uRes.x / uRes.y, time = uTime * .55;
    vec2 drift = vec2(time * .055, -time * .045);
    vec2 ambient = (vec2(fbm(uv * 5.27 + drift), fbm((uv + 19.17) * 5.78 - drift.yx)) - .5) * (.0036 + uIntro * .18);
    // the lens under the pointer (bulge)
    vec2 d = (uv - uPointer) * vec2(aspect, 1.); float dist = length(d), R = .42 * max(1., aspect * .5), t = clamp(dist / R, 0., 1.);
    vec2 dir = dist > .0001 ? vec2(d.x / aspect, d.y) / dist : vec2(0.);
    float lens = smoothstep(R, 0., dist) * uActive, bulge = t * (1. - t) * (1. - t) * 6.75 * uActive;
    vec2 bend = dir * (sin(dist * 28. - time * 4.2) * .5) * bulge * .006 - dir * bulge * .017;
    // click shockwaves
    float light = 0.;
    for (int i = 0; i < 4; i++) { vec4 c = uClicks[i]; if (c.w <= 0.) continue;
      vec2 cd = (uv - c.xy) * vec2(aspect, 1.); float r = length(cd), off = (r - c.z * .9) / (.06 + c.z * .06);
      float e = exp(-off * off) * (1. - smoothstep(0., 1.6, c.z)) * smoothstep(0., .08, c.z);
      bend -= (r > .0001 ? vec2(cd.x / aspect, cd.y) / r : vec2(0.)) * off * e * .09; light += e; }
    // colour fringe, like light going through glass
    vec2 rest = uv + ambient, s = ambient + bend;
    vec2 split = (length(s) > .00001 ? normalize(s) : vec2(.7071)) * .0029 * (.35 + lens * 1.65 + uIntro * 3.);
    vec3 ink = vec3(0.), cover = vec3(0.), weight = vec3(0.);
    for (int i = 0; i < 7; i++) { float k = 1. - float(i) / 3.;
      vec2 q = rest + bend * (1. + .175 * k) + split * k;
      vec4 tap = q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1. ? vec4(0.) : texture(uText, q);
      vec3 band = vec3(max(k, 0.), 1. - abs(k), max(-k, 0.));
      ink += tap.rgb * band; cover += tap.a * band; weight += band; }
    ink /= weight; cover /= weight;
    float a = max(max(cover.r, cover.g), cover.b);
    // (uDark: dark letters on a light page keep their fringe visible)
    color = vec4(min(ink + (a - cover) * uDark + (lens + light * .5) * cover.g * .055, vec3(a)), a) * uReveal;
  }`;

  function warpTitle(title) {
    const text = title.textContent.trim();
    const ink = getComputedStyle(title).color; // read now: the title turns transparent afterwards
    const [r, g, b] = ink.match(/[\d.]+/g).map(Number);
    const canvas = document.createElement('canvas');
    canvas.className = 'fu-warp';
    canvas.setAttribute('aria-hidden', 'true');
    const gl = canvas.getContext('webgl2', { premultipliedAlpha: true });
    if (!gl) return;
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(prog, sh);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('future-fx:', gl.getProgramInfoLog(prog)); return; }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    const U = n => gl.getUniformLocation(prog, n);
    const u = { res: U('uRes'), pointer: U('uPointer'), active: U('uActive'), time: U('uTime'), intro: U('uIntro'), reveal: U('uReveal'), dark: U('uDark'), clicks: U('uClicks') };
    title.append(canvas);

    let size = '';
    // the letters are painted on a 2D canvas with the title's own font, a bit larger than the title (room to bend)
    function raster() {
      const w = title.offsetWidth, h = title.offsetHeight;
      if (!w) return false;
      const cs = getComputedStyle(title), font = parseFloat(cs.fontSize);
      const padX = font * .3, padY = font * .3;
      const scale = clamp(title.getBoundingClientRect().width / w, 1, 3) * Math.min(devicePixelRatio || 1, 2);
      const key = `${w} ${h} ${scale.toFixed(2)}`;
      if (key === size) return true;
      size = key;
      const flat = document.createElement('canvas');
      canvas.width = flat.width = Math.round((w + padX * 2) * scale);
      canvas.height = flat.height = Math.round((h + padY * 2) * scale);
      Object.assign(canvas.style, { left: `${-padX}px`, top: `${-padY}px`, width: `${w + padX * 2}px`, height: `${h + padY * 2}px` });
      const c = flat.getContext('2d');
      c.scale(scale, scale);
      c.font = `${cs.fontWeight} ${font}px ${cs.fontFamily}`;
      if ('letterSpacing' in c) c.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
      c.textBaseline = 'middle';
      c.fillStyle = ink;
      c.fillText(text, padX, padY + h / 2);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, flat);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(u.res, canvas.width, canvas.height);
      gl.uniform1f(u.dark, .2126 * r + .7152 * g + .0722 * b < 128 ? 1 : 0);
      title.classList.add('fu-warped');
      return true;
    }

    const p = { x: .5, y: .5, tx: .5, ty: .5, on: 0, inside: false };
    const clicks = new Float32Array(16);
    let slot = 0, intro = still ? 1 : 0;
    const at = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height]; };
    canvas.addEventListener('pointermove', e => { [p.tx, p.ty] = at(e); p.inside = true; });
    canvas.addEventListener('pointerleave', () => { p.inside = false; });
    canvas.addEventListener('pointerdown', e => { clicks.set([...at(e), 0, still ? 0 : 1], slot * 4); slot = (slot + 1) % 4; });
    canvas.addEventListener('webglcontextlost', () => { title.classList.remove('fu-warped'); canvas.remove(); });

    document.fonts.ready.then(() => whileVisible(title, (dt, s) => {
      if (!raster()) return;
      intro = Math.min(1, intro + dt / 1600);
      // with the mouse away the lens keeps wandering over the word, softly
      const idle = still ? 0 : .2;
      const follow = 1 - Math.exp(-dt / (p.inside ? 130 : 470));
      p.x += ((p.inside ? p.tx : .5 + Math.sin(s * .33) * .36) - p.x) * follow;
      p.y += ((p.inside ? p.ty : .5 + Math.cos(s * .27) * .14) - p.y) * follow;
      p.on += ((p.inside ? 1 : idle * 2.5) - p.on) * (1 - Math.exp(-dt / 270));
      for (let i = 0; i < 16; i += 4) if (clicks[i + 3] && (clicks[i + 2] += dt / 1000) > 1.6) clicks[i + 3] = 0;
      gl.uniform2f(u.pointer, p.x, p.y);
      gl.uniform1f(u.active, p.on);
      gl.uniform1f(u.time, still ? 0 : s);
      gl.uniform1f(u.intro, (1 - intro) ** 3);
      gl.uniform1f(u.reveal, Math.min(1, intro / .45));
      gl.uniform4fv(u.clicks, clicks);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }));
  }

  /* ---------------- background: magnet lines (only behind: cards and tables are opaque and cover it) ---------------- */
  function magnetLines(spread) {
    const fields = [...spread.querySelectorAll(':scope > .page')].map(page => {
      const canvas = document.createElement('canvas');
      canvas.className = 'fu-magnet';
      canvas.setAttribute('aria-hidden', 'true');
      const art = page.querySelector(':scope > .art');
      if (art) art.after(canvas); else page.prepend(canvas);
      return { canvas, ctx: canvas.getContext('2d'), angles: [] };
    });

    const mouse = { x: 0, y: 0, inside: false };
    const target = { x: innerWidth / 2, y: innerHeight / 2 };
    let pulse = null;
    spread.addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.inside = true; });
    spread.addEventListener('pointerleave', () => { mouse.inside = false; });
    spread.addEventListener('pointerdown', e => { if (!still) pulse = { x: e.clientX, y: e.clientY, t: performance.now() }; });

    function draw(dt, s) {
      const box = spread.getBoundingClientRect();
      // away from the page, the centre of the field drifts slowly on its own
      const gx = mouse.inside ? mouse.x : box.left + box.width * (.5 + Math.sin(s * .23) * .38);
      const gy = mouse.inside ? mouse.y : box.top + box.height * (.5 + Math.cos(s * .31) * .32);
      const follow = still ? 1 : 1 - Math.exp(-dt / (mouse.inside ? 90 : 600));
      target.x += (gx - target.x) * follow;
      target.y += (gy - target.y) * follow;
      const age = pulse ? (performance.now() - pulse.t) / 1000 : 0;
      if (age > 2.5) pulse = null;

      for (const f of fields) {
        const { canvas, ctx, angles } = f;
        const w = canvas.offsetWidth, h = canvas.offsetHeight;
        if (!w) continue;
        const r = canvas.getBoundingClientRect(), zoom = r.width / w;
        const ratio = Math.min(devicePixelRatio || 1, 2) * clamp(zoom, 1, 2);
        if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
          canvas.width = Math.round(w * ratio);
          canvas.height = Math.round(h * ratio);
        }
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        ctx.clearRect(0, 0, w, h);
        ctx.lineCap = 'round';
        ctx.lineWidth = w * .0034;
        const style = getComputedStyle(canvas);
        const cols = 20, gap = w / cols, rows = Math.round(h / gap), gapY = h / rows;
        const mx = (target.x - r.left) / zoom, my = (target.y - r.top) / zoom;
        for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
          const i = row * cols + col, x = (col + .5) * gap, y = (row + .5) * gapY;
          const dx = mx - x, dy = my - y;
          const goal = Math.atan2(dy, dx) + Math.PI / 2; // rings around the pointer ("orbit")
          let a = angles[i] ?? goal;
          let turn = ((goal - a) % Math.PI + Math.PI * 1.5) % Math.PI - Math.PI / 2; // a line has no head: half a turn is enough
          a += turn * (still ? 1 : 1 - Math.exp(-dt / 140));
          angles[i] = a;
          let spin = 0;
          if (pulse) {
            const local = (age * 520 - Math.hypot((pulse.x - r.left) / zoom - x, (pulse.y - r.top) / zoom - y)) / 180;
            if (local > 0 && local < 1) spin = local * local * (3 - 2 * local) * Math.PI;
          }
          const near = Math.exp(-(dx * dx + dy * dy) / (w * .3) ** 2);
          const half = w * .011 * (1 + .45 * near);
          const cos = Math.cos(a + spin) * half, sin = Math.sin(a + spin) * half;
          ctx.strokeStyle = near > .45 ? style.borderTopColor : style.color;
          ctx.globalAlpha = .26 + .4 * near;
          ctx.beginPath();
          ctx.moveTo(x - cos, y - sin);
          ctx.lineTo(x + cos, y + sin);
          ctx.stroke();
        }
      }
    }

    if (still) new ResizeObserver(() => draw(16, 0)).observe(spread);
    else whileVisible(spread, draw);
  }

  for (const id of ['fut-intro', 'fut-will-analysis', 'fut-going-to', 'fut-going-to-questions', 'fut-present-cont']) {
    document.querySelectorAll(`.spread[data-id="${id}"] h1.big-title`).forEach(warpTitle);
  }
  const analysis = document.querySelector('.spread[data-id="fut-will-analysis"]');
  if (analysis) magnetLines(analysis);
})();
