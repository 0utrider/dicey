import { registerSettings } from "../settings.js";

/** Settings. First in the feature list: other features read settings. */
export const id = "settings";

export function init() {
  registerSettings();
}
