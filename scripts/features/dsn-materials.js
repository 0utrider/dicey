import { DATA_ID, dicerActive, PACKAGE_ID } from "../constants.js";
import { setGroup } from "../dsn-groups.js";
import { crystalMaterial } from "../crystal-material.js";
import { apricotMaterial, coinsMaterial, darkHeartsMaterial, darkSkullsMaterial, flakeMaterial, peachMaterial } from "../flake-material.js";
import { DRAGONS } from "../dragons.js";
import { setMaterials } from "../set-looks.js";
import { nativeFont } from "./native-sets.js";
import { surfaceDiceMaterial } from "../surface-material.js";
import { STUDIO_METALS, studioMaterial } from "../studio-material.js";

/**
 * Materials of our own for Dice So Nice 7: studio metals, Warpstone, Glitter Hearts, Dark Hearts, Dark Skulls and the
 * Lunar New Year patterns. Listed with
 * its own in 3D Dice Settings. Players save these ids in their looks, so they use DATA_ID and must not change.
 * Dice So Nice's classes are taken from its api.js while Foundry runs; none of its code is copied here.
 */
export const id = "dsnMaterials";

let dsn = null;

async function add(dice3d) {
  const { DiceMaterial } = dsn ?? (await loading) ?? {};
  if (!DiceMaterial) return;
  const warpstone = `${DATA_ID}.warpstone`;
  const flakes = `${DATA_ID}.glitter-hearts`;
  const hearts = `${DATA_ID}.dark-hearts`;
  const skulls = `${DATA_ID}.dark-skulls`;
  dice3d.addMaterial(crystalMaterial(DiceMaterial, warpstone));
  dice3d.addMaterial(flakeMaterial(DiceMaterial, flakes));
  dice3d.addMaterial(darkHeartsMaterial(DiceMaterial, hearts));
  dice3d.addMaterial(darkSkullsMaterial(DiceMaterial, skulls));
  dice3d.addMaterial(coinsMaterial(DiceMaterial, `${DATA_ID}.lucky-coins`));
  dice3d.addMaterial(apricotMaterial(DiceMaterial, `${DATA_ID}.apricot-blossoms`));
  dice3d.addMaterial(peachMaterial(DiceMaterial, `${DATA_ID}.peach-blossoms`));
  for (const [key, label] of Object.entries({ lantern: "Lantern", saekdong: "Saekdong", "white-month": "WhiteMonth", "wind-horse": "WindHorse", "dragon-scales": "DragonScales" })) {
    dice3d.addMaterial(surfaceDiceMaterial(DiceMaterial, `${DATA_ID}.${key}`, `DICEY.Material.${label}`, key));
  }
  for (const key of Object.keys(DRAGONS)) dice3d.addMaterial(surfaceDiceMaterial(DiceMaterial, `${DATA_ID}.dragon-${key}`, `DICEY.Dragon.${key}`, `dragon-${key}`));
  for (const [key, metal] of Object.entries(STUDIO_METALS)) dice3d.addMaterial(studioMaterial(DiceMaterial, `${DATA_ID}.studio-${key}`, metal));
  for (const material of setMaterials(DiceMaterial, DATA_ID)) dice3d.addMaterial(material);
  // with Dicer, its own list has them as sets; without it our sets for Dice So Nice take their place here (native-sets.js)
  const common = { category: setGroup({}), texture: "none", edge: "", visibility: dicerActive() ? "visible" : "hidden" };
  dice3d.addColorset({ ...common, name: `${DATA_ID}-warpstone`, description: "DICEY.Material.Crystal", material: warpstone, background: "#0b5a78", foreground: "#f4fffb", outline: "#02141c" });
  dice3d.addColorset({ ...common, name: `${DATA_ID}-glitter-hearts`, description: "DICEY.Material.Hearts", material: flakes, background: "#8a0f34", foreground: "#fff0f4", outline: "#3a0212" });
  const dark = { ...common, category: setGroup({ holiday: true }), background: "#050507", outline: "#000000" };
  dice3d.addColorset({ ...dark, name: `${DATA_ID}-dark-hearts`, description: "DICEY.Material.HateValentines", material: hearts, foreground: "#e0102c" });
  dice3d.addColorset({ ...dark, name: `${DATA_ID}-dark-skulls`, description: "DICEY.Material.DarkSkulls", material: skulls, foreground: "#d8ffe8", font: nativeFont("creepster") });
}

let loading = null;

export function init() {
  const module = game.modules.get("dice-so-nice");
  if (!module?.active || foundry.utils.isNewerVersion("7.0.0", module.version)) return;
  loading = import(foundry.utils.getRoute("modules/dice-so-nice/api.js"))
    .then((api) => (dsn = api))
    .catch((err) => console.error(`${PACKAGE_ID} | Dice So Nice's api.js did not load`, err));
  Hooks.once("diceSoNiceReady", (dice3d) => add(dice3d).catch((err) => console.error(`${PACKAGE_ID} | dice materials`, err)));
}
