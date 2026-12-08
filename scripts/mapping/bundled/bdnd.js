/**
 * Bundled mapping for Between the Devil & the Deep (system id "bdnd"), checked against
 * SomeOldPirate/Between-the-Devil-the-Deep release 2.1.0 (8 Nov 2026).
 *
 * Health and Stability are Risk counters: they climb from 0 towards max, and a crewmember
 * at max is Taken Out. They are drawn as tracks (a row of boxes filling up) rather than
 * bars, so they don't read as hit points. max is derived (base + cherry bonuses), so it is
 * read, never written.
 *
 * Actions call the same actor methods as the system's own sheet buttons. Calling
 * rollGeneralAbility with no key opens the system's ability chooser.
 */
const risk = (label, key) => ({
  label,
  value: `system.${key}.value`,
  max: `system.${key}.max`,
  display: "track"
});

const tests = [
  { label: "Ability Test", icon: "fa-solid fa-dice", function: "rollGeneralAbility",
    args: [null, { title: "General Ability" }] },
  { label: "Stability Test", icon: "fa-solid fa-brain", function: "rollStabilityTest" },
  { label: "Clutch Test", icon: "fa-solid fa-heart-pulse", function: "rollClutchTest" }
];

export default {
  system: "bdnd",
  actorTypes: {
    character: {
      portrait: "img",
      stats: [
        risk("Health Risk", "health"),
        risk("Stability Risk", "stability"),
        { label: "Booty", value: "system.booty.value", display: "number" },
        { label: "Coin", value: "system.coin.value", display: "number" }
      ],
      actions: tests
    },
    npc: {
      portrait: "img",
      stats: [risk("Health Risk", "health"), risk("Stability Risk", "stability")],
      actions: tests
    },
    ship: {
      portrait: "img",
      subtitle: "system.class",
      stats: [
        { label: "Hands", value: "system.hands.current", display: "number" },
        { label: "Cannons", value: "system.cannons.current", max: "system.cannons.max", display: "bar" },
        { label: "Provisions", value: "system.provisions.value", max: "system.provisions.max", display: "bar" },
        { label: "Booty", value: "system.booty.value", display: "number" }
      ]
    }
  }
};
