import { dicerActive, dicerFits } from "./constants.js";

export const DICER_URL = "https://github.com/roileaf/dicer";

/**
 * What to offer a GM while Dicer is off, or null when there is nothing to offer: players cannot
 * install or switch on modules. `ready` is true when Dicer 2 is installed and only switched off, `old`
 * when the Dicer here is from before 2.0.14.
 */
export function dicerOffer() {
  if (dicerActive() || !game.user.isGM || !game.user.can("SETTINGS_MODIFY")) return null;
  const installed = !!game.modules.get("dicer");
  return { ready: installed && dicerFits(), old: installed && !dicerFits() };
}

/** True when this server has no Dicer that Dicey works with: none at all, or one from before 2.0.14. */
export const dicerMissing = () => !dicerFits();

/** Opens Manage Modules when Dicer only needs switching on, else its page. */
export function takeOffer({ ready }) {
  if (ready) new foundry.applications.sidebar.apps.ModuleManagement().render({ force: true });
  else window.open(DICER_URL, "_blank", "noopener,noreferrer");
}
