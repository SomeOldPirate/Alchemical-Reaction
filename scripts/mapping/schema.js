/**
 * Mapping validation and normalisation.
 *
 * A normalised mapping is still valid authoring input (defaults filled in, action targets
 * made explicit), so it can be shown to the GM as JSON and fed straight back in.
 */

export const DISPLAY_MODES = Object.freeze(["bar", "pips", "number", "text", "track"]);

/** Displays that need a maximum to draw. */
const NEEDS_MAX = new Set(["bar", "pips", "track"]);

/** A dot path into a document: segments of letters, digits, _, $ or -. */
const PATH_PATTERN = /^[\w$-]+(\.[\w$-]+)*$/;

const isObject = v => (v !== null) && (typeof v === "object") && !Array.isArray(v);
const isPath = v => (typeof v === "string") && PATH_PATTERN.test(v);
const isFiniteNumber = v => (typeof v === "number") && Number.isFinite(v);

/**
 * Validate and normalise a whole-system mapping: { system?, actorTypes: { [type]: {...} } }.
 * Bad entries are dropped with an error message; the rest is kept. Never throws.
 * @param {unknown} input
 * @returns {{ mapping: object|null, errors: string[] }}  mapping is null if nothing usable remains.
 */
export function normalizeSystemMapping(input) {
  const errors = [];
  if ( !isObject(input) ) return { mapping: null, errors: ["The mapping must be an object."] };
  if ( !isObject(input.actorTypes) ) {
    return { mapping: null, errors: ["The mapping needs an \"actorTypes\" object, keyed by actor type."] };
  }

  const actorTypes = {};
  for ( const [type, entry] of Object.entries(input.actorTypes) ) {
    const normalized = normalizeActorTypeMapping(entry, `actorTypes.${type}`, errors);
    if ( normalized ) actorTypes[type] = normalized;
  }
  if ( !Object.keys(actorTypes).length ) {
    errors.push("No usable actor types remain in the mapping.");
    return { mapping: null, errors };
  }

  const mapping = { actorTypes };
  if ( typeof input.system === "string" && input.system ) mapping.system = input.system;
  return { mapping, errors };
}

/**
 * Normalise the mapping for one actor type.
 * @returns {object|null}
 */
function normalizeActorTypeMapping(entry, where, errors) {
  if ( !isObject(entry) ) {
    errors.push(`${where}: must be an object.`);
    return null;
  }

  let portrait = "img";
  if ( entry.portrait !== undefined ) {
    if ( isPath(entry.portrait) ) portrait = entry.portrait;
    else errors.push(`${where}.portrait: "${entry.portrait}" is not a dot path; using "img".`);
  }

  let subtitle = null;
  if ( (entry.subtitle !== undefined) && (entry.subtitle !== null) ) {
    if ( isPath(entry.subtitle) ) subtitle = entry.subtitle;
    else errors.push(`${where}.subtitle: "${entry.subtitle}" is not a dot path; ignored.`);
  }

  const stats = [];
  if ( entry.stats !== undefined && !Array.isArray(entry.stats) ) errors.push(`${where}.stats: must be an array.`);
  else for ( const [i, stat] of (entry.stats ?? []).entries() ) {
    const s = normalizeStat(stat, `${where}.stats[${i}]`, errors);
    if ( s ) stats.push(s);
  }

  const actions = [];
  if ( entry.actions !== undefined && !Array.isArray(entry.actions) ) errors.push(`${where}.actions: must be an array.`);
  else for ( const [i, action] of (entry.actions ?? []).entries() ) {
    const a = normalizeAction(action, `${where}.actions[${i}]`, errors);
    if ( a ) actions.push(a);
  }

  return { portrait, subtitle, stats, actions };
}

/** Normalise one stat. Returns null (with an error) if it cannot be used. */
function normalizeStat(stat, where, errors) {
  if ( !isObject(stat) ) {
    errors.push(`${where}: must be an object.`);
    return null;
  }
  if ( (typeof stat.label !== "string") || !stat.label.trim() ) {
    errors.push(`${where}: needs a "label".`);
    return null;
  }
  let count = false;
  if ( stat.count !== undefined ) {
    if ( typeof stat.count === "boolean" ) count = stat.count;
    else errors.push(`${where} (${stat.label}): "count" must be true or false; using false.`);
  }
  const value = count ? normalizeCountPaths(stat.value) : (isPath(stat.value) ? stat.value : null);
  if ( value === null ) {
    errors.push(count
      ? `${where} (${stat.label}): a counted "value" must be a dot path or an array of dot paths.`
      : `${where} (${stat.label}): "value" must be a dot path such as "system.health.value".`);
    return null;
  }

  const bound = (key) => {
    const v = stat[key];
    if ( (v === undefined) || (v === null) ) return undefined;
    if ( isPath(v) || isFiniteNumber(v) ) return v;
    errors.push(`${where} (${stat.label}): "${key}" must be a dot path or a number; ignored.`);
    return undefined;
  };
  const max = bound("max");
  const min = bound("min");

  let display = stat.display ?? ((max !== undefined) ? "bar" : "number");
  if ( !DISPLAY_MODES.includes(display) ) {
    errors.push(`${where} (${stat.label}): display "${display}" is not one of ${DISPLAY_MODES.join(", ")}; using "number".`);
    display = "number";
  }
  if ( count && (display === "text") ) {
    errors.push(`${where} (${stat.label}): a counted stat cannot use display "text"; using "number".`);
    display = "number";
  }
  // A counted stat's maximum defaults to the number of slots it counts.
  if ( NEEDS_MAX.has(display) && (max === undefined) && !count ) {
    errors.push(`${where} (${stat.label}): display "${display}" needs a "max"; using "number".`);
    display = "number";
  }

  let step = 1;
  if ( stat.step !== undefined ) {
    if ( isFiniteNumber(stat.step) && (stat.step > 0) ) step = stat.step;
    else errors.push(`${where} (${stat.label}): "step" must be a positive number; using 1.`);
  }

  let editable = !count;
  if ( count && (stat.editable === true) ) errors.push(`${where} (${stat.label}): a counted stat cannot be edited; using false.`);
  else if ( stat.editable !== undefined ) {
    if ( typeof stat.editable === "boolean" ) editable = stat.editable;
    else errors.push(`${where} (${stat.label}): "editable" must be true or false; using ${editable}.`);
  }

  const out = { label: stat.label.trim(), value, display, editable, step };
  if ( count ) out.count = true;
  if ( max !== undefined ) out.max = max;
  if ( min !== undefined ) out.min = min;
  return out;
}

/**
 * The value of a counted stat: one dot path or a non-empty array of them. A single path is
 * kept as a string so the normalised mapping still reads like the author wrote it.
 * @returns {string|string[]|null}
 */
function normalizeCountPaths(value) {
  if ( isPath(value) ) return value;
  if ( Array.isArray(value) && value.length && value.every(isPath) ) return [...value];
  return null;
}

/**
 * Normalise one action. An action names exactly one target:
 *   function: a function path on the actor, e.g. "rollTest" or "actor.rollTest",
 *             called with the optional "args" array
 *   uuid:     a Macro UUID, e.g. "Macro.abc123" or a compendium macro UUID
 *   callback: an id registered with api.registerAction
 *   api:      a function path under "game.", e.g. "game.duskwall.roll.action", called as
 *             fn(actor, ...args) with its parent object as this (a system's own roll API)
 * For the brief's shorthand, "macro" is also accepted and read as one of the three:
 * "actor.*" is a function path, a UUID containing "Macro." is a macro, anything else a callback.
 */
function normalizeAction(action, where, errors) {
  if ( !isObject(action) ) {
    errors.push(`${where}: must be an object.`);
    return null;
  }
  if ( (typeof action.label !== "string") || !action.label.trim() ) {
    errors.push(`${where}: needs a "label".`);
    return null;
  }

  const target = {};
  if ( typeof action.function === "string" ) target.function = action.function.replace(/^actor\./, "");
  if ( typeof action.uuid === "string" ) target.uuid = action.uuid;
  if ( typeof action.callback === "string" ) target.callback = action.callback;
  if ( typeof action.api === "string" ) target.api = action.api;
  if ( typeof action.macro === "string" ) {
    const m = action.macro;
    if ( m.startsWith("actor.") ) target.function = m.slice(6);
    else if ( /(^|\.)Macro\./.test(m) ) target.uuid = m;
    else target.callback = m;
  }

  const kinds = Object.keys(target);
  if ( kinds.length !== 1 ) {
    errors.push(`${where} (${action.label}): needs exactly one of "function", "uuid", "callback" or "api".`);
    return null;
  }
  if ( target.api && !(isPath(target.api) && target.api.startsWith("game.")) ) {
    errors.push(`${where} (${action.label}): "api" must be a function path under "game.", such as "game.mysystem.roll".`);
    return null;
  }
  if ( target.function && !isPath(target.function) ) {
    errors.push(`${where} (${action.label}): "${target.function}" is not a function path.`);
    return null;
  }

  const out = { label: action.label.trim(), icon: normalizeIcon(action.icon), ...target };
  if ( action.args !== undefined ) {
    if ( Array.isArray(action.args) ) out.args = action.args;
    else errors.push(`${where} (${action.label}): "args" must be an array; ignored.`);
  }
  return out;
}

/** Accept "fa-dice" or "fa-solid fa-dice"; default to a die. */
function normalizeIcon(icon) {
  if ( (typeof icon !== "string") || !icon.trim() ) return "fa-solid fa-dice";
  const classes = icon.trim();
  return /\bfa-(solid|regular|light|thin|duotone|brands|sharp)\b|\bfa[srlbd]\b/.test(classes) ? classes : `fa-solid ${classes}`;
}
