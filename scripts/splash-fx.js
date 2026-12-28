/**
 * Thin, clear liquid thrown at the glass, for `splash-*` screen effects (thick, opaque things like gravy
 * stay with the drawn splats in screen-fx.js). Water needs light bent through it, which SVG cannot do
 * cheaply, so this one is a small WebGL2 canvas of its own. It never touches Foundry's.
 *
 * Drops are stamped into two height maps: `film`, the wet sheet and trails, which dries off in patches,
 * and `beads`, the drops themselves, redrawn every frame. The last pass lights the sum of the two as a
 * liquid surface: almost clear in the middle, a dark edge above, a bright one below, and glints.
 */

const STEP = 1 / 60;
const MAX_SIDE = 1920; // the canvas is never larger than this on its long side
const MAX_STAMPS = 9000;
const rand = (a, b) => a + Math.random() * (b - a);

/**
 * What can be thrown: `tint` is the liquid's colour, `deep` its darker edge (both [r, g, b], 0 to 1), `fizz`
 * how bubbly it is. Water and wine are ready to use, but no set throws them yet.
 */
export const LIQUIDS = {
  champagne: { tint: [1, 0.86, 0.45], deep: [0.36, 0.24, 0.04], fizz: 1 },
  water: { tint: [0.8, 0.93, 1], deep: [0.06, 0.16, 0.26], fizz: 0 },
  wine: { tint: [0.75, 0.08, 0.2], deep: [0.25, 0, 0.06], fizz: 0 },
};

/** Where it hits: x and y as parts of the screen, size, and delay in seconds. */
const HITS = [[0.5, 0.42, 1.5, 0], [0.2, 0.3, 0.85, 0.13], [0.8, 0.52, 1.05, 0.2], [0.34, 0.7, 0.6, 0.3], [0.68, 0.2, 0.6, 0.36]];

const STAMP_VS = `#version 300 es
in vec4 drop; // x, y, radius, height, in screen pixels
uniform vec2 size;
uniform float scale;
out float tall;
void main() {
  gl_Position = vec4(drop.x / size.x * 2. - 1., 1. - drop.y / size.y * 2., 0., 1.);
  gl_PointSize = max(2., drop.z * 2. * scale);
  tall = drop.w;
}`;

// flat: a sheet with a soft edge; otherwise a round bead
const STAMP_FS = `#version 300 es
precision highp float;
in float tall;
uniform bool flatTop;
out vec4 o;
void main() {
  float d = length(gl_PointCoord * 2. - 1.);
  float k = max(0., 1. - d * d);
  o = vec4(tall * (flatTop ? smoothstep(0., .75, k) : k * sqrt(k)));
}`;

const QUAD_VS = `#version 300 es
out vec2 uv;
void main() {
  uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(uv * 2. - 1., 0., 1.);
}`;

const NOISE = `
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}`;

// multiplies the film by this alpha: uneven, so the sheet opens into holes as it dries
const DRY_FS = `#version 300 es
precision highp float;
in vec2 uv;
uniform vec2 size;
uniform float dt;
out vec4 o;
${NOISE}
void main() {
  vec2 p = uv * size;
  float n = noise(p / 38.) * .65 + noise(p / 13.) * .35;
  o = vec4(0., 0., 0., exp(-dt * mix(.35, 3.6, n * n)));
}`;

const LIGHT_FS = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D film, beads;
uniform vec2 size;
uniform float time;
uniform vec3 tint, deep;
out vec4 o;
${NOISE}
float height(vec2 p) {
  vec2 q = p / size;
  float sheet = texture(film, q).r;
  // slow waves in the sheet, so it catches the light
  sheet *= .7 + .4 * noise(p / 26. + vec2(0., time * 1.8)) + .2 * noise(p / 9. + vec2(time, time * 2.6));
  return sheet + texture(beads, q).r;
}
float wet(float h) { return smoothstep(.1, .2, h); }
void main() {
  vec2 p = uv * size;
  float h = height(p);
  const float e = 1.2;
  vec2 slope = vec2(height(p + vec2(e, 0.)) - height(p - vec2(e, 0.)), height(p + vec2(0., e)) - height(p - vec2(0., e))) / (2. * e);
  vec3 n = normalize(vec3(-slope * 11., 1.));
  float m = wet(h);

  float rim = m * (1. - smoothstep(.16, .42, h)) * smoothstep(.012, .06, length(slope)); // the meniscus: a thin line round every edge

  // over: painted on top of what is below, in premultiplied colour
  float shadow = wet(height(p + vec2(-2., 3.5))) * (1. - m) * .2;
  vec4 c = vec4(0., 0., 0., shadow);
  float body = m * (.07 + .1 * min(h, 1.));
  c = vec4(tint * body, body) + c * (1. - body);
  // the light bends: dark along the upper edge, gathered bright along the lower
  float dark = clamp(rim * (.2 + .4 * smoothstep(-.1, .5, n.y)) + m * .22 * smoothstep(.15, .6, n.y), 0., 1.);
  c = vec4(deep * dark, dark) + c * (1. - dark);
  float glow = m * smoothstep(.12, .7, -n.y) * .5;
  c = vec4(mix(tint, vec3(1.), .6) * glow, glow) + c * (1. - glow);
  float glint = pow(max(dot(n, normalize(vec3(-.4, .5, .76))), 0.), 90.) + .45 * pow(max(dot(n, normalize(vec3(.42, -.5, .76))), 0.), 60.);
  glint = min(1., glint * m * 1.1);
  o = vec4(vec3(glint), glint) + c * (1. - glint);
}`;

// fizz: small rings, only where there is liquid
const FIZZ_VS = `#version 300 es
in vec4 drop;
uniform vec2 size;
uniform float scale;
uniform sampler2D film;
out float show;
void main() {
  vec2 q = vec2(drop.x / size.x, 1. - drop.y / size.y);
  gl_Position = vec4(q * 2. - 1., 0., 1.);
  gl_PointSize = max(3., drop.z * 2. * scale);
  show = drop.w * smoothstep(.12, .3, textureLod(film, q, 0.).r);
}`;
const FIZZ_FS = `#version 300 es
precision highp float;
in float show;
out vec4 o;
void main() {
  vec2 q = gl_PointCoord * 2. - 1.;
  float d = length(q);
  float ring = smoothstep(.45, .8, d) * smoothstep(1., .85, d);
  float spot = smoothstep(.35, 0., length(q - vec2(-.3, -.35)));
  o = vec4(min(1., ring * .7 + spot + .08 * step(d, .9)) * show);
}`;

function program(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(p, s);
  }
  gl.bindAttribLocation(p, 0, "drop");
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "shader link failed");
  const at = {};
  return { p, u: (name) => (at[name] ??= gl.getUniformLocation(p, name)) };
}

/** The liquid itself: where every drop is. Knows nothing about drawing. */
class Splash {
  constructor(w, h, { fizz = 0, style = "crown", flip = Math.random() < 0.5 }) {
    this.t = 0;
    this.fizz = fizz;
    this.flip = flip;
    this.w = w;
    this.h = h;
    this.unit = Math.min(1.5, Math.max(0.6, Math.min(w, h) / 1000));
    this.pools = []; // where the fizz rises
    this.jets = []; // flung outward, wetting the glass behind them
    this.beads = []; // clinging, some of them running down
    this.bubbles = [];
    this.trail = []; // stamps for the film, this step
    this.waiting = [];
    this[style]();
  }

  /** Thrown straight at the glass: ragged crowns that burst outward. */
  crown() {
    for (const [x, y, k, at] of HITS) this.waiting.push({ at, go: () => this.hit(x * this.w, y * this.h, k * this.unit) });
  }

  /** A glassful tossed across the screen: one long sweep of streaks, then a curtain of runs. */
  toss() {
    const { flip } = this;
    const n = 300;
    for (let i = 0; i < n; i++) {
      const u = i / n;
      const px = u * 0.86;
      const x = (flip ? 1 - px : px) * this.w;
      const y = (0.74 - 0.62 * u + 0.3 * u * u) * this.h;
      const lean = -0.62 + u * 0.55;
      const thick = Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.08)) ** 0.7;
      this.waiting.push({ at: 0.07 + u * 0.34, go: () => {
        const a = lean + rand(-0.36, 0.36);
        const off = rand(-1, 1) * (45 + 75 * u) * thick * this.unit;
        this.jet(x + rand(-14, 14), y + off, flip ? Math.PI - a : a, rand(60, 130 + 260 * Math.random() ** 3) * this.unit, rand(4, 15) * (1 - Math.abs(off) / (190 * this.unit)) * this.unit, rand(0.2, 0.38), 0.3);
        // what the sheet cannot hold gathers along its lower edge and runs
        if (i % 5 === 0) this.bead(x + rand(-20, 20), y + rand(20, 80) * thick * this.unit, rand(4, 8.5) * this.unit, 0.25, true);
        for (let k = 0; k < 2; k++) {
          const b = lean + rand(-0.7, 0.7);
          this.streak(x, y, flip ? Math.PI - b : b, rand(90, 380) * this.unit, (1.3 + 5 * Math.random() ** 2.5) * this.unit);
        }
        if (i % 26 === 13) this.pools.push({ x: x + (flip ? -60 : 60), y: y - 20, k: 0.9 * this.unit, until: this.t + 1.8 });
      } });
    }
  }

  /** A shaken bottle: a cone of drops of every size peppers the glass, gathers and runs. */
  spray() {
    const [cx, cy] = [this.w * rand(0.44, 0.56), this.h * 0.5];
    for (let i = 0; i < 1100; i++) {
      const a = rand(0, 6.283);
      const d = Math.random() ** 0.72;
      const x = cx + Math.cos(a) * d * this.w * 0.46;
      const y = cy + Math.sin(a) * d * this.h * 0.46;
      const near = 1 - d;
      const r = (1.3 + 9 * Math.random() ** 4.5 + 6 * near * Math.random() ** 2) * this.unit;
      this.waiting.push({ at: d * 0.4 + rand(0, 0.35), go: () => {
        if (r > 2.6 && Math.random() < 0.4) this.streak(cx, cy, Math.atan2(y - cy, x - cx), Math.hypot(x - cx, y - cy), r * 0.8);
        else this.bead(x, y, r, 0, r > 4.5 && Math.random() < 0.6);
      } });
    }
    for (let i = 0; i < 4; i++) {
      const [x, y] = [cx + rand(-0.17, 0.17) * this.w, cy + rand(-0.2, 0.14) * this.h];
      this.waiting.push({ at: i * 0.07, go: () => this.hit(x, y, rand(0.35, 0.6) * this.unit, 0.4) });
    }
  }

  hit(x, y, k, spray = 1) {
    this.pools.push({ x, y, k, until: this.t + 1.6 });
    // it never lands square: one side is thrown further
    const lean = rand(0, 6.283);
    const count = Math.round(100 + 30 * k);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * 6.283 + rand(-0.05, 0.05);
      const push = 1 + 0.38 * Math.cos(a - lean);
      const reach = (rand(46, 92) + 150 * Math.random() ** 5) * push * k;
      this.jet(x, y, a, reach, rand(8, 13) * k, rand(0.16, 0.3), 0.14);
    }
    for (let i = 0; i < 95 * k * spray; i++) {
      const a = rand(0, 6.283);
      const d = (85 + 210 * Math.random() ** 1.7) * (1 + 0.38 * Math.cos(a - lean)) * k;
      this.streak(x, y, a, d, (1.2 + 4.2 * Math.random() ** 2.5) * Math.sqrt(k));
    }
  }

  /** Liquid flung from (x, y) along `a`, thinning as it goes; `beads` is how often its end gathers into a drop. */
  jet(x, y, a, reach, r, ms, beads, age = 0) {
    this.jets.push({ x, y, from: [x, y], a, reach, r, ms, beads, age, now: r, tall: rand(0.24, 0.6) });
  }

  /** A drop that lands `d` away from (x, y) and smears a little further the same way. */
  streak(x, y, a, d, r) {
    const smear = r * rand(1, 6);
    this.jet(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.9, a, smear, r, rand(0.05, 0.1), 0.75, -d / (2600 * this.unit));
  }

  bead(x, y, r, wait = 0, runs = false) {
    this.beads.push({ x, y, r, wait, runs, v: 0, hold: rand(0.1, 0.9), sway: rand(0, 6.28), left: 0 });
  }

  step(dt) {
    this.t += dt;
    this.trail.length = 0;
    this.waiting = this.waiting.filter((s) => (s.at <= this.t ? (s.go(), false) : true));

    this.jets = this.jets.filter((j) => {
      j.age += dt;
      if (j.age < 0) return true; // still in the air
      const u = Math.min(1, j.age / j.ms);
      const far = j.reach * (1 - (1 - u) ** 2.4);
      const [px, py] = [j.x, j.y];
      j.x = j.from[0] + Math.cos(j.a) * far;
      j.y = j.from[1] + Math.sin(j.a) * far * 0.9 + 0.12 * j.reach * u * u;
      j.now = Math.max(1.3, j.r * (1 - 0.68 * u));
      const parts = Math.max(1, Math.ceil(Math.hypot(j.x - px, j.y - py) / (j.now * 0.45)));
      for (let i = 1; i <= parts; i++) this.trail.push([px + ((j.x - px) * i) / parts, py + ((j.y - py) * i) / parts, j.now * 1.25, j.tall]);
      if (u < 1) return true;
      if (Math.random() < j.beads) {
        const r = Math.min(9 * this.unit, j.now * rand(0.9, 1.7));
        this.bead(j.x, j.y, r, 0, r > 2.8 && Math.random() < 0.6);
      }
      return false;
    });

    this.gather();
    for (const b of this.beads) {
      if (b.wait > 0) { b.wait -= dt; continue; }
      if (!b.runs) continue;
      if ((b.hold -= dt) > 0) continue;
      // stick and slip: speeds up, then catches on the glass for a moment
      b.v += (90 + b.r * 34) * dt;
      b.v *= 1 - 1.5 * dt;
      if (Math.random() < 0.9 * dt) { b.v *= 0.15; b.hold = rand(0.04, 0.22); }
      const was = b.y;
      b.y += b.v * dt;
      b.sway += dt * 3;
      b.x += Math.sin(b.sway) * b.v * 0.09 * dt;
      for (let y = was; y < b.y; y += Math.max(1, b.r * 0.4)) this.trail.push([b.x, y, b.r * 0.72, 0.36]);
      b.left += b.y - was;
      if (b.left > b.r * 9) {
        b.left = rand(-b.r * 4, 0);
        this.beads.push({ x: b.x + rand(-1, 1), y: b.y - b.r * 2.4, r: b.r * rand(0.22, 0.4), wait: 0, runs: false });
        b.r *= 0.96;
      }
    }
    // small ones dry up
    this.beads = this.beads.filter((b) => (b.wait > 0 || (b.r -= dt * (b.runs ? 0.25 : 0.55)) > 0.9) && b.y < this.h + 40);

    if (this.fizz) {
      for (const s of this.pools) {
        if (s.until < this.t) continue;
        for (let n = 70 * s.k * this.fizz * dt; n > Math.random(); n--) {
          const a = rand(0, 6.283);
          const d = Math.sqrt(Math.random()) * 85 * s.k;
          this.bubbles.push({ x: s.x + Math.cos(a) * d, y: s.y + Math.sin(a) * d, r: rand(1.6, 4.2) * this.unit, age: 0, life: rand(0.4, 1.1), sway: rand(0, 6.28) });
        }
      }
      this.bubbles = this.bubbles.filter((b) => {
        b.age += dt;
        b.y -= (26 + b.r * 9) * dt;
        b.x += Math.sin(b.sway + b.age * 9) * 9 * dt;
        return b.age < b.life;
      });
    }
  }

  /** Running drops swallow the ones they touch. */
  gather() {
    for (const b of this.beads) {
      if (!b.runs || b.v < 15) continue;
      for (const o of this.beads) {
        if (o === b || o.runs || o.wait > 0 || o.r <= 0) continue;
        const reach = b.r + o.r * 0.6;
        if (Math.abs(o.x - b.x) > reach || o.y < b.y - b.r || o.y - b.y > reach) continue;
        b.r = Math.min(11 * this.unit, Math.cbrt(b.r ** 3 + o.r ** 3));
        o.r = 0;
      }
    }
  }

  drops() {
    const out = this.jets.filter((j) => j.age > 0).map((j) => [j.x, j.y, j.now * 1.2, 0.4]);
    for (const b of this.beads) {
      if (b.wait > 0) continue;
      const tall = Math.min(0.95, 0.42 + b.r * 0.035);
      out.push([b.x, b.y, b.r * 1.35, tall]);
      // a running bead is a teardrop: a narrower tail above it
      if (b.runs && b.v > 20) out.push([b.x, b.y - b.r * 0.9, b.r * 0.95, tall * 0.55]);
    }
    return out;
  }

  fizzing() {
    return this.bubbles.map((b) => [b.x, b.y, b.r, Math.min(1, b.age * 8, (b.life - b.age) * 8) * 0.8]);
  }
}

/**
 * Throws a splash at the glass, drawn in a canvas put into `root`, until `root` leaves the page.
 * The liquid is one of LIQUIDS (or its like); `style` is how it is thrown: "crown", "toss" or "spray";
 * `flip` makes a toss go from right to left (either way when left out).
 * Returns false, having added nothing, when this browser cannot draw it.
 */
export function playSplash(root, w, h, { tint, deep, fizz, style, flip }) {
  const canvas = document.createElement("canvas");
  const scale = Math.min(window.devicePixelRatio || 1, MAX_SIDE / Math.max(w, h));
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false, premultipliedAlpha: true });
  if (!gl) return false;
  const release = () => gl.getExtension("WEBGL_lose_context")?.loseContext();
  let draw;
  try {
    draw = painter(gl, canvas, w, h, scale, { tint, deep });
  } catch (err) {
    console.warn("dicey | splash effect not available", err);
    release();
    return false;
  }

  root.prepend(canvas);
  const splash = new Splash(w, h, { fizz, style, flip });
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    // held still: the splash as it looks just after it lands
    for (let t = 0; t < 0.85; t += STEP) { splash.step(STEP); draw.wet(splash); }
    draw.show(splash);
    const wait = setInterval(() => { if (!canvas.isConnected) { clearInterval(wait); release(); } }, 500);
    return true;
  }
  let last = performance.now();
  let owed = 0;
  const frame = (now) => {
    if (!canvas.isConnected) return release();
    // a slow frame is caught up, up to a point; after that the splash just runs slower
    owed = Math.min(owed + Math.max(0, now - last) / 1000, STEP * 6);
    last = now;
    for (; owed >= STEP; owed -= STEP) { splash.step(STEP); draw.wet(splash); }
    draw.show(splash);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  return true;
}

/** The WebGL side: `wet(splash)` adds one step to the film, `show(splash)` draws the frame. */
function painter(gl, canvas, w, h, scale, { tint, deep }) {
  // height maps need more than 8 bits, or the slopes come out in steps
  if (!gl.getExtension("EXT_color_buffer_float") && !gl.getExtension("EXT_color_buffer_half_float")) throw new Error("no float targets");
  const stamp = program(gl, STAMP_VS, STAMP_FS);
  const dry = program(gl, QUAD_VS, DRY_FS);
  const light = program(gl, QUAD_VS, LIGHT_FS);
  const fizz = program(gl, FIZZ_VS, FIZZ_FS);

  const target = () => {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, canvas.width, canvas.height);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error("no half-float target");
    gl.clear(gl.COLOR_BUFFER_BIT);
    return { tex, fb };
  };
  gl.clearColor(0, 0, 0, 0);
  const film = target();
  const beads = target();
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.enable(gl.BLEND);

  const data = new Float32Array(MAX_STAMPS * 4);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);

  const use = (prog) => {
    gl.useProgram(prog.p);
    gl.uniform2f(prog.u("size"), w, h);
    gl.uniform1f(prog.u("scale"), scale);
  };
  const points = (list) => {
    const n = Math.min(list.length, MAX_STAMPS);
    if (!n) return;
    for (let i = 0; i < n; i++) data.set(list[i], i * 4);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n * 4);
    gl.enableVertexAttribArray(0);
    gl.drawArrays(gl.POINTS, 0, n);
    gl.disableVertexAttribArray(0);
  };
  const texture = (unit, tex) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); };
  const over = () => { gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); };
  texture(0, null);

  return {
    wet(splash) {
      texture(0, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, film.fb);
      gl.blendEquation(gl.FUNC_ADD);
      gl.blendFunc(gl.ZERO, gl.SRC_ALPHA);
      use(dry);
      gl.uniform1f(dry.u("dt"), STEP);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.blendEquation(gl.MAX);
      use(stamp);
      gl.uniform1i(stamp.u("flatTop"), 1);
      points(splash.trail);
    },
    show(splash) {
      texture(1, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, beads.fb);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.blendEquation(gl.MAX);
      use(stamp);
      gl.uniform1i(stamp.u("flatTop"), 0);
      points(splash.drops());

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.clear(gl.COLOR_BUFFER_BIT);
      over();
      texture(0, film.tex);
      texture(1, beads.tex);
      use(light);
      gl.uniform1i(light.u("film"), 0);
      gl.uniform1i(light.u("beads"), 1);
      gl.uniform1f(light.u("time"), splash.t);
      gl.uniform3fv(light.u("tint"), tint);
      gl.uniform3fv(light.u("deep"), deep);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      use(fizz);
      gl.uniform1i(fizz.u("film"), 0);
      points(splash.fizzing());
    },
  };
}
