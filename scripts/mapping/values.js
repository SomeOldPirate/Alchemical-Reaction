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
    path: stat.count ? [stat.value].flat().join(",") : stat.value,
    step: stat.step,
    value: null,
    max: null,
    min: null,
    valid: false,
    editable: false
  };

  if ( stat.count ) return readCount(actor, stat, result, warn);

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

  const max = readBound(actor, stat, "max", warn);
  const min = readBound(actor, stat, "min", warn);

  // A bar without a readable maximum still shows its value, as a number.
  const display = (BOUNDED.has(stat.display) && (max === null)) ? "number" : stat.display;
  return { ...result, display, value, max, min, valid: true, editable };
}

/**
 * A counted stat: how many of its slots are filled. Each path may lead to an array or an
 * object (every entry is a slot, nested objects included) or to a single value (one slot).
 * A slot is filled when it holds true, a non-zero number or a non-blank string. The
 * maximum, unless the mapping gives one, is the number of slots.
 */
function readCount(actor, stat, result, warn) {
  let filled = 0;
  let slots = 0;
  let found = false;
  for ( const path of [stat.value].flat() ) {
    const raw = read(actor, path);
    if ( raw === undefined ) {
      warn(path, "was not found");
      continue;
    }
    found = true;
    for ( const leaf of leaves(raw) ) {
      slots++;
      if ( isFilled(leaf) ) filled++;
    }
  }
  if ( !found ) return result;
  const max = (stat.max === undefined) ? slots : readBound(actor, stat, "max", warn);
  const min = readBound(actor, stat, "min", warn);
  const display = (BOUNDED.has(stat.display) && !(max > 0)) ? "number" : stat.display;
  return { ...result, display, value: filled, max, min, valid: true };
}

/** The leaf values under a value: itself, or every entry of an array or plain object. */
function leaves(value, depth = 0) {
  if ( (value === null) || (typeof value !== "object") || (depth > 4) ) return [value];
  const entries = Array.isArray(value) ? value : Object.values(value);
  return entries.flatMap(v => leaves(v, depth + 1));
}

function isFilled(v) {
  if ( typeof v === "string" ) return v.trim().length > 0;
  if ( typeof v === "number" ) return Number.isFinite(v) && (v !== 0);
  return v === true;
}

/** A stat's max or min: a number as given, or read from a path. */
function readBound(actor, stat, key, warn) {
  const spec = stat[key];
  if ( spec === undefined ) return null;
  if ( typeof spec === "number" ) return spec;
  const n = Number(read(actor, spec));
  if ( Number.isFinite(n) ) return n;
  warn(spec, `(the ${key}) is not a number`);
  return null;
}

/** getProperty that cannot throw (a system getter on the path might). */
function read(object, path) {
  try {
    return foundry.utils.getProperty(object, path);
  } catch(err) {
    return undefined;
  }
}
