import { MODULE_ID, SETTINGS, STAGE_BODY_CLASS } from "./constants.js";
import { StageView } from "./stage-view.js";

/** The single stage layer for this client, created on first use. */
let stageView = null;

/* -------------------------------------------- */
/*  Stage toggle                                */
/* -------------------------------------------- */

/** Is stage view switched on for this client? */
function isStageActive() {
  return game.settings.get(MODULE_ID, SETTINGS.STAGE_ACTIVE);
}

/**
 * Switch stage view on or off for this client only. The change is applied by the
 * setting's onChange handler, so every path (keybinding, API, macro) behaves the same.
 * @param {boolean} [force]  Set a specific state instead of toggling.
 */
async function toggleStage(force) {
  const next = typeof force === "boolean" ? force : !isStageActive();
  await game.settings.set(MODULE_ID, SETTINGS.STAGE_ACTIVE, next);
  return next;
}

/**
 * Bring the page in line with the stage state. Turning stage view off removes the body
 * class and the stage element, leaving stock Foundry exactly as it was.
 * @param {boolean} active
 */
async function applyStageState(active) {
  if ( !game.ready ) return;
  document.body.classList.toggle(STAGE_BODY_CLASS, active);
  if ( active ) {
    stageView ??= new StageView();
    await stageView.render({ force: true });
  }
  else if ( stageView ) {
    await stageView.close({ animate: false });
    stageView = null;
  }
}

/* -------------------------------------------- */
/*  Hooks                                       */
/* -------------------------------------------- */

Hooks.once("init", () => {
  game.settings.register(MODULE_ID, SETTINGS.STAGE_ACTIVE, {
    name: "ALCHEMICAL_REACTION.Settings.StageActive.Name",
    hint: "ALCHEMICAL_REACTION.Settings.StageActive.Hint",
    scope: "client",
    config: false,
    type: Boolean,
    default: false,
    onChange: value => applyStageState(value)
  });

  game.keybindings.register(MODULE_ID, "toggleStage", {
    name: "ALCHEMICAL_REACTION.Keybindings.ToggleStage.Name",
    hint: "ALCHEMICAL_REACTION.Keybindings.ToggleStage.Hint",
    editable: [{ key: "KeyS", modifiers: ["Shift"] }],
    restricted: false,
    precedence: CONST.KEYBINDING_PRECEDENCE.NORMAL,
    onDown: () => {
      if ( !game.ready ) return false;
      toggleStage();
      return true;
    }
  });
});

Hooks.once("ready", () => {
  const module = game.modules.get(MODULE_ID);
  // Minimal API for round 1; the mapping API (registerMapping and friends) arrives in round 3.
  module.api = Object.freeze({
    isStageActive,
    toggleStage
  });
  applyStageState(isStageActive());
});

// Keep the scene name on the placeholder current while the stage is up.
Hooks.on("canvasReady", () => {
  if ( stageView?.rendered ) stageView.render();
});
