import { dicerActive, PACKAGE_ID, themeScope } from "../constants.js";
import { HOLIDAYS, HOLIDAY_BY_ID, setToday, standing, today } from "../holiday-calendar.js";
import { DRAGON_FAMILIES } from "../dragons.js";
import { effective, onSettingsChange } from "../settings.js";
import { COMING_SOON, HOLIDAY_SETS, REGISTERED, isLoaded, loadHoliday } from "./themes.js";
import { DiceySettings } from "../settings-app.js";

/**
 * Dicey in Dicer's theme browser.
 *
 * - Three tabs after Dicer's own: "Dicey" (our regular sets, with holiday sets in season first), "Dragons"
 *   (by family) and "Holidays" (the sets of holidays in season, then of the next one).
 * - All: holiday sets out of season are left out, and Dicey's in-season sets move up to just after
 *   the sets this user already uses (their default and any assigned to a slot). Both are settings.
 * - Every Dicey card gets the Outrider brand frame; holiday cards carry their holiday as the badge.
 * - Every other holiday is one static card there (the Dicey logo, no 3D thumbnail). A click opens it: its
 *   sets show under its name until the window closes. They are registered with Dicer only then, unless
 *   someone uses one. Holidays not released yet share a single static "Coming soon" card.
 *
 * The tabs, their order and sections, the badges and what All shows go through Dicer's own API
 * (`registerBrowserTab` here, `badge` and `showInAll` in themes.js). What it has no call for is added
 * around it, and only that goes missing should Dicer change its window: the order of All (a change to the
 * context object in `preRenderApplicationV2`), the static cards, the brand frame, tooltips and buttons.
 */

export const id = "holidays";

const BROWSER_ID = "dicer-theme-browser";
let DICEY_TAB = null; // tab ids, set in init: the theme scope needs the module list
let DRAGONS_TAB = null;
let HOLIDAYS_TAB = null;

export { today };

const state = new WeakMap(); // browser window -> { tab, later, soon }: what the last context was made for
const stateOf = (app) => state.get(app) ?? { tab: null, later: [], soon: [] };

const label = (holiday) => game.i18n.localize(holiday.label);

/** `{ holiday, inSeason, start, end }` for a holiday theme, or null for any other theme. */
function holidayOf(themeId, date) {
  const holiday = HOLIDAY_BY_ID.get(REGISTERED.get(themeId)?.holiday);
  if (!holiday) return null;
  const s = standing(holiday, date);
  return { holiday, inSeason: !!s?.inSeason, start: s?.start ?? null, end: s?.end ?? null };
}

/** In season first, then by the date the window opens, featured first within a holiday, then by name. */
function bySeason(a, b) {
  const [x, y] = [holidayOf(a.id, today()), holidayOf(b.id, today())];
  if (x.inSeason !== y.inSeason) return x.inSeason ? -1 : 1;
  const t = (x.start?.getTime() ?? Infinity) - (y.start?.getTime() ?? Infinity);
  if (t) return t;
  const f = (REGISTERED.get(b.id)?.featured ? 1 : 0) - (REGISTERED.get(a.id)?.featured ? 1 : 0);
  return f || a.name.localeCompare(b.name, game.i18n.lang);
}

/** The holiday that comes up next, of those with sets to show. */
function nextHoliday() {
  const waiting = [...HOLIDAY_SETS.keys()]
    .map((holidayId) => ({ holidayId, s: standing(HOLIDAY_BY_ID.get(holidayId), today()) }))
    .filter(({ s }) => s && !s.inSeason);
  return waiting.sort((a, b) => a.s.start - b.s.start)[0]?.holidayId ?? null;
}

const opened = new Set(); // holidays whose card was clicked, until the window closes

/** True for a holiday shown as one card in the Holidays tab. */
const bundled = (holidayId) => !standing(HOLIDAY_BY_ID.get(holidayId), today())?.inSeason && holidayId !== nextHoliday() && !opened.has(holidayId);

/** Registers the holidays whose sets the Holidays tab shows one by one. */
function loadShown() {
  for (const holidayId of HOLIDAY_SETS.keys()) if (!isLoaded(holidayId) && !bundled(holidayId)) loadHoliday(holidayId);
}

const inSeason = (theme) => !!holidayOf(theme.id, today())?.inSeason;
const isDamage = (theme) => REGISTERED.get(theme.id)?.group === "damage";
const isDragon = (theme) => REGISTERED.get(theme.id)?.group === "dragon";
/** The GM's or this user's own copy of one of our sets: Dicer remembers the module a copy came from. */
const isCopy = (theme) => theme.source !== "addon" && theme.forModule === themeScope();

/** Section names, by i18n key, with their icons. */
const SECTIONS = {
  "DICEY.Holidays.InSeason": "fa-solid fa-star",
  "DICEY.Holidays.ComingUp": "fa-solid fa-calendar-days",
  "DICEY.Holidays.AllYear": "fa-solid fa-bomb",
  "DICEY.Holidays.DamageTypes": "fa-solid fa-fire-flame-curved",
  "DICEY.Dragons.chromatic": "fa-solid fa-palette",
  "DICEY.Dragons.metallic": "fa-solid fa-coins",
  "DICEY.Dragons.crystal": "fa-solid fa-gem",
};

function registerTabs(api) {
  // Dicey: in season first, then the all-year sets, then the damage type sets in their own section.
  const rank = (theme) => (inSeason(theme) ? 0 : isDamage(theme) ? 2 : 1);
  api.registerBrowserTab(themeScope(), {
    id: DICEY_TAB,
    label: "DICEY.Tabs.Dicey",
    icon: `modules/${PACKAGE_ID}/assets/icons/dicey-mark-64.webp`,
    filter: (theme) => (REGISTERED.has(theme.id) ? (!REGISTERED.get(theme.id).holiday && !isDragon(theme)) || inSeason(theme) : isCopy(theme)),
    sort: (a, b) => rank(a) - rank(b) || (rank(a) === 0 ? bySeason(a, b) : a.name.localeCompare(b.name, game.i18n.lang)),
    sections: (theme) => game.i18n.localize(["DICEY.Holidays.InSeason", "DICEY.Holidays.AllYear", "DICEY.Holidays.DamageTypes"][rank(theme)]),
  });
  const kin = (theme) => DRAGON_FAMILIES.indexOf(REGISTERED.get(theme.id).family);
  api.registerBrowserTab(themeScope(), {
    id: DRAGONS_TAB,
    label: "DICEY.Tabs.Dragons",
    icon: "fa-solid fa-dragon",
    filter: isDragon,
    sort: (a, b) => kin(a) - kin(b) || a.name.localeCompare(b.name, game.i18n.lang),
    sections: (theme) => game.i18n.localize(`DICEY.Dragons.${REGISTERED.get(theme.id).family}`),
  });
  api.registerBrowserTab(themeScope(), {
    id: HOLIDAYS_TAB,
    label: "DICEY.Tabs.Holidays",
    icon: "fa-solid fa-gift",
    filter: (theme) => !!REGISTERED.get(theme.id)?.holiday && !bundled(REGISTERED.get(theme.id).holiday),
    sort: bySeason,
    sections: (theme) => {
      const { holiday } = REGISTERED.get(theme.id);
      if (inSeason(theme)) return game.i18n.localize("DICEY.Holidays.InSeason");
      return holiday === nextHoliday() ? game.i18n.localize("DICEY.Holidays.ComingUp") : label(HOLIDAY_BY_ID.get(holiday));
    },
  });
}

/** Close to Dicer's search: every word of the query appears in the name or the holiday. */
function matchesQuery(text, query) {
  const words = String(query ?? "").toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const hay = text.toLocaleLowerCase();
  return words.every((w) => hay.includes(w));
}

/** Cards this user already uses: their default and anything assigned to a slot. */
const inUse = (card) => card.isDefault || card.slotCount > 0;

function prepare(app, context) {
  if (app.id !== BROWSER_ID || !Array.isArray(context?.cards) || !Array.isArray(context.filters)) return;
  if (!REGISTERED.size) return;
  const st = { tab: context.filter, later: [], soon: [] };
  state.set(app, st);

  // a copy says whose set it came from
  const copies = new Set((game.modules.get("dicer").api?.listThemesFor?.(themeScope()) ?? []).map((t) => t.id));
  for (const card of context.cards) if (copies.has(card.id)) card.sourceLabel = game.i18n.localize("DICEY.Tag.Short");

  if (context.filter === "all" && effective("inSeasonFirst") !== false) {
    const pinned = context.cards.filter(inUse);
    const season = context.cards.filter((c) => !inUse(c) && inSeason(c)).sort(bySeason);
    context.cards = [...pinned, ...season, ...context.cards.filter((c) => !pinned.includes(c) && !season.includes(c))];
  }

  // Holidays further off: one card each, counted by their sets.
  const later = [];
  for (const [holidayId, sets] of HOLIDAY_SETS) {
    if (!bundled(holidayId)) continue;
    const holiday = HOLIDAY_BY_ID.get(holidayId);
    if (!matchesQuery(`${label(holiday)} ${sets.map((x) => x.name).join(" ")}`, context.query)) continue;
    later.push({ holiday, sets: sets.length, start: standing(holiday, today())?.start ?? null });
  }
  later.sort((a, b) => (a.start?.getTime() ?? Infinity) - (b.start?.getTime() ?? Infinity));
  const tab = context.filters.find((f) => f.id === HOLIDAYS_TAB);
  if (tab) tab.count += later.reduce((n, l) => n + l.sets, 0);
  if (context.filter !== HOLIDAYS_TAB) return;

  // one with a set to pick already has a card or a section of its own
  const soon = COMING_SOON.filter((h) => !HOLIDAY_SETS.has(h));
  const soonText = `${game.i18n.localize("DICEY.Holidays.SoonName")} ${soon.map((h) => label(HOLIDAY_BY_ID.get(h))).join(" ")}`;
  st.later = later;
  st.soon = soon.length && matchesQuery(soonText, context.query) ? soon : [];
  if (later.length || st.soon.length) Object.assign(context, { hasCards: true, noMatch: false });
}

const fmtDate = (date) => date?.toLocaleDateString(game.i18n.lang, { month: "short", day: "numeric" }) ?? "";

function seasonHint(info) {
  if (info.inSeason) return game.i18n.format("DICEY.Holidays.InSeasonUntil", { date: fmtDate(info.end) });
  return game.i18n.format("DICEY.Holidays.Returns", { date: fmtDate(info.start) });
}

/** Hovering a card tells where the set comes from: `DICEY.About.<slug>`. The badge keeps its own tooltip. */
function addAbout(card, themeId) {
  const key = `DICEY.About.${REGISTERED.get(themeId).slug}`;
  if (!game.i18n.has(key)) return;
  card.removeAttribute("title");
  card.dataset.tooltip = game.i18n.localize(key);
  card.dataset.tooltipClass = "dicey-about";
  card.dataset.tooltipDirection = "DOWN";
}

function decorateCard(el, themeId, date) {
  const info = holidayOf(themeId, date);
  el.classList.add("dicey-card");
  el.classList.toggle("dicey-damage", REGISTERED.get(themeId)?.group === "damage");
  if (!info) {
    // The preview panel is narrow: a short tag leaves room for the name.
    const tag = el.querySelector(".dicer-detail-head .dicer-badge");
    if (tag) tag.textContent = game.i18n.localize(REGISTERED.get(themeId)?.group === "dragon" ? "DICEY.Tag.Dragon" : "DICEY.Tag.Short");
    return;
  }
  el.classList.add("dicey-holiday");
  el.classList.toggle("dicey-in-season", info.inSeason);
  el.classList.toggle("dicey-featured", !!REGISTERED.get(themeId)?.featured);
  const badge = el.querySelector(".dicer-card-meta .dicer-badge, .dicer-detail-head .dicer-badge");
  if (!badge) return;
  if (!badge.querySelector(".dicey-icon")) {
    const icon = document.createElement("i");
    icon.className = `dicey-icon ${info.holiday.icon}`;
    badge.prepend(icon, " ");
  }
  badge.removeAttribute("title");
  const tag = REGISTERED.get(themeId)?.hero ? "DICEY.Holidays.HeroDie" : REGISTERED.get(themeId)?.featured ? "DICEY.Holidays.Featured" : null;
  const featured = tag ? ` (${game.i18n.localize(tag)})` : "";
  badge.dataset.tooltip = `${label(info.holiday)}${featured}: ${seasonHint(info)}`;
}

function sectionHeader(text, icon) {
  const h = document.createElement("div");
  h.className = "dicey-section";
  h.innerHTML = `<i class="${icon}"></i> <span></span>`;
  h.querySelector("span").textContent = text;
  return h;
}

const LOGO = () => `modules/${PACKAGE_ID}/assets/icons/dicey-256.webp`;

/** A static card: the Dicey logo instead of a 3D thumbnail, so it costs nothing to show. */
function staticCard({ name, badge, icon, tooltip, kind, holidayId }) {
  const card = document.createElement("div");
  card.className = `dicer-theme-card dicey-card dicey-static dicey-${kind}`;
  card.tabIndex = 0;
  if (holidayId) card.dataset.diceyHoliday = holidayId;
  if (tooltip) card.dataset.tooltip = tooltip;
  card.innerHTML = `<div class="dicer-stage"><img class="dicey-static-art" alt=""><span class="dicey-static-mark"><i></i></span></div>
    <div class="dicer-card-name"></div><div class="dicer-card-meta"><span class="dicer-badge"></span></div>`;
  card.querySelector("img").src = LOGO();
  card.querySelector(".dicey-static-mark i").className = icon;
  card.querySelector(".dicer-card-name").textContent = name;
  card.querySelector(".dicer-badge").textContent = badge;
  return card;
}

function placeholderCards(st) {
  const out = [];
  if (st.later.length) {
    out.push(sectionHeader(game.i18n.localize("DICEY.Holidays.Later"), "fa-solid fa-calendar"));
    for (const { holiday, sets, start } of st.later) {
      out.push(
        staticCard({
          kind: "later",
          holidayId: holiday.id,
          name: label(holiday),
          icon: holiday.icon,
          badge: `${game.i18n.format(sets === 1 ? "DICEY.Holidays.Set" : "DICEY.Holidays.Sets", { count: sets })} · ${fmtDate(start)}`,
          tooltip: game.i18n.localize("DICEY.Holidays.LoadHint"),
        }),
      );
    }
  }
  if (st.soon.length) {
    const names = st.soon.map((h) => label(HOLIDAY_BY_ID.get(h))).join(", ");
    out.push(sectionHeader(game.i18n.localize("DICEY.Holidays.Soon"), "fa-solid fa-hourglass-half"));
    out.push(
      staticCard({
        kind: "soon",
        name: game.i18n.localize("DICEY.Holidays.SoonName"),
        icon: "fa-solid fa-hourglass-half",
        badge: game.i18n.format("DICEY.Holidays.SoonBadge", { count: st.soon.length }),
        tooltip: game.i18n.format("DICEY.Holidays.SoonHint", { names }),
      }),
    );
  }
  return out;
}

/** An icon-only button for Dicey's settings, between Dicer's Dice tray and its settings cog. */
function addSettingsButton(element) {
  const bar = element.querySelector(".dicer-toolbar-actions");
  if (!bar || bar.querySelector(".dicey-open-settings")) return;
  const label = game.i18n.localize("DICEY.Settings.Open");
  const button = document.createElement("button");
  button.type = "button";
  button.className = "dicer-icon dicey-open-settings";
  button.dataset.tooltip = label;
  button.setAttribute("aria-label", label);
  const img = document.createElement("img");
  img.src = `modules/${PACKAGE_ID}/assets/icons/dicey-mark-64.webp`;
  img.alt = "";
  button.append(img);
  const cog = bar.querySelector('[data-action="openSettings"]');
  if (cog) cog.before(button);
  else bar.append(button);
}

function openSettings() {
  const open = foundry.applications.instances.get("dicey-settings");
  if (open) return open.bringToFront?.() ?? open.render(true);
  return new DiceySettings().render(true);
}

function render(app, element) {
  if (app.id !== BROWSER_ID || !(element instanceof HTMLElement)) return;
  const { tab, ...st } = stateOf(app);
  if (!element.dataset.diceyBound) {
    element.dataset.diceyBound = "";
    element.addEventListener("click", (ev) => onClick(app, ev), true);
  }

  const date = today();
  for (const card of element.querySelectorAll(".dicer-theme-card[data-theme]")) {
    if (!REGISTERED.has(card.dataset.theme)) continue;
    decorateCard(card, card.dataset.theme, date);
    addAbout(card, card.dataset.theme);
  }
  const detail = element.querySelector(".dicer-theme-detail[data-theme]");
  if (detail && REGISTERED.has(detail.dataset.theme)) decorateCard(detail, detail.dataset.theme, date);
  for (const id of [DICEY_TAB, DRAGONS_TAB, HOLIDAYS_TAB]) element.querySelector(`.dicer-segmented [data-filter="${id}"]`)?.classList.add("dicey-tab");
  addSettingsButton(element);

  if (![DICEY_TAB, DRAGONS_TAB, HOLIDAYS_TAB].includes(tab)) return;
  const grid = element.querySelector(".dicer-theme-grid");
  if (!grid) return;
  const icons = new Map([...HOLIDAYS.map((h) => [label(h), h.icon]), ...Object.entries(SECTIONS).map(([key, icon]) => [game.i18n.localize(key), icon])]);
  for (const head of grid.querySelectorAll(".dicer-theme-section")) {
    const icon = icons.get(head.textContent.trim());
    if (icon) head.replaceWith(sectionHeader(head.textContent.trim(), icon));
  }
  const cards = placeholderCards(st);
  if (cards.length) grid.append(...cards);
}

function onClick(app, ev) {
  if (ev.target.closest?.(".dicey-open-settings")) {
    ev.preventDefault();
    ev.stopPropagation();
    openSettings();
    return;
  }
  // A holiday card: register its sets with Dicer if they are not yet, then show them.
  const later = ev.target.closest?.(".dicey-later[data-dicey-holiday]");
  if (later) {
    ev.preventDefault();
    ev.stopPropagation();
    later.classList.add("is-loading");
    opened.add(later.dataset.diceyHoliday);
    loadHoliday(later.dataset.diceyHoliday);
    app.render();
    return;
  }
}

const rerender = () => foundry.applications.instances.get(BROWSER_ID)?.render();

export function init() {
  if (!dicerActive()) return void exposeCalendar();
  DICEY_TAB = `${themeScope()}.tab-dicey`;
  DRAGONS_TAB = `${themeScope()}.tab-dragons`;
  HOLIDAYS_TAB = `${themeScope()}.tab-holidays`;
  Hooks.once("dicer.ready", registerTabs);
  Hooks.on("preRenderApplicationV2", prepare);
  Hooks.on("renderApplicationV2", render);
  Hooks.on("closeApplicationV2", (app) => app.id === BROWSER_ID && opened.clear());
  Hooks.once("dicey.themesLoaded", loadShown);
  onSettingsChange(rerender);
  Hooks.on("dicey.themesChanged", rerender);
  exposeCalendar();
}

function exposeCalendar() {
  const api = game.modules.get(PACKAGE_ID).api;
  api.holidays = {
    calendar: HOLIDAYS,
    /** Holidays in season on a date (default today). */
    inSeason: (date = today()) => HOLIDAYS.filter((h) => standing(h, date)?.inSeason).map((h) => h.id),
    /** Dev: show holidays that are not released yet. Takes effect on reload. */
    drafts(on = true) {
      try {
        if (on) localStorage.setItem(`${PACKAGE_ID}.drafts`, "1");
        else localStorage.removeItem(`${PACKAGE_ID}.drafts`);
      } catch {}
      return "Reload Foundry (F5) to apply.";
    },
    /** Show the browser as on another day, e.g. preview("2026-12-20"); preview() goes back to today. */
    preview(isoDate) {
      setToday(isoDate ? new Date(`${isoDate}T00:00:00`) : null);
      if (dicerActive()) loadShown();
      rerender();
      return today().toDateString();
    },
  };
}
