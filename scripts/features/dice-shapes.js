import { DATA_ID, PACKAGE_ID } from "../constants.js";
import { addAxeheadMesh } from "../axehead-mesh.js";
import { addCrystalSettings, CRYSTAL } from "../crystal-material.js";
import { modelPlanes, shadeInside } from "../die-space.js";
import { addFlakeSettings, DARK_SURFACES, FLAKES } from "../flake-material.js";
import { FONTS } from "../fonts.js";
import { addForgedSettings, FORGED } from "../forged-surface.js";
import { SHAPE_DATA } from "../shape-data.js";
import { numberPictures } from "../shape-numbers.js";
import { AXEHEAD_D4, MARK, PLAIN, throwsAxeheadD4 } from "./default-d4.js";
import { NATIVE_FONTS, nativeFont, offerFonts } from "./native-sets.js";

/**
 * Dice of our own shape for Dice So Nice 7: dice packs, picked per die type in 3D Dice Settings.
 * A model takes nothing from the player's dice colours (Dice So Nice shares its material between players by
 * pack settings only), so colours, font and surface are settings of the pack.
 * Players save the pack ids and setting ids in their looks: do not rename them.
 *
 * The packs with `anyLook` are the same axehead dice without a model file (axehead-mesh.js): they wear whatever the
 * player's dice wear. The steel packs stay beside them for whoever saved colours of their own in one.
 */
export const id = "diceShapes";

// no border: the edges are the colour of the faces, and nothing is honed bright, until a player asks for it
const STEEL = { surface: "forged", body: "#4a4f57", edge: "#4a4f57", number: "#f3ead2", font: "zilla-slab", hone: 0 };

/** One pack each: `dice` maps a die type to its model, in assets/models/dice and shape-data.js (tools/make-dice-models.py --module). */
const PACKS = [
  {
    id: "cut-tip",
    name: "DICEY.Shape.CutTip",
    dice: { d4: "d4-cut-big" },
    look: { surface: "solid", body: "#4a2a7a", edge: "#b98a3c", number: "#fff4d0", font: "alfa-slab-one" },
  },
  {
    id: "axehead",
    name: "DICEY.Shape.Axehead",
    dice: { d4: "axehead-d4", d6: "axehead-d6", d8: "axehead-d8", d10: "axehead-d10", d12: "axehead-d12", d20: "axehead-d20", d100: "axehead-d100" },
    look: STEEL,
    sounds: "metal",
  },
  {
    id: "axehead-pointed",
    name: "DICEY.Shape.AxeheadPointed",
    dice: { d20: "axehead-d20-pointed" },
    look: STEEL,
    sounds: "metal",
  },
];

/** Their other dice, a d20 on Dice So Nice's own shape for one, are the standard ones. */
const LOOK_PACKS = [
  { id: "axehead-look", name: "DICEY.Shape.AxeheadLook", anyLook: true, dice: { d4: "axehead-d4", d6: "axehead-d6", d8: "axehead-d8", d10: "axehead-d10", d12: "axehead-d12", d100: "axehead-d10" } },
  { id: "axehead-pointed-look", name: "DICEY.Shape.AxeheadPointedLook", anyLook: true, dice: { d20: "axehead-d20-pointed" } },
];
const ALL_PACKS = [...PACKS, ...LOOK_PACKS];
/** The dice of an `anyLook` pack by its system id, or undefined. */
const lookDice = (systemId) => LOOK_PACKS.find((pack) => systemId === `${DATA_ID}.${pack.id}`)?.dice;

const INSIDES = { warpstone: CRYSTAL, "glitter-hearts": FLAKES, ...DARK_SURFACES };
/** Surfaces with a shader of their own. */
const SHADERS = { ...INSIDES, forged: FORGED };

const shapesAdded = new Set();

function addPack(dice3d, pack) {
  const { DiceSystem } = dice3d.exports;
  const systemId = `${DATA_ID}.${pack.id}`;
  // the title of its settings window shows the name as it is
  const system = new DiceSystem(systemId, game.i18n.localize(pack.name), "default", "DICEY.Group");
  // Foundry's list leaves out fonts that are not for its text editor, ours among them
  const fonts = { ...Object.fromEntries(NATIVE_FONTS.map((key) => [nativeFont(key), FONTS[key].label])), ...foundry.applications.settings.menus.FontConfig.getAvailableFontChoices() };
  system.addSettingSelect({ id: "surface", name: "DICEY.Shape.Surface", defaultValue: pack.look.surface, options: { solid: "DICEY.Shape.Solid", forged: "DICEY.Shape.Forged", warpstone: "DICEY.Material.Crystal", "glitter-hearts": "DICEY.Material.Hearts", "dark-hearts": "DICEY.Material.DarkHearts", "dark-skulls": "DICEY.Material.DarkSkulls" } });
  system.addSettingColor({ id: "body", name: "DICEY.Shape.Body", defaultValue: pack.look.body });
  system.addSettingColor({ id: "edge", name: "DICEY.Shape.Edge", defaultValue: pack.look.edge, uniform: "diceyEdgeColour" });
  system.addSettingColor({ id: "number", name: "DICEY.Shape.Number", defaultValue: pack.look.number });
  system.addSettingSelect({ id: "font", name: "DICEY.Shape.Font", defaultValue: nativeFont(pack.look.font), options: fonts });
  addForgedSettings(system, { surface: "forged" }, pack.look);
  addCrystalSettings(system, { surface: "warpstone" });
  addFlakeSettings(system, { surface: "glitter-hearts" });

  const chosen = (appearance) => {
    const saved = appearance?.systemSettings ?? {};
    return Object.fromEntries(system.settings.map((s) => [s.id, saved[s.id] ?? s.defaultValue]));
  };
  system.registerProcessMaterialCallback((type, material, appearance) => {
    const model = pack.dice[type];
    if (!model || !material.map) return;
    const look = chosen(appearance);
    const inside = !!INSIDES[look.surface];
    const { map, labels } = numberPictures(model, material.map, { ...look, inside });
    material.map = map;
    material.userData.uniforms ??= {};
    material.userData.uniforms.diceyLabels = { value: labels };
    material.roughness = inside ? 0.1 : 0.35;
    if (SHADERS[look.surface]) modelPlanes(material, system.dice.get(type)?.model?.scene.children[0]?.geometry);
  });
  system.registerBeforeShaderCompileCallback((shader, material, type, appearance) => {
    const surface = SHADERS[chosen(appearance).surface];
    if (!surface) return;
    shadeInside(shader, surface, { labels: "diceyLabels" });
    surface.after?.(shader);
  });
  if (pack.sounds) system.setImpactSounds(pack.sounds);
  dice3d.addSystem(system);
  for (const [type, model] of Object.entries(pack.dice)) {
    const { shape } = SHAPE_DATA[SHAPE_DATA[model].like ?? model];
    if (shape && !shapesAdded.has(shape.name) && !dice3d.addDiceShape(shape)) continue;
    if (shape) shapesAdded.add(shape.name);
    const preset = { type, labels: [], modelFile: foundry.utils.getRoute(`modules/${PACKAGE_ID}/assets/models/dice/${model}.glb`), system: systemId };
    if (shape) dice3d.addDicePreset(preset, shape.name);
    else dice3d.addDicePreset(preset);
  }
}

/** The same dice without a model: Dice So Nice paints them with the player's look. */
function addLookPack(dice3d, pack) {
  const { DiceSystem } = dice3d.exports;
  const systemId = `${DATA_ID}.${pack.id}`;
  const standard = dice3d.DiceFactory.systems.get("standard").dice;
  const dice = Object.entries(pack.dice).filter(([type, name]) => {
    const like = standard.get(type === "d100" ? "d10" : type);
    const fontScale = dice3d.exports.COLORSETS?.custom?.fontScale?.[like.type] ?? 1;
    if (!addAxeheadMesh(dice3d, name, { scale: like.scale, fontScale })) return false;
    const { shape } = SHAPE_DATA[name];
    if (!shapesAdded.has(shape.name) && !dice3d.addDiceShape(shape)) return false;
    shapesAdded.add(shape.name);
    return true;
  });
  if (!dice.length) return console.warn(`${PACKAGE_ID} | this Dice So Nice cannot draw the axehead dice in any look`);
  dice3d.addSystem(new DiceSystem(systemId, game.i18n.localize(pack.name), "default", "DICEY.Group"));
  for (const [type, name] of dice) {
    // a standard die may be loaded already, with empty labels in front; its d4 has three numbers on a face, ours one
    const { labels: all, values } = standard.get(type);
    const labels = type === "d4" ? values.map(String) : all.slice(-values.length);
    dice3d.addDicePreset({ type, labels, system: systemId }, SHAPE_DATA[name].shape.name);
  }
}

/** A look put on one roll (damage dice, a die of its own) names Dice So Nice's plain dice: the player's axehead shape goes over it, as does the axehead d4 of our sets. */
function shapeOverLook(factory) {
  const original = factory.getAppearanceForDice;
  factory.getAppearanceForDice = function (appearances, type, ...rest) {
    const look = original.call(this, appearances, type, ...rest);
    const worn = appearances?.[type]?.system ?? appearances?.global?.system;
    if (!look || !PLAIN.has(look.system)) return look;
    if (lookDice(worn)?.[type]) look.system = worn;
    else if (type === "d4" && throwsAxeheadD4(appearances) && this.systems.has(AXEHEAD_D4)) look.system = AXEHEAD_D4;
    return look;
  };
}

const ours = (die) => String(die?.system ?? "").startsWith(`${DATA_ID}.`);

/** The dice of a look that have a shape of ours, by die type. One picked for all dice counts for the types its pack has. */
function shapesOf(look) {
  const found = {};
  for (const pack of ALL_PACKS) {
    if (look?.global?.system !== `${DATA_ID}.${pack.id}`) continue;
    for (const type of Object.keys(pack.dice)) if (!look[type]) found[type] = look.global;
  }
  for (const [type, die] of Object.entries(look ?? {})) if (type !== "global" && ours(die)) found[type] = die;
  return foundry.utils.deepClone(found);
}

/**
 * A shape is picked apart from a set, so it stays when one is put on or taken off. Whoever does that (Dicer, or
 * our holiday dice without it) writes the whole look, so the shapes are put back after it. What the player
 * changes in 3D Dice Settings is left as they want it: that window stays open until it has saved.
 */
function keepShapes() {
  const window3d = game.settings.menus.get("dice-so-nice.dice-so-nice")?.type;
  const settingsOpen = () => !!window3d && [...foundry.applications.instances.values()].some((a) => a instanceof window3d);
  const read = () => game.user.flags?.["dice-so-nice"]?.appearance;
  // the mark for the d4 is no other look
  const generalOf = (look) => {
    const { [MARK]: _mark, ...rest } = look?.global ?? {};
    return foundry.utils.deepClone(rest);
  };
  let kept = shapesOf(read());
  let general = generalOf(read());
  Hooks.on("updateUser", (user, changes, options, userId) => {
    if (user !== game.user) return;
    const keys = Object.keys(changes.flags?.["dice-so-nice"] ?? {});
    if (!keys.some((key) => /appearance$/.test(key))) return;
    const byHand = userId !== game.user.id || settingsOpen();
    const look = read();
    // a look is written in two steps, cleared first
    if (!look?.global) {
      if (byHand) kept = {};
      return;
    }
    const now = shapesOf(look);
    const swapped = !foundry.utils.equals(generalOf(look), general);
    general = generalOf(look);
    if (byHand || !swapped) {
      kept = now;
      return;
    }
    // a die in any look takes the new one, only its shape is kept
    for (const [type, die] of Object.entries(kept)) if (lookDice(die.system)) kept[type] = { ...foundry.utils.deepClone(look.global), system: die.system };
    const lost = Object.entries(kept).filter(([type, die]) => !foundry.utils.equals(now[type], die));
    kept = { ...now, ...kept };
    if (!lost.length) return;
    game.user
      .update(Object.fromEntries(lost.map(([type, die]) => [`flags.dice-so-nice.appearance.${type}`, new foundry.data.operators.ForcedReplacement(foundry.utils.deepClone(die))])))
      .catch((err) => console.error(`${PACKAGE_ID} | dice shape not kept`, err));
  });
}

export function init() {
  const module = game.modules.get("dice-so-nice");
  if (!module?.active || foundry.utils.isNewerVersion("7.0.0", module.version)) return;
  offerFonts(NATIVE_FONTS);
  Hooks.once("ready", keepShapes);
  Hooks.once("diceSoNiceReady", (dice3d) => {
    for (const pack of PACKS) {
      try {
        addPack(dice3d, pack);
      } catch (err) {
        console.error(`${PACKAGE_ID} | dice shape ${pack.id}`, err);
      }
    }
    for (const pack of LOOK_PACKS) {
      try {
        addLookPack(dice3d, pack);
      } catch (err) {
        console.error(`${PACKAGE_ID} | dice shape ${pack.id}`, err);
      }
    }
    shapeOverLook(dice3d.DiceFactory);
  });
}
