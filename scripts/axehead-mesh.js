import { SHAPE_DATA } from "./shape-data.js";

/**
 * The axehead dice as Dice So Nice's own kind of die: no model file, so they are drawn with the player's colours,
 * texture, material and font like any standard die.
 *
 * Dice So Nice keeps a library of dice meshes: a geometry, and a layout that says where on the picture each face is
 * painted. 7.0.1 has no way to add one, so `meshLibrary` finds it. The geometry is built here from the shape's corners:
 * flat faces with a rounded edge between them. Each face owns half of the edges round it, so a texture and the edge
 * colour run to the middle of the edge as they do on Dice So Nice's rounded dice, and its number stands upright on it.
 */

const RADIUS = 2; // of the rounded edges, in Dice So Nice's units (a d20 is 100 to a corner)
const STEPS = 3; // from the flat face to the middle of an edge
const DENSITY = 2.54; // picture pixels per unit at the largest tile, as on Dice So Nice's rounded dice
const TILE = 256;
const LEAD = 2; // Dice So Nice puts two empty labels before the first value of a shape that is not its own
const GAP = 24; // between two faces on the picture, for the smaller copies of it
const DIGIT = 0.31; // height of a digit in most fonts, as a part of the tile it is drawn in at size 1

const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, k) => a.map((v) => v * k);
const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => mul(a, 1 / Math.hypot(...a));
function slerp(a, b, t) {
  const w = Math.acos(Math.min(1, Math.max(-1, dot(a, b))));
  if (w < 1e-6) return a;
  return add(mul(a, Math.sin((1 - t) * w) / Math.sin(w)), mul(b, Math.sin(t * w) / Math.sin(w)));
}

/** The outline of a cloud of 2D points. */
function hull(points) {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list) => {
    const out = [];
    for (const p of list) {
      while (out.length > 1 && (out.at(-1)[0] - out.at(-2)[0]) * (p[1] - out.at(-2)[1]) - (out.at(-1)[1] - out.at(-2)[1]) * (p[0] - out.at(-2)[0]) <= 1e-7) out.pop();
      out.push(p);
    }
    return out.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

/**
 * Builds one die. `scale` is the die's own scale in Dice So Nice, `fontScale` its usual number size there.
 * All faces of these dice are alike, so moving every face inward by the edge radius only makes the solid smaller.
 */
function build(name, { scale, fontScale }) {
  const { shape, faces: numbers, size, grid } = SHAPE_DATA[name];
  const corners = shape.vertices.map((v) => mul(v, 100 * scale));
  const normals = shape.faces.map(([a, b, c]) => unit(cross(sub(corners[b], corners[a]), sub(corners[c], corners[a]))));
  const height = dot(normals[0], corners[shape.faces[0][0]]);
  const inner = corners.map((v) => mul(v, 1 - RADIUS / height));
  const across = (i, a, b) => shape.faces.findIndex((loop, j) => j !== i && loop.some((v, k) => v === b && loop[(k + 1) % loop.length] === a));
  const middle = corners.map((_, v) => unit(shape.faces.reduce((sum, loop, i) => (loop.includes(v) ? add(sum, normals[i]) : sum), [0, 0, 0])));
  const sample = numbers.findIndex((n) => !n[4]); // one without a line under it, which moves the number
  const tile = size / grid;

  const position = [];
  const normal = [];
  const flatUv = []; // in units on the face, moved onto the picture below
  const index = [];
  const sides = shape.faces.map((loop, i) => {
    const n = normals[i];
    const upward = name === "axehead-d4" ? -1 : 1; // towards the nearer tip; on the d4 away from the blade
    const tip = [0, 0, Math.sign(n[2]) * upward];
    const up = unit(sub(tip, mul(n, dot(tip, n))));
    const right = cross(up, n);
    const on = (p) => [dot(p, right), dot(p, up)];
    const start = position.length;
    const put = (corner, dir) => {
      const p = add(inner[corner], mul(dir, RADIUS));
      position.push(p);
      normal.push(dir);
      flatUv.push(on(p));
      return position.length - 1;
    };
    const quads = (rows) => {
      for (let r = 0; r + 1 < rows.length; r++)
        for (let k = 0; k + 1 < rows[r].length; k++) {
          const [a, b, c, d] = [rows[r][k], rows[r + 1][k], rows[r + 1][k + 1], rows[r][k + 1]];
          for (const tri of [[a, b, c], [a, c, d]]) {
            const [p, q, s] = tri.map((v) => position[v]);
            const turn = cross(sub(q, p), sub(s, p));
            if (Math.hypot(...turn) < 1e-7) continue; // two of its corners are the same point
            index.push(...(dot(turn, normal[tri[0]]) > 0 ? tri : [tri[0], tri[2], tri[1]]));
          }
        }
    };
    const flat = loop.map((v) => put(v, n));
    for (let k = 1; k + 1 < flat.length; k++) index.push(flat[0], flat[k], flat[k + 1]);
    const seams = loop.map((a, k) => {
      const b = loop[(k + 1) % loop.length];
      const other = across(i, a, b);
      const half = unit(add(n, normals[other]));
      const rows = Array.from({ length: STEPS + 1 }, (_, s) => [a, b].map((v) => put(v, slerp(n, half, s / STEPS))));
      quads(rows);
      return { other, a, b, here: rows.at(-1) };
    });
    // the part of each rounded corner that is nearest to this face
    loop.forEach((v, k) => {
      const before = unit(add(n, normals[seams[(k + loop.length - 1) % loop.length].other]));
      const after = unit(add(n, normals[seams[k].other]));
      const step = (s) => s / STEPS;
      quads(Array.from({ length: STEPS + 1 }, (_, r) => Array.from({ length: STEPS + 1 }, (_, c) => put(v, slerp(slerp(n, after, step(c)), slerp(before, middle[v], step(c)), step(r))))));
    });
    const inside = flat.map((v) => flatUv[v]);
    const span = [0, 1].map((axis) => [Math.min(...inside.map((p) => p[axis])), Math.max(...inside.map((p) => p[axis]))]);
    return { value: shape.faceValues[i], start, end: position.length, flat: inside, seams, span };
  });

  // where the number sits, read back from the picture the model of the same die was made with (tools/make-dice-models.py)
  const first = sides[sample];
  const perUnit = (tile * 0.94) / Math.max(...first.span.map(([lo, hi]) => hi - lo));
  const spot = [((sample + 1) % grid) * tile + tile / 2, Math.floor((sample + 1) / grid) * tile + tile / 2];
  const number = {
    x: (first.span[0][0] + first.span[0][1]) / 2 + (numbers[sample][1] - spot[0]) / perUnit,
    y: (first.span[1][0] + first.span[1][1]) / 2 - (numbers[sample][2] - spot[1]) / perUnit,
    height: Math.min(...numbers.filter((n) => !n[4]).map((n) => n[3])) / perUnit,
  };

  // the picture: one box per face, in rows
  let [x, y, row, width] = [GAP, GAP, 0, 0];
  const island = sides.map((side) => hull(flatUv.slice(side.start, side.end)));
  const perRow = Math.ceil(Math.sqrt(sides.length));
  const reach = Math.max(...island.flat().map((p) => Math.max(Math.abs(p[0] - number.x), Math.abs(p[1] - number.y))));
  sides.forEach((side, i) => {
    const [xs, ys] = [0, 1].map((axis) => island[i].map((p) => p[axis]));
    const box = [Math.min(...xs), Math.max(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
    if (i && i % perRow === 0) [x, y, row] = [GAP, y + row + GAP, 0];
    const [left, top] = [x, y];
    side.to = ([a, b]) => [left + (a - box[0]) * DENSITY, top + (box[1] - b) * DENSITY];
    x += Math.ceil(box[2] * DENSITY) + GAP;
    row = Math.max(row, Math.ceil(box[3] * DENSITY));
    width = Math.max(width, x);
  });
  const whole = (v) => Math.ceil(v / 8) * 8;
  const picture = [whole(width), whole(y + row + GAP)];
  const uv = [];
  const keys = [];
  const order = [...sides].sort((a, b) => a.value - b.value);
  order.forEach((side, i) => (side.key = LEAD + i));
  for (const side of sides)
    for (let v = side.start; v < side.end; v++) {
      const [a, b] = side.to(flatUv[v]);
      uv.push(a / picture[0], b / picture[1]);
      keys.push(side.key);
    }
  const faces = order.map((side) => {
    const [left, top] = side.to([number.x - reach, number.y + reach]);
    return {
      key: side.key,
      label: side.key,
      frame: [left, top, 2 * reach * DENSITY, 2 * reach * DENSITY],
      island: island[sides.indexOf(side)].flatMap(side.to),
      flat: side.flat.flatMap(side.to),
      seams: side.seams.map(({ other, a, b, here }) => {
        const next = sides[other];
        const back = next.seams.find((s) => s.a === b && s.b === a).here;
        return { key: next.key, here: here.flatMap((v) => side.to(flatUv[v])), there: [back[1], back[0]].flatMap((v) => next.to(flatUv[v])) };
      }),
    };
  });
  return {
    position: position.flat(),
    normal: normal.flat(),
    uv,
    index,
    keys: Float32Array.from(keys),
    layout: { faces, width: picture[0], height: picture[1], labelFactor: number.height / (DIGIT * fontScale * 2 * reach) },
  };
}

/** Dice So Nice's library of meshes (shape -> name -> mesh), or null. Nothing gives it out, so it is caught at work, once. */
function meshLibrary(factory) {
  const own = Map.prototype.get;
  let found = null;
  Map.prototype.get = function (key) {
    const value = own.call(this, key);
    if (key === "d20" && value instanceof Map && own.call(value, "legacy")?.layout) found = this;
    return value;
  };
  try {
    factory.resolveMesh("d20", { system: "standard" });
  } finally {
    Map.prototype.get = own;
  }
  return found;
}

const made = new Map(); // mesh name -> what `geometry` makes

/** The geometry of one of these dice by its mesh name, for the shaders that look inside a die; null for any other. */
export const axeheadGeometry = (mesh) => made.get(mesh)?.() ?? null;

/**
 * Teaches Dice So Nice to draw an axehead die from its shape. `name` is its entry in shape-data.js, `die` what build() needs.
 * False when this Dice So Nice has no such library.
 */
export function addAxeheadMesh(dice3d, name, die) {
  const factory = dice3d.DiceFactory;
  const library = meshLibrary(factory);
  if (!library) return false;
  const { shape } = SHAPE_DATA[name];
  if (library.has(shape.name)) return true;
  const plain = factory.resolveMesh("d20", { system: "rounded" });
  const Geometry = plain.geometry().constructor;
  const Attribute = plain.geometry().getAttribute("position").constructor;
  let built = null;
  const data = () => (built ??= build(name, die));
  const geometry = () => {
    const { position, normal, uv, index } = data();
    const out = new Geometry();
    for (const [key, list, size] of [["position", position, 3], ["normal", normal, 3], ["uv", uv, 2]]) out.setAttribute(key, new Attribute(new Float32Array(list), size));
    out.setIndex(new Attribute(new Uint16Array(index), 1));
    return out;
  };
  const layout = (labels, values, repeat, tileSize) => {
    const p = tileSize / TILE;
    const { faces, width, height, labelFactor } = data().layout;
    const size = (list) => list.map((v) => v * p);
    return {
      packed: true, smooth: true, width: width * p, height: height * p, tileSize, labelFactor, density: DENSITY * p,
      metrics: { leading: LEAD, textY: 0.5, multilineY: 1 },
      faces: faces.map((f) => ({ key: f.key, label: f.label, frame: size(f.frame), island: size(f.island), flat: size(f.flat), seams: f.seams.map((s) => ({ key: s.key, here: size(s.here), there: size(s.there) })) })),
    };
  };
  const mesh = { shape: shape.name, name: `dicey-${name}`, geometry, layout, faceKeys: () => data().keys };
  library.set(shape.name, new Map([["legacy", mesh], [mesh.name, mesh]]));
  let shared = null;
  made.set(mesh.name, () => (shared ??= geometry()));
  return true;
}
