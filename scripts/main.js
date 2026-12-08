import { BODY_CLASSES, MODULE_ID, SETTINGS, getSetting } from "./constants.js";
import { StageView } from "./stage-view.js";
import { StageSceneData, onRenderSceneConfig } from "./scene-flags.js";
import { getMapping, onWorldMappingChanged, registerMapping } from "./mapping/resolver.js";
import { getStats } from "./mapping/values.js";
import { registerAction } from "./mapping/actions.js";
import { MappingEditor } from "./mapping/editor.js";

const L = "ALCHEMICAL_REACTION";

/** The single stage layer for this client, while it is showing. */
let stageView = null;

/** The scene the canvas showed last, to tell a scene change from a redraw. */
let previousSceneId = null;

/* -------------------------------------------- */
/*  Stage state                                 */
/* -------------------------------------------- */

/** This client's own stage preference (the Shift + S toggle). */
function isStageActive() {
  return getSetting(SETTINGS.STAGE_ACTIVE);
}

/** Should this client show the stage for a scene right now? */
function shouldShowStage(scene) {
  if ( !StageSceneData.isStageScene(scene) ) return false;
  if ( !game.user.isGM && getSetting(SETTINGS.FORCE_PLAYER_STAGE) ) return true;
  return isStageActive();
}

/**
 * Switch this client's stage preference. The page is updated by the setting's onChange
 * handler, so every path (keybinding, API, macro) behaves the same.
 * @param {boolean} [force]  Set a specific state instead of toggling.
 */
async function toggleStage(force) {
  const next = (typeof force === "boolean") ? force : !isStageActive();
  await game.settings.set(MODULE_ID, SETTINGS.STAGE_ACTIVE, next);

  const scene = game.scenes.viewed;
  if ( next && !StageSceneData.isStageScene(scene) ) {
    ui.notifications.info(`${L}.Notifications.NotStageScene`, { localize: true });
  }
  else if ( !next && !game.user.isGM && StageSceneData.isStageScene(scene)
    && getSetting(SETTINGS.FORCE_PLAYER_STAGE) ) {
    ui.notifications.info(`${L}.Notifications.StageForced`, { localize: true });
  }
  return next;
}

/**
 * Bring this client in line with its stage state. When the stage is not shown, the body
 * classes and the stage element are removed, leaving stock Foundry exactly as it was.
 * @param {object} [options]
 * @param {boolean} [options.titleCard=false]  Play the scene's title card.
 */
async function refreshStage({ titleCard = false } = {}) {
  if ( !game.ready ) return;
  const scene = game.scenes.viewed ?? null;
  const show = shouldShowStage(scene);
  const hideSidebar = show && !game.user.isGM && !getSetting(SETTINGS.PLAYER_SIDEBAR);
  document.body.classList.toggle(BODY_CLASSES.STAGE, show);
  document.body.classList.toggle(BODY_CLASSES.HIDE_SIDEBAR, hideSidebar);

  if ( !show ) {
    const closing = stageView;
    stageView = null;
    await closing?.close({ animate: false });
    return;
  }
  stageView ??= new StageView();
  if ( !stageView.rendered ) await stageView.render({ force: true });
  await stageView?.showScene(scene, { titleCard });
}

/* -------------------------------------------- */
/*  Registration                                */
/* -------------------------------------------- */

function registerSettings() {
  const fields = foundry.data.fields;
  const refresh = () => refreshStage();

  game.settings.register(MODULE_ID, SETTINGS.STAGE_ACTIVE, {
    name: `${L}.Settings.StageActive.Name`,
    hint: `${L}.Settings.StageActive.Hint`,
    scope: "client",
    config: false,
    type: Boolean,
    default: false,
    onChange: refresh
  });

  game.settings.register(MODULE_ID, SETTINGS.FORCE_PLAYER_STAGE, {
    name: `${L}.Settings.ForcePlayerStage.Name`,
    hint: `${L}.Settings.ForcePlayerStage.Hint`,
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
    onChange: refresh
  });

  game.settings.register(MODULE_ID, SETTINGS.PLAYER_SIDEBAR, {
    name: `${L}.Settings.PlayerSidebar.Name`,
    hint: `${L}.Settings.PlayerSidebar.Hint`,
    scope: "world",
    config: true,
    type: Boolean,
    default: false,
    onChange: refresh
  });

  game.settings.register(MODULE_ID, SETTINGS.CROSSFADE_DURATION, {
    name: `${L}.Settings.CrossfadeDuration.Name`,
    hint: `${L}.Settings.CrossfadeDuration.Hint`,
    scope: "world",
    config: true,
    type: new fields.NumberField({ required: true, nullable: false, integer: true, min: 0, max: 5000, step: 100 }),
    default: 800
  });

  game.settings.register(MODULE_ID, SETTINGS.MAPPING_OVERRIDE, {
    name: `${L}.Settings.MappingOverride.Name`,
    scope: "world",
    config: false,
    type: Object,
    default: {},
    onChange: onWorldMappingChanged
  });

  game.settings.registerMenu(MODULE_ID, "mappingEditor", {
    name: `${L}.Settings.MappingEditor.Name`,
    label: `${L}.Settings.MappingEditor.Label`,
    hint: `${L}.Settings.MappingEditor.Hint`,
    icon: "fa-solid fa-diagram-project",
    type: MappingEditor,
    restricted: true
  });
}

/**
 * The public API, at game.modules.get("alchemical-reaction").api. It exists from init;
 * the alchemicalReaction.ready hook fires at setup, once every module's init has run.
 */
function createApi() {
  return Object.freeze({
    registerMapping,
    registerAction,
    getMapping,
    getStats,
    isStageActive,
    toggleStage
  });
}

function registerKeybindings() {
  game.keybindings.register(MODULE_ID, "toggleStage", {
    name: `${L}.Keybindings.ToggleStage.Name`,
    hint: `${L}.Keybindings.ToggleStage.Hint`,
    editable: [{ key: "KeyS", modifiers: ["Shift"] }],
    restricted: false,
    precedence: CONST.KEYBINDING_PRECEDENCE.NORMAL,
    onDown: () => {
      if ( !game.ready ) return false;
      toggleStage();
      return true;
    }
  });
}

/* -------------------------------------------- */
/*  Hooks                                       */
/* -------------------------------------------- */

Hooks.once("init", () => {
  registerSettings();
  registerKeybindings();
  game.modules.get(MODULE_ID).api = createApi();
});

Hooks.once("setup", () => {
  Hooks.callAll("alchemicalReaction.ready", game.modules.get(MODULE_ID).api);
});

Hooks.once("ready", () => refreshStage());

// A new scene or level was drawn. Play the title card only when the scene itself changed.
Hooks.on("canvasReady", board => {
  const sceneId = board.scene?.id ?? null;
  const sceneChanged = (previousSceneId !== null) && (sceneId !== previousSceneId);
  previousSceneId = sceneId;
  refreshStage({ titleCard: sceneChanged });
});

// Stage options, name or art of the viewed scene changed.
Hooks.on("updateScene", (scene, changes) => {
  if ( scene.id !== game.scenes.viewed?.id ) return;
  if ( ("flags" in changes) || ("name" in changes) || ("navName" in changes) ) refreshStage();
});

Hooks.on("updateLevel", level => {
  if ( level.parent?.id === game.scenes.viewed?.id ) refreshStage();
});

Hooks.on("renderSceneConfig", onRenderSceneConfig);
