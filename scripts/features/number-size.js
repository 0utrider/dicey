import { PACKAGE_ID } from "../constants.js";

/**
 * Number sizes on Dice So Nice 7, with or without Dicer 2. Dice So Nice 7.0.1 has two faults with the size a look asks for (`fontScale`):
 *   - it leaves it out for the dice a player wears, so every set draws its numbers at the full size, and
 *     wide fonts run into the next face;
 *   - a look put on a single roll writes its size into Dice So Nice's shared default, so every die drawn
 *     after it changes size until a reload.
 * This hands the size over in both cases. It does nothing once Dice So Nice returns a size itself.
 * Dicer 2.0.1 puts the size on the die as `dieFontScale`, but Dice So Nice 7.0.1 reads that only for dice from
 * its library, so nothing changes on screen. It is taken off here, so that it can never count on top of ours.
 */

export const id = "numberSize";

const FIXED = Symbol("dicey number size");

/** The size a die takes from its player: the slot of its role, else its own type, else all dice. */
function wornSize(factory, appearances, type, notation, roles) {
  const role = notation?.role ?? "basic";
  const slot = (role === "basic" ? null : factory.resolveRoleSlot?.(roles, role, type)) || appearances?.[type];
  // Dice So Nice fills what a slot leaves open from the look for all dice. With a font of its own, that size would not fit
  return slot?.fontScale ?? (slot?.font ? null : appearances?.global?.fontScale);
}

function fix(factory) {
  const original = factory?.getAppearanceForDice;
  if (typeof original !== "function" || original[FIXED]) return;
  const wrapped = function (appearances, type, notation = null, roles = null, ...rest) {
    const own = notation?.options?.appearance;
    const size = own?.fontScale;
    let given = notation;
    if (size) {
      const { fontScale, ...look } = own;
      given = Object.assign(Object.create(Object.getPrototypeOf(notation)), notation, { options: { ...notation.options, appearance: look } });
    }
    const result = original.call(this, appearances, type, given, roles, ...rest);
    try {
      let scale = size ?? (result.fontScale ? null : wornSize(this, appearances, type, notation, roles));
      // on a look of its own Dicer sends the plain size table, and the look's size as a percentage beside it
      const percent = size && own.dieFontScale;
      if (percent && typeof scale === "object" && scale[type]) scale = { ...scale, [type]: (scale[type] * percent) / 100 };
      if (scale) {
        result.fontScale = typeof scale === "object" ? { ...scale } : scale;
        delete result.dieFontScale;
      }
    } catch (err) {
      console.warn(`${PACKAGE_ID} | number size not applied`, err);
    }
    return result;
  };
  wrapped[FIXED] = true;
  factory.getAppearanceForDice = wrapped;
}

export function init() {
  const dsn = game.modules.get("dice-so-nice");
  if (!dsn?.active || foundry.utils.isNewerVersion("7.0.0", dsn.version)) return;
  Hooks.on("diceSoNiceReady", (dice3d) => fix(dice3d?.DiceFactory));
  Hooks.once("ready", () => fix(game.dice3d?.DiceFactory));
}
