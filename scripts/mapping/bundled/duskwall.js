/**
 * Bundled mapping for Blades in the Dark (system id "duskwall"), checked against
 * SomeOldPirate/duskwall 0.9.1 (verified on Foundry 14.367).
 *
 * Stress and trauma maxima come from the playbook and crew, so they are read, never
 * written. Harm is six text slots (two lesser, two moderate, one severe, one fatal),
 * shown as a count of the filled ones.
 *
 * Actions call the system's own roll API (game.duskwall.roll) with the actor passed in.
 */
export default {
  system: "duskwall",
  actorTypes: {
    scoundrel: {
      portrait: "img",
      subtitle: "system.alias",
      stats: [
        { label: "Stress", value: "system.stress.value", max: "system.stress.max", display: "track" },
        { label: "Trauma", value: "system.trauma.value", max: "system.trauma.max", display: "pips", editable: false },
        { label: "Harm", value: ["system.harm.l1a", "system.harm.l1b", "system.harm.l2a",
          "system.harm.l2b", "system.harm.l3", "system.harm.l4"], count: true, display: "pips" },
        { label: "Coin", value: "system.coin", max: 4, display: "pips" }
      ],
      actions: [
        { label: "Action Roll", icon: "fa-solid fa-dice", api: "game.duskwall.roll.action" },
        { label: "Resist", icon: "fa-solid fa-shield-halved", api: "game.duskwall.roll.resist" }
      ]
    },
    crew: {
      portrait: "img",
      subtitle: "system.reputation",
      stats: [
        { label: "Tier", value: "system.tier", display: "number" },
        { label: "Rep", value: "system.rep", max: "system.repMax", display: "track" },
        { label: "Heat", value: "system.heat", max: 9, display: "track" },
        { label: "Wanted", value: "system.wanted", max: 4, display: "pips" },
        { label: "Coin", value: "system.coin", max: "system.vaultMax", display: "bar" }
      ],
      actions: [
        { label: "Engagement Roll", icon: "fa-solid fa-dice", api: "game.duskwall.roll.engagement" }
      ]
    },
    faction: {
      portrait: "img",
      subtitle: "system.statusLabel",
      stats: [
        { label: "Tier", value: "system.tier", display: "number" },
        { label: "Status", value: "system.status", display: "number" }
      ]
    },
    clock: {
      portrait: "img",
      stats: [{ label: "Clock", value: "system.value", max: "system.size", display: "track" }]
    }
  }
};
