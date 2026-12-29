/**
 * Feature registry. Each feature module exports:
 *   id      - settings namespace (camelCase)
 *   init()  - register settings, hooks, API (runs on Foundry `init`)
 *   ready() - optional; runtime setup (runs on `ready`)
 *
 * Add a feature: create features/<name>.js, import it here, append to FEATURES.
 */
import * as settings from "./settings.js";
import * as themes from "./themes.js";
import * as damageMap from "./damage-map.js";
import * as numberSize from "./number-size.js";
import * as numberMarks from "./number-marks.js";
import * as holidays from "./holidays.js";
import * as holidayDice from "./holiday-dice.js";
import * as heroDie from "./hero-die.js";
import * as holidayFx from "./holiday-fx.js";
import * as welcome from "./welcome.js";
import * as dicerNote from "./dicer-note.js";
import * as content from "./content.js";
import * as effectsTest from "./effects-test.js";
import * as petHats from "./pet-hats.js";
import * as nativeSets from "./native-sets.js";
import * as dsnMaterials from "./dsn-materials.js";
import * as diceShapes from "./dice-shapes.js";
import * as diceSettings from "./dice-settings.js";
import * as defaultD4 from "./default-d4.js";

export const FEATURES = [settings, themes, damageMap, numberSize, numberMarks, holidays, holidayDice, heroDie, holidayFx, welcome, dicerNote, content, effectsTest, petHats, nativeSets, dsnMaterials, diceShapes, diceSettings, defaultD4];
