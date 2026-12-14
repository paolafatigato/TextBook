// Room missions, the bedroom (#hm-room): sunlight through a window with swaying leaf shadows, which moves
// with the mouse inside the room. The look follows the "Window Light" of the Unicorn Studio scene
// "Wall Gallery"; this is our own shader, on a canvas clipped by the room box. Screen only.
(() => {
  const room = document.getElementById('hm-room');
  if (!room) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'hm-light';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false });
  if (!gl) return;

  const VERT = 'attribute vec2 a; varying vec2 uv; void main(){ uv = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }';
  const FRAG = `
precision mediump float;
varying vec2 uv;
uniform float uTime, uAspect;
uniform vec2 uSun;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }

// one layer of leaves: a soft long ellipse in some cells of a grid, each swaying on its own
float leaves(vec2 p, float size, float seed){
  vec2 g = p / size, id = floor(g), f = fract(g);
  float m = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 o = vec2(float(x), float(y));
    vec2 c = id + o + seed;
    float h = hash(c);
    if (h < .42) continue;
    vec2 d = f - o - vec2(hash(c + 1.7), hash(c + 4.2));
    d -= .16 * vec2(sin(uTime * .9 + h * 40.), cos(uTime * .7 + h * 23.));
    d = rot(.6 + (hash(c + 9.1) - .5) * 1.4 + .18 * sin(uTime * 1.1 + h * 30.)) * d;
    m = max(m, 1. - smoothstep(.3, 1.15, length(d * vec2(1., 2.3))));
  }
  return m;
}

void main(){
  // p: the room with its height = 1, y going up
  vec2 p = vec2(uv.x * uAspect, uv.y);
  // the patch of light on the wall: centred on the sun, leaning like a low window
  vec2 q = p - uSun;
  q = rot(-.5) * q;
  q.x += q.y * .22;

  // the window: two panes across, three up
  vec2 half_ = vec2(.58, .44);
  float soft = .035;
  float win = (1. - smoothstep(half_.x - soft, half_.x + soft, abs(q.x)))
            * (1. - smoothstep(half_.y - soft, half_.y + soft, abs(q.y)));
  float barX = smoothstep(.012, .06, abs(q.x));
  float barY = smoothstep(.012, .06, abs(abs(q.y) - half_.y / 3.));
  float light = win * barX * barY;

  // leaves between the sun and the window
  float wind = .018 * sin(uTime * .6 + p.y * 3.);
  vec2 l = p + vec2(wind, wind * .5);
  float shade = max(leaves(l, .16, 0.), leaves(l + .37, .11, 7.) * .8);
  light *= 1. - .82 * shade;

  vec3 col = mix(vec3(.845, .835, .87), vec3(1., .99, .95), light);
  col += vec3(.035, .008, -.03) * 4. * light * (1. - light);   // warm edge of the light
  gl_FragColor = vec4(min(col, 1.), 1.);
}`;

  const shader = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(prog, 'a');
  gl.enableVertexAttribArray(a);
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const uTime = gl.getUniformLocation(prog, 'uTime');
  const uAspect = gl.getUniformLocation(prog, 'uAspect');
  const uSun = gl.getUniformLocation(prog, 'uSun');

  room.append(canvas);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const HOME = { x: .6, y: .56 };   // where the light rests, as a fraction of the room
  const TRACK = .17;                // how far it follows the mouse
  const target = { ...HOME }, sun = { ...HOME };
  let visible = false, frame = 0, last = 0;

  function draw(now) {
    frame = 0;
    const dt = Math.min(.05, (now - last) / 1000 || .016);
    last = now;
    const k = 1 - Math.exp(-dt * 3);   // a little momentum
    sun.x += (target.x - sun.x) * k;
    sun.y += (target.y - sun.y) * k;
    const w = room.clientWidth, h = room.clientHeight;
    if (w && h) {
      const d = Math.min(devicePixelRatio || 1, 1.5);
      const cw = Math.round(w * d), ch = Math.round(h * d);
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; gl.viewport(0, 0, cw, ch); }
      gl.uniform1f(uTime, still.matches ? 0 : now / 1000);
      gl.uniform1f(uAspect, w / h);
      gl.uniform2f(uSun, sun.x * w / h, sun.y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    const moving = Math.abs(target.x - sun.x) + Math.abs(target.y - sun.y) > .001;
    if (visible && (!still.matches || moving)) wake();
  }
  function wake() { if (!frame) frame = requestAnimationFrame(draw); }

  room.addEventListener('pointermove', e => {
    const r = room.getBoundingClientRect();
    target.x = HOME.x + ((e.clientX - r.left) / r.width - .5) * TRACK * 2;
    target.y = HOME.y - ((e.clientY - r.top) / r.height - .5) * TRACK * 2;
    wake();
  });
  room.addEventListener('pointerleave', () => { Object.assign(target, HOME); wake(); });

  // it only runs while the room is on screen
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) wake(); }).observe(room);
  new ResizeObserver(wake).observe(room);
})();
