import { dicerActive, PACKAGE_ID, themeScope } from "../constants.js";
import { isOurs } from "./default-d4.js";

/**
 * Two additions to Dice So Nice's 3D Dice Settings:
 * - A button of ours at the end of its menu. It opens Dicer's theme browser on the Dicey tab, or Dicey settings without
 *   Dicer. The settings window stays open, so changes not saved yet are not lost.
 * - A theme of ours takes its own material, font and ink along when it is picked. Dice So Nice leaves those as they were
 *   until "Reset to the theme's values" is pressed, and most of our looks are nothing without their material.
 */
export const id = "diceSettings";

async function openDicey() {
  if (!dicerActive()) return void game.modules.get(PACKAGE_ID).api.openSettings();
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

export function init() {
  Hooks.on("renderDiceConfig", wholeThemes);
  Hooks.on("renderDiceConfig", addButton);
}
