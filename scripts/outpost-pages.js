/**
 * What Dicey hands to the Outpost Panel, which draws its settings (scripts/lib/outpost-bridge.js): the pages from
 * settings-declaration.js, with this module's own rules for values (settings.js), the footer buttons and the note about Dicer.
 */
import { dicerActive, PACKAGE_ID, prodActive } from "./constants.js";
import { dicerMissing, dicerOffer, takeOffer } from "./dicer-offer.js";
import { FOLDER } from "./features/content.js";
import { showDicerNote } from "./features/dicer-note.js";
import { declaration } from "./settings-declaration.js";
import { clearOwn, defaultOf, effective, hasOwnValue, isLocked, policyOf, setOwn, setPolicy } from "./settings.js";

const L = (key) => `DICEY.Settings.${key}`;
const api = () => game.modules.get(PACKAGE_ID).api;
const openMenu = (key) => new (game.settings.menus.get(key).type)().render({ force: true });

const footer = [
  { label: L("OpenThemes"), hint: L("OpenThemesHint"), icon: "fa-solid fa-dice-d20", showIf: dicerActive, onClick: () => openMenu("dicer.themeBrowser") },
  { label: "DICEY.DicerNote.Get", hint: L("OpenDicerNoteHint"), icon: "fa-solid fa-dice-d20", showIf: dicerMissing, onClick: () => showDicerNote() },
  {
    label: L("OpenDiceSettings"),
    hint: L("OpenDiceSettingsHint"),
    icon: "fa-solid fa-dice",
    showIf: () => game.settings.menus.has("dice-so-nice.dice-so-nice"),
    onClick: () => openMenu("dice-so-nice.dice-so-nice"),
  },
  {
    label: L("OpenTest"),
    hint: L("OpenTestHint"),
    icon: "fa-solid fa-wand-magic-sparkles",
    gm: true,
    showIf: dicerActive,
    // The effects test stays under the dice, so the panel gets out of its way (unsaved changes are kept).
    onClick: async (_form, panel) => {
      await panel.minimize();
      api().effectsTest();
    },
  },
];

/** For a GM without Dicer: what it would add. */
function dicerBanner() {
  const offer = dicerOffer();
  if (!offer) return null;
  return {
    id: "dicer-offer",
    tone: "info",
    text: "DICEY.DicerNote.Line",
    links: offer.ready ? [{ label: "DICEY.DicerNote.Enable", icon: "fa-solid fa-cubes", onClick: () => takeOffer(offer) }] : [],
  };
}

/** Fields that only do something with Dicer are left out while a Dicer that Dicey works with is not on. */
const usable = (f) => !f.needsDicer || dicerActive();

/** The declaration for the panel, or null for a dev build that stays idle beside the released module. */
export function outpostPages() {
  if (prodActive()) return null;
  return {
    ...declaration,
    image: `modules/${PACKAGE_ID}/assets/icons/dicey-64.webp`,
    sections: declaration.sections.map((s) => ({ ...s, groups: s.groups.map((g) => ({ ...g, fields: g.fields.filter(usable) })) })),
    footer,
    banner: dicerBanner,
    macros: { folder: FOLDER.id },
    io: { read: effective, write: setOwn, clear: clearOwn, defaultOf, policyOf, setPolicy, hasOwn: hasOwnValue, isLocked },
  };
}
