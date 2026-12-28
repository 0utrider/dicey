import { CRYSTAL, CRYSTAL_START } from "./crystal-material.js";
import { givePlanes, shadeInside, withFixed } from "./die-space.js";
import { APRICOT_BLOSSOMS, DARK_GLASS, DARK_HEARTS, DARK_SKULLS, darkParts, FLAKES, FLAKE_START, LUCKY_COINS, NEW_MOONS, nightParts, PEACH_BLOSSOMS, ringedParts } from "./flake-material.js";

/**
 * Our see-into dice as a material hook for Dicer (`api.registerTheme(theme, { material })`), so they can be sets
 * in its theme browser. A pack entry asks for one with `inside`: a key of INSIDES. The settings are the ones the
 * Dice So Nice material starts with; the set's body colour tints Warpstone and Glitter Hearts.
 */
const CLEAR = { clearcoat: 1, clearcoatRoughness: 0.04 };
const INSIDES = {
  warpstone: { parts: withFixed(CRYSTAL, CRYSTAL_START), look: CLEAR },
  "glitter-hearts": { parts: withFixed(FLAKES, FLAKE_START), look: CLEAR },
  "dark-hearts": { parts: darkParts(DARK_HEARTS), look: DARK_GLASS },
  "dark-skulls": { parts: darkParts(DARK_SKULLS), look: DARK_GLASS },
  "apricot-blossoms": { parts: ringedParts(APRICOT_BLOSSOMS), look: CLEAR },
  "peach-blossoms": { parts: ringedParts(PEACH_BLOSSOMS), look: CLEAR },
  "lucky-coins": { parts: ringedParts(LUCKY_COINS), look: CLEAR },
  "new-moon": { parts: nightParts(NEW_MOONS), look: DARK_GLASS },
};

/** A Dicer material (`{ cacheKey, beforeShaderCompile }`), or null for an unknown name. */
export function insideMaterial(cacheKey, inside) {
  const found = INSIDES[inside];
  if (!found) return null;
  return {
    cacheKey,
    beforeShaderCompile(shader, material, { dieType }) {
      shadeInside(shader, found.parts);
      const own = { userData: {} };
      // Dicer's dice are the rounded ones
      givePlanes(dieType, own, { system: "rounded" });
      Object.assign(shader.uniforms, own.userData.uniforms);
      // Dicer's resin mirrors more of the room than black glass should
      Object.assign(material, found.look);
    },
  };
}
