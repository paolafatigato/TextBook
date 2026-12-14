/* Future chapter, "futuristic" effects. Plain JS versions of two React Bits components (reactbits.dev):
   - WarpText    → the chapter title on the cover and the titles Will, Be going to, Present continuous: liquid glass letters that bend under the mouse
   - MagnetLines → a light field of little lines in the background of [fut-will-analysis] (p. 151-152)
   Also: an aurora band behind some pages (SoftAurora) and the glass ball of the chapter card in the home.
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
  uniform sampler2D uText; uniform vec2 uRes, uPointer; uniform float uActive, uTime, uIntro, uReveal; uniform vec3 uInk, uTintA, uTintB; uniform vec4 uClicks[4];
  in vec2 vUv; out vec4 color;
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), u.x), u.y); }
  float fbm(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 4; i++) { v += a * noise(p); p *= 2.02; a *= .5; } return v; }
  float ink(vec2 q) { return q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1. ? 0. : texture(uText, q).a; }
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
    // coloured edges in the chapter colours (not the rainbow of real glass): two shifted copies behind the letters
    vec2 rest = uv + ambient + bend, s = ambient + bend;
    vec2 shift = (length(s) > .00001 ? normalize(s) : vec2(.7071)) * .0029 * (.9 + lens * 2.4 + uIntro * 3.) + bend * .17;
    float a0 = ink(rest), a1 = ink(rest + shift), a2 = ink(rest - shift);
    color = vec4(uTintB * a2, a2);
    color = vec4(uTintA * a1, a1) + color * (1. - a1);
    color = vec4(mix(uInk, uTintA, clamp(light * .5, 0., .6)) * a0, a0) + color * (1. - a0);
    color *= uReveal;
  }`;

  function warpTitle(title, tintA, tintB) {
    const text = title.textContent.trim();
    const ink = getComputedStyle(title).color; // read now: the title turns transparent afterwards
    const letters = ink.match(/[\d.]+/g).slice(0, 3).map(v => v / 255);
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
    const u = { res: U('uRes'), pointer: U('uPointer'), active: U('uActive'), time: U('uTime'), intro: U('uIntro'), reveal: U('uReveal'), ink: U('uInk'), tintA: U('uTintA'), tintB: U('uTintB'), clicks: U('uClicks') };
    title.append(canvas);

    let size = '';
    document.fonts.addEventListener('loadingdone', () => { size = ''; });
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
      gl.uniform3fv(u.ink, letters);
      gl.uniform3fv(u.tintA, tintA.map(v => v / 255));
      gl.uniform3fv(u.tintB, tintB.map(v => v / 255));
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

  // a smooth curve through the points (Catmull-Rom), as a list of dense points
  function smoothLine(pts) {
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b, c, d] = [pts[i - 1] || pts[i], pts[i], pts[i + 1], pts[i + 2] || pts[i + 1]];
      for (let s = 0; s < 18; s++) {
        const t = s / 18;
        out.push([0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)));
      }
    }
    out.push(pts[pts.length - 1]);
    return out;
  }

  /* ---------------- aurora: one soft band of light behind some pages (React Bits SoftAurora, "light mode") ----------------
     The band follows a path over the whole spread: points [x, y], x from 0 to 2 (left page, right page), y in page
     widths from the top (the foot of the page is 1.414). One hidden WebGL canvas paints all the pages. */
  const FLOWS = {
    'fut-will-teller': [[-.1, .39], [.07, .32], [.3, .355], [.5, .31], [.64, .18], [.82, .13], [.98, .05], [1.12, -.07], [1.5, -.2], [2.1, -.3]],
    'fut-will-sentences': [[-.1, 1.42], [.4, 1.36], [.75, 1.29], [1, 1.16], [1.22, 1], [1.5, .96], [1.8, 1], [2.1, .97]],
    'fut-going-to-questions': [[-.1, 1.26], [.4, 1.33], [.9, 1.24], [1.4, 1.31], [2.1, 1.24]],
    'fut-which-practice': [[-.1, 1.34], [.45, 1.28], [1, 1.33], [1.55, 1.27], [2.1, 1.32]],
  };

  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.trim().slice(i, i + 2), 16));
  function chapterColors() {
    const cs = getComputedStyle(document.documentElement);
    const [lilac, aqua, green, magenta, lemon] = ['lilac', 'aqua', 'green', 'magenta', 'lemon'].map(n => rgb(cs.getPropertyValue('--pal-' + n)));
    return { lilac, turquoise: aqua.map((v, i) => Math.round(v * .62 + green[i] * .38)), pink: magenta.map(v => Math.round(v * .5 + 127)), lemon };
  }

  const AURORA = `#version 300 es
  precision highp float;
  uniform vec2 uRes; uniform float uSide, uTime, uNear, uPulse, uPulseX; uniform vec2 uMouse;
  uniform float uPath[45]; uniform vec3 uA, uB, uC;
  in vec2 vUv; out vec4 color;
  vec3 hash(vec3 p) {
    p = vec3(dot(p, vec3(127.1, 311.7, 234.6)), dot(p, vec3(269.5, 183.3, 198.3)), dot(p, vec3(169.5, 283.3, 156.9)));
    vec3 h = fract(sin(p) * 43758.5453123);
    float phi = acos(2. * h.x - 1.), th = 6.28318 * h.y;
    return vec3(cos(th) * sin(phi), sin(th) * cos(phi), cos(phi));
  }
  float perlin(vec3 p) {
    vec3 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6. - 15.) + 10.);
    #define G(a, b, c) dot(hash(i + vec3(a, b, c)), f - vec3(a, b, c))
    return mix(mix(mix(G(0, 0, 0), G(1, 0, 0), u.x), mix(G(0, 1, 0), G(1, 1, 0), u.x), u.y),
               mix(mix(G(0, 0, 1), G(1, 0, 1), u.x), mix(G(0, 1, 1), G(1, 1, 1), u.x), u.y), u.z);
  }
  float path(float x) { float k = clamp((x + .1) / 2.2, 0., 1.) * 44.; int i = int(min(k, 43.)); return mix(uPath[i], uPath[i + 1], k - float(i)); }
  void main() {
    float x = uSide + vUv.x, y = (1. - vUv.y) * uRes.y / uRes.x, t = uTime * .24;
    float base = path(x), slope = (path(x + .04) - path(x - .04)) / .08;
    if (abs(y - base) > .5) { color = vec4(0.); return; } // far from the band: nothing to work out
    base += (uMouse.y - base) * .35 * uNear * exp(-pow((x - uMouse.x) / .25, 2.)) * exp(-pow((base - uMouse.y) / .3, 2.));
    float wave = perlin(vec3(x * 2.3, .37, t)) * .085 + perlin(vec3(x * 5.5, 3.1, t * 1.4)) * .018;
    float d = (y - base - wave) / sqrt(1. + slope * slope);
    // the band swells and thins along its way, and swells near the mouse and after a click
    float swell = smoothstep(-.35, .45, perlin(vec3(x * 1.5 - t * .5, 7.3, t * .7)));
    swell += .5 * uNear * exp(-pow((x - uMouse.x) / .22, 2.)) + uPulse * exp(-pow((abs(x - uPulseX) - (1. - uPulse) * 1.3) / .18, 2.));
    float w = .022 + .085 * swell;
    float core = exp(-pow(d / (w * .55), 2.)), halo = exp(-pow(abs(d) / (w * 1.55), 1.35));
    // colours drift along the band
    float h = fract(x * .5 - .08 - uTime * .025);
    vec3 tint = h < .333 ? mix(uA, uB, smoothstep(0., .333, h)) : h < .666 ? mix(uB, uC, smoothstep(.333, .666, h)) : mix(uC, uA, smoothstep(.666, 1., h));
    float alpha = clamp(halo * (.68 + .25 * swell) + core * .45, 0., .97);
    vec3 ink = mix(tint, vec3(1.), core * core * core * (.45 + .4 * swell));
    float grain = (fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .0058)))) - .5) / 255.;
    color = vec4(ink * alpha + grain, alpha);
  }`;

  let painter = null; // the hidden canvas: made once, only when a page needs it
  function auroraPainter() {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', { premultipliedAlpha: true });
    if (!gl) return null;
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, AURORA]]) {
      const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(prog, sh);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('aurora:', gl.getProgramInfoLog(prog)); return null; }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const u = {};
    for (const n of ['uRes', 'uSide', 'uTime', 'uNear', 'uPulse', 'uPulseX', 'uMouse', 'uPath', 'uA', 'uB', 'uC']) u[n] = gl.getUniformLocation(prog, n);
    const { lilac, turquoise } = chapterColors();
    const hot = rgb(getComputedStyle(document.documentElement).getPropertyValue('--pal-magenta')).map(v => v * .65 + 89);
    [['uA', turquoise], ['uB', lilac], ['uC', hot]].forEach(([n, c]) => gl.uniform3fv(u[n], c.map(v => v / 255)));
    return { canvas, gl, u };
  }

  // the path as 45 heights, evenly spaced from x = -0.1 to 2.1
  function heights(points) {
    const line = smoothLine(points);
    return Float32Array.from({ length: 45 }, (_, n) => {
      const x = -.1 + n * .05;
      let i = 1;
      while (i < line.length - 1 && line[i][0] < x) i++;
      const [ax, ay] = line[i - 1], [bx, by] = line[i];
      return ay + (by - ay) * clamp((x - ax) / (bx - ax || 1), 0, 1);
    });
  }

  function lightLines(spread, points) {
    painter ??= auroraPainter();
    if (!painter) return;
    const { canvas: source, gl, u } = painter;
    const path = heights(points);
    const pages = [...spread.querySelectorAll(':scope > .page')].map((page, side) => {
      const canvas = document.createElement('canvas');
      canvas.className = 'fu-light';
      canvas.setAttribute('aria-hidden', 'true');
      const art = page.querySelector(':scope > .art');
      if (art) art.after(canvas); else page.prepend(canvas);
      return { canvas, side, ctx: canvas.getContext('2d') };
    });
    const mouse = { x: 0, y: 0, over: false };
    let near = 0, pulse = 0, pulseX = 0;
    pages.forEach(({ canvas, side }) => {
      const page = canvas.parentElement;
      const at = e => { const r = page.getBoundingClientRect(); mouse.x = side + (e.clientX - r.left) / r.width; mouse.y = (e.clientY - r.top) / r.width; };
      page.addEventListener('pointermove', e => { at(e); mouse.over = true; });
      page.addEventListener('pointerleave', () => { mouse.over = false; });
      page.addEventListener('pointerdown', e => { at(e); if (!still) { pulse = 1; pulseX = mouse.x; } });
    });

    function draw(dt, s) {
      near += ((mouse.over ? 1 : 0) - near) * (1 - Math.exp(-dt / 400));
      pulse = Math.max(0, pulse - dt / 1600);
      for (const { canvas, ctx, side } of pages) {
        const w = canvas.offsetWidth, h = canvas.offsetHeight;
        if (!w) continue;
        // the band is soft: half the pixels are enough
        const cw = Math.round(w * .6), ch = Math.round(h * .6);
        if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
        if (source.width !== cw || source.height !== ch) { source.width = cw; source.height = ch; }
        gl.viewport(0, 0, cw, ch);
        gl.uniform2f(u.uRes, cw, ch);
        gl.uniform1f(u.uSide, side);
        gl.uniform1f(u.uTime, still ? 0 : s);
        gl.uniform1f(u.uNear, near);
        gl.uniform1f(u.uPulse, pulse);
        gl.uniform1f(u.uPulseX, pulseX);
        gl.uniform2f(u.uMouse, mouse.x, mouse.y);
        gl.uniform1fv(u.uPath, path);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        ctx.clearRect(0, 0, cw, ch);
        ctx.drawImage(source, 0, 0);
      }
    }
    if (still) new ResizeObserver(() => draw(16, 0)).observe(spread);
    else whileVisible(spread, draw);
  }

  for (const [id, points] of Object.entries(FLOWS)) {
    const spread = document.querySelector(`.spread[data-id="${id}"]`);
    if (spread) lightLines(spread, points);
  }

  /* ---------------- the glass ball of the chapter card in the home: <glass-orb>, smoke inside under the mouse ---------------- */
  const ORB_FRAG = `#version 300 es
  precision highp float;
  uniform float uTime, uRes; uniform vec3 uTrail[14]; uniform vec3 uA, uB, uC;
  in vec2 vUv; out vec4 color;
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p), u = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), u.x), u.y); }
  float fbm(vec2 p) { float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return v; }
  vec4 over(vec4 top, vec4 under) { return top + under * (1. - top.a); }
  void main() {
    vec2 p = vUv * 2. - 1.; float r = length(p), px = 2. / uRes;
    float inside = 1. - smoothstep(1. - px * 1.5, 1., r);
    if (inside <= 0.) { color = vec4(0.); return; }
    float z = sqrt(max(0., 1. - r * r));
    // the glass itself: almost clear in the middle, brighter and coloured towards the edge
    float fres = pow(1. - z, 2.2);
    vec4 c = vec4(vec3(.93, .9, 1.) * (.09 + fres * .5), .09 + fres * .5);
    c.rgb += uB * pow(1. - z, 1.4) * .22 * smoothstep(-.2, .9, p.x - p.y);
    // smoke: seen through the curve of the glass
    vec2 q = p * (.72 + .28 * r * r);
    vec2 warp = vec2(fbm(q * 2.2 + vec2(0., -uTime * .35)), fbm(q * 2.2 + vec2(5.2, -uTime * .28))) - .5;
    vec2 w = q + warp * .75;
    float d = 0.;
    for (int i = 0; i < 14; i++) { vec3 t = uTrail[i]; vec2 v = w - t.xy; d += t.z * exp(-dot(v, v) / .05); }
    float wisp = pow(smoothstep(.22, .78, fbm(w * 3.1 + warp * 2.4 - vec2(0., uTime * .45))), 1.6) * 2.4;
    float smoke = (1. - exp(-d * (wisp * 1.7 + .12))) * smoothstep(1., .72, r);
    float tone = fbm(w * 1.6 + uTime * .12);
    vec3 ink = mix(mix(uA, uB, smoothstep(.34, .56, tone)), uC, smoothstep(.56, .72, tone));
    ink = mix(ink, vec3(1.), smoothstep(.7, 1.4, d * wisp) * .35);
    c = over(vec4(ink * smoke, smoke), c);
    // light on the glass: thin rim, a curved window reflection, two bright spots, a glow at the bottom
    float rim = smoothstep(.95, .985, r) * (.5 + .5 * smoothstep(-.6, .9, p.y - p.x * .5));
    float arc = smoothstep(.07, .0, abs(r - .8)) * smoothstep(.45, .95, dot(normalize(p + 1e-4), normalize(vec2(-.62, .78))));
    float spot = smoothstep(1., .25, length((p - vec2(-.42, .46)) * mat2(.8, .6, -.6, .8) / vec2(.2, .11)));
    float dot2 = smoothstep(.06, .02, length(p - vec2(-.16, .66)));
    float caustic = smoothstep(.55, .0, length((p - vec2(.18, -.72)) / vec2(.55, .2)));
    c = over(vec4(uC, 1.) * caustic * .55, c);
    float white = clamp(rim * .7 + arc * .55 + spot * .9 + dot2 * .9, 0., 1.);
    color = over(vec4(white), c) * inside;
  }`;

  const DUST_VERT = `#version 300 es
  in vec4 aDot; uniform vec3 uTones[6]; out vec3 vTone;
  void main() { gl_Position = vec4(aDot.xy, 0., 1.); gl_PointSize = aDot.z + 1.; vTone = uTones[int(aDot.w)]; }`;
  const DUST_FRAG = `#version 300 es
  precision highp float;
  in vec3 vTone; out vec4 color;
  void main() { float a = smoothstep(.5, .2, length(gl_PointCoord - .5)) * .92; color = vec4(vTone * a, a); }`;

  class GlassOrb extends HTMLElement {
    connectedCallback() {
      if (this.firstChild) return;
      this.innerHTML = '<canvas aria-hidden="true"></canvas><img src="img/future/ball-foot.png" alt="">'; // the carved foot of the drawing
      this.setAttribute('role', 'img');
      this.setAttribute('aria-label', 'A glass ball: move the mouse over it to stir the smoke and the dust inside');
      const canvas = this.firstChild;
      this.canvas = canvas;
      const gl = canvas.getContext('webgl2', { premultipliedAlpha: true });
      if (!gl) { this.classList.add('flat'); return; }
      const prog = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, ORB_FRAG]]) {
        const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(prog, sh);
      }
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('glass-orb:', gl.getProgramInfoLog(prog)); this.classList.add('flat'); return; }
      gl.useProgram(prog);
      gl.bindVertexArray(gl.createVertexArray());
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      const U = n => gl.getUniformLocation(prog, n);
      const uTime = U('uTime'), uRes = U('uRes'), uTrail = U('uTrail');
      const colors = chapterColors();
      gl.uniform3fv(U('uA'), colors.lilac.map(v => v / 255));
      gl.uniform3fv(U('uB'), colors.turquoise.map(v => v / 255));
      gl.uniform3fv(U('uC'), colors.lemon.map(v => v / 255));

      /* the dust inside the glass (after React Bits CrystalizedBall, without its lightning strands): it pools towards the
         bottom, turns in little loops, the mouse stirs it and a click shakes it */
      const dust = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, DUST_VERT], [gl.FRAGMENT_SHADER, DUST_FRAG]]) {
        const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(dust, sh);
      }
      gl.linkProgram(dust);
      const N = 2100, random = Math.random;
      const pal = n => rgb(getComputedStyle(document.documentElement).getPropertyValue('--pal-' + n));
      // plum and night (the colour of the cover) among the light ones, so that it does not look like snow
      const tints = [colors.lilac, colors.turquoise, colors.lemon, colors.pink, pal('plum'), pal('night')]
        .map((c, i) => c.map(v => (i === 0 ? v * .7 + 76 : v) / 255)); // lilac a bit lighter: the glass behind is violet
      gl.useProgram(dust);
      gl.uniform3fv(gl.getUniformLocation(dust, 'uTones'), tints.flat());
      const home = new Float32Array(N * 3), off = new Float32Array(N * 3), vel = new Float32Array(N * 3), dots = new Float32Array(N * 4);
      for (let i = 0; i < N;) {
        const x = random() * 2 - 1, y = random() * 2 - 1, r = Math.hypot(x, y);
        if (r > .92 || random() > .1 + .9 * clamp((.45 - y) / 1.1, 0, 1)) continue;
        home.set([x, y, (random() * 2 - 1) * Math.sqrt(.86 - r * r)], i * 3);
        dots[i * 4 + 3] = [0, 0, 1, 1, 2, 3, 4, 4, 4, 5, 5, 5][Math.floor(random() * 12)]; // half dark, half light
        i++;
      }
      const glassArray = gl.getParameter(gl.VERTEX_ARRAY_BINDING), dustArray = gl.createVertexArray(), dustBuffer = gl.createBuffer();
      gl.bindVertexArray(dustArray);
      gl.bindBuffer(gl.ARRAY_BUFFER, dustBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, dots.byteLength, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

      const trail = new Float32Array(14 * 3);
      const brush = { x: 0, y: 0, vx: 0, vy: 0, on: 0 };
      let slot = 0, since = 0, head = null, kick = 0, time = 0;

      function stir(dt, size) {
        time += dt;
        const bx = head ? head[0] : brush.x, by = head ? head[1] : brush.y;
        const ease = 1 - Math.exp(-dt / .05);
        brush.vx += (clamp((bx - brush.x) / (dt || 1), -4, 4) - brush.vx) * ease;
        brush.vy += (clamp((by - brush.y) / (dt || 1), -4, 4) - brush.vy) * ease;
        brush.x = bx; brush.y = by;
        brush.on += ((head ? 1 : 0) - brush.on) * (1 - Math.exp(-dt / .25));
        const turn = .42 * Math.sin(time * .23) + brush.x * brush.on * .3, c = Math.cos(turn), s = Math.sin(turn);
        const point = size / 250; // the dots grow with the ball
        for (let i = 0; i < N; i++) {
          const j = i * 3;
          const spin = time * (.6 + (i % 17) / 19) * (i % 2 ? 1 : -1) + i, loop = .02 + (i % 11) * .004;
          const hx = home[j] + Math.cos(spin) * loop, hy = home[j + 1] + Math.sin(spin) * loop, hz = home[j + 2];
          const x = hx * c + hz * s, z = hz * c - hx * s;
          let px = x + off[j], py = hy + off[j + 1];
          const gx = px - brush.x, gy = py - brush.y, touch = Math.exp(-(gx * gx + gy * gy) / .07) * brush.on;
          const k = .8 + (i % 13) * .11, damp = 1.5 * Math.sqrt(k);
          // pulled back home; dragged along by the mouse and swirled around it
          vel[j] += (-k * off[j] - damp * vel[j] + ((brush.vx - vel[j]) * 14 - gy * 9) * touch) * dt;
          vel[j + 1] += (-k * off[j + 1] - damp * vel[j + 1] + ((brush.vy - vel[j + 1]) * 14 + gx * 9) * touch) * dt;
          if (kick) { vel[j] += (random() - .5) * 1.6 - z * .6; vel[j + 1] += (random() - .2) * 1.5; }
          off[j] += vel[j] * dt;
          off[j + 1] += vel[j + 1] * dt;
          px = x + off[j]; py = hy + off[j + 1];
          const r = Math.hypot(px, py);
          if (r > .93) { // stays inside the glass
            off[j] -= px / r * (r - .93); off[j + 1] -= py / r * (r - .93);
            px *= .93 / r; py *= .93 / r;
          }
          const front = clamp(z * .5 + .5, 0, 1);
          dots[i * 4] = px;
          dots[i * 4 + 1] = py;
          dots[i * 4 + 2] = point * (1.6 + (i % 5) * .45) * (.6 + .7 * front) * (.75 + .25 * Math.sin(time * (2 + i % 7) + i));
        }
        kick = 0;
      }

      function draw(ms, s) {
        const dt = clamp(ms / 1000 || 0, 0, .05);
        const size = Math.round(canvas.offsetWidth * Math.min(devicePixelRatio || 1, 2));
        if (!size) return;
        if (canvas.width !== size) canvas.width = canvas.height = size;
        since += dt;
        if (head && since > .07) { trail.set([head[0], head[1], 1], slot * 3); slot = (slot + 1) % 14; since = 0; }
        for (let i = 0; i < 42; i += 3) { trail[i + 1] += dt * .13; trail[i + 2] *= Math.exp(-dt / .65); }
        stir(dt, canvas.width);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(prog);
        gl.bindVertexArray(glassArray);
        gl.uniform1f(uTime, s);
        gl.uniform1f(uRes, canvas.width);
        gl.uniform3fv(uTrail, trail);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.useProgram(dust);
        gl.bindVertexArray(dustArray);
        gl.bindBuffer(gl.ARRAY_BUFFER, dustBuffer);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, dots);
        gl.drawArrays(gl.POINTS, 0, canvas.offsetWidth < 200 ? 1000 : N); // fewer dots on the little ball of the home card
      }

      const move = e => {
        const r = canvas.getBoundingClientRect();
        let x = (e.clientX - r.left) / r.width * 2 - 1, y = 1 - (e.clientY - r.top) / r.height * 2;
        const k = Math.min(1, .78 / (Math.hypot(x, y) || 1));
        if (!head) { brush.x = x * k; brush.y = y * k; }
        head = [x * k, y * k];
        if (still) draw(16, 1);
      };
      this.addEventListener('pointermove', move);
      this.addEventListener('pointerdown', e => { move(e); if (!still) kick = 1; });
      this.addEventListener('pointerleave', () => { head = null; });
      if (still) new ResizeObserver(() => draw(16, 1)).observe(canvas);
      else whileVisible(canvas, draw);
    }
  }
  GlassOrb.prototype.disconnectedCallback = function () {
    this.canvas?.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext();
    this.innerHTML = '';
  };
  customElements.define('glass-orb', GlassOrb);

  // the two edge colours of each title, chosen to show on the colour behind it
  const TITLES = {
    'fut-intro': ['lilac', 'turquoise'], 'fut-will-analysis': ['turquoise', 'lemon'], 'fut-going-to': ['lilac', 'lemon'],
    'fut-going-to-questions': ['turquoise', 'lilac'], 'fut-present-cont': ['lilac', 'turquoise'],
  };
  const palette = chapterColors();
  for (const [id, [a, b]] of Object.entries(TITLES)) {
    document.querySelectorAll(`.spread[data-id="${id}"] h1.big-title`).forEach(title => warpTitle(title, palette[a], palette[b]));
  }
  const analysis = document.querySelector('.spread[data-id="fut-will-analysis"]');
  if (analysis) magnetLines(analysis);
})();
