import { dicerActive, PACKAGE_ID, themeScope } from "../constants.js";
import { HOLIDAYS, HOLIDAY_BY_ID } from "../holiday-calendar.js";
import { effective } from "../settings.js";
import { heroSource } from "../settings-declaration.js";
import { HOLIDAY_SETS, isLoaded, loadHoliday } from "./themes.js";
import { liveHolidays } from "./holiday-dice.js";
import { today } from "./holidays.js";

/**
 * Holiday Hero Die: Outrider's Hero Points (1.5.1 and later) asks through the hook
 * `outrider-hero-points.heroLook` what the Hero Die should wear, on the client of the player who rerolls.
 * Dicey answers with a set chosen by that player's own settings; with no answer the GM's theme stays.
 *
 * The look goes on the die itself, so the theme's rules do not come with it. The look names its set
 * (`diceyHero`), and features/holiday-fx.js plays that set's burst when the die lands.
 */

export const id = "heroDie";

const HERO_POINTS = "outrider-hero-points";
const HERO_POINTS_URL = "https://github.com/0utrider/outrider-hero-points";
const SYSTEMS = ["pf2e", "sf2e"];

/** Every released holiday set, in calendar order: `[{ holiday, id, slug, name, hero, ... }]`. */
function allSets() {
  return HOLIDAYS.flatMap((h) => (HOLIDAY_SETS.get(h.id) ?? []).map((s) => ({ ...s, holiday: h.id })));
}

/** The sets made for the Hero Die. */
export const heroSets = () => allSets().filter((s) => s.hero);

/**
 * The set to wear, as a slug, or null. Manual: the chosen set, in season or not. Featured: the lead Hero
 * Die set of the holiday that started most recently. Random: a holiday in season, then one of its sets.
 */
export function chooseHero(live, mode, manual, rng = Math.random) {
  if (mode === "manual") return manual || null;
  if (!live.length) return null;
  const any = (list) => list[Math.floor(rng() * list.length)];
  if (mode === "random") return any(any(live).sets).slug;
  const { sets } = live[0];
  return (sets.find((s) => s.heroFeatured) ?? sets[0]).slug;
}

/** `{ look, tint }` for a set, loading its holiday first if Dicer does not have it yet; else null. */
export function heroLookFor(slug) {
  const set = allSets().find((s) => s.slug === slug);
  if (!set) return null;
  if (!isLoaded(set.holiday)) loadHoliday(set.holiday);
  const theme = game.modules.get("dicer")?.api?.listThemes(themeScope()).find((t) => t.id === set.id);
  if (!theme?.appearance) return null;
  return { look: { ...theme.appearance, diceyHero: set.slug }, tint: set.tint };
}

function onHeroLook(context) {
  try {
    if (context.look || !effective("heroDice")) return;
    const slug = chooseHero(liveHolidays(today(), { hero: true }), effective("heroPick"), effective("heroSet"));
    const got = slug && heroLookFor(slug);
    if (!got) return;
    context.look = got.look;
    if (got.tint) context.tint = got.tint;
  } catch (err) {
    console.warn(`${PACKAGE_ID} | holiday Hero Die failed`, err);
  }
}

const heroPointsSetting = (key) => {
  try {
    return game.settings.get(HERO_POINTS, key);
  } catch {
    return undefined;
  }
};

/** What the Hero Points tab says, and whether its fields can be used. */
function status() {
  const L = (key) => game.i18n.localize(`DICEY.Settings.HeroPoints.${key}`);
  const no = (key, extra = {}) => ({ usable: false, note: L(key), ...extra });
  const mod = game.modules.get(HERO_POINTS);
  if (!SYSTEMS.includes(game.system.id)) return no("System");
  if (!mod) return no("Missing", { link: HERO_POINTS_URL });
  if (!mod.active) return no("Inactive");
  if (!foundry.utils.isNewerVersion(mod.version, "1.5.0")) return no("Old", { link: HERO_POINTS_URL });
  if (!dicerActive()) return no("NoDicer");
  const note = heroPointsSetting("dicerThemes.enabled") === false ? "ThemesOff" : heroPointsSetting("dicerThemes.dicey") === false ? "GmOff" : "Ready";
  return { usable: true, note: L(note) };
}

/** Opens Hero Points' settings at Appearance, where its Hero Die options are. */
export async function openHeroPoints() {
  const open = game.modules.get(HERO_POINTS)?.api?.openSettings;
  if (open) return open("appearance");
  // Before 1.6.0 it had a window of its own
  const menu = game.settings.menus.get(`${HERO_POINTS}.settings`);
  if (!menu || !game.user.isGM) return ui.notifications.warn(game.i18n.localize("DICEY.Settings.HeroPoints.GMOnly"));
  const app = new menu.type();
  await app.render({ force: true });
  app.element?.querySelector('[data-tab="appearance"]')?.click();
}

export function init() {
  heroSource.status = status;
  heroSource.open = openHeroPoints;
  heroSource.sets = () =>
    allSets()
      .sort((a, b) => Number(b.hero) - Number(a.hero))
      .map((s) => [s.slug, `${game.i18n.localize(HOLIDAY_BY_ID.get(s.holiday).label)}: ${s.name}`]);
  Hooks.on(`${HERO_POINTS}.heroLook`, onHeroLook);
  game.modules.get(PACKAGE_ID).api.heroDie = { openHeroPoints };
}
