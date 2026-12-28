import { DATA_ID, PACKAGE_ID } from "../constants.js";
import { addCrystalSettings, CRYSTAL } from "../crystal-material.js";
import { modelPlanes, shadeInside } from "../die-space.js";
import { addFlakeSettings, DARK_SURFACES, FLAKES } from "../flake-material.js";
import { FONTS } from "../fonts.js";
import { addForgedSettings, FORGED } from "../forged-surface.js";
import { SHAPE_DATA } from "../shape-data.js";
import { numberPictures } from "../shape-numbers.js";
import { NATIVE_FONTS, nativeFont, offerFonts } from "./native-sets.js";

/**
 * Dice of our own shape for Dice So Nice 7: dice packs, picked per die type in 3D Dice Settings.
 * A model takes nothing from the player's dice colours (Dice So Nice shares its material between players by
 * pack settings only), so colours, font and surface are settings of the pack.
 * Players save the pack ids and setting ids in their looks: do not rename them.
 */
export const id = "diceShapes";

const STEEL = { surface: "forged", body: "#4a4f57", edge: "#e6ebf0", number: "#f3ead2", font: "zilla-slab" };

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
  addForgedSettings(system, { surface: "forged" });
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

const ours = (die) => String(die?.system ?? "").startsWith(`${DATA_ID}.`);

/** The dice of a look that have a shape of ours, by die type. One picked for all dice counts for the types its pack has. */
function shapesOf(look) {
  const found = {};
  for (const pack of PACKS) {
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
  let kept = shapesOf(read());
  let general = foundry.utils.deepClone(read()?.global);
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
    const swapped = !foundry.utils.equals(look.global, general);
    general = foundry.utils.deepClone(look.global);
    if (byHand || !swapped) {
      kept = now;
      return;
    }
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
  });
}
