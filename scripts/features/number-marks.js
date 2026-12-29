import { DATA_ID, PACKAGE_ID } from "../constants.js";

/**
 * The dot that tells a 6 from a 9. Dice So Nice draws it by itself on every 6 and 9, two spaces from the middle
 * of the digit whatever the font, so in most fonts it lands on the digit and looks like a blot.
 * A die without both numbers (d6, d8) gets no dot. On the others, where it would touch, the digit and its dot are
 * drawn as one text with a gap between them. Only for Dicer's and Dicey's own fonts, and our own materials in any font.
 */

export const id = "numberMarks";

const FIXED = Symbol("dicey number marks");
const OURS = /^Dice[ry] /;
const ours = (look) => OURS.test(look?.font ?? "") || String(look?.material ?? "").startsWith(`${DATA_ID}.`);
const GAP = 0.06; // the least space between digit and dot, as a part of the font size
// Dice So Nice adds its dot to a label that is exactly "6" or "9", and trims the spaces around a label
const HIDDEN = "\u200B"; // no width, and not trimmed
const plain = (digit) => `${digit}${HIDDEN}`;
const spaced = (digit) => `${HIDDEN}\u2008\u200A${digit}\u200A.`; // spaces in front as wide as the dot, so the digit stays in the middle

const touching = new Map(); // font -> does its dot touch
let context = null;

/** True when Dice So Nice's own dot would touch a 6 or a 9 in this font. */
function dotTouches(font) {
  font = font.split(",")[0]; // from 2.0.8 Dicer adds a mark for the number size: "Dicer Lexend, dicer-size-76"
  if (touching.has(font)) return touching.get(font);
  context ??= document.createElement("canvas").getContext("2d");
  context.font = `100px "${font}"`;
  context.textAlign = "center";
  const dot = context.measureText(".");
  const left = context.measureText("  .").actualBoundingBoxRight - (dot.actualBoundingBoxRight + dot.actualBoundingBoxLeft);
  const touches = ["6", "9"].some((digit) => left - context.measureText(digit).actualBoundingBoxRight < GAP * 100);
  if (document.fonts.check(context.font)) touching.set(font, touches);
  return touches;
}

function fix(factory) {
  const original = factory?.createMaterial;
  if (typeof original !== "function" || original[FIXED]) return;
  const wrapped = function (textures, key, die, look, ...rest) {
    let drawn = die;
    try {
      const marked = (label) => label === "6" || label === "9";
      if (ours(look) && die.shape !== "d4" && die.labels?.some(marked)) {
        const both = die.labels.includes("6") && die.labels.includes("9");
        const write = !both ? plain : dotTouches(look.font) ? spaced : null;
        if (write) drawn = Object.create(die, { labels: { value: die.labels.map((label) => (marked(label) ? write(label) : label)) } });
      }
    } catch (err) {
      console.warn(`${PACKAGE_ID} | 6 and 9 keep Dice So Nice's dot`, err);
    }
    return original.call(this, textures, key, drawn, look, ...rest);
  };
  wrapped[FIXED] = true;
  factory.createMaterial = wrapped;
}

export function init() {
  const dsn = game.modules.get("dice-so-nice");
  if (!dsn?.active || foundry.utils.isNewerVersion("7.0.0", dsn.version)) return;
  Hooks.on("diceSoNiceReady", (dice3d) => fix(dice3d?.DiceFactory));
  Hooks.once("ready", () => fix(game.dice3d?.DiceFactory));
}
