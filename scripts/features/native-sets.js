import { DATA_ID, dicerActive, PACKAGE_ID, themeScope } from "../constants.js";
import { FONTS } from "../fonts.js";
import { setGroup, shownWithDicer } from "../dsn-groups.js";
import { getFlag } from "../flags.js";

/**
 * Sets that work without Dicer. A pack entry's `dsn` is a second look, made of Dice So Nice's parts only:
 *   { background, foreground, outline, edge, material, font, size }
 * It becomes a Dice So Nice theme (colorset) under the set's usual id, `dicey.<slug>`, so a set has one id
 * whoever draws it. With Dicer on, those themes stay hidden and only serve players who have not been
 * moved over yet; damage types and Hero Die sets are shown all the same (dsn-groups.js), and a player who picks
 * one gets Dicer's own look for it at their next login.
 *
 * A look saved for one is no use to the other: Dicer's looks name materials that are gone without it. So
 * when a player loads a world where Dicer was switched on or off, their look is written again for the one
 * in use. The user flag `native` keeps what our look replaced: `{ set, auto, look }`, auto for a set the
 * holiday switch put on, look the player's own (null: they never saved one).
 */

export const id = "nativeSets";

const DSN = "dice-so-nice";
// no word may start with a digit ("2P"): a canvas font line does not take one, and the numbers would shrink to dots
export const nativeFont = (key) => `Dicey ${FONTS[key].label.replace(/\s\d\S*/g, "")}`;

/** Dice So Nice asks Foundry for fonts by family name. Only the ones our own looks use, and only when they can be worn. */
export const NATIVE_FONTS = ["alfa-slab-one", "berkshire-swash", "black-ops-one", "chakra-petch", "cinzel", "creepster", "dynapuff", "elsie-swash-caps", "grenze-gotisch", "metal-mania", "press-start-2p", "zilla-slab"];

/** Registers a set's `dsn` look as a Dice So Nice theme. */
export function registerNativeSet({ slug, name, holiday, group, hero, dsn }) {
  if (!dsn || !game.dice3d?.addColorset) return false;
  const { size = 1, font, material, ...colours } = dsn;
  const shown = !dicerActive() || shownWithDicer({ holiday, group, hero });
  const own = !shown ? null : font?.startsWith("dicey:") ? nativeFont(font.slice(6)) : font;
  const base = game.dice3d.exports?.COLORSETS?.custom?.fontScale ?? {};
  game.dice3d.addColorset({
    ...colours,
    name: `${themeScope()}.${slug}`,
    description: name,
    category: setGroup({ holiday, group, hero }),
    texture: "none",
    material: material?.startsWith("dicey:") ? `${DATA_ID}.${material.slice(6)}` : material,
    ...(own && { font: own }),
    fontScale: Object.fromEntries(Object.entries(base).map(([die, scale]) => [die, Math.round(scale * size * 1000) / 1000])),
    visibility: shown ? "visible" : "hidden",
  });
  return true;
}

const replace = (value) => new foundry.data.operators.ForcedReplacement(value);
const lookOf = (user) => foundry.utils.deepClone(user.flags?.[DSN]?.appearance ?? null);
const dicerTheme = (user) => {
  const theme = user.flags?.dicer?.appearance?.global?.theme;
  return theme && theme !== "default" ? theme : null;
};

/** The set of ours a user's own Dice So Nice look names, or null. */
export function nativeSetOf(user) {
  const colorset = user?.flags?.[DSN]?.appearance?.global?.colorset;
  return typeof colorset === "string" && colorset.startsWith(`${themeScope()}.`) ? colorset : null;
}

/** A die with a shape of ours keeps the material it had when it was picked, but does not use it. */
const ownShape = (die) => String(die?.system ?? "").startsWith(`${DATA_ID}.`);

/** True while the look this user has saved is one Dicer wrote: all of its looks name a material of its own. */
const dicerMade = (user) =>
  !!dicerTheme(user) && Object.values(user.flags?.[DSN]?.appearance ?? {}).some((die) => !ownShape(die) && String(die?.material ?? "").startsWith("dicer."));

/** One write of the look and the note about it, so nothing in between sees half of it. A null look clears it. */
async function write(look, note, more = {}) {
  const user = game.user;
  const saved = user.flags?.[DSN]?.saved ?? {};
  if (!look && user.flags?.[DSN]?.appearance) await user.unsetFlag(DSN, "appearance");
  await user.update({
    ...(look && { [`flags.${DSN}.appearance`]: replace(look) }),
    [`flags.${DSN}.saved`]: { ...saved, appearance: !!look },
    [`flags.${DATA_ID}.native`]: replace(note),
    ...more,
  });
}

function wear(set, { auto, own }) {
  const theme = game.dice3d.exports?.COLORSETS?.[set] ?? {};
  const global = {
    colorset: set,
    system: own?.global?.system ?? "standard",
    texture: "none",
    material: "auto",
    font: "auto",
    diceColor: theme.background,
    labelColor: theme.foreground,
    outlineColor: theme.outline ?? "",
    edgeColor: theme.edge ?? "",
  };
  return write({ global }, { set, auto, look: own });
}

/**
 * Without Dicer: puts on what the holiday switch asks for (`pick(current)`, a set id or null), else the
 * set this player wore with Dicer when it has a look here, else gives them their own look back.
 * `applied` is the record of the holiday switch with Dicer: a set it put on is not the player's choice.
 */
export async function settleNative(sets, pick, applied = {}) {
  const user = game.user;
  const worn = sets.has(nativeSetOf(user)) ? nativeSetOf(user) : null;
  const stored = getFlag(user, "native");
  // a look changed by hand since is the player's own now
  const note = stored?.set && stored.set === worn ? stored : null;
  const fromDicer = !note && dicerMade(user) && !worn;
  const own = note ? note.look ?? null : fromDicer ? foundry.utils.deepClone(user.flags.dicer.ownLook?.look ?? null) : lookOf(user);

  const wanted = pick(worn);
  if (wanted) {
    if (wanted !== worn || !note?.auto) await wear(wanted, { auto: true, own });
    return;
  }
  const theme = dicerTheme(user);
  const carried = theme && theme === applied.applied ? applied.theme : theme;
  if (note?.auto || fromDicer) {
    if (sets.has(carried)) await wear(carried, { auto: false, own });
    else if (note) await write(own, {});
  }
}

/** With Dicer: a player still in a look of the kind above gets Dicer's own look for the set. */
export async function settleDicer(load) {
  const user = game.user;
  const worn = nativeSetOf(user);
  if (!worn) return;
  const stored = getFlag(user, "native");
  const note = stored?.set === worn ? stored : null;
  // a holiday set put on by us gives way to what they had with Dicer; one they picked comes along
  const target = note?.auto ? dicerTheme(user) : worn;
  const own = note?.look ?? null;
  if (target) load(target);
  const look = target ? game.modules.get("dicer").api?.themeLook?.(target) : null;
  if (!look) return write(own, {});
  await write(foundry.utils.deepClone(look), {}, {
    "flags.dicer.ownLook": replace({ ...(own && { look: own }), theme: target }),
    ...(dicerTheme(user) !== target && {
      "flags.dicer.appearance": replace({ global: { theme: target, appearance: null, colorset: null, look: null, system: null, chosen: true } }),
    }),
  });
}

/** Puts fonts of ours in Foundry's list, so Dice So Nice finds them by family name. */
export function offerFonts(keys) {
  for (const key of keys) {
    CONFIG.fontDefinitions[nativeFont(key)] = { editor: false, fonts: [{ urls: [foundry.utils.getRoute(`modules/${PACKAGE_ID}/assets/fonts/${FONTS[key].file}`)] }] };
  }
}

export function init() {
  offerFonts(NATIVE_FONTS);
}
