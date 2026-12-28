import { SHAPE_DATA } from "./shape-data.js";

/**
 * The pictures on our own dice models: numbers in any font, drawn where tools/make-dice-models.py left room.
 * The picture is a square grid of tiles (shape-data.js). Tile 0 colours the edges and corners, the others are one face each.
 */

const SCALE = 2;
const drawn = new Map(); // look -> { map, labels }

const luminance = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return (0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255;
};

function paint(map, labels, atlas, { body, edge, number, font, inside }) {
  const size = atlas.size * SCALE;
  const tile = size / atlas.grid;
  const a = map.getContext("2d");
  const b = labels.getContext("2d");
  a.fillStyle = body;
  a.fillRect(0, 0, size, size);
  a.fillStyle = edge;
  a.fillRect(0, 0, tile, tile);
  b.fillStyle = "#000";
  b.fillRect(0, 0, size, size);
  for (const [text, x, y, height, line] of atlas.faces) {
    for (const c of [a, b]) {
      c.save();
      c.font = `100px "${font}", Arial, sans-serif`;
      c.textAlign = "center";
      c.lineJoin = "round";
      const m = c.measureText(text);
      const tall = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
      const wide = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
      const fit = Math.min((height * SCALE) / tall, (height * SCALE * 0.8) / wide);
      c.translate(x * SCALE, y * SCALE);
      c.scale(fit, fit);
      const left = (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2;
      const down = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
      // a line under 6 and 9, on dice that have both
      const under = [-0.32 * tall, 0.6 * tall, 0.64 * tall, 0.09 * tall];
      const fill = () => {
        c.fillText(text, left, down);
        if (line) c.fillRect(...under);
      };
      const stroke = () => {
        c.strokeText(text, left, down);
        if (line) c.strokeRect(...under);
      };
      const rim = inside ? (0.07 * height * SCALE) / fit : 0;
      if (c === a) {
        if (rim) {
          c.strokeStyle = luminance(number) > 0.45 ? "#0a0a10" : "#ffffff";
          c.lineWidth = 2 * rim;
          stroke();
        }
        c.fillStyle = number;
        fill();
      } else {
        // a stepped distance to the number: grey 128 at its rim, black well away from it, white on it
        const band = (0.2 * height * SCALE) / fit;
        for (let i = 12; i >= 1; i--) {
          const g = Math.round(127 * (1 - i / 12));
          c.strokeStyle = `rgb(${g},${g},${g})`;
          c.lineWidth = 2 * (rim + (band * i) / 12);
          stroke();
        }
        c.fillStyle = c.strokeStyle = "#fff";
        if (rim) {
          c.lineWidth = 2 * rim;
          stroke();
        }
        fill();
      }
      c.restore();
    }
  }
}

/**
 * The colour picture and the number mask for one look, as textures like `sample` (the picture in the model's file).
 * Dice that share a look share the pictures. A font still loading is drawn again once it is there.
 */
export function numberPictures(atlasId, sample, look) {
  const key = JSON.stringify([atlasId, look.body, look.edge, look.number, look.font, look.inside]);
  const known = drawn.get(key);
  if (known) return known;
  const atlas = SHAPE_DATA[atlasId];
  const canvases = [0, 1].map(() => Object.assign(document.createElement("canvas"), { width: atlas.size * SCALE, height: atlas.size * SCALE }));
  const [map, labels] = canvases.map((canvas, i) => {
    const texture = new sample.constructor(canvas);
    texture.flipY = false;
    texture.colorSpace = i ? "" : sample.colorSpace;
    for (const field of ["wrapS", "wrapT", "minFilter", "magFilter"]) texture[field] = sample[field];
    texture.anisotropy = Math.max(sample.anisotropy, 4);
    return texture;
  });
  const draw = () => {
    paint(...canvases, atlas, look);
    map.needsUpdate = labels.needsUpdate = true;
  };
  draw();
  const font = `100px "${look.font}"`;
  if (!document.fonts.check(font)) {
    document.fonts.load(font, "1234567890").then((found) => {
      if (!found.length) return;
      draw();
      game.dice3d?.box?.requestDraw?.();
    }, () => {});
  }
  const made = { map, labels };
  drawn.set(key, made);
  return made;
}
