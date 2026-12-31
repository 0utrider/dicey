/**
 * Dicey's settings pages, in the format of the Outpost Panel (docs/declaration.md in 0utrider/outpost), which draws them.
 * outpost-pages.js adds what is not plain data. `policy` is `true` (free, default or forced) or a list of the modes the GM may
 * pick. Labels and hints are i18n keys; defaults and scope come from the registration (settings.js), not from here.
 * `needsDicer` is ours: the field is left out without a Dicer that Dicey works with.
 */
import { DATA_ID, dicerActive } from "./constants.js";
import { HOLIDAYS, standing } from "./holiday-calendar.js";

const L = (key) => `DICEY.Settings.${key}`;
const field = (key, type, extra = {}) => ({ key, type, label: L(`${key}.Name`), hint: L(`${key}.Hint`), policy: true, ...extra });

/** The holiday checklist's options, re-read when a value changes: [id, label, { icon, badge? }]. */
export const holidayOptions = (today = new Date()) =>
  HOLIDAYS.map((h) => [h.id, h.label, { icon: h.icon, ...(standing(h, today)?.inSeason && { badge: "DICEY.Holidays.InSeason" }) }]);

/**
 * What the Hero Points tab needs at runtime, filled in by features/hero-die.js (which cannot be
 * imported here: it depends on the settings, which depend on this file).
 */
export const heroSource = {
  /** `[[slug, label]]` of the sets a Hero Die can be given by hand. */
  sets: () => [],
  /** `{ usable, note, link? }` for the Hero Points module. */
  status: () => ({ usable: false, note: "" }),
  /** Opens the Hero Points module's own settings. */
  open: () => {},
};

/** Greys a tab out, with a line saying why, while Dicer is off. */
const needsDicer = () => (dicerActive() ? null : { usable: false, note: game.i18n.localize(L("NeedsDicer")) });

export const declaration = {
  schema: 1,
  id: DATA_ID,
  title: "DICEY.Group",
  sections: [
    {
      id: "holidays",
      label: L("Tab.holidays"),
      icon: "fa-solid fa-gift",
      groups: [
        {
          fields: [
            field("holidayDice", "switch"),
            field("holidayPick", "select", { options: [["featured", L("holidayPick.featured")], ["random", L("holidayPick.random")]] }),
            field("holidaySkip", "checklist", { store: "unchecked", optionsFn: holidayOptions }),
          ],
        },
      ],
    },
    {
      id: "shapes",
      label: L("Tab.shapes"),
      icon: "fa-solid fa-dice-d4",
      groups: [{ fields: [field("axeheadD4", "switch")] }],
    },
    {
      id: "heroPoints",
      label: L("Tab.heroPoints"),
      icon: "fa-solid fa-circle-h",
      // greys the tab out, with a line saying why, while Hero Points cannot use it
      status: () => heroSource.status(),
      groups: [
        {
          fields: [
            field("heroDice", "switch"),
            field("heroPick", "select", {
              options: ["featured", "random", "manual"].map((v) => [v, L(`heroPick.${v}`)]),
            }),
            field("heroSet", "select", { optionsFn: () => heroSource.sets(), needs: ["heroPick", "manual"] }),
            field("heroPointsSettings", "button", { gm: true, policy: false, icon: "fa-solid fa-circle-h", buttonLabel: L("HeroPoints.Open"), onClick: () => heroSource.open() }),
          ],
        },
      ],
    },
    {
      // One value for the whole world, so only a GM sees it and there is no "Everyone" choice.
      id: "damage",
      label: L("Tab.damage"),
      icon: "fa-solid fa-burst",
      status: needsDicer,
      groups: [{ fields: [field("damageSets", "switch", { policy: false, gm: true })] }],
    },
    {
      // Effects cost frames and make noise: a GM can set a default, never lock a player into them.
      id: "effects",
      label: L("Tab.effects"),
      icon: "fa-solid fa-wand-magic-sparkles",
      groups: [
        {
          fields: ["screenFx", "fxSound", "jingles", "quietPets", "ledDice"].map((key) => field(key, "switch", { policy: ["free", "default"], needsDicer: ["quietPets", "ledDice"].includes(key) })),
        },
      ],
    },
    {
      id: "browser",
      label: L("Tab.browser"),
      icon: "fa-solid fa-table-cells-large",
      status: needsDicer,
      groups: [{ fields: [field("holidaysInAll", "switch"), field("inSeasonFirst", "switch")] }],
    },
  ],
};
