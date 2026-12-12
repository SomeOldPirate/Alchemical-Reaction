/**
 * Bundled mapping for CBR+PNK (system id "cbrpnk-mk2"), checked against
 * SomeOldPirate/cbrpnk-mk2 3.1.0 (verified on Foundry 14.367).
 *
 * Harm is three rows of text slots (2, 2 and 1). It is shown as a count of the filled
 * slots, so it reads "how hurt", not what the wounds are; the sheet still holds the words.
 *
 * Actions call the system's own roll API (game.cbrpnk.roll), the same entry points as its
 * toolbar, with the runner passed in.
 */
const pips = (label, value, max) => ({ label, value, max, display: "pips" });

export default {
  system: "cbrpnk-mk2",
  actorTypes: {
    runner: {
      portrait: "img",
      subtitle: "system.handle",
      stats: [
        { label: "Stress", value: "system.stress.value", max: "system.stress.max", display: "track" },
        { label: "Harm", value: ["system.harm.level1", "system.harm.level2", "system.harm.level3"],
          count: true, display: "pips" },
        pips("Debt", "system.angle.debt.value", 3),
        pips("Cred", "system.angle.cred.value", 3)
      ],
      actions: [
        { label: "Action Roll", icon: "fa-solid fa-dice", api: "game.cbrpnk.roll.action" },
        { label: "Resist", icon: "fa-solid fa-shield-halved", api: "game.cbrpnk.roll.resist" },
        { label: "Flashback", icon: "fa-solid fa-clock-rotate-left", api: "game.cbrpnk.roll.flashback" },
        { label: "Take a Breather", icon: "fa-solid fa-wind", api: "game.cbrpnk.roll.breather" }
      ]
    },
    hunter: {
      portrait: "img",
      stats: [pips("Threat", "system.threat", 4)]
    },
    track: {
      portrait: "img",
      subtitle: "system.label",
      stats: [{ label: "Progress", value: "system.value", max: "system.size", display: "track" }]
    }
  }
};
