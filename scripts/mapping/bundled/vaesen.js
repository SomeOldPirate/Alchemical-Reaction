/**
 * Bundled mapping for Vaesen (system id "vaesen"), checked against
 * fvtt-fria-ligan/vaesen-foundry-vtt 7.3.1 (verified on Foundry 14.363).
 *
 * A player character's conditions are checkboxes: three physical and three mental, and
 * Broken after them. Each group is shown as a count of the boxes ticked, out of four.
 * They are changed on the sheet, which applies their effects.
 *
 * Vaesen's rolls open from its sheets (the roll dialog needs the sheet), so there are no
 * roll buttons here; clicking a portrait opens the sheet.
 */
const conditions = (label, group, states) => ({
  label,
  value: [
    ...states.map(s => `system.condition.${group}.states.${s}.isChecked`),
    `system.condition.${group}.isBroken`
  ],
  count: true,
  display: "pips"
});

export default {
  system: "vaesen",
  actorTypes: {
    player: {
      portrait: "img",
      subtitle: "system.bio.archetype",
      stats: [
        conditions("Physical", "physical", ["exhausted", "battered", "wounded"]),
        conditions("Mental", "mental", ["angry", "frightened", "hopeless"]),
        { label: "Experience", value: "system.experience", display: "number" },
        { label: "Resources", value: "system.resources", display: "number" }
      ]
    },
    npc: {
      portrait: "img",
      stats: [
        { label: "Physical", value: "system.condition.physical.value", max: "system.condition.physical.max", display: "track" },
        { label: "Mental", value: "system.condition.mental.value", max: "system.condition.mental.max", display: "track" }
      ]
    },
    headquarter: {
      portrait: "img",
      subtitle: "system.location",
      stats: [{ label: "Development Points", value: "system.points", display: "number" }]
    }
  }
};
