import { DATA_ID, dicerActive, themeScope } from "../constants.js";
import { effective, isLocked, onSettingsChange, policyOf, setOwn } from "../settings.js";

/**
 * The axehead d4 is the d4 of our sets: whoever wears one throws it, damage dice included, until they pick a shape
 * for the d4 themselves or switch it off in Dicey settings.
 *
 * Nothing is saved for the d4: an entry of its own would keep the old set's colours when the player picks another
 * theme in 3D Dice Settings. The look for all dice carries a mark instead (`MARK`), written by the player it belongs
 * to, and every client draws from that (`shapeOverLook` in dice-shapes.js), so all see the same die.
 */
export const id = "defaultD4";

const KEY = "axeheadD4";
const DSN = "dice-so-nice";
export const MARK = "diceyD4";
export const AXEHEAD_D4 = `${DATA_ID}.axehead-look`;

/** Dice So Nice's own shapes. */
export const PLAIN = new Set(["standard", "chamfered", "rounded", undefined, null, ""]);

/** True for a Dice So Nice theme of ours. */
export const isOurs = (theme) => typeof theme === "string" && (theme.startsWith(`${themeScope()}.`) || theme.startsWith(`${DATA_ID}-`));

const marked = (die) => die?.[MARK] === true || die?.[MARK] === "true";

/** True when these dice (a player's saved look) throw the axehead d4 without having picked it. */
export const throwsAxeheadD4 = (look) => marked(look?.global) && !look.d4 && PLAIN.has(look.global.system);

const lookOf = (user) => user?.flags?.[DSN]?.appearance;

/**
 * True when the saved dice look like this Dicer theme. After a Save in 3D Dice Settings Dicer still names the theme worn
 * before for a moment, and that one says nothing about the dice just saved.
 */
function looksLike(theme, global) {
  const look = game.modules.get("dicer").api.themeLook?.(theme)?.global;
  return !look || ["diceColor", "labelColor", "edgeColor"].every((key) => String(look[key]).toLowerCase() === String(global?.[key]).toLowerCase());
}

/** A set of ours, a player's copy of one, or one they changed a little in 3D Dice Settings (that takes Dicer's theme off). */
function wearsOurs() {
  const { global } = lookOf(game.user) ?? {};
  if (isOurs(global?.colorset)) return true;
  const theme = dicerActive() ? game.user.flags?.dicer?.appearance?.global?.theme : null;
  const changed = marked(global) && global.colorset === "custom";
  if (!theme || theme === "default") return changed;
  const ours = theme.startsWith(`${themeScope()}.`) || !!game.modules.get("dicer").api.listThemesFor?.(themeScope())?.some((t) => t.id === theme);
  return ours && (looksLike(theme, global) || changed);
}

async function sync() {
  const { global } = lookOf(game.user) ?? {};
  if (!global) return;
  const want = !!effective(KEY) && wearsOurs();
  if (want === marked(global)) return;
  await game.user.update({ [`flags.${DSN}.appearance.global.${MARK}`]: want ? true : new foundry.data.operators.ForcedDeletion() });
  markWindows(want);
}

// a set is put on in several writes
let timer = null;
function syncSoon() {
  clearTimeout(timer);
  timer = setTimeout(() => sync().catch((err) => console.error(`${DATA_ID} | default d4`, err)), 150);
}

/** The player saved a d4 of Dice So Nice's own shape: they want that one, with any set. */
async function keepPlain() {
  // what a GM saves while they decide for everyone is handed to the players too
  if (!effective(KEY) || isLocked(KEY) || (game.user.isGM && policyOf(KEY).mode !== "free")) return;
  await setOwn(KEY, false);
  ui.notifications.info(game.i18n.localize("DICEY.DefaultD4.Off"));
}

/**
 * 3D Dice Settings reads only the fields it knows, so the mark gets a hidden one, and its preview and Undo learn of
 * it. A d4 the player opens there starts out as the axehead; left as it is it stays no pick of its own, while one put
 * on a shape of Dice So Nice's is kept as a pick. Private methods: without them only the preview is off.
 */
const FIELD = `appearance[global][${MARK}]`;
const field = (app) => app.element?.querySelector(`[name="${FIELD}"]`);
const isUserLook = (app) => app.isUser && app.currentRole === "basic";

function teachWindow() {
  const proto = game.settings.menus.get(`${DSN}.${DSN}`)?.type?.prototype;
  const names = ["_readFormAppearance", "_rebuildAppearanceTabs", "_sameLookDice", "_addDieBlock", "_renderAppearanceTab"];
  if (!proto || !names.every((name) => typeof proto[name] === "function")) return;
  const [read, rebuild, same, addDie, renderTab] = names.map((name) => proto[name]);

  proto._readFormAppearance = function (...args) {
    const look = read.apply(this, args);
    if (isUserLook(this) && look?.global && (field(this) ? field(this).value === "true" : marked(lookOf(this.lookUser)?.global))) look.global[MARK] = true;
    return look;
  };
  proto._rebuildAppearanceTabs = function (look, ...rest) {
    if (isUserLook(this) && field(this)) field(this).value = String(marked(look?.global));
    return rebuild.call(this, look, ...rest);
  };
  // which dice are the same as all the others, and so are not saved
  proto._sameLookDice = function (look, types, role = this.currentRole) {
    const { global, d4 } = look ?? {};
    if (role !== "basic" || !d4 || !marked(global) || !PLAIN.has(global.system)) return same.call(this, look, types, role);
    if (d4.system === AXEHEAD_D4) return same.call(this, { ...look, d4: { ...d4, system: global.system } }, types, role);
    return same.call(this, look, types, role).filter((type) => type !== "d4" || !PLAIN.has(d4.system));
  };
  // Dice So Nice 7.1 saves only the fields it knows
  const flag = proto._appearanceFlag;
  if (typeof flag === "function") {
    proto._appearanceFlag = function (data, ...rest) {
      const mark = marked(data?.appearance?.global);
      const saved = flag.call(this, data, ...rest);
      if (mark && saved?.appearance?.global) saved.appearance.global[MARK] = true;
      return saved;
    };
  }
  const opening = new WeakSet();
  proto._addDieBlock = async function (type, ...rest) {
    const axehead = type === "d4" && isUserLook(this) && throwsAxeheadD4(this._readFormAppearance());
    if (axehead) opening.add(this);
    try {
      return await addDie.call(this, type, ...rest);
    } finally {
      opening.delete(this);
    }
  };
  proto._renderAppearanceTab = function (type, look, ...rest) {
    return renderTab.call(this, type, type === "d4" && opening.has(this) ? { ...look, system: AXEHEAD_D4 } : look, ...rest);
  };
}

/**
 * Dicer shows a theme it puts on in an open 3D Dice Settings at once, but the mark is written a moment after that.
 * Without this, Save there would take it off again. A window with another theme picked and not saved yet is left alone.
 */
function markWindows(want) {
  const window3d = game.settings.menus.get(`${DSN}.${DSN}`)?.type;
  if (!window3d) return;
  for (const app of foundry.applications.instances.values()) {
    if (!(app instanceof window3d) || !app.rendered || !isUserLook(app) || (app.lookUser ?? game.user) !== game.user) continue;
    const mark = field(app);
    const picked = app.element.querySelector('[name="appearance[global][colorset]"]')?.value;
    if (!mark || mark.value === String(want) || picked !== lookOf(game.user)?.global?.colorset) continue;
    mark.value = String(want);
    // what the next Undo goes back to
    const base = app._undoBase?.appearance?.global;
    if (base && want) base[MARK] = true;
    else if (base) delete base[MARK];
    app.onApply?.();
  }
}

function inWindow(app, element) {
  if (!app.isUser || field(app)) return;
  const user = app.lookUser ?? game.user;
  const mark = document.createElement("input");
  mark.type = "hidden";
  mark.name = FIELD;
  mark.dataset.dtype = "Boolean";
  mark.value = String(marked(lookOf(user)?.global));
  element.append(mark);
  // before Dice So Nice draws the dice again; "custom" is the same set with something changed
  const change = ({ target }) => {
    if (!isUserLook(app) || target.name !== "appearance[global][colorset]" || target.value === "custom") return;
    mark.value = String(isOurs(target.value) && (user !== game.user || !!effective(KEY)));
  };
  element.addEventListener("input", change, true);
  element.addEventListener("change", change, true);
}

export function init() {
  const module = game.modules.get(DSN);
  if (!module?.active || foundry.utils.isNewerVersion("7.0.0", module.version)) return;
  Hooks.once("ready", teachWindow);
  Hooks.on("renderDiceConfig", inWindow);
  onSettingsChange((key) => [KEY, "policies"].includes(key) && game.ready && syncSoon());
  Hooks.on("updateUser", (user, changes, options, userId) => {
    if (user !== game.user) return;
    const written = changes.flags?.[DSN] ?? {};
    const look = Object.keys(written).some((key) => /appearance$/.test(key));
    if (!look && !changes.flags?.dicer) return;
    const d4 = written.appearance?.d4;
    const window3d = game.settings.menus.get(`${DSN}.${DSN}`)?.type;
    const byHand = userId === game.user.id && !!window3d && [...foundry.applications.instances.values()].some((a) => a instanceof window3d);
    if (byHand && d4?.system && PLAIN.has(lookOf(user)?.d4?.system)) keepPlain().catch((err) => console.error(`${DATA_ID} | default d4`, err));
    syncSoon();
  });
  Hooks.once("ready", syncSoon);
}
