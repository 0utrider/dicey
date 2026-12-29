import { CRYSTAL, CRYSTAL_START } from "./crystal-material.js";
import { givePlanes, shadeInside, withFixed } from "./die-space.js";
import { APRICOT_BLOSSOMS, DARK_GLASS, DARK_HEARTS, DARK_SKULLS, darkParts, FLAKES, FLAKE_START, LUCKY_COINS, NEW_MOONS, nightParts, PEACH_BLOSSOMS, ringedParts } from "./flake-material.js";
import { BEADS, ROSE } from "./february-looks.js";
import { RIFT, RIFT_START } from "./rift-material.js";

/**
 * Our see-into dice as a material hook for Dicer (`api.registerTheme(theme, { material })`), so they can be sets
 * in its theme browser. A pack entry asks for one with `inside`: a key of INSIDES. The settings are the ones the
 * Dice So Nice material starts with; the set's body colour tints Warpstone and Glitter Hearts.
 */
const CLEAR = { clearcoat: 1, clearcoatRoughness: 0.04 };
const INSIDES = {
  warpstone: { parts: withFixed(CRYSTAL, CRYSTAL_START), look: CLEAR },
  "glitter-hearts": { parts: withFixed(FLAKES, FLAKE_START), look: CLEAR },
  // the same hearts in Cupid's Quiver's own pinks, with a dark ring round its gold numbers
  "cupid-hearts": { parts: ringedParts({ ...FLAKE_START, first: "#ff2f63", second: "#ff94b6" }), look: CLEAR },
  "dark-hearts": { parts: darkParts(DARK_HEARTS), look: DARK_GLASS },
  "dark-skulls": { parts: darkParts(DARK_SKULLS), look: DARK_GLASS },
  "apricot-blossoms": { parts: ringedParts(APRICOT_BLOSSOMS), look: CLEAR },
  "peach-blossoms": { parts: ringedParts(PEACH_BLOSSOMS), look: CLEAR },
  "lucky-coins": { parts: ringedParts(LUCKY_COINS), look: CLEAR },
  rift: { parts: withFixed(RIFT, RIFT_START), look: DARK_GLASS },
  beads: { parts: BEADS, look: CLEAR },
  rose: { parts: ROSE, look: DARK_GLASS },
  "new-moon": { parts: nightParts(NEW_MOONS), look: DARK_GLASS },
};

/** Dicer's dice are the rounded ones, or its own shape (a crystal d4) where a set asks for one and Dice So Nice can draw it. */
const systemOf = (dieType, shapes) => (shapes?.[dieType] && game.dice3d?.DiceFactory?.systems?.has("dicer-shapes") ? "dicer-shapes" : "rounded");

/** A Dicer material (`{ cacheKey, beforeShaderCompile }`), or null for an unknown name. `shapes`: the set's own `appearance.shapes`. */
export function insideMaterial(cacheKey, inside, shapes) {
  const found = INSIDES[inside];
  if (!found) return null;
  return {
    cacheKey,
    beforeShaderCompile(shader, material, { dieType }) {
      shadeInside(shader, found.parts);
      const own = { userData: {} };
      givePlanes(dieType, own, { system: systemOf(dieType, shapes), mesh: material.userData?.materialData?.mesh });
      Object.assign(shader.uniforms, own.userData.uniforms);
      // Dicer's resin mirrors more of the room than black glass should
      Object.assign(material, found.look);
    },
  };
}
