/* Macbeth easter egg: click the word "witch" / "witches" on a page of the chapter and for 5 seconds the mouse
   turns into a ghost of potion-green smoke
   (the book's --pal-lime). Another click on the word starts the 5 seconds again.
   The smoke is the GhostCursor component of React Bits (reactbits.dev), rewritten here without React:
   same shaders and same springs, with the "light" (ink) theme because it must show on pale pages too. */
(() => {
  const DURATION = 5000;
  const SET = { size: 59, trail: 67, inertia: 0.7, turbulence: 0.5, drift: 0.15, detail: 1, grain: 0.08, bloom: 0.3, bloomRadius: 1, threshold: 0.025 };
  const LIME = '#dfec72';   // --pal-lime

  /* ---------- the words ---------- */
  const PAGES_SELECTOR = '.spread[data-id^="mb-"], .spread[data-id="print-mb-scripts"], .spread[data-id="scaf-mb-lessons"]';
  const WORD = /\b(witch(?:es)?)\b/i;

  function markWords() {
    document.querySelectorAll(PAGES_SELECTOR).forEach(spread => {
      const walker = document.createTreeWalker(spread, NodeFilter.SHOW_TEXT, {
        acceptNode: node => WORD.test(node.nodeValue) && !node.parentElement.closest('svg, textarea, option, .mb-witch')
          ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT,
      });
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      nodes.forEach(node => {
        const parts = node.nodeValue.split(new RegExp(WORD.source, 'gi'));
        const bits = parts.map((text, i) => {
          if (!(i % 2)) return text;
          const span = document.createElement('span');
          span.className = 'mb-witch';
          span.textContent = text;
          return span;
        });
        // in a flex or grid box every piece would become a column of its own: keep the sentence together
        if (/flex|grid/.test(getComputedStyle(node.parentElement).display)) {
          const whole = document.createElement('span');
          whole.append(...bits);
          node.replaceWith(whole);
        } else node.replaceWith(...bits);
      });
    });
  }

  /* ---------- shaders ---------- */
  const VERTEX = `#version 300 es
in vec2 aPosition;
out vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

  const SIM = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform sampler2D uState;
uniform vec2 uSize;
uniform float uDt;
uniform float uTime;
uniform float uDecay;
uniform float uDrag;
uniform vec2 uDrift;
uniform float uTurbulence;
uniform float uSwirl;
uniform vec2 uFrom;
uniform vec2 uTo;
uniform float uRadius;
uniform float uTrail;
uniform float uIdle;
uniform vec2 uVelocity;
uniform vec4 uPuff;
vec2 hash2(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.103, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy) * 2.0 - 1.0;
}
vec3 gradientNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  vec2 du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
  vec2 ga = hash2(i);
  vec2 gb = hash2(i + vec2(1.0, 0.0));
  vec2 gc = hash2(i + vec2(0.0, 1.0));
  vec2 gd = hash2(i + vec2(1.0, 1.0));
  float va = dot(ga, f);
  float vb = dot(gb, f - vec2(1.0, 0.0));
  float vc = dot(gc, f - vec2(0.0, 1.0));
  float vd = dot(gd, f - vec2(1.0, 1.0));
  float k = va - vb - vc + vd;
  float value = va + u.x * (vb - va) + u.y * (vc - va) + u.x * u.y * k;
  vec2 slope = ga + u.x * (gb - ga) + u.y * (gc - ga) + u.x * u.y * (ga - gb - gc + gd) + du * (u.yx * k + vec2(vb, vc) - va);
  return vec3(value, slope);
}
float erf(float x) {
  float x2 = x * x;
  return sign(x) * sqrt(1.0 - exp(-x2 * (1.2732395 + 0.147 * x2) / (1.0 + 0.147 * x2)));
}
vec2 curl(vec2 p) {
  vec3 a = gradientNoise(p * uSwirl + vec2(uTime * 0.11, -uTime * 0.07));
  vec3 b = gradientNoise(p * uSwirl * 2.03 + vec2(-uTime * 0.13, uTime * 0.09) + 17.3);
  vec2 g = a.yz + b.yz * 0.5;
  return vec2(g.y, -g.x);
}
vec4 fetch(vec2 p) {
  if (p.x < 0.0 || p.y < 0.0 || p.x > uSize.x || p.y > uSize.y) return vec4(0.0);
  return texture(uState, p / uSize);
}
void main() {
  vec2 p = gl_FragCoord.xy;
  vec4 here = texture(uState, vUv);
  vec2 flow = here.gb + curl(p) * uTurbulence + uDrift;
  vec4 state = fetch(p - flow * uDt);
  float density = state.r * uDecay;
  vec2 velocity = state.gb * uDrag;

  float sigma = max(uRadius, 0.5);
  vec2 ab = uTo - uFrom;
  float len = length(ab);
  float trail = 0.0;
  if (len > 0.25) {
    vec2 dir = ab / len;
    vec2 ap = p - uFrom;
    float along = dot(ap, dir);
    float across = dot(ap, vec2(-dir.y, dir.x));
    float k = 1.4142136 * sigma;
    trail = exp(-across * across / (2.0 * sigma * sigma)) * 0.5 * (erf(along / k) - erf((along - len) / k));
  }
  vec2 dh = p - uTo;
  float head = exp(-dot(dh, dh) / (2.0 * sigma * sigma));
  density += uTrail * trail + uIdle * uDt * head;
  velocity += (uVelocity - velocity) * clamp(trail * 0.65, 0.0, 1.0);

  if (uPuff.w > 0.0) {
    vec2 d = p - uPuff.xy;
    float r2 = dot(d, d);
    float g = exp(-r2 / (2.0 * uPuff.z * uPuff.z));
    density += uPuff.w * g;
    velocity += (r2 > 0.0001 ? d / sqrt(r2) : vec2(0.0)) * g * uPuff.w * uPuff.z * 2.2;
  }

  fragColor = vec4(clamp(density, 0.0, 6.0), velocity, 1.0);
}`;

  // bicubic reading of a small texture, used by the last two shaders
  const CUBIC = `
vec4 cubic(sampler2D tex, vec2 uv, vec2 size) {
  vec2 st = uv * size - 0.5;
  vec2 i = floor(st);
  vec2 f = st - i;
  vec2 f2 = f * f;
  vec2 f3 = f2 * f;
  vec2 w0 = (1.0 - 3.0 * f + 3.0 * f2 - f3) / 6.0;
  vec2 w1 = (4.0 - 6.0 * f2 + 3.0 * f3) / 6.0;
  vec2 w2 = (1.0 + 3.0 * f + 3.0 * f2 - 3.0 * f3) / 6.0;
  vec2 w3 = f3 / 6.0;
  vec2 g0 = w0 + w1;
  vec2 g1 = w2 + w3;
  vec2 c0 = (i + 0.5 + w1 / g0 - 1.0) / size;
  vec2 c1 = (i + 0.5 + w3 / g1 + 1.0) / size;
  vec4 a = texture(tex, c0) * g0.x + texture(tex, vec2(c1.x, c0.y)) * g1.x;
  vec4 b = texture(tex, vec2(c0.x, c1.y)) * g0.x + texture(tex, c1) * g1.x;
  return a * g0.y + b * g1.y;
}`;

  const SHADE = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform sampler2D uState;
uniform vec2 uSimSize;
uniform vec2 uView;
uniform vec2 uHead;
uniform float uHeadSize;
uniform float uHeadAmount;
uniform float uTime;
uniform vec3 uColor;
uniform float uDetail;
uniform float uNoiseScale;
uniform vec2 uFlow;

float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 m = mat2(0.8776, 0.4794, -0.4794, 0.8776);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = m * p * 2.0;
    a *= 0.5;
  }
  return v;
}
float fbm5(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 m = mat2(0.8776, 0.4794, -0.4794, 0.8776);
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = m * p * 2.0;
    a *= 0.52;
  }
  return v;
}
${CUBIC}
float field(vec2 uv, vec2 p) {
  vec2 d = p - uHead;
  return cubic(uState, uv, uSimSize).r + uHeadAmount * exp(-dot(d, d) / (2.0 * uHeadSize * uHeadSize));
}
void main() {
  vec2 p = vUv * uView;
  float density = field(vUv, p);
  if (density < 0.002) {
    fragColor = vec4(0.0);
    return;
  }
  vec2 step = vec2(1.5) / uSimSize;
  float dx = field(vUv + vec2(step.x, 0.0), p + vec2(step.x * uView.x, 0.0)) - field(vUv - vec2(step.x, 0.0), p - vec2(step.x * uView.x, 0.0));
  float dy = field(vUv + vec2(0.0, step.y), p + vec2(0.0, step.y * uView.y)) - field(vUv - vec2(0.0, step.y), p - vec2(0.0, step.y * uView.y));

  vec2 n = (p + uFlow) * uNoiseScale;
  float t = uTime;
  vec2 q = vec2(fbm(n + t * 0.1), fbm(n + vec2(5.2, 1.3) + t * 0.1));
  vec2 r = vec2(fbm(n + q * 1.8 + vec2(1.7, 9.2) + t * 0.15), fbm(n + q * 1.8 + vec2(8.3, 2.8) + t * 0.15));
  float smoke = fbm5(n + r * 1.1);
  float wisp = pow(smoothstep(0.18, 0.82, smoke), 2.0) * 2.8;
  float body = density * mix(1.0, wisp, uDetail);
  float cloud = body * smoothstep(0.0, 0.32, body) * 1.15;
  if (cloud <= 0.0) {
    fragColor = vec4(0.0);
    return;
  }

  vec3 normal = normalize(vec3(-dx * 2.2, -dy * 2.2, 1.0) + vec3((q - 0.5) * 0.35 * uDetail, 0.0));
  float light = 0.7 + 0.5 * max(dot(normal, normalize(vec3(-0.35, 0.55, 0.75))), 0.0);
  float core = smoothstep(0.7, 2.2, cloud);

  vec3 ink = mix(uColor, uColor * 0.78, core * 0.6) * (1.12 - 0.12 * light);
  fragColor = vec4(ink * cloud, cloud);
}`;

  const DOWN = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform sampler2D uSource;
uniform vec2 uTexel;
uniform float uThreshold;
void main() {
  vec4 a = texture(uSource, vUv + uTexel * vec2(-0.5, -0.5));
  vec4 b = texture(uSource, vUv + uTexel * vec2(0.5, -0.5));
  vec4 c = texture(uSource, vUv + uTexel * vec2(-0.5, 0.5));
  vec4 d = texture(uSource, vUv + uTexel * vec2(0.5, 0.5));
  vec4 color = (a + b + c + d) * 0.25;
  float peak = max(color.r, max(color.g, color.b));
  float keep = peak > 0.0 ? max(peak - uThreshold, 0.0) / peak : 0.0;
  fragColor = color * keep;
}`;

  const BLUR = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform sampler2D uSource;
uniform vec2 uDirection;
void main() {
  vec4 color = texture(uSource, vUv) * 0.181862;
  color += (texture(uSource, vUv + uDirection * 1.423135) + texture(uSource, vUv - uDirection * 1.423135)) * 0.284316;
  color += (texture(uSource, vUv + uDirection * 3.326702) + texture(uSource, vUv - uDirection * 3.326702)) * 0.106598;
  color += (texture(uSource, vUv + uDirection * 5.242989) + texture(uSource, vUv - uDirection * 5.242989)) * 0.018156;
  fragColor = color;
}`;

  const COMPOSITE = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;
uniform sampler2D uShade;
uniform sampler2D uBloom0;
uniform sampler2D uBloom1;
uniform sampler2D uBloom2;
uniform vec2 uShadeSize;
uniform vec3 uWeights;
uniform float uBloom;
uniform float uPresence;
uniform float uGrain;
uniform float uTime;
uniform vec3 uColor;

float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
${CUBIC}
void main() {
  vec4 shade = cubic(uShade, vUv, uShadeSize);
  vec4 bloom = texture(uBloom0, vUv) * uWeights.x + texture(uBloom1, vUv) * uWeights.y + texture(uBloom2, vUv) * uWeights.z;
  float grain = hash(gl_FragCoord.xy + fract(uTime * 7.13) * 91.7) - 0.5;
  float coverage = 1.0 - exp(-(shade.a + bloom.a * uBloom * 0.6) * 0.95);
  coverage = clamp(coverage * uPresence * (1.0 + grain * uGrain * 2.0), 0.0, 1.0);
  vec3 pigment = shade.a > 0.0001 ? clamp(shade.rgb / shade.a, 0.0, 1.0) : uColor;
  fragColor = vec4(pow(pigment, vec3(1.0 / 2.2)) * coverage, coverage);
}`;

  /* ---------- the ghost ---------- */
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const linear = hex => [1, 3, 5].map(i => Math.pow(parseInt(hex.slice(i, i + 2), 16) / 255, 2.2));

  function createGhost(start) {
    const canvas = document.createElement('canvas');
    canvas.className = 'mb-ghost-layer';
    canvas.setAttribute('aria-hidden', 'true');
    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
    if (!gl || !gl.getExtension('EXT_color_buffer_float')) return null;

    const compile = (type, source) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      return shader;
    };
    const vertex = compile(gl.VERTEX_SHADER, VERTEX);
    let broken = false;
    const [sim, shadeP, down, blur, composite] = [SIM, SHADE, DOWN, BLUR, COMPOSITE].map(source => {
      const program = gl.createProgram();
      gl.attachShader(program, vertex);
      gl.attachShader(program, compile(gl.FRAGMENT_SHADER, source));
      gl.bindAttribLocation(program, 0, 'aPosition');
      gl.linkProgram(program);
      const uniforms = {};
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        console.error(gl.getProgramInfoLog(program));
        broken = true;
      } else {
        for (let i = 0; i < gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i++) {
          const info = gl.getActiveUniform(program, i);
          uniforms[info.name] = gl.getUniformLocation(program, info.name);
        }
      }
      return { program, uniforms };
    });
    if (broken) return null;

    gl.bindVertexArray(gl.createVertexArray());
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const createTarget = () => {
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return { texture, framebuffer: gl.createFramebuffer(), width: 0, height: 0 };
    };
    const allocate = (target, width, height) => {
      if (target.width === width && target.height === height) return;
      Object.assign(target, { width, height });
      gl.bindTexture(gl.TEXTURE_2D, target.texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target.texture, 0);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    };

    const sims = [createTarget(), createTarget()];
    const shade = createTarget();
    const downs = [createTarget(), createTarget(), createTarget()];
    const blurs = [createTarget(), createTarget(), createTarget()];

    const view = { width: 1, height: 1, sim: 0.25 };
    const ghost = { x: start.x, y: start.y, vx: 0, vy: 0, px: start.x, py: start.y };
    const pointer = { x: start.x, y: start.y };
    const puffs = [{ ...start }];
    const color = linear(LIME);
    let presence = 0, leaving = false, gone = 0, current = 0, raf = 0, last = performance.now(), clock = 0;

    function resize() {
      const width = innerWidth, height = innerHeight, ratio = Math.min(devicePixelRatio || 1, 2);
      Object.assign(view, { width, height });
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      const scale = Math.min(1, Math.sqrt(6e5 / (width * height)));
      const sw = Math.max(8, Math.round(width * scale)), sh = Math.max(8, Math.round(height * scale));
      allocate(shade, sw, sh);
      let w = Math.max(4, Math.round(sw / 2)), h = Math.max(4, Math.round(sh / 2));
      for (let i = 0; i < 3; i++) {
        allocate(downs[i], w, h);
        allocate(blurs[i], w, h);
        w = Math.max(2, Math.round(w / 2));
        h = Math.max(2, Math.round(h / 2));
      }
      view.sim = Math.min(0.35, 220 / Math.max(width, height));
      const simW = Math.max(16, Math.round(width * view.sim)), simH = Math.max(16, Math.round(height * view.sim));
      sims.forEach(t => allocate(t, simW, simH));
    }

    const pass = (target, program) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.framebuffer : null);
      gl.viewport(0, 0, target ? target.width : canvas.width, target ? target.height : canvas.height);
      gl.useProgram(program.program);
      return program.uniforms;
    };
    const bind = (unit, texture) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
    };
    const draw = () => gl.drawArrays(gl.TRIANGLES, 0, 3);

    function simulate(dt) {
      const src = sims[current], dst = sims[1 - current];
      const scale = view.sim, sigma = SET.size * scale * 0.3;
      const u = pass(dst, sim);
      bind(0, src.texture);
      gl.uniform1i(u.uState, 0);
      gl.uniform2f(u.uSize, dst.width, dst.height);
      gl.uniform1f(u.uDt, dt);
      gl.uniform1f(u.uTime, clock);
      gl.uniform1f(u.uDecay, Math.exp(-dt / (0.12 + SET.trail * 0.022)));
      gl.uniform1f(u.uDrag, Math.exp(-dt * 2.4));
      gl.uniform2f(u.uDrift, 0, SET.drift * 110 * scale);
      gl.uniform1f(u.uTurbulence, SET.turbulence * 70 * scale);
      gl.uniform1f(u.uSwirl, 1 / Math.max(1, SET.size * scale * 2.2));
      gl.uniform2f(u.uFrom, ghost.px * scale, (view.height - ghost.py) * scale);
      gl.uniform2f(u.uTo, ghost.x * scale, (view.height - ghost.y) * scale);
      gl.uniform1f(u.uRadius, sigma);
      gl.uniform1f(u.uTrail, 0.42 * presence);
      gl.uniform1f(u.uIdle, 0.22 * presence);
      gl.uniform2f(u.uVelocity, ghost.vx * scale * 0.5, -ghost.vy * scale * 0.5);
      const puff = puffs.shift();
      if (puff) gl.uniform4f(u.uPuff, puff.x * scale, (view.height - puff.y) * scale, sigma * 1.4, 0.9);
      else gl.uniform4f(u.uPuff, 0, 0, 1, 0);
      draw();
      current = 1 - current;
    }

    function render() {
      let u = pass(shade, shadeP);
      bind(0, sims[current].texture);
      gl.uniform1i(u.uState, 0);
      gl.uniform2f(u.uSimSize, sims[current].width, sims[current].height);
      gl.uniform2f(u.uView, view.width, view.height);
      gl.uniform2f(u.uHead, ghost.x, view.height - ghost.y);
      gl.uniform1f(u.uHeadSize, SET.size * 0.38);
      gl.uniform1f(u.uHeadAmount, 0.8 * presence);
      gl.uniform1f(u.uTime, clock);
      gl.uniform3fv(u.uColor, color);
      gl.uniform1f(u.uDetail, SET.detail);
      gl.uniform1f(u.uNoiseScale, 2.4 / Math.max(20, SET.size * 2.6));
      gl.uniform2f(u.uFlow, 0, -SET.drift * 110 * clock);
      draw();

      let source = shade;
      for (let i = 0; i < 3; i++) {
        u = pass(downs[i], down);
        bind(0, source.texture);
        gl.uniform1i(u.uSource, 0);
        gl.uniform2f(u.uTexel, 1 / source.width, 1 / source.height);
        gl.uniform1f(u.uThreshold, i === 0 ? SET.threshold : 0);
        draw();
        u = pass(blurs[i], blur);
        bind(0, downs[i].texture);
        gl.uniform1i(u.uSource, 0);
        gl.uniform2f(u.uDirection, 1 / downs[i].width, 0);
        draw();
        u = pass(downs[i], blur);
        bind(0, blurs[i].texture);
        gl.uniform1i(u.uSource, 0);
        gl.uniform2f(u.uDirection, 0, 1 / blurs[i].height);
        draw();
        source = downs[i];
      }

      u = pass(null, composite);
      [shade, ...downs].forEach((t, i) => bind(i, t.texture));
      gl.uniform1i(u.uShade, 0);
      gl.uniform1i(u.uBloom0, 1);
      gl.uniform1i(u.uBloom1, 2);
      gl.uniform1i(u.uBloom2, 3);
      gl.uniform2f(u.uShadeSize, shade.width, shade.height);
      const spread = SET.bloomRadius;
      gl.uniform3f(u.uWeights, 1, 0.6 + 0.4 * spread, 0.25 + 0.75 * Math.min(1, spread * spread * 0.5));
      gl.uniform1f(u.uBloom, SET.bloom);
      gl.uniform1f(u.uPresence, presence);
      gl.uniform1f(u.uGrain, SET.grain);
      gl.uniform1f(u.uTime, clock);
      gl.uniform3fv(u.uColor, color);
      draw();
    }

    function frame(now) {
      const dt = clamp((now - last) / 1000 || 0, 0, 0.05);
      last = Math.max(last, now);
      clock += dt;
      const target = leaving ? 0 : 1;
      presence += (target - presence) * (1 - Math.exp(-dt / (leaving ? 0.2 : 0.12)));
      if (leaving && presence < 0.005) return destroy();

      // the ghost floats after the mouse on a spring
      ghost.px = ghost.x;
      ghost.py = ghost.y;
      const stiffness = 520 * Math.pow(1 - SET.inertia, 2) + 26;
      const damping = 2 * Math.sqrt(stiffness) * 0.92;
      const steps = Math.max(1, Math.ceil(dt * 240));
      const h = dt / steps;
      for (let i = 0; i < steps; i++) {
        ghost.vx += (stiffness * (pointer.x - ghost.x) - damping * ghost.vx) * h;
        ghost.vy += (stiffness * (pointer.y - ghost.y) - damping * ghost.vy) * h;
        ghost.x += ghost.vx * h;
        ghost.y += ghost.vy * h;
      }
      simulate(dt);
      render();
      raf = requestAnimationFrame(frame);
    }

    const move = e => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    };
    const down_ = e => {
      move(e);
      puffs.push({ x: e.clientX, y: e.clientY });
    };
    function destroy() {
      clearTimeout(gone);
      cancelAnimationFrame(raf);
      removeEventListener('pointermove', move);
      removeEventListener('pointerdown', down_);
      removeEventListener('resize', resize);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
      if (alive === api) alive = null;
    }

    document.body.append(canvas);
    resize();
    addEventListener('pointermove', move, { passive: true });
    addEventListener('pointerdown', down_, { passive: true });
    addEventListener('resize', resize);
    raf = requestAnimationFrame(frame);

    const api = {
      // the timer also removes it: a slow computer draws too few frames to finish the fade
      leave() { leaving = true; gone = setTimeout(destroy, 1200); },
      stay(spot) { clearTimeout(gone); leaving = false; pointer.x = spot.x; pointer.y = spot.y; puffs.push(spot); },
    };
    return api;
  }

  /* ---------- the spell ---------- */
  let alive = null, timer = 0;

  function cast(spot) {
    if (alive) alive.stay(spot);
    else alive = createGhost(spot);
    if (!alive) return; // no WebGL2: the normal mouse stays
    document.documentElement.classList.add('mb-bewitched');
    clearTimeout(timer);
    timer = setTimeout(() => {
      document.documentElement.classList.remove('mb-bewitched');
      alive?.leave();
    }, DURATION);
  }

  // capture: the word may sit inside a button that stops the click
  document.addEventListener('click', e => {
    if (e.target.closest?.('.mb-witch')) cast({ x: e.clientX, y: e.clientY });
  }, true);

  markWords();
})();
