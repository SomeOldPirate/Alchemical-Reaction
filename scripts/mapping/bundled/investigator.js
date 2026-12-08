/**
 * Bundled mapping for the official GUMSHOE system (system id "investigator", formerly
 * INVESTIGATOR), checked against lumphammer/gumshoe-fvtt as of 7 Dec 2026.
 *
 * In GUMSHOE, Health, Stability, Sanity and so on are general abilities (Items with a pool
 * and a rating). The system mirrors each linked ability onto the actor as
 * system.resources.<id> = { value: pool, max: rating, min }, and syncs edits to the
 * resource back to the ability. Every Health, Stability and Sanity ability in the
 * system's packs is linked, so editing these paths edits the ability.
 *
 * Resources exist only for abilities the actor has, so Sanity (Cthulhu settings only) is
 * left out here. Add it with a world override if your setting uses it:
 *   { "label": "Sanity", "value": "system.resources.sanity.value",
 *     "max": "system.resources.sanity.max", "display": "bar" }
 *
 * Occupation is a personal-detail Item, not an actor field, so there is no subtitle.
 * Tests are rolled from ability Items, not actor methods, so there are no actions yet.
 */
const resourceBar = (label, id) => ({
  label,
  value: `system.resources.${id}.value`,
  max: `system.resources.${id}.max`,
  min: `system.resources.${id}.min`,
  display: "bar"
});

const hitThreshold = { label: "Hit Threshold", value: "system.stats.hitThreshold", display: "number" };

export default {
  system: "investigator",
  actorTypes: {
    pc: {
      portrait: "img",
      stats: [resourceBar("Health", "health"), resourceBar("Stability", "stability"), hitThreshold]
    },
    npc: {
      portrait: "img",
      stats: [resourceBar("Health", "health"), hitThreshold]
    }
  }
};
