import { dicerActive, PACKAGE_ID, themeScope } from "../constants.js";
import { HOLIDAY_BY_ID, standing, today } from "../holiday-calendar.js";
import { registerFonts, resolveFont } from "../fonts.js";
import { insideMaterial } from "../inside-material.js";
import { useLanding } from "../landing-fx.js";
import { ledMaterial } from "../led-material.js";
import { metalMaterial } from "../metal-material.js";
import { effective } from "../settings.js";
import { SCREEN_FX } from "../screen-fx.js";
import { surfaceMaterial } from "../surface-material.js";
import { registerNativeSet } from "./native-sets.js";

export const id = "themes";

const FREE_PACK = "data/free/dicey-themes.json";
const HOLIDAY_PACK = "data/holidays/dicey-holidays.json";
const ROSTER = "data/holidays/roster.json";

/** Holidays whose window opens within this many days are loaded up front, with those in season. */
export const UPCOMING_DAYS = 30;

/**
 * Every theme registered with Dicer, by Dicer theme id:
 * `{ slug, name, holiday, featured, hero, heroFeatured, tint, group, screen, jingle, sounds }` (holiday id or null; featured marks the lead set of a
 * holiday; group "damage" for the damage type sets, "dragon" for the dragons, with their `family`).
 */
export const REGISTERED = new Map();

/**
 * Every holiday set in the pack, registered or not, by holiday id: `[{ id, slug, name, featured, hero, heroFeatured, tint, screen, jingle }]`.
 * Only released holidays are listed; the rest are "coming soon".
 */
export const HOLIDAY_SETS = new Map();

/**
 * What a roll with each of our sets plays, by Dicer theme id: `{ screen, jingle, sounds }`. Every set
 * in the free pack and every released holiday is here, registered on this client or not, so a player
 * whose browser has not loaded a holiday still sees and hears another player's roll with it.
 */
export const SET_INFO = new Map();

/** True when a pack entry plays sounds of its own: a rule sound of ours, a jingle, or a screen effect with one. */
function ownSounds(entry) {
  // damage dice turn up in most rolls: their short landing sounds leave the dice pets alone
  if (entry.group === "damage") return false;
  return (
    !!entry.jingle ||
    (entry.rules ?? []).some((r) => typeof r.sound?.src === "string" && (r.sound.src.startsWith("dicey:") || r.sound.src.includes("/assets/sounds/"))) ||
    Object.values(entry.screen ?? {}).some((name) => !!SCREEN_FX[name]?.sound)
  );
}

function noteInfo(entry) {
  SET_INFO.set(`${themeScope()}.${entry.slug}`, { screen: entry.screen ?? null, jingle: entry.jingle ?? null, sounds: ownSounds(entry) });
}

/**
 * Holidays that have sets but are not released yet: shown as one "Coming soon" card. A set of theirs marked `early`
 * in the pack can be picked already; the holiday switch leaves it alone until the mark is gone.
 */
export const COMING_SOON = [];

const pending = new Map(); // holiday id -> raw pack entries not yet registered
let dicerApi = null;

/** Dev builds can show unreleased holidays: api.holidays.drafts(true), then reload. */
const draftsOn = () => {
  try {
    return localStorage.getItem(`${PACKAGE_ID}.drafts`) === "1";
  } catch {
    return false;
  }
};

async function fetchJson(path) {
  const res = await fetch(`modules/${PACKAGE_ID}/${path}`);
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res.json();
}

/** `base` with `patch` laid over it, key by key; null in the patch drops a key, a list replaces the old one. */
function patched(base, patch) {
  const out = { ...base };
  for (const [key, value] of Object.entries(patch)) {
    if (value === null) delete out[key];
    else out[key] = typeof value === "object" && !Array.isArray(value) ? patched(out[key] ?? {}, value) : value;
  }
  return out;
}

/**
 * Dice So Nice draws the digits on most dice about a third larger than Dicer 1 did, so they crowd the face.
 * From 2.0.2 Dicer brings each die back to its Dicer 1 size itself; before that, all of them are scaled here.
 */
const numberScale = () => (foundry.utils.isNewerVersion("2.0.2", game.modules.get("dicer")?.version ?? "0") ? 0.85 : 1);

/**
 * A theme pack's sets. Their looks were made on Dicer 1: a set's `dicer2` is a partial appearance laid
 * over its own, for materials, glows and fonts that Dicer 2 draws differently. Number sizes in the pack,
 * `dicer2` included, are Dicer 1 sizes; they are scaled here where Dicer does not (numberScale).
 */
async function fetchPack(path) {
  const pack = await fetchJson(path);
  return pack.map(({ dicer2, ...entry }) => {
    const look = patched(entry.appearance ?? {}, dicer2 ?? {});
    const size = Math.round((look.numbers?.size ?? 1) * numberScale() * 100) / 100;
    return { ...entry, appearance: patched(look, { numbers: { size } }) };
  });
}

/** The LED switch, read safely: On if settings are not ready yet. */
function ledsOn() {
  try {
    return effective("ledDice") !== false;
  } catch {
    return true;
  }
}

/** Dicer 1.4.14 and later let a theme quiet the dice pets for its own rolls (`pets: { volume }`). */
export const dicerQuietsPets = () => foundry.utils.isNewerVersion(game.modules.get("dicer")?.version ?? "0", "1.4.13");

/** The quiet-pets switch, read safely: On if settings are not ready yet. */
function quietPetsOn() {
  try {
    return effective("quietPets") !== false;
  } catch {
    return true;
  }
}

/** A rule's sound written as `{ src: "dicey:name" }` plays Dicey's own file assets/sounds/name.ogg. */
function resolveSound(rule) {
  const src = rule?.sound?.src;
  if (typeof src !== "string" || !src.startsWith("dicey:")) return rule;
  return { ...rule, sound: { ...rule.sound, src: `modules/${PACKAGE_ID}/assets/sounds/${src.slice(6)}.ogg` } };
}

/**
 * Animater plays a sound of its own for some moment kinds: close thunder for a pulse. A Dicey pulse is only
 * a flash of colour on a natural 20, beside the set's own sound or jingle, so the rule asks for silence
 * (`heard: ""`). Dicer passes the field on to Animater from 1.5.27; older Dicer drops it, so the thunder
 * stays there.
 */
const SILENT_MOMENTS = new Set(["pulse"]);
function quietMoment(rule) {
  const moment = rule?.moment;
  if (!moment || !SILENT_MOMENTS.has(moment.kind) || moment.heard !== undefined || moment.sound !== undefined) return rule;
  return { ...rule, moment: { ...moment, heard: "" } };
}

/** Die types a landing sound is split over when it must skip a natural 20 or 1 (see quietLandings). */
const LANDING_DICE = ["d2", "d3", "d4", "d6", "d8", "d10", "d12", "d100"];

/**
 * A landing rule (no die, no result) plays on every die, a natural 20 too, where it lands on top of the
 * set's own crit sound or jingle. Dicer rules cannot leave out one value, so the sound moves to rules of
 * its own: the d20 over a range that skips 20 (and 1, when the set has its own natural 1), and one rule
 * per other die type. The original rule keeps its effect.
 */
function quietLandings(rules, { skip20, skip1 }) {
  if (!skip20 && !skip1) return rules;
  const out = [];
  for (const rule of rules) {
    const landing = rule.sound && !rule.result && (!rule.die || rule.die === "any");
    if (!landing) {
      out.push(rule);
      continue;
    }
    const { sound, ...rest } = rule;
    if (rest.effect || rest.moment || rest.macro) out.push(rest);
    out.push({ id: `${rule.id}-d20`, name: rule.name, die: "d20", result: { kind: "range", from: skip1 ? 2 : 1, to: skip20 ? 19 : 20 }, sound });
    for (const die of LANDING_DICE) out.push({ id: `${rule.id}-${die}`, name: rule.name, die, sound });
  }
  return out;
}

function register(entry) {
  // fx: shelved JB2A effects (docs/shelved-jb2a-effects.md), dropped if an old pack still has them
  const { slug, tier, holiday, featured, hero, heroFeatured, tint, group, family, fx, screen, jingle, leds, metal, inside, surface, landing, early, dsn, ...theme } = entry;
  if (Array.isArray(theme.rules)) theme.rules = theme.rules.map(quietMoment).map(resolveSound);
  if (Array.isArray(theme.rules)) theme.rules = quietLandings(theme.rules, { skip20: !!(screen?.nat20 || jingle), skip1: !!screen?.nat1 });
  const scope = themeScope();
  const themeId = `${scope}.${slug}`;
  if (REGISTERED.has(themeId)) return true;
  if (theme.appearance?.numbers?.font) {
    theme.appearance = { ...theme.appearance, numbers: { ...theme.appearance.numbers, font: resolveFont(theme.appearance.numbers.font) } };
  }
  // A Hero Die wears the look alone (no theme), so its own material travels by name in the look.
  const material = hero && ownMaterial("x", entry) ? heroMaterialKey(slug) : null;
  if (material && typeof dicerApi.registerMaterial === "function") theme.appearance = { ...theme.appearance, material };
  const sounds = ownSounds(entry);
  // quiet the dice pets on its rolls (older Dicer: features/holiday-fx.js does it by hand); the switch takes effect on reload
  if (sounds && quietPetsOn() && dicerQuietsPets()) theme.pets = { volume: 0 };
  // Dicer's browser: whose set it is on the card, and holiday sets out of season left out of All
  const season = HOLIDAY_BY_ID.get(holiday);
  theme.badge = game.i18n.localize(season ? `DICEY.HolidayTag.${season.id}` : group === "dragon" ? "DICEY.Tag.Dragon" : "DICEY.Tag.Short");
  const showInAll = () => !season || effective("holidaysInAll") === false || !!standing(season, today())?.inSeason;
  const options = { moduleId: scope, showInAll };
  // a material hook is taken when the theme registers, so the switch takes effect on reload
  const kind = leds && ledsOn() ? "leds" : metal ? "metal" : inside ? "inside" : "surface";
  const own = theme.appearance?.material ? null : ownMaterial(`${scope}-${kind}-${slug}`.slice(0, 64), entry);
  if (own) options.material = own;
  const done = dicerApi.registerTheme({ ...theme, id: themeId, perType: {} }, options);
  if (!done) {
    console.warn(`${PACKAGE_ID} | Dicer rejected theme "${slug}"`);
    return false;
  }
  if (landing && own) useLanding(landing, own.cacheKey, theme.appearance?.body?.type);
  list(themeId, entry);
  return true;
}

/** Puts a set on Dicey's own list (REGISTERED). */
function list(themeId, entry) {
  const { slug, holiday, featured, hero, heroFeatured, tint, group, family, screen, jingle } = entry;
  REGISTERED.set(themeId, {
    slug,
    name: entry.name,
    holiday: HOLIDAY_BY_ID.has(holiday) ? holiday : null,
    featured: featured === true,
    early: entry.early === true,
    hero: hero === true,
    heroFeatured: heroFeatured === true,
    tint: tint ?? null,
    group: group ?? null,
    family: family ?? null,
    screen: screen ?? null,
    jingle: jingle ?? null,
    sounds: ownSounds(entry),
  });
}

const DAMAGE_ENTRIES = new Map(); // slug -> pack entry of a damage set, for its quiet copy
const COPIES = new Set(); // theme ids of the hidden copies registered so far

/**
 * A hidden copy of a damage set, with the same look and other rules than the set's own. It is left out of
 * the theme browser and Dicey's lists (it is not in REGISTERED). Returns its theme id, or null.
 */
function damageCopy(slug, suffix, changeRules) {
  const scope = themeScope();
  const themeId = `${scope}.${slug}-${suffix}`;
  if (COPIES.has(themeId)) return themeId;
  const entry = DAMAGE_ENTRIES.get(slug);
  if (!entry || !dicerApi) return null;
  const { slug: _s, tier, holiday, featured, hero, heroFeatured, tint, group, fx, screen, jingle, leds, metal, inside, surface, landing, ...theme } = entry;
  theme.rules = changeRules(theme.rules ?? []).map(quietMoment).map(resolveSound);
  if (theme.appearance?.numbers?.font) {
    theme.appearance = { ...theme.appearance, numbers: { ...theme.appearance.numbers, font: resolveFont(theme.appearance.numbers.font) } };
  }
  const options = { moduleId: scope, showInAll: false };
  // the copy looks like the set, its own material included
  const material = ownMaterial(`${scope}-copy-${slug}-${suffix}`.slice(0, 64), entry);
  if (material) options.material = material;
  if (!dicerApi.registerTheme({ ...theme, id: themeId, perType: {} }, options)) return null;
  if (landing && material) useLanding(landing, material.cacheKey, theme.appearance?.body?.type);
  COPIES.add(themeId);
  return themeId;
}

/**
 * A damage set's quiet copy: no rule sounds. A damage type the GM gave a custom sound in Dicer's damage
 * type map uses it, so the custom sound replaces ours as it replaces Dicer's own. Only Dicer older than
 * 1.5.2 needs it.
 */
export function quietDamageSet(slug) {
  return damageCopy(slug, "quiet", (rules) =>
    rules.map(({ sound, ...rule }) => rule).filter((rule) => rule.effect || rule.moment || rule.macro),
  );
}

/** A damage set's copy that lands with one of Dicer's built-in sounds in place of its own. */
export function soundDamageSet(slug, builtin) {
  return damageCopy(slug, builtin, (rules) => rules.map((rule) => (rule.sound ? { ...rule, sound: { ...rule.sound, builtin } } : rule)));
}

/** The material hook a pack entry asks for, or null. */
function ownMaterial(key, { leds, metal, inside, surface, appearance }) {
  if (leds && ledsOn()) return ledMaterial(key, leds);
  if (metal) return metalMaterial(key, metal);
  if (inside) return insideMaterial(key, inside, appearance?.shapes);
  return surface ? surfaceMaterial(key, surface) : null;
}

const heroMaterialKey = (slug) => `${themeScope()}-hero-${slug}`.slice(0, 64);

/**
 * Registers a Hero Die set's own material (lights, crescents, embers) on every client at start, loaded or not: another player's Hero Die
 * names the material in its look and must draw here too.
 */
function registerHeroMaterial(entry) {
  if (!entry.hero || typeof dicerApi.registerMaterial !== "function") return;
  const key = heroMaterialKey(entry.slug);
  const material = ownMaterial(key, entry);
  if (material) dicerApi.registerMaterial(themeScope(), material);
}

/** True once a holiday's sets are registered with Dicer. */
export const isLoaded = (holidayId) => HOLIDAY_SETS.has(holidayId) && !pending.has(holidayId);

/** Registers a holiday's sets with Dicer (on demand, e.g. from its placeholder card). */
export function loadHoliday(holidayId) {
  const entries = pending.get(holidayId);
  if (!entries || !dicerApi) return 0;
  pending.delete(holidayId);
  let ok = 0;
  for (const e of entries) if (register(e)) ok++;
  Hooks.callAll("dicey.themesChanged", holidayId);
  return ok;
}

/** Theme ids of ours that this world already uses: a default, the damage map, any user's choice, an actor's. */
function idsInUse() {
  const scope = themeScope();
  const found = new Set();
  const scan = (value) => {
    if (value == null) return;
    const text = typeof value === "string" ? value : JSON.stringify(value);
    for (const m of text.matchAll(new RegExp(`${scope.replace(/[-.]/g, "\\$&")}\\.([a-z0-9-]+)`, "g"))) found.add(m[1]);
  };
  const get = (key) => {
    try {
      return game.settings.get("dicer", key);
    } catch {
      return null;
    }
  };
  for (const key of ["theme", "worldDefaultTheme", "damageTypeMap", "damageThemeOverrides"]) scan(get(key));
  // every user, not only this one: their dice must draw (and play their effects) on this client too
  for (const user of game.users ?? []) scan(user.flags?.dicer);
  for (const actor of game.actors ?? []) scan(actor.flags?.dicer);
  return found;
}

async function loadAll(api) {
  dicerApi = api;
  let ok = 0;
  let total = 0;

  const free = await fetchPack(FREE_PACK);
  total += free.length;
  for (const e of free) {
    noteInfo(e);
    if (e.group === "damage") DAMAGE_ENTRIES.set(e.slug, e);
    registerNativeSet(e);
    if (register(e)) ok++;
  }

  const [holidays, roster] = await Promise.all([fetchPack(HOLIDAY_PACK), fetchJson(ROSTER)]);
  const released = new Set(roster.released ?? []);
  const scope = themeScope();
  const byHoliday = new Map();
  for (const e of holidays) {
    if (!HOLIDAY_BY_ID.has(e.holiday)) {
      console.warn(`${PACKAGE_ID} | theme "${e.slug}" names an unknown holiday "${e.holiday}"`);
      continue;
    }
    if (!byHoliday.has(e.holiday)) byHoliday.set(e.holiday, []);
    byHoliday.get(e.holiday).push(e);
  }

  const inUse = idsInUse();
  const now = new Date();
  for (const [holidayId, entries] of byHoliday) {
    if (!released.has(holidayId) && !draftsOn()) {
      COMING_SOON.push(holidayId);
      const early = entries.filter((e) => e.early);
      if (!early.length) continue;
      listHoliday(holidayId, early);
      total += early.length;
      for (const e of early) {
        noteInfo(e);
        registerNativeSet(e);
        if (register(e)) ok++;
      }
      continue;
    }
    for (const e of entries) {
      noteInfo(e);
      registerHeroMaterial(e);
    }
    listHoliday(holidayId, entries);
    // for a player whose look was saved while Dicer was off, until they next log in
    for (const e of entries) registerNativeSet(e);
    const s = standing(HOLIDAY_BY_ID.get(holidayId), now);
    const soon = s && (s.inSeason || (s.start - now) / 86_400_000 <= UPCOMING_DAYS);
    const used = entries.some((e) => inUse.has(e.slug));
    if (soon || used) {
      total += entries.length;
      for (const e of entries) if (register(e)) ok++;
    } else pending.set(holidayId, entries);
  }
  console.log(
    `${PACKAGE_ID} | registered ${ok}/${total} themes with Dicer; ${pending.size} holidays load on demand, ` +
      `${COMING_SOON.length} coming soon`,
  );
}

function listHoliday(holidayId, entries) {
  HOLIDAY_SETS.set(
    holidayId,
    entries.map((e) => ({ id: `${themeScope()}.${e.slug}`, slug: e.slug, name: e.name, featured: e.featured === true, hero: e.hero === true, heroFeatured: e.heroFeatured === true, tint: e.tint ?? null, screen: e.screen ?? null, jingle: e.jingle ?? null })),
  );
}

/** Without Dicer: the released holiday sets that have a look for Dice So Nice (`dsn`), and no others. */
async function loadNative() {
  const [holidays, roster] = await Promise.all([fetchJson(HOLIDAY_PACK), fetchJson(ROSTER)]);
  const released = new Set(roster.released ?? []);
  for (const e of await fetchJson(FREE_PACK)) {
    if (!e.dsn || !registerNativeSet(e)) continue;
    noteInfo(e);
    list(`${themeScope()}.${e.slug}`, e);
  }
  for (const holidayId of HOLIDAY_BY_ID.keys()) {
    const entries = holidays.filter((e) => e.holiday === holidayId && (released.has(holidayId) || e.early) && e.dsn && registerNativeSet(e));
    if (!entries.length) continue;
    for (const e of entries) {
      noteInfo(e);
      list(`${themeScope()}.${e.slug}`, e);
    }
    listHoliday(holidayId, entries);
  }
  console.log(`${PACKAGE_ID} | Dicer is not active: ${REGISTERED.size} sets for Dice So Nice`);
}

/** Loads any pending holiday whose sets a changed document now uses (another player picks one mid-game). */
function loadUsed(changes) {
  const text = JSON.stringify(changes?.flags?.dicer ?? null);
  if (!pending.size || text === "null") return;
  const scope = themeScope();
  for (const [holidayId, entries] of [...pending]) {
    if (entries.some((e) => text.includes(`${scope}.${e.slug}`))) loadHoliday(holidayId);
  }
}

/** Makes sure the holiday of a set is registered with Dicer. */
export function loadSet(themeId) {
  for (const [holidayId, sets] of HOLIDAY_SETS) if (sets.some((s) => s.id === themeId)) loadHoliday(holidayId);
}

export function init() {
  if (!dicerActive()) {
    Hooks.once("diceSoNiceReady", async () => {
      try {
        await loadNative();
        Hooks.callAll("dicey.themesLoaded");
      } catch (err) {
        console.error(`${PACKAGE_ID} | failed to load the sets for Dice So Nice`, err);
      }
    });
    return;
  }
  Hooks.on("updateUser", (_doc, changes) => loadUsed(changes));
  Hooks.on("updateActor", (_doc, changes) => loadUsed(changes));
  Hooks.once("dicer.ready", async (api) => {
    try {
      registerFonts(api);
    } catch (err) {
      console.error(`${PACKAGE_ID} | failed to register fonts`, err);
    }
    try {
      await loadAll(api);
      Hooks.callAll("dicey.themesLoaded");
    } catch (err) {
      console.error(`${PACKAGE_ID} | failed to register themes`, err);
    }
  });
}
