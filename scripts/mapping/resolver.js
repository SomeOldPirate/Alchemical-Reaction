import { MODULE_ID, SETTINGS, getSetting } from "../constants.js";
import { normalizeSystemMapping } from "./schema.js";
import { buildAutoMapping, buildAutoMappingForType } from "./auto.js";
import bdnd from "./bundled/bdnd.js";
import cbrpnk from "./bundled/cbrpnk-mk2.js";
import duskwall from "./bundled/duskwall.js";
import investigator from "./bundled/investigator.js";
import vaesen from "./bundled/vaesen.js";

/** Fired whenever a mapping source changes, so displays can re-read their actors. */
export const MAPPING_CHANGED_HOOK = "alchemicalReaction.mappingChanged";

/** Mappings supplied by systems or modules through the API, keyed by system id. */
const registered = new Map();

/** Mappings shipped with the module, keyed by system id. */
const BUNDLED = Object.freeze({
  bdnd,
  "cbrpnk-mk2": cbrpnk,
  duskwall,
  investigator,
  vaesen
});
const bundledCache = new Map();

/** The normalised world override; undefined until first read, null if there is none. */
let worldCache;

/* -------------------------------------------- */
/*  Sources                                     */
/* -------------------------------------------- */

/**
 * Add or replace the mapping for a system. Bad entries are dropped with a console warning;
 * the call never throws.
 * @param {string} systemId
 * @param {object} mapping
 * @returns {boolean}  Whether a usable mapping was registered.
 */
export function registerMapping(systemId, mapping) {
  if ( (typeof systemId !== "string") || !systemId ) {
    console.error(`${MODULE_ID} | registerMapping needs a system id string.`);
    return false;
  }
  const { mapping: normalized, errors } = normalizeSystemMapping(mapping);
  report(errors, `the mapping registered for "${systemId}"`);
  if ( !normalized ) return false;
  normalized.system = systemId;
  registered.set(systemId, deepFreeze(normalized));
  notifyChanged();
  return true;
}

/** Called when the world override setting changes. */
export function onWorldMappingChanged() {
  worldCache = undefined;
  notifyChanged();
}

function worldMapping() {
  if ( worldCache !== undefined ) return worldCache;
  worldCache = null;
  const raw = getSetting(SETTINGS.MAPPING_OVERRIDE);
  if ( !raw || !Object.keys(raw).length ) return worldCache;
  const { mapping, errors } = normalizeSystemMapping(raw);
  report(errors, "the world mapping override");
  if ( !mapping ) return worldCache;
  if ( mapping.system && (mapping.system !== game.system.id) ) {
    console.warn(`${MODULE_ID} | The world mapping override is for "${mapping.system}", `
      + `but this world uses "${game.system.id}". It is ignored.`);
    return worldCache;
  }
  worldCache = deepFreeze(mapping);
  return worldCache;
}

function bundledMapping(systemId) {
  if ( !bundledCache.has(systemId) ) {
    const raw = BUNDLED[systemId];
    let mapping = null;
    if ( raw ) {
      const result = normalizeSystemMapping(raw);
      report(result.errors, `the bundled mapping for "${systemId}"`);
      mapping = result.mapping && deepFreeze(result.mapping);
    }
    bundledCache.set(systemId, mapping);
  }
  return bundledCache.get(systemId);
}

/** The sources in priority order, for the current system. */
function sources({ includeWorld = true } = {}) {
  const system = game.system.id;
  const list = [
    ["registered", registered.get(system) ?? null],
    ["bundled", bundledMapping(system)]
  ];
  if ( includeWorld ) list.unshift(["world", worldMapping()]);
  return list;
}

/** A system mapping's entry for an actor type, or its "*" entry for every other type. */
function entryFor(systemMapping, type) {
  return systemMapping?.actorTypes[type] ?? systemMapping?.actorTypes["*"] ?? null;
}

/* -------------------------------------------- */
/*  Resolution                                  */
/* -------------------------------------------- */

/**
 * Resolve the mapping in use for an actor: world override, then registered, then bundled,
 * then the automatic fallback. A source that has no entry for the actor's type (and no
 * "*" entry) is skipped.
 * @param {Actor} actor
 * @returns {{ source: string, system: string, actorType: string, portrait: string,
 *   subtitle: string|null, stats: object[], actions: object[] }}
 */
export function getMapping(actor) {
  const base = { system: game.system.id, actorType: actor.type };
  for ( const [source, mapping] of sources() ) {
    const entry = entryFor(mapping, actor.type);
    if ( entry ) return { source, ...base, ...entry };
  }
  const { mapping } = normalizeSystemMapping({ actorTypes: { [actor.type]: buildAutoMapping(actor) } });
  const entry = mapping?.actorTypes[actor.type] ?? { portrait: "img", subtitle: null, stats: [], actions: [] };
  return { source: "auto", ...base, ...entry };
}

/** Which source supplies the mapping for an actor type (for the mapping editor). */
export function sourceForType(type) {
  for ( const [source, mapping] of sources() ) {
    if ( entryFor(mapping, type) ) return source;
  }
  return "auto";
}

/** The actor types this world's system defines. */
export function actorTypes() {
  const types = game.documentTypes.Actor ?? [];
  const real = types.filter(t => t !== CONST.BASE_DOCUMENT_TYPE);
  return real.length ? real : types;
}

/**
 * A complete mapping for this system, in authoring format, from every source below the
 * world override. Used as a starting point for a world override.
 */
export function getEffectiveSystemMapping() {
  const actorTypesOut = {};
  for ( const type of actorTypes() ) {
    let entry = null;
    for ( const [, mapping] of sources({ includeWorld: false }) ) {
      entry = entryFor(mapping, type);
      if ( entry ) break;
    }
    if ( !entry ) entry = normalizeSystemMapping({ actorTypes: { [type]: buildAutoMappingForType(type) } })
      .mapping?.actorTypes[type];
    if ( entry ) actorTypesOut[type] = foundry.utils.deepClone(entry);
  }
  return { system: game.system.id, actorTypes: actorTypesOut };
}

/* -------------------------------------------- */
/*  Helpers                                     */
/* -------------------------------------------- */

function notifyChanged() {
  if ( game.ready ) Hooks.callAll(MAPPING_CHANGED_HOOK);
}

function report(errors, where) {
  if ( errors.length ) console.warn(`${MODULE_ID} | Problems in ${where}:\n- ${errors.join("\n- ")}`);
}

function deepFreeze(object) {
  for ( const value of Object.values(object) ) {
    if ( value && (typeof value === "object") ) deepFreeze(value);
  }
  return Object.freeze(object);
}
