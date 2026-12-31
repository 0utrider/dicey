import { DATA_ID, PACKAGE_ID, prodActive } from "./constants.js";
import { FEATURES } from "./features/index.js";
import { connectOutpost } from "./lib/outpost-bridge.js";
import { outpostPages } from "./outpost-pages.js";

// At the top level: it adds its own `init` listener. "settingsWindow" is the key of the settings window Dicey had before 2.0.2.
const openSettings = connectOutpost({ declaration: outpostPages, packageId: PACKAGE_ID, name: "Things Got Dicey", icon: "dicey-glyph", menuKey: "settingsWindow" });

function runPhase(phase) {
  for (const feature of FEATURES) {
    try {
      feature[phase]?.();
    } catch (err) {
      console.error(`${PACKAGE_ID} | feature "${feature.id}" failed during ${phase}`, err);
    }
  }
}

Hooks.once("init", () => {
  if (prodActive()) return;
  game.modules.get(PACKAGE_ID).api = { openSettings };
  runPhase("init");
});

Hooks.once("ready", () => {
  if (prodActive()) {
    ui.notifications.error(
      `${PACKAGE_ID} is not loaded because ${DATA_ID} is active in this world. Disable one of them.`,
      { permanent: true },
    );
    return;
  }
  runPhase("ready");
});
