import { DATA_ID, PACKAGE_ID } from "../constants.js";
import { DICER_URL, dicerOffer, takeOffer } from "../dicer-offer.js";

/**
 * A GM's first load without Dicer: a small note saying what Dicer adds. Shown once on each browser,
 * whatever the world. The "Get Dicer" button at the foot of Dicey settings opens it again, for players too.
 */

export const id = "dicerNote";

const t = (key) => foundry.utils.escapeHTML(game.i18n.localize(key));

export async function showDicerNote(offer = { ready: false, old: !!game.modules.get("dicer") }) {
  const action = await foundry.applications.api.DialogV2.wait({
    classes: ["dicey-welcome", "dicey-dicer-note"],
    window: { title: "DICEY.Welcome.Title", icon: "fa-solid fa-dice-d20" },
    position: { width: 440 },
    content: `<div class="dicey-welcome-body">
      <header class="dicey-welcome-hero">
        <img src="modules/${PACKAGE_ID}/assets/icons/dicey-64.webp" alt="">
        <div><h2>${t("DICEY.DicerNote.Title")}</h2><p>${t("DICEY.DicerNote.Intro")}</p></div>
      </header>
      <p class="dicey-welcome-season">${t("DICEY.DicerNote.Body")}</p>
      <p class="dicey-welcome-link"><a href="${DICER_URL}" target="_blank" rel="noopener noreferrer"><i class="fa-brands fa-github"></i> ${t("DICEY.DicerNote.Page")}</a></p>
      <p class="dicey-welcome-foot">${t(`DICEY.DicerNote.Foot${offer.ready ? "Ready" : offer.old ? "Old" : ""}`)}</p>
    </div>`,
    buttons: [
      { action: "take", label: offer.ready ? "DICEY.DicerNote.Enable" : "DICEY.DicerNote.Get", icon: offer.ready ? "fa-solid fa-cubes" : "fa-solid fa-arrow-up-right-from-square", callback: () => (takeOffer(offer), "take") },
      { action: "close", label: "DICEY.DicerNote.Close", icon: "fa-solid fa-check", default: true },
    ],
    rejectClose: false,
  });
  return action;
}

export function ready() {
  const offer = dicerOffer();
  if (!offer || game.settings.get(DATA_ID, "dicerNoteSeen")) return;
  // Marked first: a refresh or an error must not bring it back.
  game.settings.set(DATA_ID, "dicerNoteSeen", true).then(() => showDicerNote(offer)).catch((err) => console.warn(`${DATA_ID} | Dicer note failed`, err));
}
