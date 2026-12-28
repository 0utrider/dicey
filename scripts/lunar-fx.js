import { burst, el, falling, geltDefs, rand, starPath } from "./screen-fx.js";

/**
 * Screen effects of the Lunar New Year sets, listed in screen-fx.js:
 *
 *   lunar-coins       round coins with a square hole, and a few red envelopes, tumbling down
 *   lunar-lanterns    paper lanterns rising, candlelit
 *   lunar-dragon      a gold dragon chases its pearl across the screen
 *   lunar-petals-mai  yellow apricot blossom drifting down; -dao the same in peach blossom pink
 *   lunar-ribbons     silk ribbons in the colours of a striped sleeve, streaming down
 *   lunar-scarf       a sky blue silk scarf ripples past
 *   lunar-flags       lines of flags in five plain colours, blowing across the top
 *   lunar-nian        two eyes in the dark, then firecrackers, and the beast runs
 *   hero-moon         a silver crescent with fireworks round it; hero-firecrackers: the firecrackers alone
 *
 * Nothing here is written on: no prayers, no characters.
 */

const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Calls `draw(seconds)` each frame while the effect shows; with reduced motion once, at `pose` seconds. */
function animate(svg, draw, pose) {
  if (still()) return draw(pose);
  const start = performance.now();
  const frame = (now) => {
    if (!svg.isConnected) return;
    draw(Math.max(0, now - start) / 1000);
    requestAnimationFrame(frame);
  };
  draw(0);
  requestAnimationFrame(frame);
}

const f1 = (n) => n.toFixed(1);
const pt = (p) => `${f1(p[0])},${f1(p[1])}`;

function gradient(defs, id, stops, attrs = {}, tag = "linearGradient") {
  const g = el(tag, { id, ...attrs }, defs);
  for (const [offset, colour, opacity = 1] of stops) el("stop", { offset, "stop-color": colour, "stop-opacity": opacity }, g);
}

// ---- Red Envelope ----

function cashCoin(parent, r) {
  const flip = el("g", { class: "dicey-flip", style: `--f:${rand(0.5, 0.95).toFixed(2)}s` }, parent);
  const q = r * 0.27;
  const ring = (R) => `M${-R},0 A${R},${R} 0 1 1 ${R},0 A${R},${R} 0 1 1 ${-R},0 Z M${-q},${-q} V${q} H${q} V${-q} Z`;
  el("path", { d: ring(r), fill: "#6e4a0e", "fill-rule": "evenodd", transform: `translate(${f1(r * 0.13)} 0)` }, flip);
  el("path", { d: ring(r), fill: "url(#dicey-gelt-gold)", "fill-rule": "evenodd" }, flip);
  el("circle", { r: r * 0.86, fill: "none", stroke: "rgba(90,58,8,.6)", "stroke-width": r * 0.07 }, flip);
  el("rect", { x: -q * 1.35, y: -q * 1.35, width: q * 2.7, height: q * 2.7, fill: "none", stroke: "rgba(90,58,8,.6)", "stroke-width": r * 0.07 }, flip);
  el("path", { d: `M${f1(-r * 0.66)},${f1(-r * 0.3)} A${f1(r * 0.72)},${f1(r * 0.72)} 0 0 1 ${f1(-r * 0.1)},${f1(-r * 0.72)}`, fill: "none", stroke: "#fffbe0", "stroke-width": r * 0.08, "stroke-linecap": "round", opacity: 0.8 }, flip);
}

function envelope(parent, s) {
  const g = el("g", { transform: `scale(${s.toFixed(2)})` }, parent);
  el("rect", { x: -20, y: -32, width: 40, height: 64, rx: 3, fill: "#c4141f", stroke: "#7a0810", "stroke-width": 1.5 }, g);
  el("path", { d: "M-20,-30 Q0,2 20,-30 V-29 Q20,-32 17,-32 H-17 Q-20,-32 -20,-29 Z", fill: "#dd2530", stroke: "#8c0c15", "stroke-width": 1 }, g);
  el("rect", { x: -16.5, y: -28.5, width: 33, height: 57, rx: 2, fill: "none", stroke: "#f0c24a", "stroke-width": 1.2, opacity: 0.8 }, g);
  el("circle", { cy: -12, r: 7, fill: "url(#dicey-gelt-gold)", stroke: "#8a5e14", "stroke-width": 0.8 }, g);
  el("path", { d: starPath(5, 9, 0.75), transform: "translate(0 12)", fill: "none", stroke: "#f0c24a", "stroke-width": 1.4 }, g);
}

export function cashCoins(svg, w, h) {
  geltDefs(svg);
  falling(svg, w, h, 34, (g, i) => (i % 5 ? cashCoin(g, rand(14, 24)) : envelope(g, rand(0.8, 1.15))), { fall: [1.8, 2.7], delay: 1, drift: 80, spin: 80 });
}

// ---- Lantern Glow ----

function lantern(parent, k) {
  const g = el("g", { transform: `scale(${k.toFixed(2)})` }, parent);
  el("circle", { r: 74, fill: "url(#dicey-ln-halo)" }, g);
  el("path", { d: "M0,-34 V-48 M0,34 V44", stroke: "#8a5e14", "stroke-width": 2 }, g);
  el("ellipse", { rx: 36, ry: 30, fill: "url(#dicey-ln-paper)" }, g);
  for (const rx of [12, 25]) el("ellipse", { rx, ry: 30, fill: "none", stroke: "#8c1f08", "stroke-width": 1.3, opacity: 0.55 }, g);
  el("path", { d: "M0,-30 V30", stroke: "#8c1f08", "stroke-width": 1.3, opacity: 0.55 }, g);
  for (const y of [-33, 27]) el("rect", { x: -15, y, width: 30, height: 6, rx: 2, fill: "#e8b542", stroke: "#8a5e14", "stroke-width": 0.8 }, g);
  el("path", { d: "M-5,44 L-7,66 M-2,44 L-2.5,69 M2,44 L2.5,69 M5,44 L7,66", stroke: "#d42a1a", "stroke-width": 2.4, "stroke-linecap": "round" }, g);
  el("rect", { x: -6, y: 41, width: 12, height: 5, rx: 2, fill: "#e8b542" }, g);
}

export function lanterns(svg, w, h) {
  const defs = el("defs", {}, svg);
  gradient(defs, "dicey-ln-paper", [[0, "#fff2b0"], [0.35, "#ffb340"], [0.75, "#ef5a1c"], [1, "#b92a0e"]], { cx: "50%", cy: "58%", r: "62%" }, "radialGradient");
  gradient(defs, "dicey-ln-halo", [[0, "#ffb347", 0.55], [0.55, "#ff8a2a", 0.2], [1, "#ff7a1a", 0]], {}, "radialGradient");
  const count = 15;
  const k = Math.min(1.5, Math.max(0.8, h / 800));
  // far ones first, so near ones pass in front
  for (let i = 0; i < count; i++) {
    const near = i / (count - 1);
    const slot = ((i * 7) % count) / (count - 1);
    const at = el("g", { transform: `translate(${f1(w * (0.04 + 0.92 * slot))} ${f1(h + 110)})` }, svg);
    const rise = el("g", { class: "dicey-rise", style: `--rise:${f1(-h * rand(0.75, 1.15) - 110)}px;--drift:${f1(rand(-60, 60))}px;--dur:${(5.6 - near * 1.4).toFixed(2)}s;--delay:${rand(0, 0.9).toFixed(2)}s` }, at);
    const sway = el("g", { class: "dicey-lantern", style: `--s:${rand(1.3, 2.1).toFixed(2)}s` }, rise);
    lantern(sway, k * (0.5 + 0.65 * near));
  }
}

// ---- Dragon Dance ----

/** The dragon's head, about 150 units long, facing right, its neck at (0, 0). */
function dragonHead(parent) {
  const dark = { stroke: "#7a2608", "stroke-width": 2.5, "stroke-linejoin": "round" };
  // mane, streaming back
  for (const [d, fill] of [
    ["M8,-30 C-30,-52 -62,-44 -88,-62 C-66,-30 -46,-22 -18,-16 Z", "#d8281c"],
    ["M4,-14 C-34,-26 -66,-14 -98,-24 C-70,0 -44,6 -14,4 Z", "#f0641c"],
    ["M4,10 C-30,12 -56,30 -86,28 C-58,46 -30,40 -4,26 Z", "#d8281c"],
    ["M10,24 C-12,38 -28,58 -52,62 C-22,72 4,58 20,38 Z", "#f0641c"],
  ]) el("path", { d, fill, ...dark, "stroke-width": 1.8 }, parent);
  // lower jaw, open, with its beard
  el("path", { d: "M34,28 C28,46 34,62 24,80 C44,70 54,54 58,38 Z", fill: "#fff0c0", ...dark, "stroke-width": 1.8 }, parent);
  el("path", { d: "M18,14 C34,22 60,26 92,20 C100,24 98,34 88,38 C62,46 34,42 14,30 Z", fill: "#e0982a", ...dark }, parent);
  el("path", { d: "M34,14 C58,20 80,20 96,12 L92,24 C70,30 48,28 32,22 Z", fill: "#8c1016" }, parent);
  el("path", { d: "M44,24 l4,-9 l5,10 M62,27 l4,-9 l5,9 M80,25 l4,-8 l4,7", fill: "#fff8e4", stroke: "#7a2608", "stroke-width": 1 }, parent);
  // skull and snout
  el("path", { d: "M-8,-28 C10,-44 40,-44 58,-30 C74,-34 96,-32 108,-18 C118,-8 114,6 102,10 C80,16 54,14 36,12 C20,22 -2,26 -14,18 C-24,2 -20,-18 -8,-28 Z", fill: "url(#dicey-dr-gold)", ...dark }, parent);
  el("path", { d: "M50,12 l4,10 l6,-9 M70,13 l4,10 l5,-10 M92,11 l4,9 l5,-11", fill: "#fff8e4", stroke: "#7a2608", "stroke-width": 1 }, parent);
  // horns, ear
  el("path", { d: "M14,-36 C4,-58 -14,-70 -38,-78 C-22,-66 -14,-58 -10,-48 C-20,-54 -28,-54 -36,-52 C-20,-46 -8,-38 2,-28 Z", fill: "#fff0c0", ...dark }, parent);
  el("path", { d: "M-4,-20 C-20,-34 -34,-34 -46,-32 C-36,-20 -22,-10 -6,-8 Z", fill: "#e0982a", ...dark }, parent);
  // eye under a heavy brow
  el("ellipse", { cx: 38, cy: -16, rx: 12, ry: 10, fill: "#fff", ...dark }, parent);
  el("circle", { cx: 42, cy: -15, r: 5.5, fill: "#160a04" }, parent);
  el("circle", { cx: 44, cy: -17.5, r: 1.9, fill: "#fff" }, parent);
  el("path", { d: "M18,-24 C28,-38 48,-36 58,-24 C46,-28 32,-28 18,-24 Z", fill: "#d8281c", ...dark, "stroke-width": 1.6 }, parent);
  // nostril, whiskers
  el("path", { d: "M94,-22 C86,-26 84,-16 92,-14 C100,-12 102,-18 98,-20", fill: "none", stroke: "#7a2608", "stroke-width": 3, "stroke-linecap": "round" }, parent);
  for (const d of ["M100,-22 C122,-46 104,-66 82,-72", "M104,4 C130,14 128,42 104,54"]) el("path", { d, fill: "none", stroke: "#f6c63e", "stroke-width": 4, "stroke-linecap": "round", class: "dicey-whisker" }, parent);
}

/** A winged dragon's head, as long as the other, without its mane and beard: a frill of spikes and long horns. */
function wyrmHead(parent, { a, b, rim, lit, hot, ring }, gold) {
  const dark = { stroke: ring, "stroke-width": 2.5, "stroke-linejoin": "round" };
  el("path", { d: "M4,-26 L-46,-52 L-26,-24 L-70,-18 L-32,-4 L-62,18 L-20,14 L-34,42 L8,24 Z", fill: rim, ...dark }, parent);
  el("path", { d: "M16,12 C34,24 60,30 94,24 C100,28 96,38 86,41 C60,48 32,42 12,28 Z", fill: b, ...dark }, parent);
  el("path", { d: "M32,14 C58,20 80,20 98,12 L93,27 C70,32 48,30 30,23 Z", fill: ring }, parent);
  el("path", { d: "M44,26 l4,-10 l5,11 M62,29 l4,-10 l5,10 M80,28 l4,-10 l4,9", fill: "#fff8ea", stroke: ring, "stroke-width": 1 }, parent);
  el("path", { d: "M-10,-26 C8,-42 36,-42 54,-28 C74,-32 98,-28 112,-14 C118,-4 112,8 100,11 C78,16 54,14 36,12 C20,22 -2,26 -14,18 C-24,2 -20,-18 -10,-26 Z", fill: gold, ...dark }, parent);
  el("path", { d: "M50,12 l4,11 l6,-10 M68,13 l4,11 l5,-11 M90,11 l4,11 l6,-13", fill: "#fff8ea", stroke: ring, "stroke-width": 1 }, parent);
  for (const d of ["M20,-36 C6,-58 -22,-72 -62,-70 C-34,-60 -16,-46 -4,-26 Z", "M2,-24 C-14,-40 -38,-46 -64,-40 C-40,-34 -24,-24 -14,-10 Z"]) el("path", { d, fill: hot, ...dark, "stroke-width": 2 }, parent);
  el("path", { d: "M24,-20 C36,-26 48,-22 54,-12 C42,-8 32,-10 24,-20 Z", fill: lit, stroke: ring, "stroke-width": 2 }, parent);
  el("ellipse", { cx: 40, cy: -15.5, rx: 2.2, ry: 5.5, fill: ring }, parent);
  el("path", { d: "M16,-24 C28,-36 48,-32 60,-16 C46,-24 32,-26 16,-24 Z", fill: rim, ...dark, "stroke-width": 1.6 }, parent);
  el("circle", { cx: 98, cy: -13, r: 3, fill: ring }, parent);
}

const LONG_BODY = 900;

/** One wing at its root: `flap` 1 up, -1 down; `lean` tells the far one from the near one. Returns skin and bones. */
function wing(q, k, flap, lean) {
  const at = (x, y) => pt([q.p[0] + x * 1.4 * k, q.p[1] - q.r * 0.5 + y * 1.4 * k]);
  const up = (y) => -y * (0.15 + 0.85 * flap) - Math.abs(y) * 0.12;
  const [wrist, tip] = [[42 + lean, up(120)], [-70 + lean, up(262)]];
  const [f2, f3] = [[-168 + lean, up(188)], [-200 + lean, up(92)]];
  const back = [-128, 4];
  const dip = (m, n, t) => at((m[0] + n[0]) / 2 + 34, (m[1] + n[1]) / 2 + t * flap);
  return {
    skin: `M${at(22, 0)}L${at(...wrist)}L${at(...tip)}Q${dip(tip, f2, 30)} ${at(...f2)}Q${dip(f2, f3, 26)} ${at(...f3)}Q${dip(f3, back, 14)} ${at(...back)}Z`,
    bones: `M${at(18, 0)}L${at(...wrist)}L${at(...tip)}M${at(...wrist)}L${at(...f2)}M${at(...wrist)}L${at(...f3)}`,
  };
}

/** What a dragon breathes; the function it returns draws it at `t`. `mouth(t)` is the place and slope of the mouth: each puff leaves from where it was then. */
function breath(all, { breath: kind, air }, k, w, mouth) {
  const [FROM, TO, LIFE] = [0.5, 3.6, 0.8];
  if (kind === "bolt") {
    const glow = el("path", { fill: "none", stroke: air[2], "stroke-width": 15 * k, opacity: 0.45, "stroke-linejoin": "round" }, all);
    const core = el("path", { fill: "none", stroke: air[0], "stroke-width": 4.5 * k, "stroke-linejoin": "round" }, all);
    let stamp = -1;
    let zig = [];
    return (t) => {
      const on = t > FROM && t < TO && (t * 2.2) % 1 < 0.72;
      for (const path of [glow, core]) path.setAttribute("visibility", on ? "visible" : "hidden");
      if (!on) return;
      if (Math.floor(t * 14) !== stamp) {
        stamp = Math.floor(t * 14);
        zig = [0, 1, 2].map(() => Array.from({ length: 9 }, (_, i) => [i * 62, i ? rand(-1, 1) * (12 + i * 9) : 0]));
      }
      const [x, y, slope] = mouth(t);
      const d = zig.map((line, n) => `M${line.slice(0, n ? 6 : 9).map(([a, b]) => pt([x + a * k, y + (b + (n - 1) * a * 0.22 + a * slope) * k])).join("L")}`).join("");
      glow.setAttribute("d", d);
      core.setAttribute("d", d);
    };
  }
  const shard = "M14,0 L0,7 L-14,0 L0,-7 Z";
  const N = kind === "shards" ? 60 : 84;
  const puffs = Array.from({ length: N }, (_, i) => ({
    node: el(kind === "shards" ? "path" : "circle", { fill: air[i % air.length], ...(kind === "shards" ? { d: shard, stroke: "#fff", "stroke-width": 0.8 } : { r: 10 }) }, all),
    late: (i * LIFE) / N,
    aim: rand(-0.2, 0.2),
    fast: rand(0.8, 1.15),
    size: rand(0.7, 1.3),
    spin: rand(-400, 400),
  }));
  const thick = { flame: 0.8, cloud: 0.5, shards: 1 }[kind];
  return (t) => {
    for (const p of puffs) {
      const age = (((t - p.late) % LIFE) + LIFE) % LIFE;
      const born = t - age;
      if (born < FROM || born > TO) {
        p.node.setAttribute("visibility", "hidden");
        continue;
      }
      const s = age / LIFE;
      const [x, y, slope] = mouth(born);
      const run = ((w + LONG_BODY * k) / 4.2 + 760 * k) * p.fast * (age - 0.2 * age * s);
      const grow = kind === "shards" ? p.size * (1.1 + s) : p.size * (0.7 + (kind === "cloud" ? 5 : 4) * s);
      p.node.setAttribute("visibility", "visible");
      p.node.setAttribute("opacity", f1(10 * thick * (1 - s ** 2)) / 10);
      p.node.setAttribute("transform", `translate(${pt([x + run, y + run * (p.aim + slope) - (kind === "flame" ? 40 * k * s * s : 0)])}) scale(${(grow * k).toFixed(2)})${kind === "shards" ? ` rotate(${f1(p.spin * age)})` : ""}`);
    }
  };
}

/** The gold dragon of the dance; or, with `wyrm` (an entry of dragons.js), a winged one that breathes. */
export function dragon(svg, w, h, wyrm = null) {
  const defs = el("defs", {}, svg);
  const c = wyrm
    ? { gold: [wyrm.lit, wyrm.b, wyrm.a], fins: wyrm.rim, line: wyrm.ring, legs: wyrm.a, belly: wyrm.hot, scales: wyrm.rim }
    : { gold: ["#fff0a0", "#f3bd35", "#c67a18"], fins: "#d8281c", line: "#7a2608", legs: "#d8902a", belly: "#fff0c0", scales: "#a8560e" };
  gradient(defs, "dicey-dr-gold", [[0, c.gold[0]], [0.45, c.gold[1]], [1, c.gold[2]]], { x1: 0, y1: 0, x2: 0, y2: 1 });
  gradient(defs, "dicey-dr-pearl", [[0, "#ffffff"], [0.3, "#fff3c4"], [0.55, "#ffcf5a", 0.5], [1, "#ffb020", 0]], {}, "radialGradient");
  const flip = Math.random() < 0.5;
  const all = el("g", { class: "dicey-dragon", ...(flip && { transform: `translate(${w} 0) scale(-1 1)` }) }, svg);
  const k = Math.min(1.6, Math.max(0.7, h / 800));
  const LONG = LONG_BODY * k;
  const N = 56;
  const thick = 34 * k;
  const pearl = wyrm ? null : el("circle", { r: 52 * k, fill: "url(#dicey-dr-pearl)" }, all);
  const wings = [];
  const addWing = (lean, shade) => {
    const g = el("g", { opacity: 1 }, all);
    wings.push({ lean, skin: el("path", { fill: shade, stroke: c.line, "stroke-width": 2.5, "stroke-linejoin": "round" }, g), bones: el("path", { fill: "none", stroke: wyrm.b, "stroke-width": 7 * k, "stroke-linecap": "round", "stroke-linejoin": "round" }, g) });
  };
  if (wyrm) addWing(46, wyrm.rim);
  const fins = el("path", { fill: c.fins, stroke: wyrm ? c.line : "#7a1408", "stroke-width": 1.2, "stroke-linejoin": "round" }, all);
  const legs = el("path", { fill: "none", stroke: c.legs, "stroke-width": 11 * k, "stroke-linecap": "round", "stroke-linejoin": "round" }, all);
  const body = el("path", { fill: "url(#dicey-dr-gold)", stroke: c.line, "stroke-width": 2.5, "stroke-linejoin": "round" }, all);
  const belly = el("path", { fill: c.belly, opacity: wyrm ? 0.55 : 0.8 }, all);
  const scales = el("path", { fill: "none", stroke: c.scales, "stroke-width": 1.8 * k, opacity: 0.75 }, all);
  if (wyrm) addWing(0, wyrm.a);
  let breathe = null;
  const head = el("g", {}, all);
  if (wyrm) wyrmHead(head, wyrm, "url(#dicey-dr-gold)");
  else dragonHead(head);

  // every part of the body passes where the head has been
  const y = (x) => h * 0.36 + h * 0.11 * Math.sin((x / w) * 8.5) + h * 0.035 * Math.sin((x / w) * 17 + 1);
  const CROSS = 4.2;
  if (wyrm) {
    const mouth = (t) => {
      const x = -190 * k + (w + LONG + 380 * k) * (t / CROSS);
      const slope = (y(x + 1) - y(x - 1)) / 2;
      const len = Math.hypot(1, slope);
      return [x + ((92 - 20 * slope) / len) * k, y(x) + ((92 * slope + 20) / len) * k, slope];
    };
    breathe = breath(all, wyrm, k, w, mouth);
  }
  animate(svg, (t) => {
    const u = t / CROSS;
    const front = -190 * k + (w + LONG + 380 * k) * u;
    const spine = [];
    // step back along the wave, so the body keeps its length on the steep parts
    let x = front;
    for (let i = 0; i <= N; i++) {
      const slope = (y(x + 1) - y(x - 1)) / 2;
      const len = Math.hypot(1, slope);
      const n = [slope / len, -1 / len]; // up
      const s = i / N;
      const r = thick * Math.min(1, 0.72 + s * 3) * (1 - s) ** 0.55;
      spine.push({ p: [x, y(x)], n, r, d: [1 / len, slope / len] });
      x -= LONG / N / len;
    }
    const side = (q, m) => [q.p[0] + q.n[0] * q.r * m, q.p[1] + q.n[1] * q.r * m];
    body.setAttribute("d", `M${spine.map((q) => pt(side(q, 1))).join("L")}L${[...spine].reverse().map((q) => pt(side(q, -1))).join("L")}Z`);
    belly.setAttribute("d", `M${spine.map((q) => pt(side(q, -0.5))).join("L")}L${[...spine].reverse().map((q) => pt(side(q, -0.94))).join("L")}Z`);
    let rows = "";
    let ridge = "";
    for (let i = 2; i < N - 2; i++) {
      const q = spine[i];
      for (const m of i % 2 ? [0.6, 0] : [0.3, -0.25]) {
        const [a, b] = [side(q, m + 0.24), side(q, m - 0.24)];
        const c = side(q, m);
        rows += `M${pt(a)}Q${pt([c[0] - q.d[0] * q.r * 0.55, c[1] - q.d[1] * q.r * 0.55])} ${pt(b)}`;
      }
      if (i % 2) {
        const [a, b, tip] = [side(spine[i - 1], 0.9), side(spine[i + 1], 0.9), side(q, 1.55)];
        ridge += `M${pt(a)}L${pt([tip[0] - q.d[0] * q.r * 0.7, tip[1] - q.d[1] * q.r * 0.7])}L${pt(b)}Z`;
      }
    }
    // a tail like a flame
    const end = spine[N];
    const back = (l, m) => [end.p[0] - end.d[0] * l * k + end.n[0] * m * k, end.p[1] - end.d[1] * l * k + end.n[1] * m * k];
    const wag = 14 * Math.sin(t * 7);
    ridge += `M${pt(back(-26, 9))}Q${pt(back(24, 34 + wag))} ${pt(back(74, 20 + wag))}Q${pt(back(40, 12))} ${pt(back(84, -6 + wag))}Q${pt(back(30, -8))} ${pt(back(56, -34 + wag))}Q${pt(back(8, -26))} ${pt(back(-26, -9))}Z`;
    scales.setAttribute("d", rows);
    fins.setAttribute("d", ridge);
    // two pairs of legs, paddling
    legs.setAttribute("d", [9, 12, 32, 35].map((i, j) => {
      const q = spine[i];
      const a = Math.sin(t * 8 + j * 1.7);
      const [hip, out] = [side(q, -0.7), side(q, -1.9)];
      const knee = [out[0] - q.d[0] * 16 * k, out[1] - q.d[1] * 16 * k];
      return `M${pt(hip)}L${pt(knee)}L${pt([knee[0] + (24 + 12 * a) * k, knee[1] + (18 - 6 * a) * k])}`;
    }).join(""));
    const q = spine[0];
    head.setAttribute("transform", `translate(${pt(q.p)}) rotate(${f1((Math.atan2(q.d[1], q.d[0]) * 180) / Math.PI + 4 * Math.sin(t * 6))}) scale(${k.toFixed(2)})`);
    if (wyrm) {
      for (const { lean, skin, bones } of wings) {
        const shape = wing(spine[13], k, Math.sin(t * 7.5 - (lean ? 0.25 : 0)), lean);
        skin.setAttribute("d", shape.skin);
        bones.setAttribute("d", shape.bones);
      }
      breathe(t);
      return;
    }
    const ahead = front + 215 * k;
    pearl.setAttribute("transform", `translate(${pt([ahead, y(ahead) - 22 * k + 16 * k * Math.sin(t * 5)])}) scale(${(1 + 0.1 * Math.sin(t * 9)).toFixed(2)})`);
  }, 2.3);
}

// ---- Hoa Mai, Hoa Đào ----

export const MAI = { petals: ["#ffd21f", "#ffe15c", "#f7b90a"], edge: "#c98a00", heart: "#e0641a" };
export const DAO = { petals: ["#ff8fb3", "#ffb8cf", "#f2648f"], edge: "#c23a68", heart: "#a81745" };
const PETAL = "M0,0 C-9,-5 -11,-17 -4,-22 Q-1,-23 0,-20 Q1,-23 4,-22 C11,-17 9,-5 0,0 Z";

export function petals(svg, w, h, { petals: fill, edge, heart }) {
  falling(svg, w, h, 62, (g, i) => {
    const sway = el("g", { class: "dicey-sway", style: `--s:${rand(1, 1.8).toFixed(2)}s` }, g);
    const size = `scale(${rand(0.7, 1.25).toFixed(2)})`;
    const tint = fill[i % fill.length];
    if (i % 4) {
      // a loose petal, turning over as it comes down
      const flip = el("g", { class: "dicey-flip", style: `--f:${rand(1.4, 2.6).toFixed(2)}s` }, el("g", { transform: size }, sway));
      el("path", { d: PETAL, fill: tint, stroke: edge, "stroke-width": 0.8 }, flip);
      el("path", { d: "M0,-2 V-14", stroke: edge, "stroke-width": 0.8, opacity: 0.5 }, flip);
      return;
    }
    const bloom = el("g", { transform: size }, sway);
    for (let k = 0; k < 5; k++) el("path", { d: PETAL, transform: `rotate(${k * 72})`, fill: tint, stroke: edge, "stroke-width": 0.8 }, bloom);
    for (let k = 0; k < 10; k++) {
      const a = k * 0.6283 + 0.3;
      const r = k % 2 ? 8.5 : 6.5;
      el("path", { d: `M0,0 L${f1(Math.cos(a) * r)},${f1(Math.sin(a) * r)}`, stroke: heart, "stroke-width": 0.8 }, bloom);
      el("circle", { cx: f1(Math.cos(a) * r), cy: f1(Math.sin(a) * r), r: 1.2, fill: heart }, bloom);
    }
    el("circle", { r: 2.4, fill: heart }, bloom);
  }, { fall: [3, 4.4], delay: 1.2, drift: 180, spin: 200 });
}

// ---- cloth ----

/**
 * A strip of silk along `at(s)` (s from 0 to 1, a point), `wide` px across, twisting: where it turns over, its
 * darker back shows. `twist(s)` is the angle. Returns the path data of [front, back, the light along its folds].
 */
function silk(at, twist, wide, parts = 44) {
  const rows = [];
  for (let i = 0; i <= parts; i++) {
    const s = i / parts;
    const [a, b] = [at(s - 0.004), at(s + 0.004)];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const c = Math.cos(twist(s));
    const m = [(-(b[1] - a[1]) / len) * wide * 0.5 * c, ((b[0] - a[0]) / len) * wide * 0.5 * c];
    const p = at(s);
    rows.push({ a: [p[0] + m[0], p[1] + m[1]], b: [p[0] - m[0], p[1] - m[1]], m: [p[0] + m[0] * 0.35, p[1] + m[1] * 0.35], c });
  }
  const out = ["", "", ""];
  for (let i = 0; i < parts; i++) {
    const [q, r] = [rows[i], rows[i + 1]];
    out[q.c + r.c > 0 ? 0 : 1] += `M${pt(q.a)}L${pt(r.a)}L${pt(r.b)}L${pt(q.b)}Z`;
    if (q.c + r.c > 1) out[2] += `M${pt(q.m)}L${pt(r.m)}`;
  }
  return out;
}

const SLEEVE = [["#d3202f", "#8f101d"], ["#f8c623", "#b98a0c"], ["#22965a", "#12603a"], ["#f6f1e6", "#bdb6a6"], ["#2259b8", "#123677"], ["#f184ac", "#b8527a"]];

export function ribbons(svg, w, h) {
  const list = Array.from({ length: 12 }, (_, i) => {
    const g = el("g", { class: "dicey-silk" }, svg);
    const [front, back] = SLEEVE[i % 6];
    return {
      // stroked in their own colour, so no hairlines show between the pieces
      paths: [[front, 1], [back, 1]].map(([c]) => el("path", { fill: c, stroke: c, "stroke-width": 0.8, "stroke-linejoin": "round" }, g))
        .concat(el("path", { fill: "none", stroke: "#fff", "stroke-width": 2.5, opacity: 0.35 }, g)),
      x: w * (0.05 + (0.9 * i) / 11) + rand(-20, 20),
      wait: rand(0, 0.8),
      speed: rand(0.95, 1.25),
      phase: rand(0, 6.28),
      long: h * rand(0.5, 0.75),
      wide: rand(24, 36),
      lean: rand(-0.12, 0.12) * w,
    };
  });
  animate(svg, (t) => {
    for (const r of list) {
      const head = Math.max(0, t - r.wait) * r.speed * h * 0.52;
      const at = (s) => {
        const y = head - s * r.long;
        return [r.x + (r.lean * y) / h + 46 * Math.sin(y * 0.011 + r.phase + t * 1.4) * (0.4 + s), y];
      };
      silk(at, (s) => s * 7 + t * 2.2 + r.phase, r.wide).forEach((d, i) => r.paths[i].setAttribute("d", d));
    }
  }, 2.2);
}

export function scarf(svg, w, h) {
  const g = el("g", { class: "dicey-silk" }, svg);
  const wide = Math.min(150, h * 0.15);
  const LONG = w * 0.95;
  // strips side by side, each lit by the fold it lies on
  const STRIPS = 14;
  const strips = Array.from({ length: STRIPS }, () => el("path", { "stroke-width": 1.2, "stroke-linejoin": "round" }, g));
  const fringe = el("path", { fill: "none", stroke: "#cfeafc", "stroke-width": 2, "stroke-linecap": "round" }, g);
  const flip = Math.random() < 0.5;
  if (flip) g.setAttribute("transform", `translate(${w} 0) scale(-1 1)`);
  const mix = (a, b, k) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(",")})`;
  animate(svg, (t) => {
    const front = -60 + (w + LONG + 120) * (t / 4.3);
    const edge = (s, m) => {
      const x = front - s * LONG;
      const wave = Math.sin(x * 0.0065 - t * 2.6);
      const y = h * 0.4 + h * 0.09 * wave + h * 0.03 * Math.sin(x * 0.015 + t * 1.9);
      // the scarf gathers and spreads as it goes
      const half = wide * (0.42 + 0.13 * Math.sin(x * 0.009 + t * 1.7));
      return [x + m * 24 * wave, y + m * half + 7 * Math.sin(m * 7 + x * 0.012 + t * 3)];
    };
    const parts = 40;
    strips.forEach((path, j) => {
      const [m0, m1] = [(j / STRIPS) * 2 - 1, ((j + 1) / STRIPS) * 2 - 1];
      const row = (m) => Array.from({ length: parts + 1 }, (_, i) => edge(i / parts, m));
      path.setAttribute("d", `M${row(m0).map(pt).join("L")}L${row(m1).reverse().map(pt).join("L")}Z`);
      const light = 0.5 + 0.5 * Math.sin(m0 * 8.5 + t * 1.6);
      const c = j === 0 || j === STRIPS - 1 ? "#c8e8fb" : mix([28, 104, 184], [150, 214, 250], light);
      path.setAttribute("fill", c);
      path.setAttribute("stroke", c);
    });
    let d = "";
    for (let j = 0; j <= 22; j++) {
      const m = (j / 22) * 2 - 1;
      for (const [s, dir] of [[0, 1], [1, -1]]) {
        const p = edge(s, m);
        d += `M${pt(p)}q${dir * 12},${f1(3 * Math.sin(t * 9 + j))} ${dir * 24},${f1(6 * Math.sin(t * 7 + j * 0.8))}`;
      }
    }
    fringe.setAttribute("d", d);
  }, 2.1);
}

// blue, white, red, green, yellow: always in this order
const FLAGS = ["#1f5fc0", "#f4f2ea", "#cf2430", "#1f9150", "#f7c21f"];

export function flags(svg, w, h) {
  const size = Math.min(74, Math.max(44, w / 22));
  const lines = [
    { a: [-20, h * 0.03], b: [w + 20, h * 0.2], sag: h * 0.1, k: 0.85 },
    { a: [-20, h * 0.26], b: [w + 20, h * 0.02], sag: h * 0.13, k: 1 },
  ].map(({ a, b, sag, k }) => {
    const g = el("g", { class: "dicey-flags" }, svg);
    const rope = el("path", { fill: "none", stroke: "#5a4630", "stroke-width": 2.5 }, g);
    const count = Math.floor(w / (size * k * 1.12));
    const cloths = Array.from({ length: count }, (_, i) => {
      const f = FLAGS[i % 5];
      return [el("path", { fill: f, stroke: "rgba(0,0,0,.28)", "stroke-width": 1 }, g), el("path", { fill: "none", stroke: "rgba(0,0,0,.13)", "stroke-width": size * k * 0.16, "stroke-linecap": "round" }, g), el("path", { fill: "none", stroke: "rgba(255,255,255,.28)", "stroke-width": size * k * 0.1, "stroke-linecap": "round" }, g)];
    });
    return { a, b, sag, k, rope, count, cloths };
  });
  animate(svg, (t) => {
    // a gust, then calmer
    const gust = 0.55 + 0.45 * Math.sin(t * 1.5 - 0.6);
    for (const l of lines) {
      const at = (s) => [l.a[0] + (l.b[0] - l.a[0]) * s, l.a[1] + (l.b[1] - l.a[1]) * s + l.sag * 4 * s * (1 - s) * (1 + 0.05 * Math.sin(t * 2.1 + l.k * 9)) + 3 * Math.sin(s * 14 - t * 5)];
      l.rope.setAttribute("d", `M${Array.from({ length: 41 }, (_, i) => pt(at(i / 40))).join("L")}`);
      l.cloths.forEach((cloth, i) => {
        const [s0, s1] = [(i + 0.06) / l.count, (i + 0.94) / l.count];
        const [p, q] = [at(s0), at(s1)];
        const tall = size * l.k * 1.05;
        // a point of the cloth: u across, v down
        const c = (u, v) => {
          const wave = Math.sin(v * 3.4 + u * 2.6 - t * 7.5 + i * 0.9);
          return [p[0] + (q[0] - p[0]) * u + v * tall * (0.34 * gust + 0.1 * wave), p[1] + (q[1] - p[1]) * u + v * tall * (0.94 - 0.2 * gust) + v * 5 * wave];
        };
        const steps = [0, 0.25, 0.5, 0.75, 1];
        const down = (u) => steps.map((v) => c(u, v));
        cloth[0].setAttribute("d", `M${pt(p)}L${pt(q)}L${down(1).map(pt).join("L")}L${[...steps].reverse().map((u) => pt(c(u, 1))).join("L")}L${down(0).reverse().map(pt).join("L")}Z`);
        const fold = (u0) => `M${steps.slice(0, 4).map((v) => pt(c(u0 + 0.1 * Math.sin(v * 3 - t * 5 + i), 0.08 + v * 1.05))).join("L")}`;
        cloth[1].setAttribute("d", fold(0.35));
        cloth[2].setAttribute("d", fold(0.68));
      });
    }
  }, 1.4);
}

// ---- New Moon ----

export function heroMoon(svg, w, h, colours) {
  const defs = el("defs", {}, svg);
  gradient(defs, "dicey-mn-halo", [[0, "#dce8ff", 0.5], [0.5, "#8fb0f0", 0.16], [1, "#6a90e0", 0]], {}, "radialGradient");
  gradient(defs, "dicey-mn-face", [[0, "#ffffff"], [0.6, "#dfe7f6"], [1, "#a9b8d6"]], { x1: 0, y1: 0, x2: 1, y2: 1 });
  const r = Math.min(w, h) * 0.13;
  const at = el("g", { transform: `translate(${w / 2} ${h * 0.29})` }, svg);
  el("circle", { r: r * 3, fill: "url(#dicey-mn-halo)" }, at);
  const moon = el("g", { class: "dicey-hero-star", style: "--glow:#a9c4ff" }, at);
  // a thin crescent, lit from below
  const tip = [Math.sin(0.45) * r, -Math.cos(0.45) * r];
  el("path", { d: `M${pt(tip)}A${f1(r)},${f1(r)} 0 1 0 ${pt([Math.cos(0.12) * r, Math.sin(0.12) * r + r * 0.42])}A${f1(r * 0.93)},${f1(r * 0.93)} 0 1 1 ${pt(tip)}Z`, fill: "url(#dicey-mn-face)", stroke: "#fff", "stroke-width": 1.5, "stroke-linejoin": "round" }, moon);
  for (let i = 0; i < 24; i++) {
    const a = rand(0, 6.283);
    const d = rand(r * 1.3, r * 3.6);
    const g = el("g", { transform: `translate(${pt([Math.cos(a) * d, Math.sin(a) * d * 0.75])})` }, at);
    el("path", { d: starPath(4, rand(5, 13), 0.2), fill: "#eef4ff", class: "dicey-twinkle", style: `--sd:${rand(0.2, 1.8).toFixed(2)}s` }, g);
  }
  [[0.2, 0.22], [0.8, 0.2], [0.28, 0.55], [0.73, 0.52]].forEach(([x, y], i) => burst(svg, w * x, h * y, r * 0.95, colours[i % colours.length], 0.4 + i * 0.4));
}

// ---- Nian ----

export function firecrackers(svg, w, h) {
  const k = Math.min(1.4, Math.max(0.8, h / 850));
  const strings = [0.08, 0.27, 0.73, 0.92];
  const rows = Math.max(7, Math.round((h * 0.5) / (30 * k)));
  strings.forEach((x, j) => {
    const at = el("g", { transform: `translate(${f1(w * x)} -6) scale(${k.toFixed(2)})` }, svg);
    const swing = el("g", { class: "dicey-string", style: `--s:${rand(0.5, 0.8).toFixed(2)}s` }, at);
    const long = rows - (j === 1 || j === 2 ? 2 : 0);
    el("path", { d: `M0,0 V${long * 30 + 10}`, stroke: "#8a5a2c", "stroke-width": 2.5 }, swing);
    for (let i = 0; i < long; i++) {
      // lit at the bottom, burning upward
      const beat = 0.25 + j * 0.06 + (long - 1 - i) * (2.2 / long);
      for (const side of [-1, 1]) {
        const when = beat + (side > 0 ? 0.06 : 0);
        const g = el("g", { transform: `translate(0 ${i * 30 + 14}) rotate(${side * -52})` }, swing);
        const c = el("g", { class: "dicey-cracker", style: `--sd:${when.toFixed(2)}s` }, g);
        el("rect", { x: -6, y: 5, width: 12, height: 32, rx: 2, fill: "#d01c22", stroke: "#7a0810", "stroke-width": 1.2 }, c);
        for (const y of [8, 30]) el("rect", { x: -6, y, width: 12, height: 4, fill: "#f2c440" }, c);
        const pop = el("g", { transform: "translate(0 24)" }, g);
        el("path", { d: starPath(8, rand(26, 38), 0.4), fill: "#ffe27a", stroke: "#fff8d8", "stroke-width": 3, class: "dicey-pop", style: `--sd:${when.toFixed(2)}s` }, pop);
        for (let p = 0; p < 3; p++) {
          const bit = el("g", { class: "dicey-scrap", style: `--sd:${when.toFixed(2)}s;--dx:${f1(rand(-90, 90))}px;--dy:${f1(rand(60, 220))}px;--turn:${f1(rand(-500, 500))}deg` }, svg);
          el("rect", { x: -4, y: -3, width: rand(5, 10), height: rand(4, 7), fill: p ? "#d01c22" : "#f2c440", transform: `translate(${f1(w * x + side * 18 * k)} ${f1((i * 30 + 30) * k)})` }, bit);
        }
      }
    }
  });
}

export function nianFlees(svg, w, h) {
  const defs = el("defs", {}, svg);
  gradient(defs, "dicey-ni-dark", [[0, "#080304", 0.88], [0.6, "#120506", 0.6], [1, "#120506", 0]], {}, "radialGradient");
  const s = Math.min(w, h) / 700;
  const at = el("g", { transform: `translate(${w / 2} ${f1(h * 0.42)}) scale(${s.toFixed(2)})` }, svg);
  const beast = el("g", { class: "dicey-nian", style: `--away:${Math.random() < 0.5 ? "-" : ""}${Math.round(w / s)}px` }, at);
  el("ellipse", { rx: 270, ry: 170, fill: "url(#dicey-ni-dark)" }, beast);
  // one horn, brows, eyes, and a mouth full of teeth
  el("path", { d: "M-16,-70 C-14,-112 4,-134 24,-150 C20,-120 22,-96 18,-70 Z", fill: "#e8d3a0", stroke: "#5a2410", "stroke-width": 3 }, beast);
  for (const m of [-1, 1]) {
    const eye = el("g", { transform: `translate(${m * 74} -14) scale(${m} 1)` }, beast);
    el("path", { d: "M-46,-22 C-20,-40 26,-46 52,-66 C50,-34 28,-20 -40,-10 Z", fill: "#b3180e", stroke: "#3a0604", "stroke-width": 3 }, eye);
    const lid = el("g", { class: "dicey-nian-eye" }, eye);
    el("ellipse", { cx: 2, cy: 6, rx: 36, ry: 25, fill: "#ffcf3a", stroke: "#e2450c", "stroke-width": 6 }, lid);
    el("ellipse", { cx: 0, cy: 6, rx: 7, ry: 20, fill: "#120404" }, lid);
    el("circle", { cx: 8, cy: -2, r: 5, fill: "#fff" }, lid);
  }
  el("path", { d: "M-92,58 C-50,84 50,84 92,58 C74,112 -74,112 -92,58 Z", fill: "#5a0a0a", stroke: "#e2450c", "stroke-width": 4 }, beast);
  el("path", { d: "M-74,69 l11,20 l12,-13 l12,19 l13,-17 l13,19 l13,-19 l13,19 l13,-17 l12,19 l12,-13 l11,-20", fill: "#fff4d8" }, beast);
  firecrackers(svg, w, h);
}
