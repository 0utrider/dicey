import { materialGroup } from "./dsn-groups.js";
import { metalMaterial } from "./metal-material.js";

/**
 * Studio metal (metal-material.js) as Dice So Nice materials of our own, for sets worn without Dicer.
 * One material per metal: a theme of Dice So Nice cannot carry material settings.
 */
export const STUDIO_METALS = {
  gold: { name: "DICEY.Material.StudioGold", metal: { warm: 0.8, gain: 1.1 } },
  silver: { name: "DICEY.Material.StudioSilver", metal: { gain: 0.9 } },
};

/** @param {typeof DiceMaterial} DiceMaterial  Dice So Nice's class, from its api.js */
export function studioMaterial(DiceMaterial, id, { name, metal }) {
  const { beforeShaderCompile } = metalMaterial(id, metal);
  const material = new DiceMaterial(id, name, materialGroup(id))
    .setBase("standard", { metalness: 1, roughness: 0.22 })
    .setFallback("metal")
    .setImpactSounds("metal")
    .setWeight(7);
  material.registerBeforeShaderCompileCallback(beforeShaderCompile);
  return material;
}
