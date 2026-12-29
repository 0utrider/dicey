import { dicerActive, PACKAGE_ID, themeScope } from "../constants.js";
import { openDiceySettings } from "../settings-app.js";
import { isOurs, MARK } from "./default-d4.js";

/**
 * Three additions to Dice So Nice's 3D Dice Settings:
 * - A button of ours at the end of its menu. It opens Dicer's theme browser on the Dicey tab, or Dicey settings without
 *   Dicer. The settings window stays open, so changes not saved yet are not lost.
 * - A theme of ours takes its own material, font and ink along when it is picked. Dice So Nice leaves those as they were
 *   until "Reset to the theme's values" is pressed, and most of our looks are nothing without their material.
 * - While it is open it follows the player's dice: a theme put on in Dicer's browser shows there at once. Changes to the
 *   dice not saved yet give way, and Undo in that window brings them back. Its other tabs are left alone.
 */
export const id = "diceSettings";

async function openDicey() {
  if (!dicerActive()) return void openDiceySettings();
  const app = game.modules.get("dicer").api.openThemes();
  await app.render({ force: true });
  app.bringToFront();
  // Dicer has no call for picking a tab
  app.element.querySelector(`.dicer-segmented [data-filter="${themeScope()}.tab-dicey"]:not(.active)`)?.click();
}

function addButton(app, element) {
  const nav = element.querySelector("nav.tabs");
  if (!nav || nav.querySelector(".dicey-open-themes")) return;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "dicey-open-themes";
  button.dataset.tooltip = game.i18n.localize(dicerActive() ? "DICEY.OpenThemes" : "DICEY.Settings.Open");
  const img = document.createElement("img");
  img.src = foundry.utils.getRoute(`modules/${PACKAGE_ID}/assets/icons/dicey-mark-64.webp`);
  img.alt = "";
  const text = document.createElement("span");
  text.textContent = game.i18n.localize("DICEY.Group");
  button.append(img, text);
  button.addEventListener("click", () => openDicey().catch((err) => console.error(`${PACKAGE_ID} | the Things Got Dicey button`, err)));
  nav.append(button);
}

function wholeThemes(app, element) {
  if (element.dataset.diceyThemes) return;
  element.dataset.diceyThemes = "1";
  const last = new WeakMap();
  const fields = 'select[name^="appearance["][name$="[colorset]"]';
  // what it shows before the player touches it
  element.addEventListener("pointerdown", () => element.querySelectorAll(fields).forEach((s) => last.set(s, s.value)), true);
  element.addEventListener("change", (ev) => {
    const select = ev.target;
    if (!select.matches?.(fields) || last.get(select) === select.value) return;
    last.set(select, select.value);
    // once Dice So Nice has dealt with the change itself
    if (isOurs(select.value)) setTimeout(() => select.parentElement.querySelector(".fa-rotate-left")?.click());
  });
}

const shown = new WeakMap();
const savedLook = () => JSON.stringify(game.user.flags?.["dice-so-nice"]?.appearance ?? null);

/** True when the window has the saved dice already: nothing to do, whoever saw to it (a later Dicer may do this itself). */
function showsSaved(app) {
  if (app.lookDocument !== game.user || app.currentRole !== "basic") return false;
  const saved = game.user.flags?.["dice-so-nice"]?.appearance ?? {};
  const form = app._readFormAppearance();
  const fields = ["colorset", "material", "font", "system", "texture", "labelInk", "diceColor", "labelColor", "edgeColor", MARK];
  return (
    Object.keys(saved).sort().join() === Object.keys(form).sort().join() &&
    Object.entries(saved).every(([die, look]) => fields.every((key) => look[key] === undefined || String(look[key]) === String(form[die][key])))
  );
}

/** Shows the saved dice in one open window, the way its own Reset does (private methods of Dice So Nice). */
async function follow(app) {
  if (shown.get(app) === savedLook()) return;
  await Promise.allSettled([app._lookChange, app._saving]);
  if (!app.rendered) return;
  shown.set(app, savedLook());
  if (showsSaved(app)) return;
  const scope = app._scopes.get(game.user);
  if (!scope) return;
  if (app.lookDocument !== game.user || app.currentRole !== "basic") {
    // read again when the player goes back to their basic dice
    delete scope.roleBuffers.basic;
    delete scope.built.basic;
    return;
  }
  await Promise.all(app.systemSettingsDialogList.map((dialog) => dialog.close()));
  const before = app._undoState();
  const unsaved = app._undoSteps.length > 0;
  delete app._roleBuffers.basic;
  delete app._scope.built.basic;
  await app._rebuildAppearanceTabs(app._getRoleBuffer("basic"));
  app.onApply();
  app._recordUndo(before);
  if (unsaved) ui.notifications.info(game.i18n.localize("DICEY.DiceSettings.Followed"));
}

// a theme is put on in several writes
let timer = null;
function followSoon() {
  clearTimeout(timer);
  timer = setTimeout(async () => {
    const window3d = game.settings.menus.get("dice-so-nice.dice-so-nice")?.type;
    if (!window3d) return;
    for (const app of [...foundry.applications.instances.values()]) {
      if (!(app instanceof window3d) || !app.isUser || !app.rendered) continue;
      await follow(app).catch((err) => console.warn(`${PACKAGE_ID} | 3D Dice Settings not refreshed`, err));
    }
  }, 400);
}

export function init() {
  Hooks.on("renderDiceConfig", wholeThemes);
  Hooks.on("renderDiceConfig", (app) => shown.set(app, savedLook()));
  Hooks.on("updateUser", (user, changes) => user === game.user && changes.flags?.["dice-so-nice"] && followSoon());
  Hooks.on("closeApplicationV2", (app) => app.id === "dicer-theme-browser" && followSoon());
  Hooks.on("renderDiceConfig", addButton);
}
