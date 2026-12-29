import { DATA_ID } from "./constants.js";

/**
 * The headings our themes and materials stand under in Dice So Nice's 3D Dice Settings. Four at most, all beginning
 * with our name: sets for the whole year, holidays (all in one), damage types, and Hero Die sets where Hero Points is on.
 */
const HERO_POINTS = "outrider-hero-points";
const YEAR_ROUND = "DICEY.Group";
const HOLIDAYS = "DICEY.Groups.Holidays";
const DAMAGE = "DICEY.Groups.Damage";
const HERO = "DICEY.Groups.Hero";

/** The heading of a pack entry. A holiday's Hero Die set stands with its holiday while Hero Points is off. */
export function setGroup({ holiday, group, hero }) {
  if (hero && game.modules.get(HERO_POINTS)?.active) return HERO;
  if (holiday) return HOLIDAYS;
  return group === "damage" ? DAMAGE : YEAR_ROUND;
}

/** With Dicer on, its own list has our sets; only these two groups are offered in 3D Dice Settings as well. */
export const shownWithDicer = (entry) => [DAMAGE, HERO].includes(setGroup(entry));

/** Materials that do not stand with the sets for the whole year. */
const ids = (...keys) => new Set(keys.map((key) => `${DATA_ID}.${key}`));
const HOLIDAY_MATERIALS = ids("dark-hearts", "dark-skulls", "lucky-coins", "apricot-blossoms", "peach-blossoms", "lantern", "saekdong", "white-month", "wind-horse", "dragon-scales");
const DAMAGE_MATERIALS = ids("acid", "bleed", "cold", "electricity", "fire", "force", "mental", "poison", "precision", "sonic", "spirit", "vitality", "void");
const HERO_MATERIALS = ids("golden-hour", "first-light", "new-moon", "nian", "rose-under-glass", "jester", "tree-topper", "nutcracker");

/** The heading of one of our materials, by its id. */
export const materialGroup = (id) =>
  setGroup({ hero: HERO_MATERIALS.has(id), holiday: HERO_MATERIALS.has(id) || HOLIDAY_MATERIALS.has(id), group: DAMAGE_MATERIALS.has(id) && "damage" });
