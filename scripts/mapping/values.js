import { MODULE_ID } from "../constants.js";
import { getMapping } from "./resolver.js";

/** Displays that are drawn against a maximum. */
const BOUNDED = new Set(["bar", "pips", "track"]);

/** Problems already logged, so each bad path warns once per session. */
const warned = new Set();

/**
 * Read everything a display needs about an actor through its mapping. Never throws: a
 * path that does not resolve gives a stat with valid: false (shown as a dash), and a
 * warning is logged once.
 * @param {Actor} actor
 */
export function getStats(actor) {
  const mapping = getMapping(actor);
  const warn = (path, problem) => {
    const key = `${mapping.source}|${mapping.actorType}|${path}|${problem}`;
    if ( warned.has(key) ) return;
    warned.add(key);
    console.warn(`${MODULE_ID} | ${mapping.source} mapping for "${mapping.actorType}": "${path}" ${problem}. `
      + "It is shown as a dash.");
  };

  const portrait = read(actor, mapping.portrait);
  if ( (typeof portrait !== "string") || !portrait ) warn(mapping.portrait, "is not an image path");

  let subtitle = null;
  if ( mapping.subtitle ) {
    const s = read(actor, mapping.subtitle);
    if ( (s === undefined) || (s === null) ) warn(mapping.subtitle, "was not found");
    else subtitle = String(s);
  }

  return {
    source: mapping.source,
    name: actor.name,
    portrait: ((typeof portrait === "string") && portrait) ? portrait : actor.img,
    subtitle,
    stats: mapping.stats.map(stat => readStat(actor, stat, warn)),
    actions: mapping.actions.map((action, index) => ({ ...action, index }))
  };
}

/**
 * Resolve one stat against an actor.
 * @returns {{ label: string, display: string, path: string, step: number, value: number|string|null,
 *   max: number|null, min: number|null, valid: boolean, editable: boolean }}
 */
function readStat(actor, stat, warn) {
  const result = {
    label: game.i18n.localize(stat.label),
    display: stat.display,
    path: stat.value,
    step: stat.step,
    value: null,
    max: null,
    min: null,
    valid: false,
    editable: false
  };

  const raw = read(actor, stat.value);
  if ( (raw === undefined) || (raw === null) ) {
    warn(stat.value, "was not found");
    return result;
  }
  const editable = stat.editable && actor.isOwner;

  if ( stat.display === "text" ) return { ...result, value: String(raw), valid: true, editable };

  const value = Number(raw);
  if ( (typeof raw === "boolean") || !Number.isFinite(value) ) {
    warn(stat.value, "is not a number");
    return result;
  }

  const bound = key => {
    const spec = stat[key];
    if ( spec === undefined ) return null;
    if ( typeof spec === "number" ) return spec;
    const n = Number(read(actor, spec));
    if ( Number.isFinite(n) ) return n;
    warn(spec, `(the ${key}) is not a number`);
    return null;
  };
  const max = bound("max");
  const min = bound("min");

  // A bar without a readable maximum still shows its value, as a number.
  const display = (BOUNDED.has(stat.display) && (max === null)) ? "number" : stat.display;
  return { ...result, display, value, max, min, valid: true, editable };
}

/** getProperty that cannot throw (a system getter on the path might). */
function read(object, path) {
  try {
    return foundry.utils.getProperty(object, path);
  } catch(err) {
    return undefined;
  }
}
