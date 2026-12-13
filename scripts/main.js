import { BODY_CLASSES, MODULE_ID, SETTINGS, getSetting } from "./constants.js";
import { StageView } from "./stage-view.js";
import { StageSceneData, onRenderSceneConfig } from "./scene-flags.js";
import { getMapping, onWorldMappingChanged, registerMapping } from "./mapping/resolver.js";
import { getStats } from "./mapping/values.js";
import { registerAction } from "./mapping/actions.js";
import { MappingEditor } from "./mapping/editor.js";
import { MAPPING_CHANGED_HOOK } from "./mapping/resolver.js";
import { PartyStrip } from "./party-strip.js";
import { MoodLibrary, getMoods } from "./moods/data.js";
import { applyMood, clearMood, saveCurrentAsMood } from "./moods/apply.js";
import { MoodManager } from "./moods/manager.js";
import { MoodEditor } from "./moods/editor.js";
import { GMPalette } from "./palette/palette.js";
import { StageChat } from "./chat/stage-chat.js";
import { StageBar } from "./layout/stage-bar.js";
import { onCloseApplication, onRenderApplication, releaseCards } from "./layout/card-windows.js";
import { getTheme, holdTheme, refreshTheme, registerTheme, releaseTheme } from "./theme/themes.js";

const L = "ALCHEMICAL_REACTION";

/** The single stage layer for this client, while it is showing. */
let stageView = null;

/** The party strip, while the stage is showing. */
let partyStrip = null;

/** Chat on the stage, unless this user turned it off. */
let stageChat = null;

/** The GM palette, while a GM is on the stage. */
let palette = null;

/** The stage bar (mode switch and dice), while the stage is showing. */
let stageBar = null;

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
 * @param {boolean} [options.titleCard=false]    Play the scene's title card.
 * @param {boolean} [options.moodChanged=false]  A new mood was applied: play its title card.
 */
function refreshStage({ titleCard = false, moodChanged = false } = {}) {
  if ( !game.ready ) return Promise.resolve();
  // Refreshes run one at a time, and calls that arrive meanwhile merge into one more run, so
  // rapid toggling can never leave a half-built or half-closed stage behind.
  pendingRefresh = {
    titleCard: !!(pendingRefresh?.titleCard || titleCard),
    moodChanged: !!(pendingRefresh?.moodChanged || moodChanged)
  };
  if ( refreshQueued ) return refreshChain;
  refreshQueued = true;
  refreshChain = refreshChain.then(async () => {
    refreshQueued = false;
    const options = pendingRefresh;
    pendingRefresh = null;
    await applyStageState(options);
  }).catch(err => console.error(`${MODULE_ID} | Could not update the stage.`, err));
  return refreshChain;
}

/** The current refresh, and whether another is already queued after it. */
let refreshChain = Promise.resolve();
let refreshQueued = false;
let pendingRefresh = null;

async function applyStageState({ titleCard = false, moodChanged = false } = {}) {
  if ( chatRestart ) {
    chatRestart = false;
    const closing = stageChat;
    stageChat = null;
    await closing?.close({ animate: false });
  }
  const scene = game.scenes.viewed ?? null;
  const show = shouldShowStage(scene);
  const hideSidebar = show && !game.user.isGM && !getSetting(SETTINGS.PLAYER_SIDEBAR);
  document.body.classList.toggle(BODY_CLASSES.STAGE, show);
  const chat = show && (getSetting(SETTINGS.CHAT_MODE) !== "off");
  document.body.classList.toggle(BODY_CLASSES.HIDE_SIDEBAR, hideSidebar);
  document.body.classList.toggle(BODY_CLASSES.CHAT, chat);

  if ( show ) holdTheme("stage");
  else releaseTheme("stage");

  if ( !show ) {
    const closing = [stageBar, palette, stageChat, partyStrip, stageView];
    stageBar = palette = stageChat = partyStrip = stageView = null;
    releaseCards();
    await Promise.all(closing.map(app => app?.close({ animate: false })));
    return;
  }
  stageView ??= new StageView();
  if ( !stageView.rendered ) await stageView.render({ force: true });
  partyStrip ??= new PartyStrip();
  if ( !partyStrip.rendered ) await partyStrip.render({ force: true });
  if ( chat ) {
    stageChat ??= new StageChat();
    if ( !stageChat.rendered ) await stageChat.render({ force: true });
  }
  else if ( stageChat ) {
    const closing = stageChat;
    stageChat = null;
    await closing.close({ animate: false });
  }
  if ( game.user.isGM ) {
    palette ??= new GMPalette();
    if ( !palette.rendered ) await palette.render({ force: true });
    else palette.refresh("scenes");
  }
  stageBar ??= new StageBar({ onTactical: () => toggleStage(false) });
  if ( !stageBar.rendered ) await stageBar.render({ force: true });
  await stageView?.showScene(scene, { titleCard, moodChanged });
}

/* -------------------------------------------- */
/*  Registration                                */
/* -------------------------------------------- */

/** Start the stage chat afresh, for a new mode or a change in who has the sidebar. */
function restartChat() {
  chatRestart = true;
  return refreshStage();
}

/** Close the stage chat at the start of the next refresh, so it is rebuilt. */
let chatRestart = false;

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
    onChange: restartChat
  });

  game.settings.register(MODULE_ID, SETTINGS.PLAYER_DICE, {
    name: `${L}.Settings.PlayerDice.Name`,
    hint: `${L}.Settings.PlayerDice.Hint`,
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
    onChange: () => stageBar?.render()
  });

  game.settings.register(MODULE_ID, SETTINGS.CHAT_MODE, {
    name: `${L}.Settings.ChatMode.Name`,
    hint: `${L}.Settings.ChatMode.Hint`,
    scope: "client",
    config: true,
    type: new fields.StringField({
      required: true, blank: false, initial: "fade",
      choices: {
        fade: `${L}.Settings.ChatMode.Fade`,
        panel: `${L}.Settings.ChatMode.Panel`,
        off: `${L}.Settings.ChatMode.Off`
      }
    }),
    default: "fade",
    onChange: restartChat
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

  game.settings.register(MODULE_ID, SETTINGS.PARTY_ROSTER, {
    name: `${L}.Settings.PartyRoster.Name`,
    scope: "world",
    config: false,
    type: Object,
    default: { added: [], removed: [], order: [] },
    onChange: () => {
      partyStrip?.renderStrip();
      palette?.refresh("party");
    }
  });

  game.settings.register(MODULE_ID, SETTINGS.STRIP_COLLAPSED, {
    name: `${L}.Settings.StripCollapsed.Name`,
    scope: "client",
    config: false,
    type: Boolean,
    default: false,
    onChange: () => {
      partyStrip?.applyCollapsed();
      if ( partyStrip?.rendered ) partyStrip.render({ parts: ["controls"] });
      palette?.refresh("party");
    }
  });

  game.settings.register(MODULE_ID, SETTINGS.MOODS, {
    name: `${L}.Settings.Moods.Name`,
    scope: "world",
    config: false,
    type: MoodLibrary,
    default: { moods: [] },
    onChange: () => {
      refreshStage();
      MoodManager.refresh();
      MoodEditor.refreshAll();
      palette?.refresh("moods");
    }
  });

  // The mood applied to a scene, shared by every client: { moodId, sceneId, at }. Every
  // write with a mood is an apply (the time makes re-applying the same mood a change too).
  game.settings.register(MODULE_ID, SETTINGS.ACTIVE_MOOD, {
    name: `${L}.Settings.ActiveMood.Name`,
    scope: "world",
    config: false,
    type: Object,
    default: { moodId: null, sceneId: null },
    onChange: value => {
      refreshStage({ moodChanged: !!value?.moodId });
      MoodManager.refresh();
      palette?.refresh("moods");
    }
  });

  // Where the floating GM palette sat (before 0.12 docked it). Kept so stored values still load.
  game.settings.register(MODULE_ID, SETTINGS.PALETTE, {
    name: `${L}.Settings.Palette.Name`,
    scope: "user",
    config: false,
    type: Object,
    default: { left: null, top: null, collapsed: false }
  });

  game.settings.register(MODULE_ID, SETTINGS.ACCENT, {
    name: `${L}.Settings.Accent.Name`,
    hint: `${L}.Settings.Accent.Hint`,
    scope: "world",
    config: true,
    type: new foundry.data.fields.ColorField({ required: false, nullable: true, initial: null }),
    default: null,
    onChange: () => refreshTheme()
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
    registerTheme,
    getTheme,
    getMapping,
    getStats,
    isStageActive,
    toggleStage,
    moods: Object.freeze({
      list: () => getMoods(),
      apply: applyMood,
      clear: clearMood,
      saveCurrent: saveCurrentAsMood,
      open: () => MoodManager.open()
    })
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

  game.keybindings.register(MODULE_ID, "toggleStripCollapsed", {
    name: `${L}.Keybindings.ToggleStripCollapsed.Name`,
    hint: `${L}.Keybindings.ToggleStripCollapsed.Hint`,
    editable: [],
    restricted: false,
    precedence: CONST.KEYBINDING_PRECEDENCE.NORMAL,
    onDown: () => {
      if ( !partyStrip?.rendered ) return false;
      game.settings.set(MODULE_ID, SETTINGS.STRIP_COLLAPSED, !getSetting(SETTINGS.STRIP_COLLAPSED));
      return true;
    }
  });
  game.keybindings.register(MODULE_ID, "openMoods", {
    name: `${L}.Keybindings.OpenMoods.Name`,
    hint: `${L}.Keybindings.OpenMoods.Hint`,
    editable: [{ key: "KeyM", modifiers: ["Shift"] }],
    restricted: true,
    precedence: CONST.KEYBINDING_PRECEDENCE.NORMAL,
    onDown: () => {
      if ( !game.ready ) return false;
      MoodManager.open();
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

// The palette's scene and music lists follow every change, from any source.
for ( const action of ["create", "update", "delete"] ) {
  Hooks.on(`${action}Scene`, () => palette?.refresh("scenes"));
  Hooks.on(`${action}Playlist`, () => palette?.refresh("music"));
  Hooks.on(`${action}PlaylistSound`, () => palette?.refresh("music"));
}

Hooks.on("updateLevel", level => {
  if ( level.parent?.id === game.scenes.viewed?.id ) refreshStage();
});

Hooks.on("renderSceneConfig", onRenderSceneConfig);
Hooks.on("renderApplicationV2", onRenderApplication);
Hooks.on("closeApplicationV2", onCloseApplication);

// A one-click way into the moods for the GM, beside the token tools.
Hooks.on("getSceneControlButtons", controls => {
  const tokens = controls.tokens;
  if ( !tokens?.tools ) return;
  tokens.tools.alchemicalReactionMoods = {
    name: "alchemicalReactionMoods",
    title: `${L}.Mood.Manager.Title`,
    icon: "fa-solid fa-masks-theater",
    order: Object.keys(tokens.tools).length,
    button: true,
    visible: game.user.isGM,
    onChange: () => MoodManager.open()
  };
});

/* -------------------------------------------- */
/*  Party strip live updates                    */
/* -------------------------------------------- */

// Changes from any source (sheet, macro, another module) arrive through these hooks.
Hooks.on("updateActor", (actor, changes) => partyStrip?.onActorUpdated(actor, changes));
Hooks.on("createActor", () => { partyStrip?.renderStrip(); palette?.refresh("party"); });
Hooks.on("deleteActor", () => { partyStrip?.renderStrip(); palette?.refresh("party"); });
Hooks.on(MAPPING_CHANGED_HOOK, () => partyStrip?.renderStrip());

// Stage chat follows the real chat log.
Hooks.on("createChatMessage", message => stageChat?.addMessage(message));
Hooks.on("updateChatMessage", message => stageChat?.updateMessage(message));
Hooks.on("deleteChatMessage", message => stageChat?.deleteMessage(message.id));

// Embedded items and effects can change an actor's derived values without an actor update.
for ( const documentName of ["Item", "ActiveEffect"] ) {
  for ( const action of ["create", "update", "delete"] ) {
    Hooks.on(`${action}${documentName}`, document => {
      const parent = document.parent;
      const actor = (parent?.documentName === "Actor") ? parent : parent?.parent;
      if ( actor?.documentName === "Actor" ) partyStrip?.renderCard(actor.id);
    });
  }
}
