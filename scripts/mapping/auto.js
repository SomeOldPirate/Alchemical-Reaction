/**
 * Automatic fallback mapping, built from the same trackable attributes Foundry offers for
 * token resource bars. Bars (value + max) become bars, single values become numbers, and
 * the first four are shown.
 */

const MAX_AUTO_STATS = 4;

/** Type-based results never change during a session, so they are cached per actor type. */
const typeCache = new Map();

/**
 * Build an authoring-format mapping for one actor, for the resolver's last resort.
 * @param {Actor} actor
 * @returns {{ portrait: string, stats: object[] }}
 */
export function buildAutoMapping(actor) {
  let attributes = typeCache.get(actor.type);
  if ( attributes === undefined ) {
    attributes = trackedAttributes(actor.type);
    if ( isEmpty(attributes) ) attributes = null;
    typeCache.set(actor.type, attributes);
  }
  // Systems without a data model for the type (template-based, or with dynamic attributes)
  // only reveal their trackable values on the actor's own data.
  attributes ??= trackedAttributes(actor.system) ?? { bar: [], value: [] };
  return { portrait: "img", stats: statsFrom(attributes) };
}

/**
 * Build a mapping for an actor type without a particular actor, for "load current mapping"
 * in the mapping editor. Falls back to the first existing actor of that type.
 * @param {string} type
 */
export function buildAutoMappingForType(type) {
  const sample = game.actors.find(a => a.type === type);
  if ( sample ) return buildAutoMapping(sample);
  return { portrait: "img", stats: statsFrom(trackedAttributes(type) ?? { bar: [], value: [] }) };
}

/* -------------------------------------------- */

function trackedAttributes(subject) {
  try {
    return foundry.documents.TokenDocument.implementation.getTrackedAttributes(subject);
  } catch(err) {
    console.debug("alchemical-reaction | getTrackedAttributes failed", err);
    return null;
  }
}

function isEmpty(attributes) {
  return !attributes || (!attributes.bar?.length && !attributes.value?.length);
}

function statsFrom(attributes) {
  const labels = choiceLabels(attributes);
  const bars = (attributes.bar ?? []).map(parts => {
    const path = parts.join(".");
    return {
      label: labels.get(path) ?? humanize(parts),
      value: `system.${path}.value`,
      max: `system.${path}.max`,
      display: "bar"
    };
  });
  const values = (attributes.value ?? []).map(parts => {
    const path = parts.join(".");
    return { label: labels.get(path) ?? humanize(parts), value: `system.${path}`, display: "number" };
  });
  return [...bars, ...values].slice(0, MAX_AUTO_STATS);
}

/** Labels Foundry itself would show for these attributes, where it has better than the path. */
function choiceLabels(attributes) {
  const labels = new Map();
  try {
    const choices = foundry.documents.TokenDocument.implementation.getTrackedAttributeChoices(attributes);
    for ( const { value, label } of choices ) {
      if ( label && (label !== value) ) labels.set(value, label);
    }
  } catch(err) {
    console.debug("alchemical-reaction | getTrackedAttributeChoices failed", err);
  }
  return labels;
}

/** "attributes.hp" → "Hp", "resources.fate_points" → "Fate Points". */
function humanize(parts) {
  const last = parts.at(-1) === "value" ? parts.at(-2) : parts.at(-1);
  return String(last ?? "")
    .replace(/[_-]+/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/\b\w/g, c => c.toUpperCase());
}
