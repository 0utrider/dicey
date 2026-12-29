import { el, falling, rand, starPath } from "./screen-fx.js";

/**
 * Screen effects of the Mardi Gras and Valentine's sets, listed in screen-fx.js:
 *
 *   mardi-beads     strings of beads and doubloons thrown from the floats
 *   mardi-break     a string of beads snaps, and the beads bounce away
 *   hero-jester     a jester's mask with a three-horned cap and bells
 *   rose-petals     red rose petals drifting down; rose-petals-black the same for I Hate Valentine's
 *   candy-rain      candy hearts with sweet words; candy-crush: a few rude ones, crushed to powder
 *   heart-break, -black  a glass heart cracks and falls apart: red, or black with a red rim
 *   hero-rose       a rose opens in the middle of the screen
 */

const f1 = (n) => n.toFixed(1);
const PURPLE = "#7a2fc0", GREEN = "#1f9d4a", GOLD = "#f2b91f";
const PARADE = [["#c89cf5", PURPLE, "#32105c"], ["#8ff0ae", GREEN, "#07401b"], ["#fff3b0", GOLD, "#8a5a08"]];

function radial(defs, id, stops, attrs = {}) {
  const g = el("radialGradient", { id, cx: "0.35", cy: "0.3", r: "0.8", ...attrs }, defs);
  stops.forEach(([offset, colour, opacity = 1]) => el("stop", { offset, "stop-color": colour, "stop-opacity": opacity }, g));
}
const paradeDefs = (svg) => {
  const defs = el("defs", {}, svg);
  PARADE.forEach(([hi, mid, low], i) => radial(defs, `dicey-bead-${i}`, [[0, "#ffffff"], [0.16, hi], [0.55, mid], [1, low]]));
  return defs;
};

// ---- Mardi Gras ----

const CROWN = "M-10,7 L10,7 L12,-7 L5,0 L0,-10 L-5,0 L-12,-7 Z";

function necklace(parent, k, colour) {
  const sway = el("g", { class: "dicey-sway", style: `--s:${rand(0.6, 1.1).toFixed(2)}s` }, parent);
  const n = 26, rx = 34 * k, ry = 58 * k, bend = rand(-0.35, 0.35);
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n;
    const y = Math.sin(a) * ry;
    el("circle", { cx: f1(Math.cos(a) * rx * (1 + 0.25 * Math.sin(a)) + bend * y), cy: f1(y), r: f1((i % 5 ? 5.4 : 7.4) * k), fill: `url(#dicey-bead-${colour})` }, sway);
  }
}
function doubloon(parent, r, colour) {
  const [hi, mid, low] = PARADE[colour];
  const flip = el("g", { class: "dicey-flip", style: `--f:${rand(0.5, 0.95).toFixed(2)}s` }, parent);
  el("circle", { cx: r * 0.14, r, fill: low }, flip);
  el("circle", { r, fill: mid }, flip);
  el("circle", { r: r * 0.82, fill: "none", stroke: hi, "stroke-width": r * 0.08 }, flip);
  el("path", { d: CROWN, fill: hi, transform: `scale(${(r / 20).toFixed(2)})` }, flip);
}
export function beads(svg, w, h) {
  paradeDefs(svg);
  falling(svg, w, h, 30, (g, i) => doubloon(g, rand(13, 21), i % 3), { fall: [2, 3], delay: 1.4, drift: 120 });
  falling(svg, w, h, 18, (g, i) => necklace(g, rand(0.8, 1.35), i % 3), { fall: [2.2, 3.2], delay: 1.2, drift: 180, spin: 220 });
}

/** Runs `step(dt)` in small even steps while the effect shows; with reduced motion only up to `pose` seconds, then holds. */
function simulate(svg, step, show, pose) {
  const STEP = 1 / 120;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    for (let t = 0; t < pose; t += STEP) step(STEP, t);
    return show();
  }
  let last = performance.now(), time = 0, owed = 0;
  const frame = (now) => {
    if (!svg.isConnected) return;
    owed += Math.min(0.1, (now - last) / 1000);
    last = now;
    for (; owed >= STEP; owed -= STEP, time += STEP) step(STEP, time);
    show();
    requestAnimationFrame(frame);
  };
  show();
  requestAnimationFrame(frame);
}

/** A long string of beads swings from the top, snaps, and the beads run off and bounce along the foot of the screen. */
export function beadsBreak(svg, w, h) {
  paradeDefs(svg);
  const SNAP = 0.85, r = Math.max(9, Math.min(w, h) * 0.017), n = 46, half = n / 2;
  const thread = el("path", { fill: "none", stroke: "#efe2c0", "stroke-width": 2 }, svg);
  const wide = Math.min(w * 0.3, 330), deep = h * 0.56;
  // evenly spaced along the curve, not across it
  const curve = Array.from({ length: 401 }, (_, i) => [i / 200 - 1, 0]);
  const at = (s) => [w / 2 + s * wide, deep * (1 - Math.abs(s) ** 2.4)];
  for (let i = 1; i < curve.length; i++) curve[i][1] = curve[i - 1][1] + Math.hypot(at(curve[i][0])[0] - at(curve[i - 1][0])[0], at(curve[i][0])[1] - at(curve[i - 1][0])[1]);
  const list = Array.from({ length: n }, (_, i) => {
    const s = curve.find((c) => c[1] >= ((i + 0.5) / n) * curve.at(-1)[1])[0];
    return { s, home: at(s), x: 0, y: 0, vx: 0, vy: 0, size: r * (i % 6 ? 1 : 1.35), node: el("circle", { r: f1(r * (i % 6 ? 1 : 1.35)), fill: `url(#dicey-bead-${i % 3})` }, svg) };
  });
  const place = (b, t) => {
    const swing = Math.sin(t * 5.2) * 0.07 * (1 - t / 2);
    b.x = b.home[0] + b.home[1] * swing;
    b.y = b.home[1] - (deep + 60) * Math.max(0, 1 - t / 0.35) ** 2;
  };
  let loose = false;
  simulate(svg, (dt, t) => {
    if (t < SNAP) return list.forEach((b) => place(b, t));
    if (!loose) {
      loose = true;
      thread.remove();
      // the string parts at the bottom, so the lowest beads fly furthest
      list.forEach((b, i) => {
        const near = 1 - Math.abs(b.s);
        b.vx = Math.sign(b.s || 1) * rand(80, 420) * near + rand(-150, 150);
        b.vy = -rand(60, 560) * near;
        b.wait = Math.abs(i - half) * 0.012;
      });
    }
    for (const b of list) {
      if ((b.wait -= dt) > 0) continue;
      b.vy += 2100 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      const floor = h - b.size - 6;
      if (b.y > floor) {
        b.y = floor;
        b.vy = Math.abs(b.vy) > 90 ? -b.vy * 0.52 : 0;
        b.vx = b.vx * 0.86 + (b.vy ? rand(-40, 40) : 0);
      }
    }
  }, () => {
    for (const b of list) {
      b.node.setAttribute("cx", f1(b.x));
      b.node.setAttribute("cy", f1(b.y));
    }
    if (!loose) thread.setAttribute("d", `M${list.map((b) => `${f1(b.x)},${f1(b.y)}`).join(" L")}`);
  }, 1.6);
}

export function jester(svg, w, h) {
  const defs = paradeDefs(svg);
  PARADE.forEach(([hi, mid, low], i) => {
    const g = el("linearGradient", { id: `dicey-foil-${i}`, x1: 0, y1: 0, x2: 1, y2: 1 }, defs);
    [[0, hi], [0.28, mid], [0.5, low], [0.68, mid], [0.84, hi], [1, mid]].forEach(([offset, c]) => el("stop", { offset, "stop-color": c }, g));
  });
  const k = Math.min(w, h) / 620;
  const at = el("g", { transform: `translate(${f1(w / 2)} ${f1(h * 0.42)}) scale(${k.toFixed(3)})` }, svg);
  const rays = el("g", { class: "dicey-hero-rays" }, at);
  for (let i = 0; i < 18; i++) {
    const a = (Math.PI * 2 * i) / 18, r = i % 2 ? 250 : 350;
    el("path", { d: `M0,0 L${f1(Math.cos(a - 0.07) * r)},${f1(Math.sin(a - 0.07) * r)} L${f1(Math.cos(a + 0.07) * r)},${f1(Math.sin(a + 0.07) * r)} Z`, fill: PARADE[i % 3][1], opacity: 0.4 }, rays);
  }
  const mask = el("g", { class: "dicey-hero-star", style: "--glow:#f2b91f" }, at);
  const trim = { stroke: "#ffe48a", "stroke-width": 5, "stroke-linejoin": "round" };
  const bell = (x, y) => {
    const b = el("g", { transform: `translate(${x} ${y})` }, mask);
    el("circle", { r: 17, fill: "url(#dicey-bead-2)" }, b);
    el("path", { d: "M-9,5 H9 M0,5 V13", stroke: "#6b4205", "stroke-width": 3.5, "stroke-linecap": "round" }, b);
  };
  // cap: two drooping horns, one up the middle
  el("path", { d: "M-20,-30 C-60,-150 -170,-170 -214,-52 C-170,-96 -138,-76 -118,-14 Z", fill: "url(#dicey-foil-0)", ...trim }, mask);
  el("path", { d: "M20,-30 C60,-150 170,-170 214,-52 C170,-96 138,-76 118,-14 Z", fill: "url(#dicey-foil-1)", ...trim }, mask);
  el("path", { d: "M-74,-34 C-44,-96 -30,-150 0,-212 C30,-150 44,-96 74,-34 Z", fill: "url(#dicey-foil-2)", ...trim }, mask);
  bell(-214, -40); bell(214, -40); bell(0, -220);
  // the mask, half and half
  el("path", { d: "M0,-34 C-46,-58 -112,-52 -142,-18 C-150,44 -108,84 -58,74 C-30,68 -14,46 0,34 Z", fill: "url(#dicey-foil-1)", ...trim }, mask);
  el("path", { d: "M0,-34 C46,-58 112,-52 142,-18 C150,44 108,84 58,74 C30,68 14,46 0,34 Z", fill: "url(#dicey-foil-0)", ...trim }, mask);
  for (const s of [-1, 1]) {
    el("path", { d: "M26,14 C42,-14 86,-16 106,4 C92,34 46,40 26,14 Z", transform: `scale(${s} 1)`, fill: "#0a0312", stroke: "#ffe48a", "stroke-width": 4 }, mask);
    el("path", { d: starPath(4, 12, 0.4), transform: `translate(${s * 68} -31)`, fill: "#ffe48a" }, mask);
  }
  for (let i = 0; i < 30; i++) {
    const a = rand(0, Math.PI * 2), d = rand(200, 390);
    const p = el("g", { transform: `translate(${f1(Math.cos(a) * d)} ${f1(Math.sin(a) * d * 0.8)})` }, at);
    el("path", { d: starPath(4, rand(7, 17), 0.24), fill: PARADE[i % 3][0], class: "dicey-twinkle", style: `--sd:${rand(0.2, 1.8).toFixed(2)}s` }, p);
  }
}

// ---- Valentine's ----

const PETAL = "M0,20 C-20,10 -24,-12 -9,-19 C-4,-21 -1,-17 0,-15 C1,-17 4,-21 9,-19 C24,-12 20,10 0,20 Z";
export const RED = { reds: [["#ff6a7e", "#8f0820"], ["#f23a55", "#6e0418"], ["#ff93a2", "#b01632"]], vein: "rgba(80,0,16,.35)" };
export const BLACK = { reds: [["#3a3038", "#060406"], ["#2a2228", "#020102"], ["#5a0a1a", "#0c0205"]], vein: "rgba(224,16,44,.55)" };

export function petals(svg, w, h, { reds, vein }) {
  const defs = el("defs", {}, svg);
  reds.forEach(([hi, low], i) => radial(defs, `dicey-petal-${i}`, [[0, hi], [1, low]], { cx: "0.5", cy: "0.15", r: "0.95" }));
  falling(svg, w, h, 54, (g, i) => {
    const sway = el("g", { class: "dicey-sway", style: `--s:${rand(0.9, 1.7).toFixed(2)}s` }, g);
    const flip = el("g", { class: "dicey-petal-turn", style: `--f:${rand(1.4, 2.8).toFixed(2)}s` }, sway);
    const s = rand(0.8, 1.7).toFixed(2);
    el("path", { d: PETAL, fill: `url(#dicey-petal-${i % 3})`, transform: `scale(${s})` }, flip);
    el("path", { d: "M0,17 C-1,6 0,-4 0,-12 M0,12 C-6,4 -10,-2 -12,-8 M0,12 C6,4 10,-2 12,-8", fill: "none", stroke: vein, "stroke-width": 1.2, transform: `scale(${s})` }, flip);
  }, { fall: [3.2, 4.8], delay: 1.4, drift: 170, spin: 200 });
}

const HEART = "M0,150 C-60,96 -160,40 -160,-46 C-160,-112 -110,-146 -66,-140 C-34,-136 -10,-114 0,-88 C10,-114 34,-136 66,-140 C110,-146 160,-112 160,-46 C160,40 60,96 0,150 Z";
/** Glass from the middle out, its rim, and the cracks. */
export const RED_GLASS = { glass: [[0, "#ffd3da", 0.95], [0.25, "#ff5470", 0.88], [0.7, "#b30a2c", 0.86], [1, "#5e0216", 0.95]], rim: "#ffc2cc", crack: "#fff", shine: 0.8 };
export const BLACK_GLASS = { glass: [[0, "#6a6470", 0.96], [0.25, "#2c2830", 0.95], [0.7, "#0c0a0e", 0.95], [1, "#020102", 0.97]], rim: "#e0102c", crack: "#ff3a52", shine: 0.55 };
export function heartBreak(svg, w, h, { glass, rim, crack, shine }) {
  const defs = el("defs", {}, svg);
  radial(defs, "dicey-heart-glass", glass);
  const k = Math.min(w, h) / 620;
  const at = el("g", { transform: `translate(${f1(w / 2)} ${f1(h * 0.42)}) scale(${k.toFixed(3)})` }, svg);
  const beat = el("g", { class: "dicey-heart" }, at);
  // cracks run out from one point; the pieces are the wedges between them
  const hub = [12, -34], n = 9, cracks = [];
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * (i + rand(-0.22, 0.22))) / n - Math.PI / 2;
    const line = [hub];
    for (const r of [60, 130, 330]) {
      const b = a + rand(-0.13, 0.13);
      line.push([hub[0] + Math.cos(b) * r, hub[1] + Math.sin(b) * r]);
    }
    cracks.push({ a, line });
  }
  const text = (l) => l.map((p) => p.map(f1).join(",")).join(" L");
  cracks.forEach(({ a, line }, i) => {
    const next = cracks[(i + 1) % n];
    const id = `dicey-shard-${i}`;
    el("path", { d: `M${text(line)} L${text([...next.line].reverse())} Z` }, el("clipPath", { id }, defs));
    const mid = a + Math.PI / n;
    const shard = el("g", { class: "dicey-shard", style: `--x:${f1(Math.cos(mid) * rand(70, 170))}px;--y:${f1(Math.sin(mid) * 60)}px;--r:${f1(rand(-130, 130))}deg` }, beat);
    const piece = el("g", { "clip-path": `url(#${id})` }, shard);
    el("path", { d: HEART, fill: "url(#dicey-heart-glass)", stroke: rim, "stroke-width": 5 }, piece);
    el("path", { d: "M-128,-54 C-126,-96 -98,-116 -70,-114", fill: "none", stroke: `rgba(255,255,255,${shine})`, "stroke-width": 14, "stroke-linecap": "round" }, piece);
  });
  const shape = el("clipPath", { id: "dicey-heart-shape" }, defs);
  el("path", { d: HEART }, shape);
  const lines = el("g", { "clip-path": "url(#dicey-heart-shape)", class: "dicey-cracks" }, beat);
  cracks.forEach(({ line }) => el("path", { d: `M${text(line)}`, pathLength: 1, fill: "none", stroke: crack, "stroke-width": 3.5, "stroke-linejoin": "round", class: "dicey-crack" }, lines));
}

// ---- Candy Hearts ----

const CANDY = [["#ffc4da", "#e58bb0"], ["#c9f0d6", "#8cc9a2"], ["#ffeaa8", "#dcbb5e"], ["#dccbfa", "#a88fdc"], ["#fff6ef", "#d9c3b6"], ["#ffd2b0", "#e0a071"]];
const SWEET = ["BE MINE", "NAT 20", "CUTIE", "HUG ME", "LUV U", "ROLL ME", "XOXO", "CRIT ME", "SWEET PEA", "MY HERO", "U + ME", "SMOOCH"];
const SOUR = ["YOU STINK", "EW, NO", "AS IF", "GO AWAY", "NOPE", "IT'S YOU", "WHO DIS", "BYE NOW"];
const mixed = (list) => list.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
const CHALK = "M0,46 C-24,32 -56,12 -56,-16 C-56,-38 -38,-48 -24,-47 C-12,-46 -4,-39 0,-31 C4,-39 12,-46 24,-47 C38,-48 56,-38 56,-16 C56,12 24,32 0,46 Z";

/** One chalky heart with its words, two at most to a line. */
function candy(parent, colour, words) {
  const [face, side] = CANDY[colour % CANDY.length];
  el("path", { d: CHALK, fill: side, transform: "translate(0 6)" }, parent);
  el("path", { d: CHALK, fill: face }, parent);
  el("path", { d: CHALK, fill: "none", stroke: "rgba(255,255,255,.65)", "stroke-width": 2.5, transform: "scale(.88)" }, parent);
  const cut = words.lastIndexOf(" ");
  const lines = cut > 0 ? [words.slice(0, cut), words.slice(cut + 1)] : [words];
  lines.forEach((line, i) => {
    const size = Math.min(21, (i || lines.length < 2 ? 104 : 118) / line.length);
    const text = el("text", { y: lines.length < 2 ? 2 : i * 21 - 13, "text-anchor": "middle", "dominant-baseline": "central", "font-size": f1(size), fill: "#c01f4c", style: 'font-family:"Dicey Candy",sans-serif' }, parent);
    text.textContent = line;
  });
}

export function candyRain(svg, w, h) {
  const words = mixed(SWEET), big = Math.max(0.9, Math.min(w, h) / 800), n = Math.round(Math.min(26, Math.max(12, w / 62)));
  // one column each, in no order, so they do not cover each other
  const columns = mixed(Array.from({ length: n }, (_, i) => i));
  for (let i = 0; i < n; i++) {
    const s = big * rand(0.85, 1.3);
    const at = el("g", { transform: `translate(${f1(((columns[i] + 0.5) / n) * w)} -60)` }, svg);
    const drop = el("g", { class: "dicey-fall", style: `--fall:${h + 180}px;--drift:${f1(rand(-50, 50))}px;--spin:${f1(rand(-26, 26))}deg;--dur:${rand(3, 4.2).toFixed(2)}s;--delay:${((i / n) * 1.9).toFixed(2)}s` }, at);
    const sway = el("g", { class: "dicey-sway", style: `--s:${rand(1.1, 1.7).toFixed(2)}s` }, drop);
    candy(el("g", { transform: `scale(${s.toFixed(2)})` }, sway), i, words[i % words.length]);
  }
}

/** Five rude hearts drop in, wait long enough to be read, and are crushed to powder one by one. */
export function candyCrush(svg, w, h) {
  const words = mixed(SOUR), n = w < 700 ? 3 : 5, gap = Math.min(w / n, 250), s = Math.min(gap / 128, h / 420);
  for (let i = 0; i < n; i++) {
    const side = i - (n - 1) / 2, when = 1.95 + i * 0.16, [face, dark] = CANDY[(i + 1) % CANDY.length];
    const at = el("g", { transform: `translate(${f1(w / 2 + side * gap)} ${f1(h * 0.46 + (i % 2 ? 26 : -14))}) scale(${s.toFixed(2)})` }, svg);
    for (let k = 0; k < 90; k++) {
      const a = rand(0, Math.PI * 2), far = Math.sqrt(Math.random());
      const x = Math.cos(a) * far * 46, y = 30 + Math.sin(a) * far * 14;
      el("circle", { cx: f1(x), cy: f1(y), r: f1(rand(1.4, 5)), fill: k % 3 ? face : dark, class: "dicey-powder", style: `--x:${f1(x * rand(0.5, 1.25))}px;--up:${f1(-rand(8, 74) * (1.2 - far))}px;--down:${f1(rand(12, 26))}px;--sd:${when.toFixed(2)}s` }, at);
    }
    el("ellipse", { cy: 26, rx: 74, ry: 26, fill: face, class: "dicey-puff", style: `--sd:${when.toFixed(2)}s` }, at);
    const fall = el("g", { class: "dicey-candy-in", style: `--sd:${(i * 0.09).toFixed(2)}s;--r:${f1(rand(-9, 9))}deg` }, at);
    candy(el("g", { class: "dicey-candy-crush", style: `--sd:${when.toFixed(2)}s` }, fall), i + 1, words[i]);
  }
}

export function rose(svg, w, h) {
  const defs = el("defs", {}, svg);
  radial(defs, "dicey-rose-out", [[0, "#4a0010"], [0.6, "#a30a24"], [0.9, "#cf1c38"], [1, "#ee4a60"]], { cx: "0.5", cy: "1", r: "1.05" });
  radial(defs, "dicey-rose-in", [[0, "#2c0008"], [0.65, "#860619"], [1, "#d42440"]], { cx: "0.5", cy: "1", r: "1.05" });
  radial(defs, "dicey-rose-glow", [[0, "#ff5a78", 0.75], [0.45, "#ff2a50", 0.28], [1, "#ff2a50", 0]], { cx: "0.5", cy: "0.5", r: "0.5" });
  const k = Math.min(w, h) / 620;
  const at = el("g", { transform: `translate(${f1(w / 2)} ${f1(h * 0.42)}) scale(${k.toFixed(3)})` }, svg);
  el("circle", { r: 330, fill: "url(#dicey-rose-glow)", class: "dicey-rose-glow" }, at);
  const leaf = "M0,0 C30,-40 50,-110 0,-196 C-50,-110 -30,-40 0,0 Z";
  for (const turn of [35, 155, 275]) {
    const g = el("g", { class: "dicey-bloom", style: "--sd:0s" }, el("g", { transform: `rotate(${turn})` }, at));
    el("path", { d: leaf, fill: "#17512a", stroke: "#0a2a14", "stroke-width": 3 }, g);
    el("path", { d: "M0,-20 V-180", stroke: "#3d8a52", "stroke-width": 3 }, g);
  }
  // rings of petals, outside first, each opening a little after the last
  const petal = (r, wide) => `M0,0 C${f1(-wide)},${f1(-r * 0.25)} ${f1(-wide * 1.15)},${f1(-r * 0.95)} ${f1(-wide * 0.35)},${f1(-r)} C${f1(-wide * 0.1)},${f1(-r * 1.03)} ${f1(wide * 0.1)},${f1(-r * 0.94)} ${f1(wide * 0.4)},${f1(-r * 0.99)} C${f1(wide * 1.15)},${f1(-r * 0.92)} ${f1(wide)},${f1(-r * 0.25)} 0,0 Z`;
  [[158, 5, 0], [130, 5, 36], [102, 5, 10], [76, 4, 30], [52, 3, 0], [30, 3, 50]].forEach(([r, n, turn], ring) => {
    for (let i = 0; i < n; i++) {
      const spot = el("g", { transform: `rotate(${f1(turn + (360 / n) * i + rand(-5, 5))})` }, at);
      const g = el("g", { class: "dicey-bloom", style: `--sd:${(0.12 + ring * 0.13 + i * 0.03).toFixed(2)}s` }, spot);
      el("path", { d: petal(r, (r * 3.3) / n), fill: `url(#dicey-rose-${ring < 3 ? "out" : "in"})`, stroke: "#4a0210", "stroke-width": 2.5, "stroke-linejoin": "round" }, g);
    }
  });
  for (let i = 0; i < 22; i++) {
    const a = rand(0, Math.PI * 2), d = rand(210, 380);
    const p = el("g", { transform: `translate(${f1(Math.cos(a) * d)} ${f1(Math.sin(a) * d * 0.8)})` }, at);
    el("path", { d: starPath(4, rand(6, 14), 0.22), fill: i % 2 ? "#ffd0d8" : "#ffe9b0", class: "dicey-twinkle", style: `--sd:${rand(0.6, 2).toFixed(2)}s` }, p);
  }
}
